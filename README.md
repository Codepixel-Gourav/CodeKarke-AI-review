# CodeKarke AI

Learn by Doing. Build with AI.

CodeKarke AI helps college students, freshers, and job seekers build coding skills and prepare for their first tech role. Start by predicting the output of a Java snippet, then try a debugging exercise or a short quiz.

## Start here

To run a tested build, sign in to GitHub and open [review branch builds](https://github.com/Codepixel-Gourav/CodeKarke-AI-review/actions/workflows/deploy.yml?query=branch%3Areview). Choose a successful run, download **CodeKarke-AI** under Artifacts and extract it. With Java 17 or 21 installed, double-click **Start-CodeKarke.cmd** on Windows or run `java -jar CodeKarke.jar` from the extracted directory. Open http://127.0.0.1:8080. Keep the terminal open and use Ctrl+C to stop. The package contains the React site and Spring Boot backend. The source code lives in the repository.

To edit the project, open the repository's [root pom.xml](pom.xml) in IntelliJ. Java sources are in [backend/src/main/java/com/codekarke/learning](backend/src/main/java/com/codekarke/learning), the entry point is [CodeKarkeApplication.java](backend/src/main/java/com/codekarke/learning/CodeKarkeApplication.java) and the React frontend is in [src](src).

## Courses

The bundled library contains 10 courses, 72 lessons, 100 quiz questions and 10 capstones. Each capstone includes an optional advanced challenge. Supported Java, Python, SQL and JavaScript lessons include a **Try in playground** link that loads the example without running it automatically.

- **Core Java** covers 18 chapters, from the first program through collections, Java 8, threading and JDBC.
- **SQL** covers selecting data, joins, aggregation and transactions with a local SQLite task database.
- **Spring Boot** walks through creating, validating and testing a Java task API.
- **AI-Assisted Development** covers prompting, reviewing suggestions, writing checks and delivering a small change.

The [course library](#course-library-and-publishing) also includes Git, Linux, Networking and HTTP, HTML/CSS and accessibility, JavaScript, and Python. It supports searching course and lesson titles and filtering by category and level.

My learning brings together lesson progress, quiz activity, project milestones and shortcuts to the next lesson and its AI Tutor. Every course includes examples, quizzes and a capstone project with a saved milestone checklist and verification steps. Completion, the last visited lesson and quiz scores are saved per course in the current browser. Run Java and Spring Boot examples locally with the tools described in the lessons. The AI course uses guided examples and does not need an API key.

## Frontend development with Vite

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

1. In IntelliJ IDEA, open the root `pom.xml` as a project and let Maven import the `codekarke-backend` module. If you opened the folder earlier, right-click the root POM and select **Add as Maven Project**.
2. Set the Project SDK to JDK 17 or 21. Choose the shared **CodeKarke Backend** run configuration or run `CodeKarkeApplication` from `backend/src/main/java/com/codekarke/learning`. The backend listens on `http://127.0.0.1:8080`.
3. In a terminal at the repository root, run `npm ci` and `npm run dev`. Open the URL printed by Vite. Vite forwards API requests to Spring Boot. Use the repository root as the Java working directory for a consistent database path and .env location.

Set `GROQ_API_KEY` in your server environment, or copy `.env.example` to `.env` in the working directory where you start Spring Boot. For Docker Compose, keep the ignored `.env` beside compose.yaml. Restart the backend after changing the key. Never use a VITE-prefixed variable for a provider secret.

Groq uses the Chat Completions endpoint with `GROQ_MODEL=openai/gpt-oss-20b` by default. If the Groq key is absent, `OPENAI_API_KEY` and optional `OPENAI_MODEL` enable the OpenAI Responses API. A configured Groq key takes precedence. A failed request is never forwarded to another provider. The tutor displays the provider before sending the selected topic and up to nine recent messages. It keeps conversation history in the current page. The lesson library and capstones work without an API key. When live tutoring is unavailable, guided practice uses the selected lesson’s worked example, quiz feedback and assignment.

## Build and run the full application

Use Node.js 24 LTS and JDK 17 or 21 with JAVA_HOME configured. The Maven Wrapper downloads the pinned Maven distribution on first use. From the repository root run these commands.

```sh
npm ci
npm run start:full
```

Use `npm run build:full` to build without starting or `npm start` to restart an existing build. The Maven build packages the built React frontend and the Java backend into `backend/target/codekarke-backend-0.1.0.jar`. Open `http://127.0.0.1:8080` for the full app. Configure `HOST` and `PORT` in the server environment as needed. `GET /healthz` is available for health checks. For hosting, terminate HTTPS at ingress, preserve the public Host header, and apply authenticated or cost-controlled access before exposing the live tutor publicly.

Run `npm run test:server` for the Java API tests. Run `npm run test:server:browser` after packaging to run the browser tests against the Java server. The tutor tests mock the AI response and require no API credentials. GitHub Pages serves the static learning features. For the live tutor use the Spring Boot deployment.

## Course library and publishing

Open **Browse all courses** on the homepage to search the published library. Maintain new lessons in a module under `src/courses/` and keep unpublished material outside the registered catalog. Register a course and its learning level and category in `src/courses/catalog.ts`, and define the capstone in `src/courses/projects.ts`. Keep existing course, lesson and milestone IDs stable so learner progress stays linked to the right content. Run `node scripts/lesson-ids.mjs` after changing bundled lesson IDs and commit the updated ranking manifest. Run `npm test` for publication integrity and browser checks before publishing. See [production readiness](docs/production.md) for the current launch gates.

## Student accounts

Run the Spring Boot application and open **My learning → New here? Create account**. Choose a username (3–32 letters, digits or underscores) and a password of 12–128 characters. Edit your display name and learning goal in My learning. Signing in loads the latest saved lessons, scores and project milestones. Guest progress stays in the current browser. GitHub Pages supports guest study only.

The server creates a file database under `./data/codekarke` relative to its working directory. Keep this directory on a persistent disk. No external account or database setup is needed. For PostgreSQL, supply `DB_URL` (a JDBC URL), `DB_USER` and `DB_PASSWORD` to Spring Boot. Startup creates missing tables. Changing the connection does not migrate existing records.

Use HTTPS and secure session cookies for a hosted server. Sessions expire on server restart. Wait for saves before closing the tab. A stale edit will show a warning instead of overwriting another device's newer record. If a save is interrupted, keep this tab open and choose **Retry save** after reconnecting. Unsaved edits are lost on reload. Generate a single-use recovery code in My learning while signed in. Store it privately. Forgot password requires this code. Resetting invalidates existing sessions. Run `npm run test:server:browser` after packaging to test two browser sessions against an isolated in-memory database.

## Practice, recognition and administration

Open **Code playground** from Practice or My learning to run Java (javac and TeaVM), Python 3.12 (WASI), JavaScript or SQLite in a fresh browser worker. Java needs a modern WasmGC browser and a Main class. Use a local development environment for Spring Boot, full JVM libraries and external Python packages. After completing every lesson and project milestone, open the certificate in My learning to print it or save a PDF. Certificates are self-reported.

Signed-in students can opt into the leaderboard. See [administrator setup](docs/production.md#administrator-setup) for study notes, student access and hosted tutor limits.

## Course Studio

Open **Course activity** in Studio to see the latest 50 successful changes across all courses. The admin-only history starts after this update. Draft, publish, unpublish and removal operations write actor ID, course ID, time and revision references in the same database transaction as the edit. Records survive course removal. The log stores no lesson text and cannot restore an old edition. Older entries remain in the database.

On the Spring Boot app, administrators can open **My learning → Admin panel → Open course studio**. Choose a bundled course or create a course with a stable lowercase ID, for example `data-practice`. Add or reorder lessons, write examples, set correct answers and feedback, and define a project with milestones. Save incomplete work as a draft. Publishing requires complete lessons, distinct answer choices and project checks.

Select a saved edition and open **Previous published versions**. Replacing or unpublishing a live Studio course archives its outgoing content in the same transaction. Each course retains up to 20 such snapshots starting with this update. Opening a copy only changes the editor. Review the lessons and project, then choose **Save draft** or **Publish course**. A stale revision still blocks saving. Deleting the edition also deletes its snapshots. The activity log remains.

A later draft stays separate from the published edition. Other learners see published changes on reload. Unpublishing a custom course hides it while keeping its draft. Deleting an edition removes its draft and published version. For a bundled course both actions restore the bundled version for learners. The extended Java exercises remain in source while the editor updates the shared lesson fields. Avoid reusing IDs for unrelated content because learning progress follows IDs. GitHub Pages serves the bundled catalog only.

## Practice and careers

Open **My learning → Daily challenge · Discussion · Career tools**. On the Java server, sign in to play one Java output puzzle per UTC day. Correct answers earn a point in the Monday–Sunday contest. The top ten includes only students who opt into the leaderboard. The board shows the latest 50 posts. Authors and the configured administrator can remove posts. Administrators also see participation, accuracy counts, tutor use, certificates and discussion totals.

Try a three-question mock interview or paste up to 1,200 characters from a resume. Keyword hints run locally. **Send for AI feedback** sends the current excerpt or answer to the configured tutor provider subject to the usual access limits. Remove contact details and confidential information first.

For a completed original course, choose **View certificate → Create public link** after progress finishes saving. The server checks the stored lesson IDs and project milestones. The link shows the saved display name, course and issue date to anyone with the URL. Revoke it from the same dialog. Progress is self-reported. This is not a proctored qualification.

See [identity providers and PostgreSQL backups](docs/production.md#optional-identity-providers) for setup and acceptance checks.

## Learning coach and instructor tools

Open **My learning → Learning coach**. The roadmap groups lessons into estimated 15-minute steps and places missed quiz topics first. AI plans, quizzes and code reviews are optional and use the configured tutor. Review generated answers for mistakes. The language toggle changes key coach controls and AI requests between Hindi and English. Existing lessons retain their original language.

The Learning coach includes 106 JavaScript exercises across six groups, including related variants. Search or filter by category and unsolved status. First solves earn 25 XP and correct daily predictions earn 10 XP. The activity chart covers seven UTC dates.

The Java-only default runs solutions in a browser worker and verifies submitted outputs on the server. For hidden cases, install Node 24 and set JUDGE_NODE to the absolute path of the trusted Node executable, then run Spring Boot from the project root after npm ci or from the extracted application ZIP. Example on Linux or macOS, `JUDGE_NODE="$(command -v node)" npm start`. The server mode disables browser-output submissions and runs each submission in a separate Node process with a cleared environment and filesystem permissions restricted to runner dependencies. Student JavaScript runs in a fresh QuickJS WebAssembly context per case with no host callbacks, a memory cap and a deadline. Two concurrent processes are allowed per application instance. Server grading is for practice. For public contests use dedicated isolated compute with OS-level quotas and an independent security review. Existing XP includes earlier browser practice.

In **My learning → Admin panel**, assign trusted instructors and manage 14-day trials. The trial includes today and the next 13 UTC dates. Setting it again resets the end date. No card or recurring payment is involved. In **Classes, jobs and internships**, instructors publish HTTPS video links, scheduled meeting links and external application pages. They can edit their own listings and see bookmark counts. Students can search, filter and save listings. The server hides premium links from ineligible learners. Restrict access independently at the video or meeting provider, since learners can copy links. Keep descriptions free of private links and credentials.

For home-screen use on a phone, serve the app over HTTPS, then use **Add to Home Screen** in Android Chrome or iOS Safari. The manifest opens My learning in standalone mode. This requires a connection. Native store packages are not included.

The coach ranks four career paths by relevant lesson coverage. Open each path for a project and course links. Optional AI suggestions send your saved profile goal and completion counts to the tutor. For daily study reminders, choose a local time and import the downloaded .ics file once. It schedules 30 daily half-hour sessions with a five-minute alert. Adjust or delete the events in your calendar. Notifications depend on calendar settings.

For in-app lecture playback, instructors can use a direct HTTPS .mp4 or .webm file URL. Playback loads from the external host after the learner chooses the player. Meeting links and provider watch pages open externally.

### Multi-language practice and insights

Signed-in learners can open **Custom tests** below the solution editor on the Spring Boot app. Enter one JSON array per line, up to five arrays of at most 40 integers each (−10 through 10). Try `[]`, `[0,0]` and `[-2,3,3]`. The server computes reference answers for these inputs and the browser runs the solution locally. Compare expected and received values before submitting. Custom runs leave attempts, XP, streaks and hidden grading sessions unchanged.

In **My learning → Learning coach → Coding judge**, pick JavaScript, Java, Python or SQL for any of the 106 exercises. Drafts are separate for each language and task until you leave the page. Java uses a static method in Main and the TeaVM library subset. Python uses a WASI runtime. SQL receives a fresh SQLite table named numbers with zero-based idx and integer value columns for each case. Return one integer, including zero for empty input.

Java, Python and SQL run in browser workers. Only the outputs go to Spring Boot for comparison. With JUDGE_NODE configured, browser practice contributes to personal insights while XP requires a server-verified JavaScript solution. With browser-only grading, a first solve in any language earns XP once per exercise. Practice insights show per-language acceptance rates and a review queue for the most recent misses. Counts start when tracking is installed. Graded results persist per account, without storing solution text. The optional AI review button shares the selected draft with the tutor provider.

### Navigation language and class questions

Choose हिन्दी or English on the homepage, library, dashboard, coach, practice or classes page. The browser remembers this setting and shares it with other tabs on the same origin. The switch translates primary navigation and selected learning controls. Course content, instructor material and some screens retain their original language.

Under **My learning → Classes, jobs and internships**, open **Class Q&A** on a live class. Questions and usernames are visible to signed-in learners with access to that listing. The class owner with instructor permission or an administrator can publish and update answers. Moderators and the question author can delete a thread. An open panel refreshes the latest 100 questions every 12 seconds while the tab is visible. The discussion remains available before and after the event. Removing the listing deletes its questions. Premium class access is checked on each request. External meeting links remain available. An optional Jitsi embed supports in-app calls.

All 72 bundled lessons across ten courses also include Hindi explanations, assignments, quiz questions, capstone instructions and advanced challenges. Switch language in the course header. Code, lesson progress and scores are shared across languages. Published Course Studio editions retain their author's text.

For optional Razorpay sandbox setup, see [test checkout](docs/production.md#optional-razorpay-test-checkout). This verifies simulated payments only and never grants real premium access.

### Recent submissions and permissions

The judge retains the last 20 graded submissions per account, exercise and language. Source storage is opt-in. Clearing history removes those entries and saved code without changing aggregate scores. Browser times are self-reported and server times include process startup. Compare accepted runs from the same environment only.

In the admin panel, grant or revoke read-only analytics independently of instructor status. Analysts see aggregate bookmark and question counts across listings. Instructors see their own listings unless granted wider reporting. Analytics confers no publishing, premium or classroom privileges.

### Mobile development

With Node 24 run `npm ci`, `npm ci --prefix native` and `npm run mobile:sync`. Open native/android in Android Studio (SDK 36, JDK 21) or native/ios/App/App.xcodeproj in Xcode. The Capacitor builds bundle the static catalog and local learning progress. Account features require the Spring Boot web app. The default bundle ID is app.codekarke.learning. Debug APKs and simulator builds are for testing. Distribution requires signing and device validation.

### Desktop and tablet access

Visit the Spring Boot site in a modern browser on Windows, macOS, Linux, ChromeOS, iPadOS, iOS or Android. Open **My learning → Install on this device** for platform instructions. Wait for offline readiness before disconnecting. The public lessons and quizzes can reopen offline. Account data stays on the online service and guest progress stays local. Desktop archives include a Windows launcher and shell launchers for macOS and Linux. See [production instructions](docs/production.md) for HTTPS, migration and signing.
