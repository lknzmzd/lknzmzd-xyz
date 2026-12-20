import { drawTerrain } from "./terrain.js?v=3.0.0";
import { showArchive } from "./archive.js?v=3.0.0";
import { initSignals } from "./signals.js?v=3.0.0";

const $ = (s, root=document) => root.querySelector(s);
const $$ = (s, root=document) => Array.from(root.querySelectorAll(s));
const html = (str="") => String(str).replaceAll("&","&amp;").replaceAll("<","&lt;")
  .replaceAll(">","&gt;").replaceAll('"',"&quot;").replaceAll("'","&#039;");
const icon = (id) => '<svg class="icon" aria-hidden="true"><use href="./assets/icons.svg#'+html(id)+'"/></svg>';
const layers = {
  all: ["All", "Layers"], apps: ["Applications","Boxes"], extensions: ["Extensions","Puzzle"],
  public: ["Public","Globe"], tooling: ["Tools","Wrench"], ai: ["AI","Cpu"],
  lab: ["Lab","FlaskConical"], backend: ["Backend","Database"]
};
const labels = {ACTIVE:"Active",LIVE:"Live",DEV:"In development",PROTOTYPE:"Prototype",
  "EMAIL READY":"Email ready", PROTECTED:"Protected", SOURCE:"GitHub"};
const grid=$("#moduleGrid"), search=$("#moduleSearch"), savedToggle=$("#saved");
const preferences = {
  get(key,fallback) {
    try {return JSON.parse(localStorage.getItem("lknzmzd.directory."+key)) ?? fallback;}
    catch {return fallback;}
  },
  set(key,value) {
    try {localStorage.setItem("lknzmzd.directory."+key, JSON.stringify(value));return true;}
    catch {return false;}
  }
};
let systems=[], updates=[], active="all", layout=preferences.get("layout","grid")==="list"?"list":"grid";
const bookmarks=preferences.get("saved",[]);
const saved=new Set(Array.isArray(bookmarks)?bookmarks:[]);
let toastTimer;
function notify(message) {
  const toast=$("#toast");
  toast.textContent=message;
  toast.classList.add("shown");
  clearTimeout(toastTimer);
  toastTimer=setTimeout(()=>toast.classList.remove("shown"),2200);
}
function available(url) {return typeof url==="string" && /^(https:\/\/|\.\/[a-z0-9-]+\.html)/i.test(url);}
function destination(url) {
  return 'href="'+html(url)+'"'+(url.startsWith("https://")?' target="_blank" rel="noopener noreferrer"':"");
}
function status(s) {
  return '<span class="state" data-status="'+html(s.status)+'">'+html(labels[s.status] || s.status)+'</span>';
}
function action(s) {
  if(!available(s.url)) return '<span class="pending">Route pending</span>';
  const label=s.url.startsWith("https://github.com/")?"View on GitHub":s.layer==="apps"?"Open app":s.layer==="tooling"?"Open tool":s.id==="PL-01"?"Enter Lab":s.id==="PL-02"?"View portfolio":"Open module";
  return '<a class="launch" '+destination(s.url)+' aria-label="'+label+' · '+html(s.name)+'">'+label+' '+icon(s.url.startsWith("https:")?"ArrowUpRight":"ArrowRight")+'</a>';
}
function moduleIcon(s) {
  return '<span class="tile" data-color="'+html(s.color)+'">'+icon(s.icon || "Box")+'</span>';
}
function saveButton(s) {
  const marked=saved.has(s.id);
  const title=(marked?"Remove from saved":"Save module");
  return '<button class="icon-button bookmark" title="'+title+'" aria-label="'+title+' · '+html(s.name)+'" aria-pressed="'+marked+'" data-save="'+html(s.id)+'">'+icon("Bookmark")+'</button>';
}
function card(s) {
  const key=html(s.id), title=html(s.name);
  return `<article class="module" data-layer="${html(s.layer)}">
    ${moduleIcon(s)}
    <div class="top-tools">${status(s)}${saveButton(s)}</div>
    <h3>${available(s.url)?'<a '+destination(s.url)+'>'+title+'</a>':title}</h3>
    <p>${html(s.summary || s.description)}</p>
    <div class="card-foot">${action(s)}
      <button class="details" data-details="${key}" aria-label="Details · ${title}" aria-haspopup="dialog">Details ${icon("ChevronRight")}</button>
    </div>
  </article>`;
}
function details(s) {
  $("#moduleDetails").innerHTML=`
    <div class="detail-title">${moduleIcon(s)}
      <div><small>${html(s.id)} / ${html(s.type)}</small><h2 id="detailTitle">${html(s.name)}</h2></div>
      <button class="icon-button" data-close aria-label="Close details">${icon("X")}</button>
    </div>
    <p class="description">${html(s.description)}</p>
    <dl>${["input","process","output"].map(key=>'<div><dt>'+key+'</dt><dd>'+html(s[key])+'</dd></div>').join("")}</dl>
    <div class="detail-foot">${status(s)}${action(s)}</div>`;
  $("#moduleDialog").showModal();
}
function updateSaved() {
  const count=systems.filter(s=>saved.has(s.id)).length;
  $("#savedCount").textContent=count || "";
  savedToggle.setAttribute("aria-pressed",active==="saved");
}
function render() {
  if (!grid) return;
  const query=search.value.toLowerCase().trim();
  const terms=query.split(/\s+/);
  const items=systems.filter(s=>{
    if(active==="saved" ? !saved.has(s.id) : active!=="all" && s.layer!==active) return false;
    const text=[s.name,s.id,s.type,s.description,s.summary,s.status,s.command,s.input,s.process,s.output,
                layers[s.layer]?.[0],s.url,labels[s.status]].join(" ").toLowerCase();
    return terms.every(t=>t==="ai" ? (s.layer==="ai"||/\bai\b/.test(text)) : text.includes(t));
  });
  $("#metricModules").textContent=items.length;
  $("#resultStatus").textContent=items.length+" modules shown";
  $("#clearSearch").hidden=!search.value;
  $(".search kbd").hidden=!!search.value;
  $$("#filters [data-filter]").forEach(b=>b.setAttribute("aria-pressed",b.dataset.filter===active));
  $("#filters").classList.toggle("secondary",!["all","apps","extensions","saved"].includes(active));
  updateSaved();
  grid.innerHTML=items.map(card).join("");
  if (!items.length) {
    const empty=active==="saved"&&!query;
    grid.innerHTML=`<div class="empty">${icon(empty?"Bookmark":"Search")}
      <h3>${empty?"No saved modules yet":"No matching modules"}</h3>
      <p>${empty?"Select the bookmark on a module to save it in this browser.":"Try a different search or category."}</p>
      <button type="button" class="primary" data-reset>Show all modules</button></div>`;
  }
}
function selectFilter(key,clear=false) {
  if(!grid) return;
  active=Object.hasOwn(layers,key)||key==="saved"?key:"all";
  if(clear) search.value="";
  render();
}
function filterURL(key) {
  const hash=key==="all"?"modules":key;
  if(location.hash!=="#"+hash) history.pushState(null,"","#"+hash);
  selectFilter(key);
  markNav(false);
}
function markNav(signals) {
  const nav=$$("#navigation a");
  nav[signals?0:1].removeAttribute("aria-current");
  nav[signals?1:0].setAttribute("aria-current","page");
}
function applyHash() {
  if(!grid) return;
  const key=location.hash.slice(1);
  if(key!=="feed") selectFilter(key,true);
  const signals=key==="feed";
  markNav(signals);
  if(key==="saved" || (Object.hasOwn(layers,key)&&key!=="all")) {
    $("#modules").scrollIntoView({block:"start"});
  } else if(signals) $("#feed").scrollIntoView();
}
function setLayout(value) {
  layout=value;
  grid.dataset.layout=layout;
  $$("[data-view]").forEach(b=>b.setAttribute("aria-pressed",b.dataset.view===layout));
}
function moreFilters(show) {
  $("#filters").classList.toggle("expanded",show);
  $("#moreFilters").setAttribute("aria-expanded",show);
  $("#moreFilters").setAttribute("aria-label",show?"Fewer categories":"More categories");
}
function initDirectory() {
  if(!grid) return;
  $("#filters").innerHTML=Object.entries(layers).map(([key,[name,glyph]])=>
    '<button data-filter="'+key+'" type="button">'+icon(glyph)+name+'</button>').join("");
  $("#filters").insertAdjacentHTML("beforeend",'<button type="button" id="moreFilters" aria-label="More categories" aria-expanded="false">'+icon("SlidersHorizontal")+icon("X")+'</button>');
  $("#moreFilters").onclick=()=>{
    const expand=!$("#filters").classList.contains("expanded");
    // Keep an active secondary category visible when the mobile filters close.
    moreFilters(expand);
  };
  setLayout(layout);
  if(location.hash==="#feed") render();
  applyHash();
  window.addEventListener("hashchange",applyHash);
  $('#navigation a[href="#modules"]').addEventListener("click",()=>selectFilter("all",true));
  savedToggle.addEventListener("click",()=>filterURL(active==="saved"?"all":"saved"));
  search.addEventListener("input",render);
  search.addEventListener("keydown",event=>{
    if(event.key==="Enter") {
      event.preventDefault();
      (grid.querySelector("h3 a") || grid.querySelector("button[data-details]") || grid.querySelector("[data-reset]"))?.focus();
    }
  });
  $("#clearSearch").onclick=()=>{search.value="";render();search.focus();};
  $("#modules").addEventListener("click",e=>{
    const button=e.target.closest("button");
    if(!button) return;
    const {save,filter,view,reset}=button.dataset;
    if(filter) { filterURL(filter); moreFilters(false); }
    if(view) {setLayout(view);preferences.set("layout",view);}
    if(reset!==undefined) {search.value="";filterURL("all");$("#filters button").focus();}
    if(save) {
      const item=systems.find(s=>s.id===save);
      if(!item) return;
      if(saved.has(save)) saved.delete(save);else saved.add(save);
      const stored=preferences.set("saved",Array.from(saved));
      notify(item.name+(saved.has(save)?" saved":" removed from saved")+(stored?"":" for this session"));
      if(active==="saved") {
        const pos=$$(".bookmark",grid).indexOf(button);
        render();
        const marks=$$(".bookmark",grid);
        (marks[pos]||marks.at(-1)||savedToggle).focus({preventScroll:true});
      } else {
        const holder=button.parentElement;
        button.outerHTML=saveButton(item);
        $(".bookmark",holder).focus({preventScroll:true});
        updateSaved();
      }
    }
  });
}
function renderStatus() {
  if(!$("#statusGrid")) return;
  $("#metricModules").textContent=systems.length;
  $("#metricApps").textContent=systems.filter(s=>s.layer==="apps").length;
  $("#metricExtensions").textContent=systems.filter(s=>s.layer==="extensions").length;
  $("#statusGrid").innerHTML=systems.map(s=>`<article class="status-item">
    ${moduleIcon(s)}<div><h3>${html(s.name)}</h3><p>${html(s.description)}</p></div>
    ${status(s)}<button class="icon-button" aria-label="Details · ${html(s.name)}" aria-haspopup="dialog" data-details="${html(s.id)}">${icon("ChevronRight")}</button>
    ${action(s)}</article>`).join("");
}
function initCommon() {
  const toggle=$("#menuToggle"), nav=$("#navigation");
  function expand(value) {
    toggle.setAttribute("aria-expanded",value);
    nav.classList.toggle("expanded",value);
  }
  toggle.onclick=()=>expand(!nav.classList.contains("expanded"));
  document.addEventListener("keydown",event=>{
    if(event.key==="Escape" && nav.classList.contains("expanded")) {expand(false);toggle.focus();}
  });
  document.addEventListener("click",event=>{
    const el=event.target;
    if(!toggle.contains(el)) expand(false);
    if(el.matches("dialog")||el.closest("[data-close]")) el.closest("dialog").close();
    const id=el.closest("[data-details]")?.dataset.details;
    if(id) details(systems.find(s=>s.id===id));
  });
  if(/Mac|iPhone|iPad/.test(navigator.platform)) $(".command-toggle kbd").textContent="⌘ K";
}
const shortcuts = [
  ["apps","Applications","./index.html#apps","applications"],
  ["extensions","Chrome extensions","./index.html#extensions","chrome"],
  ["saved","Saved modules","./index.html#saved","bookmarks"],
  ["modules","All modules","./index.html#modules","directory"],
  ["status","System status","./status.html",""],
  ["unsubscribe","Unsubscribe from Signals","./unsubscribe.html","remove"],
  ["privacy","Privacy","./privacy.html",""],
  ["home","Gateway home","./index.html","core"],
  ["latest","Latest signals","./index.html#feed","feed"]
];
const aliases={lab:"lknzmzd engineering",portfolio:"cv",tk:"tkservice tool",ai:"instagram",doctrine:"docs",signals:"update updates signal",subscribe:"subscription",admin:"control"};
function initCommands() {
  const dialog=$("#commandDialog"), input=$("#commandInput"), results=$("#commandOutput");
  let selected=0;
  function choices() {
    const entries=systems.map(s=>[s.command,s.name,s.url,aliases[s.command]||"",s]);
    const q=input.value.toLowerCase().trim().replace(/^(open|go)\s+/,"");
    const normalize=s=>s.toLowerCase().replace(/\s/g,"");
    const showLatest=["latest","feed"].includes(q) && updates.length>0;
    const showAll=["","help","open","modules"].includes(q) || showLatest;
    const actions=q==="modules" ? entries : showLatest
      ? updates.slice(0,5).map(s=>[s.id,s.title,"./updates.html",""]) : [...shortcuts,...entries];
    const matches=actions.map(entry=>{
      const [key,name,url,other,item]=entry;
      const exact=key===q || normalize(name)===normalize(q) || other.split(" ").includes(q);
      const inText=[key,name,other,item?.summary,item?.type].join(" ").toLowerCase().includes(q);
      return [entry,showAll?1:exact?0:inText?1:2];
    }).filter(([,rank])=>rank<2).sort((a,b)=>a[1]-b[1]);
    selected=0;
    results.innerHTML=matches.map(([[key,name,url,other,item]])=>{
      const tag=available(url)?"a":"button";
      const attr=tag==="a"?destination(url):'data-pending="'+html(item.id)+'"';
      return '<'+tag+' '+attr+' class="command-row">'+icon(item?.icon||"ArrowRight")+'<span>'+html(name)+'</span><code>'+(tag==="a"?html(key):"Details")+'</code></'+tag+'>';
    }).join("") || '<p class="no-command">No command found. Type “help” for all commands.</p>';
    results.scrollTop=0;
    highlight();
  }
  function highlight() {
    const rows=$$(".command-row",results);
    rows.forEach((row,i)=>row.classList.toggle("selected",i===selected));
    if(dialog.open) rows[selected]?.scrollIntoView({block:"nearest"});
  }
  function open() {
    if($("dialog[open]")) return;
    input.value="";
    choices();
    dialog.showModal();
    input.focus();
  }
  $("#openCommand").onclick=open;
  document.addEventListener("catalog-loaded",()=>{if(dialog.open) choices();});
  document.addEventListener("keydown",e=>{
    if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==="k") {e.preventDefault();open();}
    if(e.key!=="/"||e.ctrlKey||e.altKey||e.metaKey||$("dialog[open]")||e.target.matches("input,textarea,select,[contenteditable=true]")) return;
    e.preventDefault();
    if(search) {search.focus();search.scrollIntoView({block:"center"});}
    else open();
  });
  input.oninput=choices;
  input.onkeydown=e=>{
    const rows=$$(".command-row",results);
    if(!rows.length) return;
    if(e.key==="ArrowDown"||e.key==="ArrowUp") {
      e.preventDefault();
      selected=(selected+(e.key==="ArrowUp"?-1:1)+rows.length)%rows.length;
      highlight();
    }
    if(e.key==="Enter") {
      e.preventDefault();
      if(["help","modules","latest","feed"].includes(input.value.toLowerCase().trim()) && rows.length>1) rows[selected].focus();
      else rows[selected].click();
    }
  };
  results.addEventListener("click",e=>{
    const row=e.target.closest(".command-row");
    if(!row) return;
    dialog.close();
    if(row.dataset.pending) details(systems.find(s=>s.id===row.dataset.pending));
    if(grid && row.getAttribute("href")?.startsWith("./index.html#")) {
      e.preventDefault();
      const hash=row.hash;
      if(location.hash===hash) applyHash();
      else location.hash=hash;
      if(hash==="#modules") $("#modules").scrollIntoView();
    }
  });
}
async function load(path) {
  const r=await fetch("./"+path+"?v=3.0.0",{cache:"no-cache"});
  if(!r.ok) throw Error(path+" unavailable");
  const items=await r.json();
  if(!Array.isArray(items)||!items.length) throw Error(path+" empty");
  return items;
}
async function init() {
  initCommon();
  initSignals();
  initCommands();
  const intro=$("#boot");
  if(intro && new URLSearchParams(location.search).get("intro")==="1") {
    const cleanURL=new URL(location.href);
    cleanURL.searchParams.delete("intro");
    history.replaceState(null,"",cleanURL);
    import("./intro.js?v=3.0.0").then(({runIdentityMorph})=>{
      intro.classList.remove("is-hidden");
      return runIdentityMorph(intro);
    }).catch(()=>{intro.classList.add("is-hidden");document.body.classList.remove("boot-running");});
  }
  if("serviceWorker" in navigator && !["localhost","127.0.0.1"].includes(location.hostname)) {
    navigator.serviceWorker.register("./sw.js").catch(()=>{});
  }
  if($("#terrain")) requestAnimationFrame(()=>drawTerrain($("#terrain")));
  const catalog=load("systems.json").then(data=>{
    systems=data;
    initDirectory();
    renderStatus();
    document.dispatchEvent(new Event("catalog-loaded"));
  }).catch(()=>{
    if(search) {search.disabled=true;search.placeholder="Search unavailable. Browse the links below.";}
    const showcase=$("#statusGrid");
    if(showcase) showcase.innerHTML='<a href="./index.html">Directory unavailable. Return to the gateway.</a>';
    notify("Could not load the module index. Refresh to retry.");
  });
  if($("#homeSignals")||$("#updatesGrid")) {
    try {
      updates=await load("updates.json");
      showArchive(updates,html);
    } catch {
      const panel=$("#homeSignals")||$("#updatesGrid");
      panel.innerHTML='<p>Signals could not load. <a class="inline" href="./updates.html">Try the archive</a></p>';
    }
  }
  await catalog;
  if(grid && location.hash==="#feed") $("#feed").scrollIntoView();
}
init();
