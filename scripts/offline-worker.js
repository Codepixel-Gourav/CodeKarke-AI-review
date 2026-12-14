// Generated with an explicit public-file allowlist. Account and API traffic bypasses this worker.
const scope=self.registration.scope
const prefix='codekarke-shell:'+scope+':'
const key=prefix+version
const urls=new Set(files.map(file=>new URL(file,scope).href))
self.addEventListener('install',event=>{
  event.waitUntil(caches.open(key).then(cache=>cache.addAll([...urls].map(url=>new Request(url,{cache:'reload',credentials:'omit'})))))
})
self.addEventListener('activate',event=>{
  event.waitUntil((async()=>{
    for(const old of await caches.keys()) if(old.startsWith(prefix)&&old!==key) await caches.delete(old)
    await self.clients.claim()
  })())
})
self.addEventListener('fetch',event=>{
  const request=event.request
  if(request.method!=='GET') return
  const url=new URL(request.url)
  url.hash=''
  const home=request.mode==='navigate' && (url.href===scope || url.href===scope+'index.html')
  if(!home && !urls.has(url.href)) return
  event.respondWith((async()=>{
    const cache=await caches.open(key)
    if(home) {
      try {return await fetch(request)}
      catch {return await cache.match(scope+'index.html') || Response.error()}
    }
    return await cache.match(url.href) || fetch(request)
  })())
})
