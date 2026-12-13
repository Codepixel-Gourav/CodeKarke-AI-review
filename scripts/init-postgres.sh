#!/bin/sh
set -eu
psql -v ON_ERROR_STOP=1 --username postgres --dbname codekarke <<'SQL'
\getenv app_password APP_DB_PASSWORD
CREATE ROLE codekarke LOGIN PASSWORD :'app_password' NOSUPERUSER NOCREATEDB NOCREATEROLE;
GRANT CONNECT ON DATABASE codekarke TO codekarke;
GRANT USAGE, CREATE ON SCHEMA public TO codekarke;
SQL
