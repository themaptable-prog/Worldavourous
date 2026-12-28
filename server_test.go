package main

import (
	"crypto/sha256"
	"fmt"
	"net/http/httptest"
	"os"
	"path/filepath"
	"strings"
	"testing"
)

func TestEndpoints(t *testing.T) {
	c := Config{"127.0.0.1", 8799}
	h := handler(c)
	for _, tt := range []struct {
		path string
		code int
	}{{"/", 200}, {"/wv/status", 200}, {"/api/me", 404}, {"/art/", 404}, {"/../worker.js", 404}, {"/art/moon-64.png", 200}, {"/manifest.webmanifest", 200}} {
		r := httptest.NewRequest("GET", "http://"+c.Address()+tt.path, nil)
		w := httptest.NewRecorder()
		h.ServeHTTP(w, r)
		if w.Code != tt.code {
			t.Errorf("%s got %d", tt.path, w.Code)
		}
		if tt.path == "/wv/status" && !strings.Contains(w.Body.String(), "Worldavourous") {
			t.Error("status identity")
		}
		r.Host = "untrusted.example"
		w = httptest.NewRecorder()
		h.ServeHTTP(w, r)
		if w.Code != 403 {
			t.Error("unexpected host accepted")
		}
	}
	if valid(Config{"0.0.0.0", 8799}) || valid(Config{"192.168.0.99", 8799}) || valid(Config{"127.0.0.1", 65536}) {
		t.Error("unsafe bind")
	}
}

func TestReleaseDownloads(t *testing.T) {
	dir := t.TempDir()
	sums := "# Worldavourous " + version + "\n"
	for _, name := range names {
		data := []byte(name)
		if err := os.WriteFile(filepath.Join(dir, name), data, 0600); err != nil {
			t.Fatal(err)
		}
		sums += fmt.Sprintf("%x  %s\n", sha256.Sum256(data), name)
	}
	if err := os.WriteFile(filepath.Join(dir, "SHA256SUMS.txt"), []byte(sums), 0600); err != nil {
		t.Fatal(err)
	}
	c := Config{"127.0.0.1", 8799}
	h := serveSite(c, releaseFiles(dir))
	for _, n := range append(append([]string{}, names...), "SHA256SUMS.txt", "host.json", "../server.go") {
		w := httptest.NewRecorder()
		h.ServeHTTP(w, httptest.NewRequest("GET", "http://"+c.Address()+"/downloads/"+n, nil))
		if n == "host.json" || n == "../server.go" {
			if w.Code != 404 {
				t.Fatal(n)
			}
		} else if w.Code != 200 {
			t.Fatal(n, w.Code)
		}
	}
	os.WriteFile(filepath.Join(dir, names[0]), []byte("changed"), 0600)
	if releaseFiles(dir) != nil {
		t.Fatal("accepted modified installer")
	}
}
