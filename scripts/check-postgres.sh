#!/usr/bin/env bash
# Disposable Compose project. Use an already packaged Spring Boot application.
set -euo pipefail
cd "$(dirname "$0")/.."
jar="$PWD/backend/target/codekarke-backend-0.1.0.jar"
test -s "$jar"
tmp=$(mktemp -d)
export POSTGRES_PASSWORD="$(openssl rand -hex 24)"
export PG_ADMIN_PASSWORD="$(openssl rand -hex 24)"
cat >"$tmp/local.yaml" <<'YAML'
services:
  postgres:
    ports:
      - "127.0.0.1::5432"
YAML
project="cktest$(openssl rand -hex 6)"
compose() {
  docker compose --env-file /dev/null -p "$project" -f compose.yaml -f compose.postgres.yaml -f "$tmp/local.yaml" "$@"
}
cleanup() {
  if [[ -n "${pid:-}" ]]; then kill "$pid" || true; wait "$pid" || true; fi
  compose down -v
  rm -f "$tmp/local.yaml" "$tmp/server.log" "$tmp/check.dump"
  rmdir "$tmp"
}
trap cleanup EXIT
compose up -d --wait postgres
address=$(compose port postgres 5432)
(
  cd "$tmp"
  export DB_URL="jdbc:postgresql://$address/codekarke" DB_USER=codekarke DB_PASSWORD="$POSTGRES_PASSWORD"
  export HOST=127.0.0.1 PORT=4196
  exec java -jar "$jar"
) >"$tmp/server.log" 2>&1 &
pid=$!
for attempt in {1..100}; do
  kill -0 "$pid" || { tail -30 "$tmp/server.log"; exit 1; }
  if curl -fs http://127.0.0.1:4196/healthz >/dev/null; then break; fi
  sleep 2
done
curl -fs http://127.0.0.1:4196/healthz >/dev/null
node scripts/load-local.mjs
sql() { compose exec -T postgres psql -v ON_ERROR_STOP=1 -U codekarke -At "$@"; }
sql -c "insert into learners(id,username,password_hash,display_name) values(gen_random_uuid(),'restorecheck','unused','Test')"
compose up -d backups
for attempt in {1..30}; do
  if compose exec -T backups sh -ec 'cat /var/lib/postgresql/data/codekarke-*.dump' >"$tmp/check.dump" 2>/dev/null; then break; fi
  sleep 2
done
test -s "$tmp/check.dump" || { compose logs backups; exit 1; }
compose exec -T postgres createdb -U postgres -O codekarke restorecheck
compose exec -T postgres pg_restore --exit-on-error -U codekarke -d restorecheck <"$tmp/check.dump"
test "$(sql -d restorecheck -c "select count(*) from learners where username='restorecheck'")" = 1
echo 'PostgreSQL restore verified'
if [[ "${CHECK_OFFSITE:-0}" == 1 ]]; then
  compose exec -T postgres createdb -U postgres -O codekarke remotecheck
  COMPOSE_PROJECT_NAME="$project" COMPOSE_ENV_FILES=/dev/null bash scripts/check-offsite.sh
  test "$(sql -d remotecheck -c "select count(*) from learners where username='restorecheck'")" = 1
  echo 'Encrypted backup restore verified using a local test destination'
fi
