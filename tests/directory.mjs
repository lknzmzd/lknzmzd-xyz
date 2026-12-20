import { readFileSync, existsSync } from "node:fs";
import assert from "node:assert/strict";

const root = new URL("../",import.meta.url);
const read = file=>readFileSync(new URL(file,root),"utf8");
const modules=JSON.parse(read("systems.json"));
const routes=JSON.parse(read("routes.json"));
const signals=JSON.parse(read("updates.json"));
const icons=read("assets/icons.svg");
const home=read("index.html");

for(const field of ["id","command","name"]) {
  assert.equal(new Set(modules.map(m=>m[field])).size,modules.length,"Duplicate "+field);
}
for (const m of modules) {
  for (const key of ["name","id","layer","type","description","summary","status","input","process","output","url","icon","command"]) {
    assert(m[key]?.trim(),m.id+" missing "+key);
  }
  assert(icons.includes('id="'+m.icon+'"'),"Missing icon "+m.icon);
  if(m.url==="#") continue;
  assert.equal(routes[m.command],m.url,m.command+" alias mismatch");
  assert(home.includes('href="'+m.url+'"'),"Missing link for "+m.name);
  if(m.url.startsWith("./")) assert(existsSync(new URL(m.url,root)),m.url);
  else assert.equal(new URL(m.url).protocol,"https:");
}
for(const [layer,hash] of [["apps","#apps"],["extensions","#extensions"]]) {
  assert(modules.some(m=>m.layer===layer));
  assert(routes[layer].endsWith(hash));
}
for(const section of ["modules","feed","core"]) assert(home.includes('id="'+section+'"'));
assert(signals.length>0);
assert.equal(new Set(signals.map(s=>s.id)).size,signals.length);
console.log("Verified "+modules.length+" modules and "+signals.length+" archive entries.");
