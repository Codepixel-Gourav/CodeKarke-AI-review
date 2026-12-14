#!/usr/bin/env bash
# Integration test against a disposable Compose project and an rclone local remote.
set -euo pipefail
umask 077
cd "$(dirname "$0")/.."
[[ "${COMPOSE_PROJECT_NAME:-}" =~ ^cktest[0-9a-f]{12}$ ]] || exit 1
tmp=$(mktemp -d)
export GNUPGHOME="$tmp/keys" RCLONE_CONFIG="$tmp/rclone.conf"
cleanup() {
  gpgconf --kill gpg-agent || true
  rm -rf -- "$tmp"
}
trap cleanup EXIT
mkdir "$GNUPGHOME"
printf '[fixture]\ntype = local\n' > "$RCLONE_CONFIG"
gpg --batch --pinentry-mode loopback --passphrase '' --quick-generate-key 'Disposable restore test' rsa2048 encr 1d
BACKUP_RECIPIENT=$(gpg --batch --with-colons --list-keys | awk -F: '$1=="fpr" {print $10; exit}')
export BACKUP_RECIPIENT BACKUP_DEST="fixture:$tmp/store"
bash scripts/offsite-backup.sh
gpg --batch --decrypt "$tmp/store/"*.dump.gpg | docker compose -f compose.yaml -f compose.postgres.yaml exec -T postgres pg_restore --exit-on-error -U codekarke -d remotecheck
