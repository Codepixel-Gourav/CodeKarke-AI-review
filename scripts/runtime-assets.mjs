import { cpSync, mkdirSync } from 'node:fs'
const target = '.runtime-assets/java-runtime'
mkdirSync(target, { recursive: true })
const java = 'node_modules/@live-codes/java-wasm'
for (const file of ['dist/worker-java.js','dist/teavm','LICENSE','THIRD-PARTY-NOTICES.md']) {
  cpSync(java + '/' + file, target + '/' + file.replace('dist/', ''), { recursive: true })
}
cpSync('node_modules/@antonz/python-wasi/LICENSE', '.runtime-assets/python-LICENSE.txt')
cpSync('mobile', '.runtime-assets', { recursive: true })
