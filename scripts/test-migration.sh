#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
tmp=$(mktemp -d)
export PG_PASSWORD="$(openssl rand -hex 20)" PG_USER=postgres
db=$(docker run -d --rm -p 127.0.0.1::5432 -e POSTGRES_PASSWORD="$PG_PASSWORD" postgres:17-alpine)
trap 'docker stop "$db" >/dev/null; rm -rf "$tmp"' EXIT
export PG_URL="jdbc:postgresql://$(docker port "$db" 5432)/postgres"
export H2_FILE="$tmp/example.mv.db"
jarfile="$PWD/backend/target/codekarke-backend-0.1.0.jar"
(cd "$tmp" && jar xf "$jarfile" BOOT-INF/lib)
cp backend/src/main/resources/schema.sql "$tmp/example.sql"
cat >>"$tmp/example.sql" <<'SQL'
insert into learners(id,username,password_hash,display_name) values(random_uuid(),'student','unused','विद्यार्थी');
insert into judge_history(learner,task,lang,passed,total,verified,source_text) select id,'positive','Java',12,15,false,'sample' from learners;
SQL
java -cp "$tmp/BOOT-INF/lib/*" org.h2.tools.RunScript -user sa -url "jdbc:h2:file:$tmp/example" -script "$tmp/example.sql"
bash scripts/migrate.sh
bash scripts/migrate.sh --commit
sql() { docker exec "$db" psql -U postgres -At -v ON_ERROR_STOP=1 -c "$1"; }
test "$(sql "select display_name from learners")" = विद्यार्थी
test "$(sql "select source_text from judge_history")" = sample
sql "insert into judge_history(learner,task,lang,passed,total,verified) select id,'positive','Java',15,15,false from learners"
test "$(sql "select max(attempt_id) from judge_history")" = 2
if bash scripts/migrate.sh --commit >"$tmp/retry" 2>&1; then exit 1; fi
grep -q 'empty public schema' "$tmp/retry"
echo 'H2 to PostgreSQL validation passed'
