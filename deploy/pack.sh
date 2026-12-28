#!/usr/bin/env bash
# Writes what the server needs to build the site to standard output, as a .tar.gz of the current commit.
set -euo pipefail
cd "$(dirname "$0")/.."
git archive HEAD -- Dockerfile .dockerignore package.json package-lock.json next.config.ts tsconfig.json public src deploy/nginx.conf | gzip -n
