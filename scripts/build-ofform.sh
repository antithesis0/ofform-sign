#!/usr/bin/env bash
# Build the ofform client and server images. Usage: scripts/build-ofform.sh [tag]
set -euo pipefail
cd "$(dirname "$0")/.."
tag="${1:-v2.41.3-ofform5}"
(cd apps/OpenSign && npm ci --no-audit --no-fund && NODE_ENV=production GENERATE_SOURCEMAP=false npx vite build)
docker build -f apps/OpenSign/Dockerfile.ofform -t "swurv/opensign-client:$tag" .
docker build -f apps/OpenSignServer/Dockerfile.swurv -t "swurv/opensign-server:$tag" .
