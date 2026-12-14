#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
jarfile="$PWD/backend/target/codekarke-backend-0.1.0.jar"
(cd "$tmp" && jar xf "$jarfile" BOOT-INF/lib)
java -cp "$tmp/BOOT-INF/lib/*" scripts/Migrate.java "$@"
