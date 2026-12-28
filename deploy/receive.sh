#!/usr/bin/env bash
# Runs on the server, as /opt/aruwimi-site/receive.sh. Reads the source as a .tar.gz on standard input,
# builds it, switches over and goes back to the previous version if the new one is unhealthy.
# GitHub's key is limited to this one command in authorized_keys. The compose file here is never taken from
# the upload, so what arrives cannot change ports, mounts or privileges.
set -euo pipefail
cd /opt/aruwimi-site
TAG=${1:-${SSH_ORIGINAL_COMMAND:-}}
[[ $TAG =~ ^[0-9a-f]{7,40}$ ]] || { echo "Expected a commit id"; exit 1; }
exec 9> .lock
flock -w 600 9 || { echo "Another deployment is still running"; exit 1; }

IN=$(mktemp -d)
trap 'rm -rf "$IN"' EXIT
head -c 60000000 > "$IN/src.tar.gz"
gzip -t "$IN/src.tar.gz" || { echo "The upload was cut off, nothing changed"; exit 1; }
mkdir "$IN/build"
tar -xzf "$IN/src.tar.gz" -C "$IN/build" --no-same-owner --no-same-permissions
# Lowest priority: other sites live on this machine
nice -n 19 docker build -q -t "aruwimi-site:$TAG" "$IN/build"

OLD=$(sed -n 's/^TAG=//p' .env 2>/dev/null || true)
echo "TAG=$TAG" > .env
if docker compose up -d --no-build --wait --wait-timeout 60; then
  echo "Live: $TAG"
  # Keep this version and the previous one
  docker images aruwimi-site --format '{{.Tag}}' | grep -vxE "$TAG|${OLD:-none}" | xargs -r -I{} docker rmi "aruwimi-site:{}" > /dev/null || true
else
  docker compose logs --tail 20
  if [ -n "$OLD" ]; then echo "TAG=$OLD" > .env; docker compose up -d --no-build; echo "Went back to $OLD"; fi
  exit 1
fi
