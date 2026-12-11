# Production readiness

CodeKarke AI serves its built course library from Spring Boot. GitHub Pages can also serve the static learning experience. Live tutor development requires the Spring Boot API and an OpenAI key in the server environment. The tutor API accepts loopback requests only. For shared environments, run with `SPRING_PROFILES_ACTIVE=production` to disable tutor access even when a key is present. Public courses remain available. Do not proxy public requests to the tutor with a loopback Host header in a local development profile.

## Review checks

Pushes to the `review` branch run frontend builds, Java packaging and browser tests in GitHub Actions. Pages deployment remains scoped to `main`.

## Content release

1. Prepare a lesson with an objective or explanation, a verified example, an assignment and a quiz with feedback. Add a capstone with a reproducible check.
2. Have a subject reviewer run the example and review the expected result, prerequisites and accessibility.
3. Add the course to the catalog once approved. Use permanent IDs for courses, lessons and project milestones. The browser uses these IDs to match saved progress.
4. Run the automated catalog and browser checks before deploying. Roll back a release to the last known-good artifact if a published course or route breaks.

The current release mechanism is Git and CI. The catalog is maintained in source, and the application has no browser-based authoring or moderation console.

## Live launch gates

- Keep the course library public. Select an OpenID Connect identity provider and require sign-in for synced progress and the paid tutor API before opening it publicly. The current per-process limit protects one instance and does not enforce per-account or deployment-wide quotas.
- Implement an authenticated learner progress service, provision a managed database and test backup restoration. Progress currently lives in browser storage.
- Configure HTTPS ingress, request limits, provider spending alerts, and health-based rollouts. Use `/healthz` to confirm the Spring Boot listener and synthetic checks to verify real learner flows.
- Set traffic and latency targets and run a staging load test against the intended infrastructure. Measure frontend response latency separately from model latency. Confirm that tutor failures leave lessons and projects available.
- Define an on-call owner, alert routing, rollback procedure and data retention terms before enabling the production tutor. Do not record raw learner messages in operational logs.

## Local smoke-load check

With a complete Spring Boot build running locally, run `npm run test:smoke-load`. The check makes 500 requests with up to 25 in flight, spread across the homepage, health check and tutor availability endpoint. It checks response status and shape and prints per-endpoint p95 latency. It makes only GET requests and does not spend AI credits. Use `SMOKE_BASE_URL` to select another loopback port. This check establishes a local baseline. Run a separate test with the deployed ingress, authentication and real traffic profile for capacity planning.
