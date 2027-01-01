#!/bin/sh
set -eu
cd "$(dirname "$0")"
if docker compose version >/dev/null 2>&1 && docker info >/dev/null 2>&1; then
    docker compose up --build --wait
    url="http://127.0.0.1:${PORT:-8080}/"
    echo "Serving at $url — stop with docker compose down"
    if command -v xdg-open >/dev/null 2>&1; then
        xdg-open "$url"
    elif command -v open >/dev/null 2>&1; then
        open "$url"
    fi
else
    echo "Docker Compose unavailable, starting the Python server."
    exec python3 server.py --open
fi
