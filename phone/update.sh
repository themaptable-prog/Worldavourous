#!/bin/bash
set -euo pipefail
base=${1%/}
[[ "$base" == https://* ]] || exit 2
scratch=$(mktemp -d)
trap 'rm -rf "$scratch"' EXIT
cd "$scratch"
curl -fsSL --proto '=https' --proto-redir '=https' "$base/downloads/SHA256SUMS.txt" -o sums
remote=$(awk '$1=="#"&&$2=="Worldavourous"{print $3}' sums)
[[ "$remote" =~ ^[0-9]{4}\.[0-9]{2}\.[0-9]{2}\.[0-9]+$ ]] || { echo 'No valid release manifest.'; exit 2; }
if [[ "$(printf '%s\n' "$2" "$remote"|sort -V|tail -1)" == "$2" ]];then echo 'Already current.';exit 0;fi
echo "Updating $2 to $remote"
curl -fsSL --proto '=https' --proto-redir '=https' "$base/downloads/install-phone.sh" -o install-phone.sh
awk '$2=="install-phone.sh"{print $1"  install-phone.sh"}' sums | sha256sum -c -
bash install-phone.sh "$base/" "$3" "$4" update
