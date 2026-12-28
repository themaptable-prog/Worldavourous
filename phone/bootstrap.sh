#!/usr/bin/env bash
# This file is packaged with the application files appended as a compressed archive.
set -euo pipefail
umask 077
BASE=${1:-}
IP=${2:-127.0.0.1}
PORT=${3:-8799}
MODE=${4:-setup}
[[ "$PORT" =~ ^[1-9][0-9]{3,4}$ ]] || { echo "Invalid port"; exit 1; }
[[ -z "$BASE" || "$BASE" =~ ^https://[A-Za-z0-9./_-]+/$ ]] || { echo 'Use the HTTPS project directory ending with /'; exit 1; }
printf 'Worldavourous · Debian installer · v2026.12.29.1\n'
if [[ "$MODE" != termux && "$MODE" != update && ( -n "${TERMUX_VERSION:-}" || "${PREFIX:-}" == */com.termux/files/usr ) ]]; then
  echo 'Termux detected. Checking proot-distro and the Debian container.'
  if ! command -v proot-distro >/dev/null;then
    read -rp '1  Install proot-distro    2  Cancel [2] ' ok
    [[ "$ok" == 1 ]] || exit 0
    pkg install -y proot-distro
  fi
  if ! proot-distro login debian -- /bin/true >/dev/null 2>&1;then
    echo 'The default Debian container did not start. Existing containers are never removed.'
    read -rp '1  Install Debian    2  Cancel [2] ' ok
    [[ "$ok" == 1 ]] || exit 0
    proot-distro install debian
  fi
  tmp="$HOME/.wv-bootstrap.sh"
  cp "$0" "$tmp";chmod 600 "$tmp"
  proot-distro login debian -- /bin/sh -c 'umask 077; cat > "$HOME/.wv-bootstrap.sh"' <"$tmp"
  proot-distro login debian -- bash -c 'bash "$HOME/.wv-bootstrap.sh" "$@"' bash "$BASE" "$IP" "$PORT" termux
  cmd="$PREFIX/bin/wv"
  if [[ -e "$cmd" ]] && ! grep -q 'Worldavourous launcher' "$cmd";then cmd="$PREFIX/bin/wv-world";fi
  if [[ -e "$cmd" ]] && ! grep -q 'Worldavourous launcher' "$cmd";then echo "Both wv and wv-world are already used. Run from Debian instead.";exit 1;fi
  printf '#!%s/bin/bash\n' "$PREFIX" > "$cmd"
  cat >> "$cmd" <<'TERMUX'
# Worldavourous launcher
set -e
action=${1:-menu}
if [[ "$action" == menu ]];then
 echo '1  Start in background     2  Status     3  Stop app     4  Restart'
 echo '5  IP and port            6  Update     7  Stop app and manager     8  Foreground'
 read -rp 'Choice [1] ' num
 case "${num:-1}" in 1)action=start;;2)action=status;;3)action=stop;;4)action=restart;;5)action=configure;;6)action=update;;7)action=exit;;8)action=foreground;;*)exit 0;;esac
fi
if [[ "$action" == start || "$action" == restart ]];then
  nohup proot-distro login debian -- bash -c 'exec "$HOME/.local/bin/worldavourous" "$1"' bash "$action" >"$HOME/.worldavourous.log" 2>&1 </dev/null &
  sleep 3
  tail -n 6 "$HOME/.worldavourous.log"
  proot-distro login debian -- bash -c 'exec "$HOME/.local/bin/worldavourous" status'
else
  if [[ "$action" == update ]];then
   proot-distro login debian -- bash -c 'export WV_TERMUX_UPDATE=1;exec "$HOME/.local/bin/worldavourous" update'
   if proot-distro login debian -- bash -c 'test -f "$HOME/.local/share/worldavourous/restart-termux" && rm "$HOME/.local/share/worldavourous/restart-termux"';then "$0" start;fi
   exit 0
  fi
  [[ "$action" != foreground ]] || action=start
  proot-distro login debian -- bash -c 'exec "$HOME/.local/bin/worldavourous" "$1"' bash "$action"
fi
TERMUX
  chmod 700 "$cmd"
  echo "Use ${cmd##*/} in Termux to manage the server."
  "$cmd" start
  exit 0
fi
[[ -f /etc/debian_version ]] || { echo 'Run inside Termux or Debian.';exit 1; }
if ! command -v python3 >/dev/null || ! command -v curl >/dev/null || [[ ! -f /etc/ssl/certs/ca-certificates.crt ]];then
 echo 'Needs Python 3, curl and CA certificates to serve the app and check updates.'
 read -rp '1  Install required Debian packages with apt    2  Cancel [2] ' ok
 [[ "$ok" == 1 ]] || exit 1
 apt-get update && apt-get install -y python3 curl ca-certificates
fi
root="$HOME/.local/share/worldavourous"
mkdir -p "$root" "$HOME/.local/bin"
if [[ "$MODE" != update ]];then
 echo "App http://$IP:$PORT/   The manager uses port $((PORT+1))."
 echo 'Browser data is separate for each address. Keep the old address or export a backup first.'
 read -rp '1  Use these settings    2  Custom IP and port    3  Cancel [1] ' option
 case "${option:-1}" in
  1) ;;
  2) read -rp 'Loopback IPv4 [127.0.0.1] ' ip;IP=${ip:-127.0.0.1};read -rp 'App port [8799] ' num;PORT=${num:-8799};;
  *)exit 1;;
 esac
fi
python3 - "$IP" "$PORT" "$BASE" "$root" <<'PY'
import ipaddress,json,sys,pathlib
ip,p,base,root=sys.argv[1:]
if not ipaddress.IPv4Address(ip).is_loopback or not 1024<=int(p)<=65534:sys.exit('Use 127.x.x.x and port 1024 to 65534')
pathlib.Path(root,'next.json').write_text(json.dumps(dict(ip=ip,port=int(p),base=base)))
PY
stage=$(mktemp -d "$root/new.XXXXXXXX")
trap 'rm -rf "$stage"' EXIT
sed '1,/^# PAYLOAD BELOW$/d' "$0"|base64 -d > "$stage/phone.tar.gz"
(cd "$stage"; echo 'PAYLOAD_HASH  phone.tar.gz'|sha256sum -c -;tar xzf phone.tar.gz;rm phone.tar.gz;test -f public/index.html;python3 -m py_compile manager.py)
if [[ -f "$root/current/manager.py" ]];then
 python3 "$root/current/manager.py" exit
 sleep 1
 if [[ -d "$root/previous" ]];then mv "$root/previous" "$root/previous-$(date +%s)";fi
 mv "$root/current" "$root/previous";cp "$root/settings.json" "$root/previous.json"
fi
mv "$stage" "$root/current";mv "$root/next.json" "$root/settings.json"
cat >"$HOME/.local/bin/worldavourous" <<'BIN'
#!/bin/bash
exec python3 "$HOME/.local/share/worldavourous/current/manager.py" "$@"
BIN
chmod 700 "$HOME/.local/bin/worldavourous"
echo "Installed at $root/current. Use ~/.local/bin/worldavourous to manage."
if [[ "$MODE" == update && "${WV_TERMUX_UPDATE:-}" == 1 ]];then
 touch "$root/restart-termux"
elif [[ "$MODE" != termux ]];then
 nohup "$HOME/.local/bin/worldavourous" start >"$root/service.log" 2>&1 </dev/null &
 sleep 1;cat "$root/service.log";"$HOME/.local/bin/worldavourous" status
fi
exit 0
# PAYLOAD BELOW
