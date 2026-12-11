# CodeKarke AI

Learn by Doing. Build with AI.

CodeKarke AI helps college students, freshers, and job seekers build coding skills and prepare for their first tech role. Start by predicting the output of a Java snippet, then try a debugging exercise or a short quiz.

## Courses

- **Core Java** covers 18 chapters, from the first program through collections, Java 8, threading and JDBC.
- **SQL** covers selecting data, joins, aggregation and transactions with a local SQLite task database.
- **Spring Boot** walks through creating, validating and testing a Java task API.
- **AI-Assisted Development** covers prompting, reviewing suggestions, writing checks and delivering a small change.

Every course includes examples, quizzes and a capstone project with a saved milestone checklist and verification steps. Completion, the last visited lesson and quiz scores are saved per course in the current browser. Run Java and Spring Boot examples locally with the tools described in the lessons. The AI course uses guided examples and does not need an API key.

## Run locally

Use Node.js 24 LTS with the npm version that comes with it. Check your version with `node --version`.

1. Run `npm ci` to install the locked dependencies.
2. Run `npm run dev` and open the local URL printed in the terminal.

Run `npm run typecheck` to check TypeScript or `npm run build` to check TypeScript and create the production site in `dist/`.

## Run browser tests

Run `npx playwright install chromium` once, then run `npm test`. Playwright starts and stops a local Vite server automatically.

## Deploy to GitHub Pages

1. In the GitHub repository, open **Settings → Pages** and choose **GitHub Actions** as the source under **Build and deployment**.
2. Once the workflow is on `main`, pull requests targeting `main` run the browser tests and production build. A push to `main` runs the same checks and publishes `dist/` only if they pass.
3. Find the published URL in the deployment job. The expected project URL is [naman-coder.github.io/CodeKarke-AI/](https://naman-coder.github.io/CodeKarke-AI/).

To verify the deployment path locally, run `npm run build` followed by `npm run test:pages`. For a manual preview, run `npm run preview` and open the printed URL under `/CodeKarke-AI/`. Regular development with `npm run dev` still uses `/`.

## Run on a production host

With Node.js 24 LTS, install dependencies using `npm ci`, build using `npm run build:server`, and start using `npm start`. This build serves the app at the root of the configured host. Set `HOST` and `PORT` to configure the listener. The defaults are `0.0.0.0` and `3000`. The server exposes `GET /healthz` for load balancer and container checks. Terminate HTTPS at your ingress or reverse proxy.

Run `npm run test:server` after building to check the production listener, asset headers and cache behavior. Run `npm run test:server:browser` to run the full browser suite against the standalone server. GitHub Pages deployments continue to use the standard build.

## Enable the live AI Tutor

Set `OPENAI_API_KEY` as a server environment secret, then run `npm run build:server` and `npm start`. `OPENAI_MODEL` optionally overrides `gpt-4.1-mini`. Never put the key in a `VITE_*` variable. The tutor uses the OpenAI Responses API on submit with the selected topic and up to nine recent messages. Requests set `store: false`, and the application keeps conversation history in the current page only. A reverse proxy should preserve the public `Host` header. For an unrestricted public launch, enforce an authenticated or cost-controlled access policy at ingress. The service also applies per-process request and concurrency limits.

The static GitHub Pages build continues to support courses, practice and projects. Run the standalone server for live tutoring. Server and browser tests mock the provider, so their checks do not require an API key or spend API credit.
