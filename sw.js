// The gateway only caches its own public static files. Never handle API requests.
const CACHE = "lknzmzd-v3.0.0-static";
self.addEventListener("install",event=>event.waitUntil(self.skipWaiting()));
self.addEventListener("activate",event=>event.waitUntil((async()=>{
  for(const name of await caches.keys()) {
    if(name.startsWith("lknzmzd-") && name!==CACHE) await caches.delete(name);
  }
  await self.clients.claim();
})()));

async function serve(request,fresh) {
  const cache=await caches.open(CACHE);
  const old=await cache.match(request);
  if(old && !fresh) return old;
  try {
    const response=await fetch(request,{cache:"no-cache"});
    if(response.ok && !response.redirected) {
      try { await cache.put(request,response.clone()); } catch { /* Storage is optional. */ }
    }
    return response;
  } catch (error) {
    if(old) return old;
    throw error;
  }
}
self.addEventListener("fetch",event=>{
  const request=event.request, url=new URL(request.url);
  if(request.method!=="GET" || url.origin!==location.origin) return;
  const isDocument=request.mode==="navigate" && ["/","/index.html","/status.html","/division.html","/updates.html","/privacy.html"].includes(url.pathname) && !url.search;
  const isRegistry=["/updates.json","/systems.json","/routes.json"].includes(url.pathname);
  const isAsset=/^\/(assets\/|icons\/|[\w-]+\.(js|css)$|manifest\.webmanifest$)/.test(url.pathname);
  if(isDocument || isRegistry || isAsset) event.respondWith(serve(request,isDocument||isRegistry||isAsset&&!url.search));
});
