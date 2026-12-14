# Production readiness

CodeKarke AI serves its built course library from Spring Boot. GitHub Pages can also serve the static learning experience. Live tutor development requires the Spring Boot API and a Groq or OpenAI key in the server environment. Local development limits tutoring to loopback. Always run a shared server with `SPRING_PROFILES_ACTIVE=production`. This requires a valid student session, a tutor grant and a configured server key. Leave the key unset to keep live responses off. Use HTTPS and preserve the original Host header. Do not proxy public traffic to the development profile.

## Administrator setup

Create the intended operator account first. Copy its UUID from **My learning → Edit student profile**. Set `ADMIN_LEARNER_ID` to that UUID in the server environment and restart. Sign in again to open **My learning → Admin panel**. An empty setting gives nobody admin access. Never grant the role based on a publicly chosen username.

The administrator can search students, grant or revoke tutor access and publish study notes. Use **Study notes** to edit or remove a published note. The most recent 50 notes are displayed. Open Course Studio to create, edit and publish courses, quizzes and projects. The opt-in leaderboard uses self-reported lesson counts, so it is unsuitable for graded assessment or prizes.

## Review checks

Pushes to the `review` branch run frontend builds, Java packaging and browser tests in GitHub Actions. Pages deployment remains scoped to `main`.

## Content release

1. Prepare a lesson with an objective or explanation, a verified example, an assignment and a quiz with feedback. Add a capstone with a reproducible check.
2. Have a subject reviewer run the example and review the expected result, prerequisites and accessibility.
3. Add the course to the catalog once approved. Use permanent IDs for courses, lessons and project milestones. The browser uses these IDs to match saved progress.
4. Run the automated catalog and browser checks before deploying. Roll back a release to the last known-good artifact if a published course or route breaks.

Git and CI ship the bundled catalog. Course Studio publishes database editions on the Spring Boot server. Include course_editions, course_versions and course_audit when backing up the database.

## Live launch gates

- Keep the course library public. Use the built-in session for progress. Hosted tutor access is limited to 20 accepted attempts per approved account per database day. Provider failures count toward the allowance. The global 24 requests/minute guard is per process. Set a separate provider spending cap.
- Provision durable storage for the Spring Boot learner database and test backup restoration. Guest progress stays in browser storage.
- Configure HTTPS ingress, request limits, provider spending alerts, and health-based rollouts. Use `/healthz` to confirm the Spring Boot listener and synthetic checks to verify real learner flows.
- Set traffic and latency targets and run a staging load test against the intended infrastructure. Measure frontend response latency separately from model latency. Confirm that tutor failures leave lessons and projects available.
- Define an on-call owner, alert routing, rollback procedure and data retention terms before enabling the production tutor. Do not record raw learner messages in operational logs.

## Local smoke-load check

With a complete Spring Boot build running locally, run `npm run test:smoke-load`. The check makes 500 requests with up to 25 in flight, spread across the homepage, health check and tutor availability endpoint. It checks response status and shape and prints per-endpoint p95 latency. It makes only GET requests and does not spend AI credits. Use `SMOKE_BASE_URL` to select another loopback port. This check establishes a local baseline. Run a separate test with the deployed ingress, authentication and real traffic profile for capacity planning.

## Container deployment

Build the frontend and standalone JAR before building the image. Use Node 24, Maven 3.9 and JDK 17 or newer.

```sh
npm ci
npm run build:server
npm run package:server
docker compose up -d --build
docker compose ps
```

The production profile listens on host loopback port 8080 by default. Put an HTTPS reverse proxy on the same machine, preserve the external Host header and limit request bodies and rates at ingress. Use `APP_PORT` to change the host port. For a local HTTP check only, start with `SECURE_COOKIES=false docker compose up -d --build`. The default secure cookies require HTTPS. Never expose the HTTP test configuration publicly.

Set server variables in the deployment environment. Restart with `docker compose up -d` after changing administrator or provider settings. Use `docker compose logs --tail=100 app` for startup diagnostics and `npm run test:smoke-load` for the local check. The non-root container keeps H2 in the named learning volume. Back up that volume with the app stopped and test a restore before upgrades. Do not share the H2 volume between replicas. For multiple instances configure PostgreSQL and session affinity. Rebuild and restart from the previous tested revision for application rollback, checking schema compatibility first.

## Optional identity providers

Configure secrets only on the server. Restart the Java process after changing the environment. Never prefix secrets with VITE_ or include them in a client build.

- For Google login create a Web OAuth client. Register the exact site root including its trailing slash as the authorized redirect URI. Set GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET and GOOGLE_REDIRECT_URI. Use HTTPS in production. Local testing can use http://localhost:8080/ if registered. Start login on that same origin. Exclude callback query strings from proxy logs. The server uses state, PKCE and Google's userinfo endpoint. Google creates a distinct account keyed by the Google subject. It never automatically merges a password account. Recover Google access with Google.
- To enable signed-in email verification set RESEND_API_KEY and OTP_FROM to a verified Resend sender. Codes are session-bound, valid for ten minutes and limited to five guesses. Email verification is optional and does not grant password reset rights. Configure provider sending limits, monitor volume and apply ingress rate limits. Check delivery to a controlled mailbox before enabling public signup.
- Exercise both providers on the intended origin before launch. Automated tests use simulated responses. An unconfigured provider stays hidden.

## PostgreSQL with scheduled backups

For an existing H2 installation follow the H2 cutover section before starting the app. Compose alone does not copy H2 data. Set POSTGRES_PASSWORD for the application role and PG_ADMIN_PASSWORD for the database administrator to different random secrets. Keep them outside version control. Initialization runs on the first creation of pgdata only. Changing environment values alone does not rotate existing database passwords.

After building the JAR, use both files for every Compose operation.

```sh
docker compose -f compose.yaml -f compose.postgres.yaml up -d --build
docker compose -f compose.yaml -f compose.postgres.yaml logs --tail=10 backups
```

The backup service creates a custom-format dump at startup and every 24 hours, checks the archive listing, and removes dumps older than approximately 14 days. The first dump can precede application initialization. After initial setup, restart the backups service to take a fresh snapshot. The pgbackups volume is local to this host. Protect it like the database. Arrange encrypted off-site copies and alert on missed backups. Never remove production volumes during an upgrade.

For a manual export, use a private directory and a new filename.

```sh
umask 077
docker compose -f compose.yaml -f compose.postgres.yaml exec -T backups pg_dump -Fc > codekarke-export.dump
pg_restore --list codekarke-export.dump
```

For recovery use PostgreSQL 17 tools and an empty, isolated database owned by the recovery user. Supply credentials through a protected password file. Run `pg_restore --exit-on-error --no-owner --no-acl -d recovery_db codekarke-export.dump`. Validate counts, login and progress before any cutover.

After packaging, run `bash scripts/check-postgres.sh` with Docker Compose, Java, Node, curl and OpenSSL on Linux. This starts a disposable PostgreSQL project, binds Spring Boot on loopback port 4196, runs 400 read requests with 20 clients and verifies a seeded row after restoring the automated dump. Only the test project's volumes are removed. This is a smoke test and does not predict production capacity.

## Release checks

CI exercises the packaged Windows launcher, a 375px Chromium layout, and browser flows against Spring Boot. Before rollout, import the root Maven project into IntelliJ, select JDK 17 or 21 and run CodeKarke Backend. On physical Android and iOS devices test the on-screen keyboard, account recovery, challenge submission, playground runtimes and certificate printing. Validate HTTPS, proxy limits, identity callbacks, backup alerts and restore procedures on your own infrastructure. Review dependencies and access controls with a security reviewer before collecting personal data.

## Optional encrypted off-site backups

The Linux templates in ops are inactive until an operator configures and enables them. This is a separate copy from the daily local PostgreSQL dumps. The script creates a fresh dump, encrypts it with a public key, uploads a unique file, reads the ciphertext back and compares SHA-256 digests. Budget for one download per backup. The script never deletes remote archives.

1. Use a separate recovery machine to create an OpenPGP v4 key with encryption capability. Keep the private key and recovery passphrase securely offline. Import only the public key under the backup service account and verify its 40-character fingerprint through a trusted channel.
2. Install Bash, GnuPG, OpenSSL, rclone and Docker Compose on the database host. Configure a private rclone remote scoped to a dedicated backup directory with create and read permissions. Enable storage versioning, retention and access alerts at the provider. The service user must already have access to the same Compose project and database environment as the operator. Docker socket access is privileged.
3. Adapt the service user and repository path in ops/codekarke-backup.service. Provide a protected /etc/codekarke/backup.env file with BACKUP_RECIPIENT set to the verified fingerprint and BACKUP_DEST set to the configured remote path, for example archive:school/postgres. Provide GNUPGHOME, RCLONE_CONFIG and COMPOSE_PROJECT_NAME if the installation uses non-default locations or a custom project name. Keep credentials outside the repository.
4. Install the service and timer in /etc/systemd/system, run `systemctl daemon-reload`, then `systemctl start codekarke-backup.service` for a controlled first copy. Check the verification digest with `journalctl -u codekarke-backup.service`. After a successful recovery drill enable `systemctl enable --now codekarke-backup.timer`. It runs daily around 03:15 UTC and catches up after downtime. Alert on failure or more than 26 hours since the last verified archive.
5. On the recovery machine download a selected archive with rclone, check its digest against the recorded value, then use `gpg --output recovery.dump --decrypt archive.dump.gpg` in a protected directory. Restore into a new isolated database using the recovery procedure above. Never replace the running database during a drill.

To test the full pipeline against a disposable database and local rclone destination, run `CHECK_OFFSITE=1 bash scripts/check-postgres.sh` after packaging. It generates a temporary test key and checks that an encrypted dump restores a seeded learner. No cloud account is required for this test.

The PostgreSQL container needs read access to scripts/init-postgres.sh. On a checkout created with a restrictive umask, run `chmod 644 scripts/init-postgres.sh` before starting the fresh database. This file contains no credentials.

## Optional Razorpay test checkout

The classes page can simulate a one-time checkout. Configure RAZORPAY_TEST_KEY_ID and RAZORPAY_TEST_KEY_SECRET on the server with Razorpay sandbox credentials. Only IDs starting with rzp_test_ are accepted. RAZORPAY_TEST_AMOUNT_PAISE defaults to 10000 (₹100) and accepts integer values from 100 to 1000000. Leave credentials empty to hide the feature.

Sign in, open Classes, jobs and internships and create a test checkout. Follow the hosted link using only Razorpay test details. Return and select Verify test payment. The backend fetches the payment link from Razorpay and checks the link ID, account-bound reference, currency, total and amount paid. It ignores browser claims about payment. Unpaid links are reused until the provider confirms expiration or cancellation. Verified receipts are retained per student. Simulated payments never enable real premium content, billing or recurring charges. Real payments, refunds, subscription renewal and webhooks are outside this sandbox. Existing trials stay under admin control.

## Optional in-app video classes

Set JITSI_ORIGIN to the HTTPS origin of a dedicated trusted Jitsi Meet installation, for example https://meeting.example.org. Use the standard HTTPS port, with no path, query or credentials. Restart Spring Boot and reload the site. Use a separate origin from the learning app. Instructors publish a Live class using that origin and one unpredictable room name of 6–128 letters, digits, underscores or hyphens. Other links stay external.

Choosing Join video room rechecks class access before loading the provider in a frame. The app requests muted audio and video at entry, allows browser media permission prompts, and periodically checks access while the room is open. Leaving removes the frame. The provider receives the participant's connection and handles media. Configure the provider's embedding policy, moderator permissions, lobby, participant authentication and recording consent separately. Class links can be copied and app access checks alone cannot protect direct visits to a meeting. Test actual devices and conferencing on your own origin before inviting learners. CI simulates the provider and does not exercise media transport.

## H2 cutover

Use a JDK 17 or 21 and the packaged backend JAR from this revision. Stop writes and preserve a verified backup of the original H2 database. Work with an isolated, trusted copy updated to this revision's schema. Never open a supplied database from an untrusted source. Set H2_FILE to the absolute path of its .mv.db file. H2_USER defaults to sa and H2_PASSWORD defaults to empty. Supply PG_URL (PostgreSQL JDBC format), PG_USER and PG_PASSWORD through a private environment. Use authenticated TLS for a remote database.

Run `bash scripts/migrate.sh` against a fresh empty target before the app starts. The rehearsal rolls back after comparing counts. Review the row counts and run `bash scripts/migrate.sh --commit` for cutover. The tool rejects occupied targets and unknown source tables. Verify sign-in, course editions, progress, permissions, judge history and a backup restore before routing traffic. Preserve the stopped source for rollback. Reconcile new writes before any later switch back. CI exercises this process on synthetic data with `bash scripts/test-migration.sh`.

## HTTPS and desktop or tablet access

Point the chosen DNS name to the server, open TCP 80 and 443, and set SITE_DOMAIN to the bare hostname. After packaging the JAR, use the PostgreSQL overlay described above with the additional gateway overlay.

```sh
docker compose -f compose.yaml -f compose.postgres.yaml -f compose.https.yaml up -d --build
```

Caddy obtains and renews the certificate. Preserve its certificates volume. Confirm HTTPS health and sign-in before distributing the link. The web app uses the same origin for Spring Boot sessions. Install from **My learning → Install on this device** on compatible browsers. The worker caches public bundled lessons only. Saved account data, Studio editions and API responses are excluded. Offline guest work stays in the browser. Native builds can set VITE_LEARNING_ORIGIN to the same HTTPS origin without a trailing slash before mobile:sync to open online accounts in a separate system browser. This does not transfer guest data or cookies between the native app and browser.

## Store packaging

Use an approved application ID, signed-in developer tools and a protected release machine. Keep all private material outside the checkout. After both npm installs, set BUILD_NUMBER to a new positive integer. For Google Play set ANDROID_KEYSTORE (absolute path), ANDROID_ALIAS, ANDROID_STORE_PASSWORD and ANDROID_KEY_PASSWORD and run `bash scripts/sign-android.sh` with JDK 21 and SDK 36. For Apple use a Mac with Xcode, matching team certificates and provisioning profiles, APPLE_TEAM_ID and APPLE_EXPORT_OPTIONS pointing to an export options plist with app-store-connect method and export destination. Run `bash scripts/sign-apple.sh`. Both scripts produce local files under target. Neither submits to a store.

Before release, a reviewer independent of the implementation should assess authentication, account isolation, role changes, secret handling, execution isolation, retention and restore procedures on the target environment. Record findings and retest corrections. Validate the signed builds with physical phones and iPads, including rotation, split view, offline restart, keyboard navigation, login and reconnect. CI browser emulation and simulator launch cover only part of that matrix.
