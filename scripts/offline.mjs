import {createHash} from 'node:crypto'
import {readFileSync, readdirSync, writeFileSync} from 'node:fs'
import {join} from 'node:path'

const out=process.argv[2]
const files=['index.html','manifest.webmanifest','icon-192.png','icon-512.png',
  ...readdirSync(join(out,'assets')).filter(name=>/\.(js|css|svg|woff2)$/.test(name)).map(name=>'assets/'+name)]
const hash=createHash('sha256')
const worker=readFileSync('scripts/offline-worker.js','utf8')
hash.update(worker)
for(const file of files) hash.update(file).update(readFileSync(join(out,file)))
writeFileSync(join(out,'sw.js'),'const files='+JSON.stringify(files)+'\nconst version="'+hash.digest('hex')+'"\n'+worker)
