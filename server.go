// Worldavourous native loopback host. No arbitrary file server or remote command API.
package main

import (
	"bufio"
	"bytes"
	"crypto/sha256"
	"embed"
	"encoding/json"
	"errors"
	"fmt"
	"io/fs"
	"net"
	"net/http"
	"os"
	"os/exec"
	"os/signal"
	"path/filepath"
	"runtime"
	"strconv"
	"strings"
	"time"
)

//go:embed public/*.js public/*.css public/*.html public/*.webmanifest public/*.ico public/art/*
var files embed.FS

const version = "2026.12.30.1"

type Config struct {
	IP   string
	Port int
}

func (c Config) Address() string { return net.JoinHostPort(c.IP, strconv.Itoa(c.Port)) }
func valid(c Config) bool {
	ip := net.ParseIP(c.IP)
	return ip != nil && ip.To4() != nil && ip.IsLoopback() && c.Port >= 1024 && c.Port <= 65534
}

// Serve only verified, named release files placed alongside the server by the installer.
// No directory walking. Keep an immutable in-memory snapshot for this launch.
var names = []string{"Install-Worldavourous.ps1", "Worldavourous-Server-x64.exe", "Worldavourous-Source.zip", "install-phone.sh"}

func releaseFiles(dir string) map[string][]byte {
	if dir == "" {
		return nil
	}
	read := func(name string, limit int64) []byte {
		path := filepath.Join(dir, name)
		info, err := os.Lstat(path)
		if err != nil || !info.Mode().IsRegular() || info.Size() > limit {
			return nil
		}
		content, err := os.ReadFile(path)
		if err != nil {
			return nil
		}
		return content
	}
	sums := read("SHA256SUMS.txt", 2048)
	if !bytes.HasPrefix(sums, []byte("# Worldavourous "+version+"\n")) {
		return nil
	}
	result := map[string][]byte{"SHA256SUMS.txt": sums}
	for _, name := range names {
		data := read(name, 24<<20)
		if len(data) == 0 || !bytes.Contains(sums, []byte(fmt.Sprintf("\n%x  %s\n", sha256.Sum256(data), name))) {
			return nil
		}
		result[name] = data
	}
	return result
}
func handler(c Config) http.Handler {
	exe, _ := os.Executable()
	return serveSite(c, releaseFiles(filepath.Dir(exe)))
}
func serveSite(c Config, downloads map[string][]byte) http.Handler {
	sub, _ := fs.Sub(files, "public")
	static := http.FileServer(http.FS(sub))
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Cache-Control", "no-store")
		w.Header().Set("X-Content-Type-Options", "nosniff")
		w.Header().Set("X-Frame-Options", "DENY")
		w.Header().Set("Referrer-Policy", "no-referrer")
		if r.Host != c.Address() {
			http.Error(w, "Invalid host", 403)
			return
		}
		if r.URL.Path == "/wv/status" {
			w.Header().Set("Access-Control-Allow-Origin", "*")
			w.Header().Set("Access-Control-Allow-Private-Network", "true")
			w.Header().Set("Access-Control-Allow-Methods", "GET, OPTIONS")
			if r.Method == "OPTIONS" {
				w.WriteHeader(204)
				return
			}
			if r.Method != "GET" {
				w.WriteHeader(405)
				return
			}
			w.Header().Set("Content-Type", "application/json")
			json.NewEncoder(w).Encode(map[string]any{"product": "Worldavourous", "version": version, "running": true, "platform": runtime.GOOS, "port": c.Port})
			return
		}
		if r.Method != "GET" && r.Method != "HEAD" {
			w.WriteHeader(405)
			return
		}
		if r.URL.Path == "/distribution.json" {
			w.Header().Set("Content-Type", "application/json")
			json.NewEncoder(w).Encode(map[string]bool{"downloads": downloads != nil})
			return
		}
		if strings.HasPrefix(r.URL.Path, "/downloads/") {
			name := strings.TrimPrefix(r.URL.Path, "/downloads/")
			if b, ok := downloads[name]; ok {
				if name == "SHA256SUMS.txt" {
					w.Header().Set("Content-Type", "text/plain")
				} else {
					w.Header().Set("Content-Type", "application/octet-stream")
					w.Header().Set("Content-Disposition", "attachment; filename="+strconv.Quote(name))
				}
				http.ServeContent(w, r, name, time.Time{}, bytes.NewReader(b))
			} else {
				http.NotFound(w, r)
			}
			return
		}
		if r.URL.Path != "/" {
			f, err := fs.Stat(sub, strings.TrimPrefix(r.URL.Path, "/"))
			if err != nil || f.IsDir() {
				http.NotFound(w, r)
				return
			}
		}
		if strings.HasSuffix(r.URL.Path, ".webmanifest") {
			w.Header().Set("Content-Type", "application/manifest+json")
		}
		static.ServeHTTP(w, r)
	})
}

var keyboard = bufio.NewReader(os.Stdin)

func read(prompt string) string {
	fmt.Print(prompt)
	s, _ := keyboard.ReadString('\n')
	return strings.TrimSpace(s)
}
func open(c Config) {
	if runtime.GOOS == "windows" {
		_ = exec.Command("rundll32.exe", "url.dll,FileProtocolHandler", "http://"+c.Address()+"/").Start()
	}
}
func install(dir string) error {
	if runtime.GOOS != "windows" {
		return errors.New("Windows launch registration needs Windows")
	}
	current, err := os.Executable()
	if err != nil {
		return err
	}
	dest := filepath.Join(dir, "Worldavourous.exe")
	if !strings.EqualFold(current, dest) {
		data, err := os.ReadFile(current)
		if err != nil {
			return err
		}
		if err = os.WriteFile(dest+".new", data, 0700); err != nil {
			return err
		}
		if err = os.Rename(dest+".new", dest); err != nil {
			return fmt.Errorf("stop the previous instance and retry: %w", err)
		}
	}
	if downloads := releaseFiles(filepath.Dir(current)); downloads != nil && !strings.EqualFold(current, dest) {
		for name, b := range downloads {
			target := filepath.Join(dir, name)
			if err := os.WriteFile(target+".new", b, 0600); err != nil {
				return err
			}
			if err := os.Rename(target+".new", target); err != nil {
				return err
			}
		}
	}
	root := "HKCU\\Software\\Classes\\worldavourous"
	for _, args := range [][]string{
		{"add", root, "/ve", "/d", "URL:Worldavourous local server", "/f"},
		{"add", root, "/v", "URL Protocol", "/d", "", "/f"},
		{"add", root + "\\shell\\open\\command", "/ve", "/d", "\"" + dest + "\" --start", "/f"},
	} {
		if out, err := exec.Command("reg.exe", args...).CombinedOutput(); err != nil {
			return fmt.Errorf("registering startup failed: %s %w", out, err)
		}
	}
	fmt.Println("Enabled worldavourous://start for this Windows user. The launcher only starts this app.")
	return nil
}
func isUp(c Config) bool {
	cl := http.Client{Timeout: time.Second, Transport: &http.Transport{Proxy: nil}, CheckRedirect: func(*http.Request, []*http.Request) error { return http.ErrUseLastResponse }}
	res, e := cl.Get("http://" + c.Address() + "/wv/status")
	if e != nil {
		return false
	}
	defer res.Body.Close()
	var v struct {
		Product string
		Running bool
	}
	return json.NewDecoder(res.Body).Decode(&v) == nil && v.Product == "Worldavourous" && v.Running
}
func run() error {
	dir, err := os.UserConfigDir()
	if err != nil {
		return err
	}
	dir = filepath.Join(dir, "Worldavourous")
	if err = os.MkdirAll(dir, 0700); err != nil {
		return err
	}
	cfg := filepath.Join(dir, "host.json")
	c := Config{"127.0.0.1", 8799}
	if b, e := os.ReadFile(cfg); e == nil {
		if json.Unmarshal(b, &c) != nil || !valid(c) {
			c = Config{"127.0.0.1", 8799}
		}
	}
	action := ""
	if len(os.Args) > 1 {
		action = os.Args[1]
	}
	fmt.Println("Worldavourous " + version + " | Local server | " + c.Address())
	if action == "" {
		fmt.Println("1  Start and open in browser\n2  Install or update for my Windows user, enable browser Start, then run\n3  Set the loopback IP and port, then start\n4  Disable browser Start for this user\n5  Exit")
		switch read("Choice [1] ") {
		case "1", "":
			action = "--start"
		case "2":
			action = "--install"
		case "3":
			fmt.Println("A different address has a separate browser vault. Export before switching.")
			if ip := read("Loopback IPv4 [127.0.0.1] "); ip != "" {
				c.IP = ip
			} else {
				c.IP = "127.0.0.1"
			}
			if p := read("Port 1024 to 65534 [8799] "); p != "" {
				c.Port, _ = strconv.Atoi(p)
			} else {
				c.Port = 8799
			}
			if !valid(c) {
				return errors.New("choose a loopback IP in 127.0.0.0/8 and a valid port")
			}
			b, _ := json.Marshal(c)
			if err = os.WriteFile(cfg, b, 0600); err != nil {
				return err
			}
			action = "--start"
		case "4":
			if runtime.GOOS != "windows" {
				return nil
			}
			if read("Remove this user's Worldavourous URL registration? 1 Yes, 2 Cancel [2] ") == "1" {
				return exec.Command("reg.exe", "delete", "HKCU\\Software\\Classes\\worldavourous", "/f").Run()
			}
			return nil
		default:
			return nil
		}
	}
	if action == "--install" {
		if err = install(dir); err != nil {
			return err
		}
	} else if action != "--start" && action != "--headless" {
		return errors.New("use --start, --headless or --install")
	}
	if isUp(c) {
		fmt.Println("Already running.")
		if action != "--headless" {
			open(c)
		}
		return nil
	}
	l, err := net.Listen("tcp4", c.Address())
	if err != nil {
		return fmt.Errorf("cannot bind %s. Choose option 3 to change port. %w", c.Address(), err)
	}
	srv := http.Server{Handler: handler(c), ReadHeaderTimeout: 5 * time.Second, IdleTimeout: 30 * time.Second, WriteTimeout: 30 * time.Second, MaxHeaderBytes: 16384}
	fmt.Println("Open http://" + c.Address() + "/  |  Close this window or Ctrl+C to stop.")
	if action != "--headless" {
		open(c)
	}
	quit := make(chan os.Signal, 1)
	signal.Notify(quit, os.Interrupt)
	go func() { <-quit; srv.Close() }()
	if e := srv.Serve(l); e != http.ErrServerClosed {
		return e
	}
	return nil
}
func main() {
	if err := run(); err != nil {
		fmt.Fprintln(os.Stderr, "Worldavourous:", err)
		if runtime.GOOS == "windows" {
			read("Press Enter to close. ")
		}
		os.Exit(1)
	}
}
