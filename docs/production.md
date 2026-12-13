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

Git and CI ship the bundled catalog. Course Studio publishes database editions on the Spring Boot server. Include course_editions when backing up the database.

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
