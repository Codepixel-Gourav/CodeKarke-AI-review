#!/usr/bin/env bash
# Linux operator task. Stream a new dump through encryption before staging.
set -euo pipefail
umask 077
cd "$(dirname "$0")/.."
: "${BACKUP_RECIPIENT:?Set the full fingerprint of the imported recovery public key}"
: "${BACKUP_DEST:?Set an rclone remote and directory}"
[[ "$BACKUP_RECIPIENT" =~ ^[a-fA-F0-9]{40}$ ]] || { echo 'Expected a full OpenPGP v4 fingerprint' >&2; exit 1; }
[[ "$BACKUP_DEST" =~ ^[[:alnum:]_][[:alnum:]_.-]*:[^[:space:]]+$ ]] || { echo 'Expected remote:directory' >&2; exit 1; }
gpg --batch --list-keys "$BACKUP_RECIPIENT" >/dev/null
tmp=$(mktemp -d)
trap 'rm -f "$tmp/archive.gpg"; rmdir "$tmp"' EXIT
name="codekarke-$(date -u +%Y%m%dT%H%M%SZ)-$(openssl rand -hex 6).dump.gpg"
target="${BACKUP_DEST%/}/$name"
docker compose -f compose.yaml -f compose.postgres.yaml exec -T backups pg_dump -Fc |
  gpg --batch --trust-model always --recipient "$BACKUP_RECIPIENT" --compress-algo none \
    --encrypt --output "$tmp/archive.gpg"
rclone copyto --immutable "$tmp/archive.gpg" "$target"
local_sum=$(sha256sum <"$tmp/archive.gpg")
remote_sum=$(rclone cat "$target" | sha256sum)
[[ "$local_sum" == "$remote_sum" ]] || { echo 'Encrypted backup checksum mismatch' >&2; exit 1; }
printf 'Verified %s SHA256 %s\n' "$name" "${local_sum%% *}"
