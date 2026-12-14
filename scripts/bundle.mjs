import { copyFileSync, cpSync, mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const output = 'target/CodeKarke-AI'
mkdirSync(output, { recursive: true })
mkdirSync(join(output,'scripts'),{recursive:true})
copyFileSync('scripts/judge.mjs',join(output,'scripts/judge.mjs'))
for (const name of ['quickjs-emscripten','quickjs-emscripten-core','@jitl']) {
  cpSync(join('node_modules',name),join(output,'node_modules',name),{recursive:true})
}
copyFileSync('backend/target/codekarke-backend-0.1.0.jar', join(output, 'CodeKarke.jar'))
copyFileSync('.env.example', join(output, 'env.example.txt'))
writeFileSync(join(output, 'Start-CodeKarke.cmd'), [
  '@echo off', 'cd /d "%~dp0"', 'echo Open http://127.0.0.1:8080 when Spring Boot has started.',
  'java -jar CodeKarke.jar', 'if errorlevel 1 pause', '',
].join('\r\n'))
for (const name of ['Start-CodeKarke.command','Start-CodeKarke.sh']) {
  writeFileSync(join(output,name), '#!/bin/sh\ncd "$(dirname "$0")" || exit 1\necho "Open http://127.0.0.1:8080 after startup"\nexec java -jar CodeKarke.jar\n',{mode:0o755})
}
writeFileSync(join(output, 'README.txt'), `CodeKarke AI | Local app

Install Java 17 or 21, then extract this entire archive to a writable folder.
Windows users can double-click Start-CodeKarke.cmd.
On macOS or Linux run sh Start-CodeKarke.sh from this folder.
On any desktop with Java, run java -jar CodeKarke.jar in this folder.
After startup visit http://127.0.0.1:8080 and open My learning to sign up.
Press Ctrl+C in the terminal to stop the app.

Keep the data folder when upgrading. It contains accounts and learning progress.
The local app works without AI credentials. For live tutoring, copy env.example.txt
to .env beside CodeKarke.jar, set GROQ_API_KEY privately, and restart.
For hidden tests, install Node 24 and set JUDGE_NODE to the absolute node executable path
in the environment before launching Java from the extracted folder. Leave it unset for browser practice.
Keep this folder private. Never share your .env or data folder.
`)
