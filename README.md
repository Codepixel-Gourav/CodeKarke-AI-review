# CodeKarke AI

Learn by Doing. Build with AI.

CodeKarke AI helps college students, freshers, and job seekers build coding skills and prepare for their first tech role. Start by predicting the output of a Java snippet, then try a debugging exercise or a short quiz.

## Courses

- **Core Java** covers 18 chapters, from the first program through collections, Java 8, threading and JDBC.
- **SQL** covers selecting data, joins, aggregation and transactions with a local SQLite task database.
- **Spring Boot** walks through creating, validating and testing a Java task API.
- **AI-Assisted Development** covers prompting, reviewing suggestions, writing checks and delivering a small change.

The [course library](#course-library-and-publishing) also includes Git, Linux, Networking and HTTP, HTML/CSS and accessibility, JavaScript, and Python. It supports searching course and lesson titles and filtering by category and level.

My learning brings together lesson progress, quiz activity, project milestones and shortcuts to the next lesson and its AI Tutor. Every course includes examples, quizzes and a capstone project with a saved milestone checklist and verification steps. Completion, the last visited lesson and quiz scores are saved per course in the current browser. Run Java and Spring Boot examples locally with the tools described in the lessons. The AI course uses guided examples and does not need an API key.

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

## Run the Java backend in IntelliJ IDEA

The backend is a Spring Boot 4 Maven project. Use JDK 17 or newer.

1. In IntelliJ IDEA, open `backend/pom.xml` as a project and let Maven import it.
2. Set the Project SDK to JDK 17 or newer and run `CodeKarkeApplication` from `backend/src/main/java/com/codekarke/learning`. The backend listens on `http://127.0.0.1:8080`.
3. In a terminal at the repository root, run `npm ci` and `npm run dev`. Open the URL printed by Vite. Vite forwards tutor API requests to Spring Boot.

Set `OPENAI_API_KEY` in the IntelliJ run configuration or as a server environment secret to enable real AI responses. Optionally set `OPENAI_MODEL` to choose a different model. The application sends the selected topic and up to nine recent tutor messages to the OpenAI Responses API on submit with `store: false`. It keeps conversation history in the current page. The lesson library and capstones work without an API key.

## Build and run the full application

Use Node.js 24 LTS, Maven 3.9 and JDK 17 or newer. From the repository root:

```sh
npm ci
npm run build:server
npm run package:server
npm start
```

The Maven build packages the built React frontend and the Java backend into `backend/target/codekarke-backend-0.1.0.jar`. Open `http://127.0.0.1:8080` for the full app. Configure `HOST` and `PORT` in the server environment as needed. `GET /healthz` is available for health checks. For hosting, terminate HTTPS at ingress, preserve the public Host header, and apply authenticated or cost-controlled access before exposing the live tutor publicly.

Run `npm run test:server` for the Java API tests. Run `npm run test:server:browser` after packaging to run the browser tests against the Java server. The tutor tests mock the AI response and require no API credentials. GitHub Pages serves the static learning features. For the live tutor use the Spring Boot deployment.

## Course library and publishing

Open **Browse all courses** on the homepage to search the published library. Maintain new lessons in a module under `src/courses/` and keep unpublished material outside the registered catalog. Register a course and its learning level and category in `src/courses/catalog.ts`, and define the capstone in `src/courses/projects.ts`. Keep existing course, lesson and milestone IDs stable so learner progress stays linked to the right content. Run `npm test` for publication integrity and browser checks before publishing. See [production readiness](docs/production.md) for the current launch gates.

## Student accounts and PostgreSQL sync

Guest study works without configuration. To enable accounts in **My learning** use a Supabase project.

1. Apply `supabase/migrations/202612130001_progress.sql` in the project's SQL editor before enabling sign-in. The migration requires Supabase Auth and enforces per-student row access.
2. Enable email authentication and email confirmation. Set a minimum password length of 12 in Auth settings. Add your app's exact origins and paths (including the Pages subdirectory if used) to the redirect allowlist. Test confirmation and recovery in the same browser that initiated them.
3. Copy `.env.example` to `.env.local`. Supply the project URL and **publishable** key. Never put a service role key, database password or OAuth secret in Vite variables. Restart Vite or rebuild before packaging the server. For hosted builds supply the same variables at build time.
4. Optionally configure Google in Supabase Auth, then set `VITE_GOOGLE_LOGIN=true`. Configure production SMTP and test delivery before inviting learners.
5. Open My learning to create an account. Guest data stays on this browser. Signed-in progress loads on sign-in or reload and saves lesson completion, latest topic, scores and project milestones by course. Let saves finish before closing. Concurrent edits to the same record trigger a warning. Reload to see the saved version. Offline changes are not queued across reloads.

Run `npx playwright test -c playwright.account.config.ts` with Chromium installed to test the account flow against simulated responses. Verify actual email, Google login and a second device separately in staging. Student login does not grant access to the paid tutor.
