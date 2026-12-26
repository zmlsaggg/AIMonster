(() => {
  "use strict";
  const ROUTER_BASE = "http://127.0.0.1:4000/v1";
  const STORAGE = "free-monster-web-v2";
  const SYNC_STORAGE="free-monster-sync-v1", ROUTER_WANTED="1.13.0";
  const SIGN_IN_STORAGE="free-monster-sign-in";
  const KEY_STORAGE = "free-monster-api-keys-v2";
  const OLD_STORAGE = "free-monster-web-v1", OLD_KEY_STORAGE = "free-monster-api-key-v1";
  const LEGACY_CHAT_STORAGE = "free-monster-chat-v1";
  const CHATS_STORAGE = "free-monster-chats-v2";
  const CHAT_DELETED_STORAGE = "free-monster-chats-deleted-v1";
  const CHAT_SYNC_STORAGE = "aimonster-chat-sync-enabled-v1";
  const CHAT_VIEW_STORAGE = "aimonster-chats-view-v1", RECENT_LIMIT = 15;
  const SIDEBAR_STORAGE = "free-monster-sidebar-v1";
  const MAX_FILE_BYTES = 200*1024;
  const ACTIVITY_STORAGE = "free-monster-activity-v1";
  const ACTIVITY_LIMIT = 5000;
  let chatPipWindow=null, chatRenderPending=false, chatListsDirty=false;
  // The chat page moves into another document while the floating window is open.
  const $ = (id) => document.getElementById(id) || chatPipWindow?.document.getElementById(id) || null;
  // Where answers come from: "multi" (providers called from this browser), "router" (local server) or "custom" (one API).
  const blankConfig=()=>({preset:"multi",routerBase:ROUTER_BASE,customBase:"",models:{multi:"auto",router:"auto",custom:""},rememberKey:false});
  const state = {
    page:"playground", section:"local",view:"mine", chats:[], deletedChats:{}, chat:null, files:[], abort:null, activeRuns:new Map(), models:[], activity:[], customChains:[], providerCatalog:[], providerCatalogLoaded:false, connected:false, loading:false,
    config:blankConfig(), keys:{router:"",custom:""}, routerProviders:null,
    chatView:{sort:"date"}, recentsCollapsed:false, recentsExpanded:false, chatsTab:"all", selecting:false, selected:[]
  };
  const providers=window.MonsterProviders.createProviders({local:storageOf("localStorage"),session:storageOf("sessionStorage")});
  let browserList,catalogReady;
  let resumeFrame=0;
  const el = {
    remember:$("rememberKey"), customModel:$("customModel"), model:$("chatModel"), prompt:$("promptInput"),
    stream:$("chatStream"), result:$("connectionResult"), toast:$("toast"),
    base:{router:$("routerBase"),custom:$("apiBase")}, key:{router:$("routerKey"),custom:$("apiKey")}
  };
  let toastTimer;
  let activityStatusFilter = 'all', activityDurationFilter = 'all', activityTopModelOnly = false, activityTopModel = '';

  function storageOf(name){try{return window[name];}catch{return null;}}
  const source=()=>state.config.preset;
  const currentModel=()=>state.config.models[source()]||"";
  function secureBase(from=source()){
    const base=state.config[from+"Base"];
    if(!base) throw new Error("Add an API base URL in Settings.");
    let u; try{u=new URL(base);}catch{throw new Error("Enter a valid absolute API URL.");}
    const local=["localhost","127.0.0.1","[::1]"];
    if(u.protocol!=="https:" && !(u.protocol==="http:" && local.includes(u.hostname))) throw new Error("Use HTTPS for remote APIs; HTTP is allowed only for localhost.");
    if(u.username||u.password||u.search||u.hash) throw new Error("Do not put credentials, query parameters or fragments in the API URL.");
    return base;
  }
  function headers(json,from=source()){
    const h={};
    if(json) h["Content-Type"]="application/json";
    if(state.keys[from]) h.Authorization="Bearer "+state.keys[from];
    return h;
  }
  /** One chat request to the chosen source. served: the model that answered. */
  function qualifyServedModel(route, actual, providerKnown){
    const resolved=String(actual||"").trim();
    if(!resolved)return route;
    if(!providerKnown)return resolved;
    const current=String(route||""),slash=current.indexOf("/"),provider=slash>0?current.slice(0,slash):"";
    return provider&&!resolved.startsWith(provider+"/")?provider+"/"+resolved:resolved;
  }
  async function requestChat(body,signal,options={}){
    if(source()==="multi"){await catalogReady;const result=await providers.request(body,signal,options);return {...result,providerKnown:true};}
    const response=await fetch(secureBase()+"/chat/completions",{method:"POST",headers:headers(true),signal,body:JSON.stringify(body)});
    if(!response.ok)throw new Error(await responseError(response));
    const provider=response.headers.get("x-aimonster-provider"), actualModel=response.headers.get("x-aimonster-model");
    return {response,served:provider&&actualModel?provider+"/"+actualModel:body.model,providerKnown:Boolean(provider&&actualModel)};
  }
  async function routerAdmin(path,method="GET",body){
    const response=await fetch(secureBase("router").replace(/\/v1\/?$/,"")+"/admin/api/"+path,{method,headers:headers(Boolean(body),"router"),...(body?{body:JSON.stringify(body)}:{})});
    if(!response.ok)throw Object.assign(new Error(await responseError(response)),{status:response.status});
    return response.json();
  }
  function safeStore(storage,key,value){try{storage.setItem(key,value);return true;}catch{return false;}}
  const readJson=(storage,key)=>{try{return JSON.parse(storage.getItem(key)||"null");}catch{return null;}};
  const activityIdentity=(item)=>String(item?.id||[item?.at,item?.model,item?.duration,item?.ok].join("|"));
  function persistActivity(){
    const full=state.activity.slice(0,ACTIVITY_LIMIT);
    for(const limit of [ACTIVITY_LIMIT,1000,500,100]){
      const candidate=full.slice(0,limit);
      if(safeStore(localStorage,ACTIVITY_STORAGE,JSON.stringify(candidate))){
        state.activity=candidate;try{sessionStorage.removeItem(ACTIVITY_STORAGE);}catch{}return true;
      }
    }
    return false;
  }
  function restoreActivity(){
    const local=readJson(localStorage,ACTIVITY_STORAGE),session=readJson(sessionStorage,ACTIVITY_STORAGE),merged=new Map();
    for(const item of [...(Array.isArray(local)?local:[]),...(Array.isArray(session)?session:[])]){
      if(!item||typeof item!=="object")continue;const key=activityIdentity(item);if(!merged.has(key))merged.set(key,item);
    }
    state.activity=[...merged.values()].sort((a,b)=>(Date.parse(b.at)||0)-(Date.parse(a.at)||0)).slice(0,ACTIVITY_LIMIT);
    persistActivity();
  }
  function loadSettings(){
    const saved=readJson(localStorage,STORAGE),old=saved?null:readJson(localStorage,OLD_STORAGE);
    if(saved&&typeof saved==="object")state.config={...state.config,...saved,models:{...state.config.models,...saved.models}};
    if(!["multi","router","custom"].includes(source()))state.config.preset="multi";
    if(old&&typeof old==="object")adoptOldConnection(old);
    else state.keys={...state.keys,...readJson(localStorage,KEY_STORAGE),...readJson(sessionStorage,KEY_STORAGE)};
    providers.setRemember(state.config.rememberKey);
    restoreActivity();
    providers.setUsageHistory?.(state.activity);
    loadChats();
    showSettings();saveSettings();renderChat();renderActivity();
  }
  // Until 24 December 2026 the site kept a single connection. A provider of the catalog becomes a switch (finishAdoption).
  function adoptOldConnection(old){
    let key="";try{key=(old.rememberKey&&localStorage.getItem(OLD_KEY_STORAGE))||sessionStorage.getItem(OLD_KEY_STORAGE)||"";}catch{}
    const from=old.preset==="router"?"router":"custom";
    state.config={...state.config,preset:from,rememberKey:Boolean(old.rememberKey),[from+"Base"]:String(old.base||""),models:{...state.config.models,[from]:String(old.model||(from==="router"?"auto":""))}};
    if(from==="custom")state.config.adopt=true;
    state.keys[from]=key;
    try{localStorage.removeItem(OLD_STORAGE);localStorage.removeItem(OLD_KEY_STORAGE);sessionStorage.removeItem(OLD_KEY_STORAGE);}catch{}
  }
  function finishAdoption(){
    if(!state.config.adopt)return;
    delete state.config.adopt;
    const base=state.config.customBase,p=providers.all.find(x=>x.openai_base_url.replace(/\/+$/,"")===base);
    if(p){
      const model=state.config.models.custom;
      if(state.keys.custom)providers.setKey(p.slug,state.keys.custom);else if(providers.noKey(p))providers.toggle(p.slug,true);
      state.config={...state.config,preset:source()==="custom"?"multi":source(),customBase:"",models:{...state.config.models,custom:"",multi:p.models.some(m=>m.id===model)?p.slug+"/"+model:"auto"}};
      state.keys.custom="";showSettings();
    }
    saveSettings();
  }
  function showSettings(){
    for(const from of ["router","custom"]){el.base[from].value=state.config[from+"Base"];el.key[from].value=state.keys[from];}
    el.customModel.value=state.config.models.custom;el.remember.checked=state.config.rememberKey;
    showSection(state.section);
  }
  // A key belongs to one address: never carry it over to the next one that is typed.
  const keysByBase=new Map();
  function readForm(){
    let changed=false;
    for(const from of ["router","custom"]){
      const before=state.config[from+"Base"],base=el.base[from].value.trim().replace(/\/+$/,"");
      if(base!==before&&before&&el.key[from].value.trim()===state.keys[from]){keysByBase.set(before,state.keys[from]);el.key[from].value=keysByBase.get(base)||"";}
      const key=el.key[from].value.trim();
      if(base===before&&key===state.keys[from])continue;
      state.config[from+"Base"]=base;state.keys[from]=key;
      if(from==="router"){window.MonsterConnections.forget();state.routerProviders=null;state.customChains=[];renderCustomChains();}
      if(from===source())changed=true;
    }
    const model=el.customModel.value.trim();if(model!==state.config.models.custom){state.config.models.custom=model;if(source()==="custom")populateModelSelect();}
    if(state.config.rememberKey!==el.remember.checked){state.config.rememberKey=el.remember.checked;providers.setRemember(el.remember.checked);}
    saveSettings();
    if(changed){state.connected=false;state.models=[];populateModelSelect();updateConnection();}
  }
  function saveSettings(){
    safeStore(localStorage,STORAGE,JSON.stringify(state.config));
    safeStore(sessionStorage,KEY_STORAGE,JSON.stringify(state.keys));
    // The link to the local server is kept until the user disconnects: it opens nothing outside this computer. Other keys only when asked.
    const kept={router:state.keys.router,custom:state.config.rememberKey?state.keys.custom:""};
    if(kept.router||kept.custom)safeStore(localStorage,KEY_STORAGE,JSON.stringify(kept));else{try{localStorage.removeItem(KEY_STORAGE);}catch{}}
    updateConnection();updateOverview();
  }
  function useModel(id){state.config.models[source()]=id;if(source()==="custom")el.customModel.value=id;saveSettings();populateModelSelect();}
  /** The providers of this browser are known at once; the other sources answer after a request. */
  function setSource(preset){
    state.config.preset=preset;
    // The provider page no longer exposes separate source lists.
    state.connected=false;state.models=[];
    refreshBrowserModels();saveSettings();populateModelSelect();renderModels();showSection(state.section);
    if(preset!=="multi"&&(state.keys[preset]||preset==="custom"&&state.config.customBase))connect(preset,true);
  }
  function refreshBrowserModels(){if(source()==="multi"){state.models=providers.models();state.connected=state.models.length>0;}}
  function openSettings(section){if(section==="providers"){navigate("providers");showView("mine");}else{navigate("settings");showSection(section);}}
  function showView(view){
    state.view=view;
    document.querySelectorAll("[data-view-button]").forEach(b=>{const on=b.dataset.viewButton===view;b.classList.toggle("on",on);b.setAttribute("aria-pressed",String(on));});
    document.querySelectorAll("[data-view]").forEach(pane=>pane.classList.toggle("hide",pane.dataset.view!==view));
    showProviders();
  }
  function showSection(section){
    state.section=section;
    document.querySelectorAll(".setnav [data-section]").forEach(b=>{const on=b.dataset.section===section;b.classList.toggle("on",on);b.setAttribute("aria-current",String(on));});
    document.querySelectorAll("[data-pane]").forEach(pane=>pane.classList.toggle("hide",pane.dataset.pane!==section));
    showProviders();
  }
  function showProviders(){
    if(state.view!=="mine")return;
    const localReady=Array.isArray(state.routerProviders);
    $("routerOffline")?.classList.toggle("hide",localReady);
    $("routerOnline")?.classList.toggle("hide",!localReady);
    const status=$("providerSyncStatus");
    if(status)status.textContent=!localReady
      ?(window.MonsterI18n?.t("providers.syncSummary")||"One provider list · connect the local server to share keys with your computer.")
      :state.config.syncKeys
        ?(window.MonsterI18n?.t("providers.syncOn")||"Browser and local-server keys are kept in sync; each provider appears once.")
        :(window.MonsterI18n?.t("providers.syncOff")||"Both key stores are visible here. Use Sync keys to copy only missing keys.");
    browserList?.open();
  }
  const plural=(n,word)=>n+" "+word+(n===1?"":"s");
  function sourceName(){
    if(source()==="multi")return plural(providers.active().length,"provider")+" on";
    if(source()==="router")return "Local server";
    try{return new URL(state.config.customBase).hostname;}catch{return "Custom API";}
  }
  function updateConnection(){
    const label=state.connected?"Connected":source()==="multi"?"No provider on":state.keys[source()]?"Key saved · not tested":"Not connected";
    const where=source()==="multi"?sourceName()+" · from this browser":state.config[source()+"Base"]||"Not configured";
    $("navstatusText").textContent=label;$("navaddr").textContent=where;
    $("planText").textContent=state.connected?sourceName():label;
    $("planLink").textContent=state.connected?"Providers":source()==="multi"?"Turn on":"Connect";
    $("agentPlanText").textContent=$("planText").textContent;$("agentPlanLink").textContent=$("planLink").textContent;
    $("navpulse").style.background=state.connected?"var(--ok)":"var(--muted)";
    $("overviewBase").textContent=where;
    $("overviewModel").textContent=currentModel()||"Not selected";
    $("overviewConnection").textContent=label;
  }
  function showResult(message,type,box=el.result){
    box.textContent=message;
    box.className="result "+(type==="success"?"ok":type==="error"?"bad":"");
  }
  function toast(message){
    el.toast.textContent=message;el.toast.classList.add("on");
    clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.toast.classList.remove("on"),2600);
  }
  // A single animation frame lets the browser restore throttled layout work.
  // Avoid forced style/layout reads: they can block the main thread after a long pause.
  function refreshVisibleLayout(){
    if(document.hidden||resumeFrame)return;
    resumeFrame=requestAnimationFrame(()=>{
      resumeFrame=0;
      if(document.hidden)return;
      if(state.page==="playground"&&playgroundMode()==="chat")resizePrompt();
    });
  }
  function playgroundMode(){return $("page-playground")?.dataset.mode||"chat";}
  function onPageChanged(page,mode="chat"){
    state.page=page;
    if(page==="models"){refreshBrowserModels();renderModels();if(!state.connected&&source()!=="multi")loadModels();loadCustomChains();}
    if(page==="providers"&&!state.providerCatalogLoaded) loadProviderDirectory();
    if(page==="providers")showView(state.view);
    if(page==="settings")showSection(state.section);
    if((page==="settings"||page==="providers")&&state.keys.router&&!state.routerProviders)connect("router",true);
    if(page==="connections")openConnections();else{connectionList?.stop();connectionList=null;}
    if(page==="router") loadRouterStatus();
    if(page==="activity") renderActivity();
    if(page==="overview") updateOverview();
    if(page==="playground"){
      if(mode==="chat"){if(chatRenderPending)renderChat();updateGreeting();if(!document.hidden)el.prompt?.focus();}
      else if(!document.hidden)$("agentTask")?.focus();
    }
    if(page!=="playground"||mode!=="chat")closePromptQuickTools();
    if(page==="chats"){renderChatList();$("chatSearch").focus();}
    toggleMenus();
  }
  function navigate(page){
    return window.FreeMonsterNavigation?.navigate(page) || false;
  }
  function syncPageFromUrl(){
    window.FreeMonsterNavigation?.sync();
  }
  function updateOverview(){
    $("overviewModels").textContent=state.models.length?state.models.length.toLocaleString():"—";
    $("overviewRequests").textContent=state.activity.length.toLocaleString();
    const ok=state.activity.filter(x=>x.ok).length;
    $("overviewSuccess").textContent=state.activity.length?Math.round(ok/state.activity.length*100)+"%":"—";
    $("overviewProvider").textContent=state.connected?sourceName():"—";
    $("stepProvider").classList.toggle("done",source()==="multi"?state.connected:Boolean(state.keys[source()]));
    $("stepTest").classList.toggle("done",state.connected);
    $("stepChat").classList.toggle("done",state.activity.some(x=>x.ok));
  }
  function friendlyError(error,from=source()){
    if(error instanceof TypeError){
      if(from==="router")return "Cannot reach the local server. Start it with `aimonster`, or install it: Settings → Local server. If the browser asks about the local network, allow it.";
      return "The browser could not reach this address. Check the URL and whether the provider allows requests from websites (CORS).";
    }
    return error?.message||"Unknown connection error.";
  }
  async function responseError(response){
    let detail="HTTP "+response.status;
    try{const j=await response.json();detail=(j.error&&(j.error.message||j.error))||j.message||detail;}catch{try{detail=(await response.text()).slice(0,240)||detail;}catch{}}
    if(response.status===401)return "The API key was rejected. Check it in Providers.";
    if(response.status===404)return "Endpoint not found. Check the API base URL (usually it ends in /v1).";
    if(response.status===429)return "Provider rate limit reached. Try another model or provider.";
    return String(detail);
  }
  /** Load the models of the local server or the custom API. quiet: no messages, for what the user did not ask for. */
  async function connect(from,quiet){
    const box=from==="router"?$("routerResult"):el.result,badge=$("localBadge"),say=(text,type)=>{if(!quiet)showResult(text,type,box);};
    const setBadge=(text,cls)=>{if(from==="router"){badge.textContent=text;badge.className="chip "+cls;}};
    say("Connecting…");
    const base=state.config[from+"Base"],key=state.keys[from],same=()=>state.config[from+"Base"]===base&&state.keys[from]===key;
    try{
      if(from==="router"&&!quiet){
        const health=await fetch(secureBase("router").replace(/\/v1$/,"")+"/health",{cache:"no-store",signal:AbortSignal.timeout(4000)}).catch(()=>{throw new TypeError("offline");});
        if(!health.ok)throw new TypeError("offline");
        if(!key){setBadge("Running","ok");const message="The local server is running. Press Connect above, or paste its key.";say(message,"info");$("routerManual").open=true;el.key.router.focus();return {ok:false,text:message};}
      }
      const response=await fetch(secureBase(from)+"/models",{headers:headers(false,from)});
      if(!response.ok)throw new Error(response.status===401&&from==="router"?"The router key was rejected. Press Connect to get the current one.":await responseError(response));
      const data=await response.json(),models=Array.isArray(data.data)?data.data:Array.isArray(data.models)?data.models:[];
      if(!same())return;
      if(from==="router"){setBadge("Connected","ok");await loadRouterProviders();syncKeys();checkRouterVersion();if(chatSyncEnabled())syncChatsWithRouter(false);}
      if(!quiet&&source()!==from){state.config.preset=from;}
      if(source()===from){state.models=models;state.connected=true;if(from==="custom"&&!state.config.models.custom&&models[0])useModel(models[0].id);populateModelSelect();renderModels();}
      saveSettings();showSection(state.section);
      const message="Connected · "+plural(models.length,"model")+(from==="router"?". Its providers are on the Providers page.":"");
      say(message,"success");if(!quiet)window.MonsterNotifications?.notify("success",from==="router"?"Local Router connected":"Provider connected",from==="router"?"The local AI Monster Router is ready.":message);browserList?.draw();return {ok:true,text:message};
    }catch(error){
      if(!same())return;
      if(from==="router")state.routerProviders=null;
      if(source()===from){state.connected=false;updateConnection();}
      setBadge(error instanceof TypeError?"Not running":"Not connected","warn");
      const message=friendlyError(error,from);
      say(message,"error");
      if(!quiet)window.MonsterNotifications?.notify("error",from==="router"?"Local Router unavailable":"Provider connection failed",message);
      if(from==="router")$("routerOfflineText").textContent=message;
      showSection(state.section);
      browserList?.draw();
      return {ok:false,text:message};
    }
  }
  /**
   * Connects this site to the local server without copying a key: its own page opens in a window and asks the user.
   * The answer comes as a message between the two windows, so nothing goes through an address or a server.
   */
  let linking=null;
  function linkRouter(copyKeys){
    readForm();linking?.();
    const say=(text,type)=>{if(copyKeys||state.page!=="settings")toast(text);else showResult(text,type,$("routerResult"));};
    let origin;try{origin=new URL(secureBase("router")).origin;}catch(error){say(error.message,"error");return;}
    const token=Array.from(crypto.getRandomValues(new Uint8Array(24)),b=>b.toString(16).padStart(2,"0")).join("");
    const popup=window.open(origin+"/#pair?"+new URLSearchParams({origin:location.origin,state:token,...(copyKeys?{keys:"1"}:{})}),"aimonster-connect","popup,width=560,height=760");
    if(!popup){say("The browser blocked the window. Allow pop-ups for this site and try again.","error");return;}
    say("Waiting for your answer in the window of the local server. If it does not open, start AI Monster first: run aimonster in a terminal.");
    const listen=event=>{
      const data=event.data;
      if(event.source!==popup||event.origin!==origin||data?.type!=="aimonster-connect"||data.state!==token||typeof data.key!=="string")return;
      linking();
      state.keys.router=el.key.router.value=data.key;state.routerProviders=null;window.MonsterConnections.forget();saveSettings();
      state.config.syncKeys=data.sync===true;resetSync();saveSettings();
      const all=Object.entries(data.keys||{}).filter(([slug,key])=>typeof key==="string"&&key),usable=all.filter(([slug])=>providers.has(slug));
      const missing=usable.filter(([slug])=>!providers.keyOf(slug));
      missing.forEach(([slug,key])=>providers.setKey(slug,key));
      if(all.length)toast(plural(missing.length,"missing key")+" copied to this browser"+(usable.length<all.length?". "+(all.length-usable.length)+" cannot be used from a website":"")+(state.config.rememberKey?"":". They are forgotten when you close the tab"));
      if(copyKeys){if(source()!=="multi")setSource("multi");afterProviderChange();showProviders();connect("router",true).then(()=>syncKeys(true));}
      else connect("router",state.page!=="settings").then(()=>{if(state.page==="connections")openConnections();syncKeys(true);});
    };
    window.addEventListener("message",listen);linking=()=>{window.removeEventListener("message",listen);linking=null;};
  }
  // ---------- the same provider keys here and in the local server ----------
  // seen: hashes of the keys both sides had before; gone: hash of the key removed or replaced here since. No key is stored in them.
  const syncNotes=()=>({seen:{},gone:{},...readJson(localStorage,SYNC_STORAGE)});
  const saveSyncNotes=(notes)=>safeStore(localStorage,SYNC_STORAGE,JSON.stringify(notes));
  const resetSync=()=>{try{localStorage.removeItem(SYNC_STORAGE);}catch{}};
  const hashKey=async key=>Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(key))),b=>b.toString(16).padStart(2,"0")).join("");
  let syncing=null,syncAgain=false,lastSync=0;
  /** Tell the sync what the user did here: key added (now) or removed (before). */
  async function noteKey(slug,before,now){
    const [a,b]=await Promise.all([before?hashKey(before):"",now?hashKey(now):""]),notes=syncNotes();
    if(b){notes.seen[slug]=(notes.seen[slug]||[]).filter(x=>x!==b);if(notes.gone[slug]===b)delete notes.gone[slug];}
    if(a&&a!==b)notes.gone[slug]=a;
    saveSyncNotes(notes);syncKeys();
  }
  function syncKeys(tell){
    if(!state.config.syncKeys||!state.keys.router)return Promise.resolve();
    if(syncing){syncAgain=true;return syncing;}
    lastSync=Date.now();
    syncing=runSync(tell).catch(error=>{
      if(error.status===403){state.config.syncKeys=false;saveSettings();toast("The local server no longer shares its keys with this site. Connect again to turn it on.");}
      else if(tell)toast(friendlyError(error,"router"));
    }).finally(()=>{syncing=null;if(syncAgain){syncAgain=false;syncKeys();}});
    return syncing;
  }
  async function runSync(tell){
    await catalogReady;if(!providers.all.length)return;
    const there=await routerAdmin("keys/sync","POST",{}),mine=providers.keys(),notes=syncNotes(),hashes=new Map();
    for(const key of [...Object.values(mine),...Object.values(there.keys).flat()])if(!hashes.has(key))hashes.set(key,await hashKey(key));
    const plan=window.MonsterProviders.reconcile({mine,theirs:there.keys,skip:there.skip,...notes,hash:key=>hashes.get(key),has:providers.has});
    const sent=Object.keys(plan.add).length,removed=Object.keys(plan.remove).length,got=Object.entries(plan.set);
    if(sent||removed)await routerAdmin("keys/sync","POST",{add:plan.add,remove:plan.remove});
    for(const [slug,key] of got){
      if(providers.keyOf(slug)!==(mine[slug]||"")){syncAgain=true;continue;} // changed here meanwhile
      const on=mine[slug]?providers.isOn(slug):!there.off.includes(slug);providers.setKey(slug,key);if(!on)providers.toggle(slug,false);
    }
    for(const slug of plan.drop)if(providers.keyOf(slug)===mine[slug])providers.setKey(slug,"");
    const fresh=syncNotes(),after=providers.keys();
    for(const slug of Object.keys(after))if(!there.skip.includes(slug)&&(there.keys[slug]?.includes(after[slug])||plan.add[slug]===after[slug]))fresh.seen[slug]=[...(fresh.seen[slug]||[]).filter(x=>x!==hashes.get(after[slug])),hashes.get(after[slug])].slice(-10);
    for(const slug of Object.keys(notes.gone))if(fresh.gone[slug]===notes.gone[slug])delete fresh.gone[slug];
    saveSyncNotes(fresh);
    if(sent||removed){await loadRouterProviders();refreshRouterModels();}
    if(got.length||plan.drop.length)afterProviderChange();
    browserList?.draw();
    if((sent||removed||got.length||plan.drop.length)&&state.page==="providers")showProviders();
    if(tell)toast(got.length||sent?"Keys are in sync: "+got.length+" from the local server, "+sent+" to it":"Keys are in sync");
  }
  function unlinkRouter(){
    if(!state.keys.router)return;
    if(state.config.syncKeys)routerAdmin("keys/sync","POST",{stop:true}).catch(()=>{});
    state.keys.router=el.key.router.value="";state.config.syncKeys=false;state.routerProviders=null;resetSync();window.MonsterConnections.forget();
    if(source()==="router")setSource("multi");
    $("localBadge").textContent="Not connected";$("localBadge").className="chip";$("routerResult").classList.add("hide");
    saveSettings();toast("Disconnected. The keys that are already in this browser stay");
  }
  /** A router started long ago keeps running its old version until it is restarted. */
  let versionTold=false;
  async function checkRouterVersion(){
    if(versionTold)return;
    const health=await fetch(secureBase("router").replace(/\/v1\/?$/,"")+"/health",{cache:"no-store"}).then(r=>r.json()).catch(()=>null),number=v=>String(v||"0").split(".").reduce((n,x)=>n*1000+(parseInt(x,10)||0),0);
    if(versionTold||!health?.version||number(health.version)>=number(ROUTER_WANTED))return;
    versionTold=true;
    const bar=document.createElement("div"),text=document.createElement("p"),title=document.createElement("b"),code=document.createElement("code"),later=document.createElement("button");
    bar.className="updatebar";bar.setAttribute("role","status");title.textContent="AI Monster "+health.version+" is still running on this computer. ";code.textContent="aimonster upgrade";
    text.append(title,"Key sync and the GitHub sign-in without a code need "+ROUTER_WANTED+". Run in a terminal: ",code);
    later.type="button";later.className="btn s ghost";later.textContent="Close";later.addEventListener("click",()=>bar.remove());
    bar.append(text,later);document.body.append(bar);
  }
  let connectionList=null;
  function openConnections(){
    connectionList?.stop();connectionList=null;
    const offline=text=>{$("connectionsOffline").classList.toggle("hide",!text);$("connectionsList").classList.toggle("hide",Boolean(text));if(text)$("connectionsOfflineText").textContent=text;};
    if(!state.keys.router){offline("Accounts can only be connected through AI Monster running on your computer.");return;}
    offline("");
    connectionList=window.MonsterConnections.mount($("connectionsList"),{request:routerAdmin,
      onConnected:item=>window.MonsterNotifications?.notify("plugin","Plugin connected",item?.name||"The integration is ready"),
      onError:error=>{if(error instanceof TypeError)offline(friendlyError(error,"router"));else toast(friendlyError(error,"router"));},
      onChange:()=>{window.MonsterConnections.forget();if(source()==="router")connect("router",true);}});
  }
  const accountTools=()=>state.keys.router?window.MonsterConnections.tools(routerAdmin):Promise.resolve([]);
  function showAccountsSwitch(){
    const on=window.MonsterConnections.enabled();
    document.querySelectorAll(".use-accounts").forEach(b=>{b.setAttribute("aria-pressed",String(on));b.querySelector("span").textContent="Use connected accounts: "+(on?"on":"off");});
  }
  async function loadRouterProviders(){
    state.routerProviders=((await routerAdmin("providers")).providers||[]).filter(p=>p.usable&&p.chat_models>0).sort((a,b)=>(b.score||0)-(a.score||0));
    browserList?.draw();showProviders();
  }
  function closeModelPicker(restoreFocus=false){
    const menu=$("modelPickerMenu"),trigger=$("modelPickerToggle");
    if(menu)menu.hidden=true;
    if(trigger)trigger.setAttribute("aria-expanded","false");
    if(restoreFocus)trigger?.focus();
  }
  function renderModelPicker(){
    const menu=$("modelPickerMenu"),list=$("modelPickerOptions"),trigger=$("modelPickerToggle");
    const label=$("modelPickerLabel"),detail=$("modelPickerDetail"),summary=$("modelPickerSummary");
    if(!menu||!list||!trigger||!el.model)return;
    const from=source(),selected=el.model.value,raw=Array.from(el.model.options),selectedOption=raw.find(option=>option.value===selected);
    const query=($("modelPickerSearch")?.value||"").trim().toLowerCase();
    const options=raw.filter(option=>{
      const group=option.parentElement?.tagName==="OPTGROUP"?option.parentElement.label:"";
      return !query||(option.textContent+" "+option.value+" "+group).toLowerCase().includes(query);
    });
    label.textContent=selectedOption?.textContent||selected||"Select a model";trigger.title=selectedOption?selectedOption.textContent:"Choose a model";
    detail.textContent=state.models.length.toLocaleString()+" models";
    summary.textContent=query?options.length+" / "+raw.length+" models":raw.length+" models";
    if(menu.hidden)return;
    list.replaceChildren();
    const addHeading=(title,meta)=>{
      const row=document.createElement("div");row.className="model-picker-group";
      const name=document.createElement("span");name.textContent=title;row.append(name);
      if(meta){const count=document.createElement("small");count.textContent=meta;row.append(count);}list.append(row);
    };
    const addOption=(option,description,badge)=>{
      const item=document.createElement("button");item.type="button";item.className="model-picker-option";
      item.setAttribute("role","option");item.setAttribute("aria-selected",String(option.value===selected));
      const copy=document.createElement("span");copy.className="model-picker-option-copy";
      const title=document.createElement("b");title.className="model-picker-option-title";title.textContent=option.textContent;
      const sub=document.createElement("small");sub.className="model-picker-option-sub";sub.textContent=description||option.value;
      copy.append(title,sub);item.append(copy);
      if(badge){const tag=document.createElement("span");tag.className="model-picker-badge";tag.textContent=badge;item.append(tag);}
      const mark=document.createElement("span");mark.className="model-picker-check";mark.textContent=option.value===selected?"✓":"";item.append(mark);
      item.addEventListener("click",()=>{closeModelPicker();if(el.model.value!==option.value){el.model.value=option.value;el.model.dispatchEvent(new Event("change",{bubbles:true}));}});
      list.append(item);
    };
    const automatic=options.filter(option=>option.value==="auto"),presets=options.filter(option=>option.value.startsWith("chain:"));
    const groups=new Map(),loose=[];
    options.filter(option=>option.value!=="auto"&&!option.value.startsWith("chain:")).forEach(option=>{
      const parent=option.parentElement;
      if(parent&&parent.tagName==="OPTGROUP"){if(!groups.has(parent.label))groups.set(parent.label,[]);groups.get(parent.label).push(option);}else loose.push(option);
    });
    if(automatic.length){addHeading(window.MonsterI18n?.t("picker.automatic")||"Automatic routing",from==="multi"?"Your connected providers":"Smart failover");
      const activeCount=from==="multi"?providers.active().length:state.models.length;
      addOption(automatic[0],from==="multi"?(activeCount?activeCount+" providers · "+state.models.length+" available models":"Turn on a provider to start"):from==="router"?"The Router selects and retries available providers":"Use the API's default model","AUTO");}
    if(presets.length){addHeading(window.MonsterI18n?.t("picker.presets")||"Your presets",presets.length+" saved");presets.forEach(option=>addOption(option,"Saved fallback chain","PRESET"));}
    for(const [name,items] of groups){addHeading(name,items.length+" models"+(from==="multi"?" · connected":""));items.forEach(option=>{const model=state.models.find(entry=>entry.id===option.value);addOption(option,model?.owned_by||option.value,from==="multi"?"ON":"");});}
    if(loose.length){addHeading(window.MonsterI18n?.t("picker.available")||"Available models",loose.length+" models");loose.forEach(option=>{const model=state.models.find(entry=>entry.id===option.value);addOption(option,model?.owned_by||option.value,"");});}
    if(!options.length){const empty=document.createElement("div");empty.className="model-picker-empty";const title=document.createElement("b");title.textContent=query?(window.MonsterI18n?.t("picker.noMatches")||"No matching models"):(window.MonsterI18n?.t("picker.noModels")||"No models available yet");
      const copy=document.createElement("p");copy.textContent=query?(window.MonsterI18n?.t("picker.trySearch")||"Try another model name or provider."):from==="multi"?"Connect or turn on a provider to see its models here.":"Connect your API to load its models here.";empty.append(title,copy);list.append(empty);}
  }
  function populateModelSelect(){
    if(!el.model)return;
    const from=source(),groups=new Map();
    if(from==="multi"&&state.providerCatalogLoaded&&currentModel()!=="auto"&&!state.models.some(m=>m.id===currentModel())){state.config.models.multi="auto";saveSettings();}
    const selected=currentModel();
    el.model.replaceChildren();
    if(from==="multi")el.model.add(new Option(state.connected||!state.providerCatalogLoaded?"auto":"No provider on","auto"));
    if(from==="router")el.model.add(new Option("auto · smart routing","auto"));
    if(from==="router")state.customChains.forEach(chain=>el.model.add(new Option(chain.name+" · custom preset","chain:"+chain.name)));
    if(from==="custom"&&!selected)el.model.add(new Option("Select a model…",""));
    state.models.forEach(m=>{
      if(!m.id||m.id==="auto")return;
      if(!groups.has(m.owned_by||"Available models")){
        const group=document.createElement("optgroup");group.label=m.owned_by||"Available models";groups.set(group.label,group);el.model.add(group);
      }
      groups.get(m.owned_by||"Available models").append(new Option(m.name||m.id,m.id));
    });
    if(selected&&!Array.from(el.model.options).some(o=>o.value===selected))el.model.add(new Option(selected,selected));
    el.model.value=selected;
    if(state.page==="playground")renderModelPicker();
    if((state.page==="playground"&&playgroundMode()==="agent")||state.page==="swarm")window.dispatchEvent(new CustomEvent("free-monster:models"));
  }
  async function loadModels(){
    if(source()==="multi"){await catalogReady;refreshBrowserModels();renderModels();populateModelSelect();return;}
    const body=$("modelList");body.innerHTML='<tr><td colspan="4"><div class="empty">Loading models…</div></td></tr>';
    await connect(source(),true);
    if(state.connected)return;
    const tr=document.createElement("tr"),td=document.createElement("td");td.colSpan=4;td.className="muted";td.textContent="Could not load the models. Check the connection in Providers.";tr.append(td);body.replaceChildren(tr);
  }
  function setModelsView(view="models"){
    const active=view==="presets"?"presets":"models";
    document.querySelectorAll("[data-models-tab]").forEach(button=>{
      const selected=button.dataset.modelsTab===active;
      button.classList.toggle("on",selected);button.setAttribute("aria-pressed",String(selected));
    });
    document.querySelectorAll("[data-models-pane]").forEach(pane=>pane.classList.toggle("hide",pane.dataset.modelsPane!==active));
    $("refreshModels").hidden=active!=="models";
    $("refreshCustomChains").hidden=active!=="presets";
    if(active==="presets")loadCustomChains();
  }
  function renderModels(){
    const body=$("modelList");if(!body)return;
    const query=($("modelSearch")?.value||"").trim().toLowerCase();
    const visible=state.models.filter(m=>(String(m.id||"")+" "+String(m.owned_by||"")+" "+(Array.isArray(m.providers)?m.providers.join(" "):"")).toLowerCase().includes(query));
    body.replaceChildren();
    $("modelCount").textContent=visible.length+" / "+state.models.length+" models";
    if(!visible.length){const tr=document.createElement("tr"),td=document.createElement("td");td.colSpan=4;td.innerHTML='<div class="empty">No models. Turn on some in Providers.</div>';tr.append(td);body.append(tr);return;}
    visible.forEach(model=>{
      const tr=document.createElement("tr");
      tr.dataset.modelId=String(model.id||"");
      tr.dataset.providers=(Array.isArray(model.providers)?model.providers:String(model.owned_by||"")).toString();
      const name=document.createElement("td");name.className="table-model";name.textContent=model.name||model.id;
      const owner=document.createElement("td");owner.textContent=model.owned_by||"Provider model";
      const id=document.createElement("td");id.innerHTML="<code></code>";id.firstChild.textContent=model.id;
      const action=document.createElement("td");const button=document.createElement("button");button.className="btn s";button.textContent="Use model";
      button.addEventListener("click",()=>{useModel(model.id);navigate("playground");toast("Selected "+model.id);});
      action.append(button);tr.append(name,owner,id,action);body.append(tr);
    });
  }
  const providerTierLabels={truly_free:"Truly free",rate_limited_free:"Rate-limited free",trial_credits:"Trial credits",preview:"Preview"};
  function providerText(tag,value){const node=document.createElement(tag);node.textContent=value??"";return node;}
  async function loadProviderDirectory(){
    const target=$("providerCatalogList");
    if(!target)return;
    target.innerHTML='<div class="card cb"><p class="muted">Loading the bundled provider catalog…</p></div>';
    try{
      const response=await fetch("data/providers.json",{cache:"no-cache"});
      if(!response.ok)throw new Error("Catalog request failed (HTTP "+response.status+").");
      const data=await response.json();
      state.providerCatalog=Array.isArray(data.providers)?data.providers:[];
      state.providerCatalogLoaded=true;providers.setCatalog(state.providerCatalog);finishAdoption();afterProviderChange();if(state.page==="providers")showProviders();
      $("providerCatalogUpdated").textContent=data.updated_at?new Date(data.updated_at).toLocaleString(): "bundled snapshot";
      renderProviderDirectory();
    }catch(error){
      target.replaceChildren();
      const card=document.createElement("div");card.className="card cb";
      const title=providerText("h2","Provider catalog unavailable");
      const detail=providerText("p",error.message+" Check that site/data/providers.json was deployed.");
      card.append(title,detail);target.append(card);
      $("providerCatalogSummary").textContent="Catalog unavailable";
    }
  }
  function renderProviderDirectory(){
    const target=$("providerCatalogList");if(!target)return;
    const query=($("providerCatalogSearch").value||"").trim().toLowerCase();
    const category=$("providerCategoryFilter").value,tier=$("providerTierFilter").value;
    const list=state.providerCatalog.filter(p=>{
      if(category&&p.category!==category)return false;
      if(tier&&p.free_tier!==tier)return false;
      const modelText=(p.models||[]).map(m=>(m.name||"")+" "+(m.id||"")).join(" ");
      return !query||(p.name+" "+p.slug+" "+(p.type||"")+" "+(p.category||"")+" "+modelText).toLowerCase().includes(query);
    });
    $("providerCatalogSummary").textContent=list.length+" / "+state.providerCatalog.length+" providers · "+state.providerCatalog.reduce((n,p)=>n+(p.models?.length||0),0)+" models";
    target.replaceChildren();
    if(!list.length){const empty=document.createElement("div");empty.className="card cb empty";empty.textContent="No providers match this search.";target.append(empty);return;}
    list.forEach(p=>{
      const card=document.createElement("article");card.className="card provider-directory-card";
      const header=document.createElement("div");header.className="provider-directory-head";
      const mark=window.MonsterProviders.providerIcon(p.name||p.slug,p.website||p.openai_base_url||p.base_url);
      const titleWrap=document.createElement("div");titleWrap.className="provider-directory-title";
      const title=providerText("h2",p.name||p.slug);
      const sub=providerText("p",(p.type||"API")+" · "+String(p.category||"provider").replaceAll("_"," "));
      titleWrap.append(title,sub);
      const tierChip=providerText("span",providerTierLabels[p.free_tier]||p.free_tier||"Provider");tierChip.className="chip "+(p.free_tier==="truly_free"?"ok":"");
      header.append(mark,titleWrap,tierChip);card.append(header);
      const meta=document.createElement("div");meta.className="provider-directory-meta";
      const modelCount=providerText("span",(p.models||[]).length+" models");const verified=providerText("span",p.verified?"Verified":"Not verified");const signup=providerText("span",p.signup_requirement==="no"?"No signup":p.signup_requirement==="registration"?"Registration required":String(p.signup_requirement||"Signup varies").replaceAll("_"," "));
      meta.append(modelCount,verified,signup);card.append(meta);
      if(p.rate_limit||p.daily_limit){const limits=providerText("p",[p.rate_limit,p.daily_limit].filter(Boolean).join(" · "));limits.className="provider-limits";card.append(limits);}
      const base=p.openai_base_url||p.base_url||"";
      if(base){const baseRow=document.createElement("div");baseRow.className="provider-base";const code=providerText("code",base);const copy=document.createElement("button");copy.type="button";copy.className="btn s ghost";copy.textContent="Copy URL";copy.dataset.providerCopy=base;baseRow.append(code,copy);card.append(baseRow);}
      const details=document.createElement("details");details.className="provider-directory-details";
      const summary=providerText("summary","Show models ("+(p.models||[]).length+")");details.append(summary);
      const models=document.createElement("div");models.className="provider-model-tags";
      (p.models||[]).forEach(m=>{const item=document.createElement("div");item.className="provider-model-item";const name=providerText("b",m.name||m.id);const id=providerText("code",p.slug+"/"+m.id);item.append(name,id);if(m.context){const context=providerText("small",m.context+" context");item.append(context);}models.append(item);});
      details.append(models);card.append(details);
      const actions=document.createElement("div");actions.className="row provider-directory-actions";
      if(p.website){const link=document.createElement("a");link.className="btn";link.href=p.website;link.target="_blank";link.rel="noopener noreferrer";link.textContent="Official website";actions.append(link);}
      if(base&&p.openai_compatible!==false){
        const connect=document.createElement("button");connect.type="button";connect.className="btn p";
        const known=providers.has(p.slug),current=state.providerCatalog.find(item=>item.slug===p.slug);
        const hasKey=Boolean(providers.keyOf?.(p.slug));
        connect.textContent=known?(providers.noKey(current)?(providers.ready(current)?"On":"Turn on"):(hasKey?"Manage key":"Add key")):"Use its address";
        connect.dataset.providerConnect="true";connect.dataset.base=base;connect.dataset.slug=p.slug;actions.append(connect);
      }
      card.append(actions);target.append(card);
    });
  }
  async function loadCustomChains(){
    const list=$("customChainsList");if(!list)return;
    // Without a key nothing can be read, and asking would only make the browser prompt for local network access.
    if(!state.keys.router){showChainFeedback("Presets are kept in the local server. Connect it in Settings → Local server.");return;}
    try{
      const data=await routerAdmin("chains");
      state.customChains=Array.isArray(data.chains)?data.chains:[];
      renderCustomChains();populateModelSelect();
      showChainFeedback("Loaded "+state.customChains.length+" custom model preset(s).","success");
    }catch(error){
      state.customChains=[];
      renderCustomChains();
      showChainFeedback(friendlyError(error,"router"),"error");
    }
  }
  function showChainFeedback(message,type){
    const box=$("customChainFeedback");if(!box)return;
    showResult(message,type,box);
  }
  function renderCustomChains(){
    const list=$("customChainsList");if(!list)return;
    list.replaceChildren();
    if(!state.customChains.length){const empty=document.createElement("div");empty.className="empty";empty.textContent="No custom model presets yet. Add one above.";list.append(empty);return;}
    state.customChains.forEach(chain=>{
      const card=document.createElement("article");card.className="custom-chain-card";
      const head=document.createElement("div");head.className="custom-chain-head";
      const identity=document.createElement("div");const title=providerText("b",chain.name);const modelId=providerText("code","chain:"+chain.name);identity.append(title,modelId);
      const count=providerText("span",(chain.models||[]).length+" model(s)");count.className="chip";head.append(identity,count);card.append(head);
      const models=providerText("p",(chain.models||[]).join(" → "));models.className="custom-chain-models";card.append(models);
      const status=providerText("small",chain.fallback?"Auto fallback enabled":"Strict chain · no auto fallback");status.className="muted";card.append(status);
      const actions=document.createElement("div");actions.className="row mt";
      const use=document.createElement("button");use.className="btn s p";use.type="button";use.textContent="Use in chat";use.addEventListener("click",()=>{if(source()!=="router")setSource("router");useModel("chain:"+chain.name);navigate("playground");});
      const remove=document.createElement("button");remove.className="btn s d";remove.type="button";remove.textContent="Delete";remove.addEventListener("click",()=>deleteCustomChain(chain.name));
      actions.append(use,remove);card.append(actions);list.append(card);
    });
  }
  async function saveCustomChain(event){
    event.preventDefault();
    const name=$("customChainName").value.trim();
    const models=$("customChainModels").value.split(/[\r\n,]+/).map(x=>x.trim()).filter(Boolean);
    if(!/^[a-z0-9][a-z0-9._-]{0,47}$/i.test(name)){showChainFeedback("Use 1–48 letters, digits, dots, dashes or underscores for the preset name.","error");return;}
    if(!models.length){showChainFeedback("Add at least one provider/model ID.","error");return;}
    const button=$("saveCustomChain");button.disabled=true;
    try{
      await routerAdmin("chains","POST",{name,models,fallback:$("customChainFallback").checked});
      await loadCustomChains();
      $("customChainName").value="";$("customChainModels").value="";
      showChainFeedback("Saved to the local Router config. Use model ID chain:"+name+".","success");
    }catch(error){showChainFeedback(friendlyError(error,"router"),"error");}
    finally{button.disabled=false;}
  }
  async function deleteCustomChain(name){
    if(!window.confirm("Delete custom model preset '"+name+"' from the Router config?"))return;
    try{
      await routerAdmin("chains","DELETE",{name});
      await loadCustomChains();showChainFeedback("Deleted "+name+".","success");
    }catch(error){showChainFeedback(friendlyError(error,"router"),"error");}
  }
  /* ---- chats: kept in sessionStorage, so they disappear with the browser session ---- */
  const icon=(name)=>{
    const ns="http://www.w3.org/2000/svg",svg=document.createElementNS(ns,"svg"),use=document.createElementNS(ns,"use");
    svg.setAttribute("class","i");svg.setAttribute("aria-hidden","true");use.setAttribute("href","#i-"+name);svg.append(use);return svg;
  };
  function iconButton(name,label,onClick){
    const b=document.createElement("button");b.type="button";b.className="iconbtn";b.title=label;b.setAttribute("aria-label",label);
    b.append(icon(name));b.addEventListener("click",onClick);return b;
  }
  const blankChat=(temp=false)=>({id:Date.now().toString(36)+Math.random().toString(36).slice(2,7),title:"",updated:Date.now(),messages:[],temp});
  const chatSyncEnabled=()=>{try{return localStorage.getItem(CHAT_SYNC_STORAGE)==="true";}catch{return false;}};
  function validChatList(value){return Array.isArray(value)?value.filter(c=>c&&typeof c.id==="string"&&Array.isArray(c.messages)&&c.messages.length&&!c.temp):[];}
  function mergeChatLists(...lists){
    const map=new Map();
    for(const list of lists)for(const chat of validChatList(list)){
      const current=map.get(chat.id);
      if(!current||Number(chat.updated||0)>Number(current.updated||0))map.set(chat.id,chat);
    }
    return [...map.values()].sort((a,b)=>(b.updated||0)-(a.updated||0)).slice(0,50);
  }
  function loadChatView(){
    try{
      const saved=JSON.parse(localStorage.getItem(CHAT_VIEW_STORAGE)||"null")||{};
      state.chatView.sort=["date","date-asc","size","size-asc","alpha","alpha-desc"].includes(saved.sort)?saved.sort:"date";
      state.recentsCollapsed=Boolean(saved.collapsed);state.recentsExpanded=Boolean(saved.expanded);
    }catch{}
  }
  function saveChatView(){try{localStorage.setItem(CHAT_VIEW_STORAGE,JSON.stringify({sort:state.chatView.sort,collapsed:state.recentsCollapsed,expanded:state.recentsExpanded}));}catch{}}
  function loadChats(){
    loadChatView();
    state.chats=[];
    try{
      const local=JSON.parse(localStorage.getItem(CHATS_STORAGE)||"[]");
      const tab=JSON.parse(sessionStorage.getItem(CHATS_STORAGE)||"[]");
      state.chats=mergeChatLists(local,tab);
      state.deletedChats=JSON.parse(localStorage.getItem(CHAT_DELETED_STORAGE)||"{}")||{};
      const legacyLocal=JSON.parse(localStorage.getItem(LEGACY_CHAT_STORAGE)||"[]");
      const legacyTab=JSON.parse(sessionStorage.getItem(LEGACY_CHAT_STORAGE)||"[]");
      const legacy=Array.isArray(legacyLocal)&&legacyLocal.length?legacyLocal:legacyTab;
      if(Array.isArray(legacy)&&legacy.length){
        const chat=blankChat();chat.messages=legacy;chat.title=chatTitle(legacy[0]);
        state.chats=mergeChatLists([chat],state.chats);
      }
      localStorage.removeItem(LEGACY_CHAT_STORAGE);
      sessionStorage.removeItem(LEGACY_CHAT_STORAGE);
      safeStore(localStorage,CHATS_STORAGE,JSON.stringify(state.chats));
      sessionStorage.removeItem(CHATS_STORAGE);
    }catch{}
    state.chat=blankChat();
  }
  const chatTitle=(message)=>(String(message?.display??message?.content??"").trim()||message?.files?.[0]||"New chat").replace(/\s+/g," ").slice(0,80);
  let chatSyncTimer=null,chatSyncInFlight=null,chatSyncAgain=false;
  function scheduleChatSync(){
    if(!chatSyncEnabled()||!state.keys.router)return;
    clearTimeout(chatSyncTimer);
    chatSyncTimer=setTimeout(()=>syncChatsWithRouter(false),1200);
  }
  function persistChats(){
    state.chats=state.chats.filter(c=>!c.temp).slice(0,50);
    let toSave=state.chats.map(c=>({...c,messages:(c.messages||[]).slice(-60)}));
    let saved=false;
    while(!saved){
      saved=safeStore(localStorage,CHATS_STORAGE,JSON.stringify(toSave));
      if(saved||toSave.length<=1)break;
      toSave=toSave.slice(0,-1);
    }
    if(!saved)toast("The newest chat is too large for this browser's local storage. Export or shorten it before leaving.");
    if(toSave.length!==state.chats.length)state.chats=state.chats.filter(chat=>toSave.some(savedChat=>savedChat.id===chat.id));
    safeStore(localStorage,CHAT_DELETED_STORAGE,JSON.stringify(state.deletedChats||{}));
    scheduleChatSync();
  }
  function mergeChatSnapshots(local,remote){
    const deleted={...(local?.deleted||{}),...(remote?.deleted||{})};
    for(const id of Object.keys(deleted))deleted[id]=Math.max(Number(local?.deleted?.[id]||0),Number(remote?.deleted?.[id]||0));
    const merged=mergeChatLists(local?.chats||[],remote?.chats||[]).filter(chat=>(deleted[chat.id]||0)<Number(chat.updated||0));
    return {chats:merged.slice(0,50),deleted};
  }
  async function syncChatsWithRouter(tell=false){
    if(!chatSyncEnabled()||!state.keys.router||location.origin!=="https://zmlsaggg.github.io")return;
    if(chatSyncInFlight){chatSyncAgain=true;return chatSyncInFlight;}
    chatSyncInFlight=(async()=>{
      const local={chats:state.chats,deleted:state.deletedChats||{}};
      const remote=await routerAdmin("chats/sync");
      let merged=mergeChatSnapshots(local,remote);
      const saved=await routerAdmin("chats/sync","POST",merged);
      merged=mergeChatSnapshots(merged,saved);
      state.chats=merged.chats;
      state.deletedChats=merged.deleted;
      safeStore(localStorage,CHATS_STORAGE,JSON.stringify(state.chats));
      safeStore(localStorage,CHAT_DELETED_STORAGE,JSON.stringify(state.deletedChats));
      if(state.chat?.id){
        const current=state.chats.find(chat=>chat.id===state.chat.id);
        if(current&&current.updated>state.chat.updated)state.chat=current;
      }
      renderChatLists();
      if(state.page==="chats")renderChatList();
      if(tell)toast("Chat history synced with your local Router");
    })().catch(error=>{
      if(tell)toast("Chat sync unavailable: "+friendlyError(error,"router"));
    }).finally(()=>{
      chatSyncInFlight=null;
      if(chatSyncAgain){chatSyncAgain=false;scheduleChatSync();}
    });
    return chatSyncInFlight;
  }
  function touchChat(chat){
    chat.updated=Date.now();
    if(!chat.title)chat.title=chatTitle(chat.messages[0]);
    if(!chat.temp){state.chats=[chat,...state.chats.filter(c=>c!==chat)];persistChats();}
    renderChatLists();
  }
  function openChat(chat){
    if(chat?.mode==="swarm"){
      navigate("swarm");
      window.dispatchEvent(new CustomEvent("free-monster:open-swarm-history",{detail:{chat}}));
      return;
    }
    state.chat=chat;state.files=[];
    syncCurrentRun();
    renderFiles();renderChat();
    if(chatPipWindow){chatPipWindow.focus();return;}
    navigate("playground");
  }
  function saveHistoryChat(record){
    if(!record||typeof record!=="object")return "";
    const id=String(record.id||"").trim();
    const messages=(Array.isArray(record.messages)?record.messages:[])
      .filter(item=>(item?.role==="user"||item?.role==="assistant")&&typeof item.content==="string"&&item.content.trim())
      .map(item=>({role:item.role,content:item.content})).slice(-60);
    if(!id||!messages.length)return "";
    const mode=record.mode==="agent"||record.mode==="swarm"?record.mode:"chat";
    const previous=state.chats.find(item=>item.id===id);
    const title=String(record.title||previous?.title||chatTitle(messages[0])).replace(/\s+/g," ").slice(0,80);
    const chat={...(previous||{}),id,title,updated:Number(record.updated)||Date.now(),mode,messages,temp:false,
      ...(record.runStatus?{runStatus:String(record.runStatus)}:{}),
      ...(record.runProgress?{runProgress:String(record.runProgress)}:{})};
    state.deletedChats ||= {}; delete state.deletedChats[id];
    state.chats=[chat,...state.chats.filter(item=>item.id!==id)];
    persistChats();renderChatLists();
    return id;
  }
  function newChat(){state.selecting=false;state.selected=[];openChat(blankChat());}
  const t2=(key,fallback,values)=>{const value=window.MonsterI18n?.t?.(key,values);return value&&value!==key?value:fallback;};
  const chatSize=(chat)=>{const messages=chat.messages||[];return messages.length+messages.reduce((n,m)=>n+(Array.isArray(m.files)?m.files.length:0),0);};
  function sortChats(list){
    const by=state.chatView.sort,cmp={
      date:(a,b)=>(b.updated||0)-(a.updated||0),
      "date-asc":(a,b)=>(a.updated||0)-(b.updated||0),
      size:(a,b)=>chatSize(b)-chatSize(a)||(b.updated||0)-(a.updated||0),
      "size-asc":(a,b)=>chatSize(a)-chatSize(b)||(b.updated||0)-(a.updated||0),
      alpha:(a,b)=>String(a.title||"").localeCompare(String(b.title||""),undefined,{sensitivity:"base"}),
      "alpha-desc":(a,b)=>String(b.title||"").localeCompare(String(a.title||""),undefined,{sensitivity:"base"})
    }[by];
    return [...list].sort(cmp||cmpDate);
  }
  const cmpDate=(a,b)=>(b.updated||0)-(a.updated||0);
  function setChatSort(by){
    state.chatView.sort=by;saveChatView();
    const select=$("chatSortSelect");if(select)select.value=by;
    renderChatLists();
  }
  function afterChatChange(){
    persistChats();renderChatLists();
    if(state.page==="chats")renderChatList();
  }
  function setChatFlag(chat,key,on){
    chat[key]=on===undefined?!chat[key]:Boolean(on);
    if(chat.archived&&chat.pinned)chat.pinned=false;
    afterChatChange();
    toast(key==="pinned"?(chat.pinned?"Pinned to the top":"Unpinned"):chat.archived?"Moved to the archive":"Restored from the archive");
  }
  function renameChat(chat){
    const name=window.prompt("Name this chat",chat.title||"Untitled chat");
    if(name===null)return;
    const title=String(name).replace(/\s+/g," ").trim().slice(0,80);
    if(!title)return;
    chat.title=title;afterChatChange();toast("Chat renamed");
  }
  function branchChat(chat,upto){
    const messages=(chat.messages||[]).slice(0,upto===undefined?undefined:upto+1).map(m=>({...m}));
    if(!messages.length){toast("This chat has no messages yet.");return;}
    const copy={...blankChat(),title:(chat.title||chatTitle(messages[0]))+" · branch",messages,mode:chat.mode,branchedFrom:chat.id,pinned:false,archived:false};
    state.chats=[copy,...state.chats];persistChats();openChat(copy);toast("Branched into a new chat");
  }
  function deleteChat(chat){
    const active=state.activeRuns.get(chat.id);if(active){active.controller.abort();state.activeRuns.delete(chat.id);}
    syncCurrentRun();
    state.deletedChats ||= {}; state.deletedChats[chat.id]=Date.now();
    state.chats=state.chats.filter(c=>c!==chat);
    persistChats();
    if(state.chat===chat){state.chat=blankChat();renderChat();}else renderChatLists();
    toast("Chat deleted");
  }
  function openChatMenu(chat,anchor){
    const menu=$("chatMenu");if(!menu)return;
    menu.replaceChildren();
    const item=(name,label,onClick,danger)=>{
      const b=document.createElement("button");b.type="button";if(danger)b.className="danger";
      b.append(icon(name),providerText("span",label));
      b.addEventListener("click",()=>{closeChatMenus();onClick();});menu.append(b);return b;
    };
    item("pin",chat.pinned?t2("chats.unpin","Unpin from the top"):t2("chats.pin","Pin to the top"),()=>setChatFlag(chat,"pinned"));
    item("pen",t2("chats.rename","Rename"),()=>renameChat(chat));
    item("branch",t2("chats.branch","Branch into a new chat"),()=>branchChat(chat));
    item(chat.archived?"retry":"archive",chat.archived?t2("chats.restore","Restore from the archive"):t2("chats.archive","Archive"),()=>setChatFlag(chat,"archived"));
    item("select",t2("chats.select","Select chats"),()=>{state.selecting=true;state.selected=[chat.id];renderChatLists();if(state.page==="chats")renderChatList();});
    menu.append(document.createElement("hr"));
    item("trash",t2("common.delete","Delete"),()=>deleteChat(chat),true);
    placeMenu(menu,anchor);
    const more=anchor;more.setAttribute("aria-expanded","true");
  }
  function closeChatMenus(){
    ["chatMenu","recentsMenu"].forEach(id=>{const menu=$(id);if(menu)menu.hidden=true;});
    $("recentsFilterButton")?.setAttribute("aria-expanded","false");
    document.querySelectorAll('.chat-more[aria-expanded="true"]').forEach(b=>b.setAttribute("aria-expanded","false"));
  }
  let openMenuAnchor=null;
  function placeMenu(menu,anchor){
    menu.hidden=false;menu.style.left="0px";menu.style.top="0px";
    openMenuAnchor={menu,anchor};
    const box=anchor.getBoundingClientRect(),size=menu.getBoundingClientRect();
    let left=Math.min(box.right+6,innerWidth-size.width-8);
    if(left<8)left=8;
    let top=Math.min(box.top,innerHeight-size.height-8);
    if(top<8)top=8;
    menu.style.left=left+"px";menu.style.top=top+"px";
  }
  function toggleSelected(chat){
    state.selected=state.selected.includes(chat.id)?state.selected.filter(id=>id!==chat.id):[...state.selected,chat.id];
    renderChatLists();if(state.page==="chats")renderChatList();
  }
  function syncSelectBars(){
    const n=state.selected.length;
    [["chatSelectBar","chatSelectCount"],["chatSelectBarPage","chatSelectCountPage"]].forEach(([barId,countId])=>{
      const bar=$(barId);if(!bar)return;
      bar.hidden=!state.selecting;
      const count=$(countId);if(count)count.textContent=n+(n===1?" chat selected":" chats selected");
    });
    $("chatSelectToggle")?.classList.toggle("p",state.selecting);
    $("chatSelectToggle")?.setAttribute("aria-pressed",String(state.selecting));
  }
  function applySelection(action){
    if(action==="cancel"){state.selecting=false;state.selected=[];renderChatLists();if(state.page==="chats")renderChatList();return;}
    const chosen=state.chats.filter(chat=>state.selected.includes(chat.id));
    if(!chosen.length){state.selecting=false;state.selected=[];renderChatLists();return;}
    if(action==="delete"){
      if(!window.confirm(chosen.length===1?"Delete this chat? It cannot be restored.":"Delete "+chosen.length+" chats? They cannot be restored."))return;
      state.deletedChats ||= {};
      chosen.forEach(chat=>{state.deletedChats[chat.id]=Date.now();const run=state.activeRuns.get(chat.id);if(run){run.controller.abort();state.activeRuns.delete(chat.id);}});syncCurrentRun();
      state.chats=state.chats.filter(chat=>!state.selected.includes(chat.id));
      if(chosen.includes(state.chat)){state.chat=blankChat();renderChat();}
      toast(chosen.length===1?"Chat deleted":chosen.length+" chats deleted");
    }
    if(action==="archive"){
      chosen.forEach(chat=>{chat.archived=true;chat.pinned=false;});
      toast(chosen.length===1?"Chat archived":chosen.length+" chats archived");
    }
    state.selecting=false;state.selected=[];
    persistChats();renderChatLists();if(state.page==="chats")renderChatList();
  }
  function ago(time){
    const minutes=Math.floor((Date.now()-time)/60000);
    if(minutes<1)return "just now";
    const [n,unit]=minutes<60?[minutes,"minute"]:minutes<1440?[Math.floor(minutes/60),"hour"]:[Math.floor(minutes/1440),"day"];
    return n+" "+unit+(n===1?"":"s")+" ago";
  }
  function chatRow(chat){
    const running=state.activeRuns.has(chat.id)||chat.runStatus==="running";
    const row=document.createElement("div");row.className="recentrow"+(chat===state.chat?" on":"")+(chat.mode==="swarm"?" is-swarm":"")+(running?" is-running":"");
    if(state.selecting){
      const box=document.createElement("input");box.type="checkbox";box.className="chatcheck";
      box.checked=state.selected.includes(chat.id);box.setAttribute("aria-label","Select "+chat.title);
      box.addEventListener("change",()=>toggleSelected(chat));row.append(box);
    }
    const b=document.createElement("button");b.type="button";b.className="recent"+(chat===state.chat?" on":"");b.title=chat.title||"Untitled chat";
    if(chat.pinned)b.append(icon("pin"));
    b.append(providerText("span",chat.title||"Untitled chat"));
    if(chat.mode==="swarm"){
      const status=providerText("small",running?(chat.runProgress||"Swarm is working"):(chat.runStatus==="error"?"Run failed":chat.runStatus==="stopped"?"Stopped":"Swarm run"));
      status.className="recent-run-status";
      if(running){const dot=providerText("span","");dot.className="recent-run-dot";dot.setAttribute("aria-label","Running");b.append(dot);}
      b.append(status);
    }else if(running){const status=providerText("small","Generating…");status.className="recent-run-status";b.append(status);}
    b.addEventListener("click",()=>{if(state.selecting)toggleSelected(chat);else openChat(chat);});
    row.append(b);
    if(!state.selecting){
      const more=iconButton("dots",t2("chats.actions","Chat actions"),()=>openChatMenu(chat,more));
      more.classList.add("chat-more");more.setAttribute("aria-haspopup","menu");more.setAttribute("aria-expanded","false");
      row.append(more);
    }
    return row;
  }
  function renderChatLists(){
    if(document.hidden){chatListsDirty=true;return;}
    chatListsDirty=false;
    const box=$("recentChats");if(!box)return;
    box.replaceChildren();
    document.body.classList.toggle("in-chat",state.chat.messages.length>0);
    const group=$("recentsGroup");
    if(group)group.classList.toggle("collapsed",state.recentsCollapsed);
    $("recentsToggle")?.setAttribute("aria-expanded",String(!state.recentsCollapsed));
    const live=state.chats.filter(chat=>!chat.archived);
    const pinned=sortChats(live.filter(chat=>chat.pinned));
    const rest=sortChats(live.filter(chat=>!chat.pinned));
    const shown=state.recentsExpanded?rest:rest.slice(0,RECENT_LIMIT);
    if(!live.length){const empty=providerText("div","Your chats will show up here.");empty.className="recents-empty";box.append(empty);}
    if(pinned.length){
      const label=document.createElement("div");label.className="recent-group";label.append(icon("pin"),providerText("span",t2("chats.pinned","Pinned")));
      box.append(label);pinned.forEach(chat=>box.append(chatRow(chat)));
    }
    shown.forEach(chat=>box.append(chatRow(chat)));
    const more=$("recentsMore");
    if(more){
      const hidden=rest.length-shown.length;
      more.hidden=!state.recentsExpanded&&hidden<=0;
      more.textContent=state.recentsExpanded?t2("chats.showFewer","Show fewer"):t2("chats.showAll","Show all chats ({n})",{n:rest.length});
    }
    syncSelectBars();
    renderChatList();
  }
  function renderChatList(){
    const list=$("chatList");if(!list)return;
    const query=($("chatSearch")?.value||"").trim().toLowerCase();
    const tab=state.chatsTab;
    let base=state.chats.filter(chat=>tab==="archived"?chat.archived:!chat.archived);
    if(tab==="pinned")base=base.filter(chat=>chat.pinned);
    const found=sortChats(base).filter(chat=>!query||(chat.title+" "+chat.messages.map(m=>m.display??m.content).join(" ")).toLowerCase().includes(query));
    const archived=state.chats.filter(chat=>chat.archived).length, all=state.chats.length-archived;
    const count=$("chatCount");
    if(count)count.textContent=query?found.length+(found.length===1?" matching chat":" matching chats"):tab==="archived"?archived+(archived===1?" archived chat":" archived chats"):all+(all===1?" chat":" chats")+(archived?" · "+archived+" archived":"");
    document.querySelectorAll("[data-chats-tab]").forEach(button=>{const on=button.dataset.chatsTab===tab;button.classList.toggle("on",on);button.setAttribute("aria-selected",String(on));});
    const select=$("chatSortSelect");if(select)select.value=state.chatView.sort;
    syncSelectBars();
    list.replaceChildren();
    if(!found.length){const empty=providerText("div",query?"No chats match your search.":tab==="archived"?"Nothing in the archive.":tab==="pinned"?"No pinned chats yet.":"No chats yet.");empty.className="empty";list.append(empty);return;}
    found.forEach(chat=>{
      const row=document.createElement("div");row.className="chatitem";
      if(state.selecting){
        const box=document.createElement("input");box.type="checkbox";box.className="chatcheck";
        box.checked=state.selected.includes(chat.id);box.setAttribute("aria-label","Select "+chat.title);
        box.addEventListener("change",()=>toggleSelected(chat));row.append(box);
      }
      const open=document.createElement("button");open.type="button";open.className="open";
      const modeLabel=window.MonsterI18n?.t(chat.mode==="agent"?"history.modeAgent":chat.mode==="swarm"?"history.modeSwarm":"history.modeChat")||(chat.mode==="agent"?"Agent":chat.mode==="swarm"?"Swarm":"Chat");
      open.append(providerText("b",chat.title||"Untitled chat"),providerText("small",modeLabel+" · "+chatSize(chat)+" messages · Last message "+ago(chat.updated)+(chat.archived?" · Archived":"")));
      open.addEventListener("click",()=>{if(state.selecting)toggleSelected(chat);else openChat(chat);});
      row.append(open);
      if(!state.selecting){
        const more=iconButton("dots",t2("chats.actions","Chat actions"),()=>openChatMenu(chat,more));
        more.classList.add("chat-more");more.setAttribute("aria-haspopup","menu");more.setAttribute("aria-expanded","false");
        row.append(more);
      }
      list.append(row);
    });
  }
  function updateGreeting(){
    const hour=new Date().getHours();
    let greeting=hour<5||hour>=23?"Up late?":hour<12?"Good morning":hour<18?"Good afternoon":"Good evening";
    let displayName="";try{displayName=localStorage.getItem("aimonster-display-name")||"";}catch{}
    $("greeting").textContent=state.chat.temp?"Temporary chat":greeting+(displayName?", "+displayName:"");
  }
  function renderChat(){
    chatRenderPending=false;
    const {messages,temp}=state.chat;
    $("chatWrap").classList.toggle("is-empty",!messages.length);
    $("chatWrap").classList.toggle("is-temp",Boolean(temp));
    $("tempChat").setAttribute("aria-pressed",String(Boolean(temp)));
    $("chatTitle").textContent=messages.length?(temp?"Temporary chat":state.chat.title):"";
    el.prompt.placeholder=messages.length?"Reply...":"How can I help you today?";
    updateGreeting();
    el.stream.replaceChildren();
    messages.forEach(m=>appendMessage(m));
    const active=state.activeRuns.get(state.chat.id);
    if(active)appendMessage({role:"assistant",content:active.text||""},true);
    resizePrompt();
    el.stream.scrollTop=el.stream.scrollHeight;
    renderChatLists();
  }
  const fileChip=(name)=>{const chip=document.createElement("span");chip.className="attachment";chip.append(icon("file"),providerText("span",name));return chip;};
  function appendMessage(message,busy){
    const user=message.role==="user",row=document.createElement("div");row.className="msg "+(user?"u":"a")+(busy?" busy":"");
    const bubble=document.createElement("div");bubble.className="bub"+(user?"":" prose");
    if(user){(message.files||[]).forEach(name=>bubble.append(fileChip(name)));bubble.append(message.display??message.content);row.append(bubble);}
    else{
      window.MonsterMarkdown.render(bubble,message.content);
      const spark=document.createElement("img");spark.src="assets/monster-mark.png";spark.alt="";spark.className="spark";
      row.append(bubble);if(!busy)row.append(messageActions(message));row.append(spark);
    }
    el.stream.append(row);return row;
  }
  function messageActions(message){
    const acts=document.createElement("div");acts.className="acts";
    if(!message.failed)acts.append(iconButton("copy","Copy",()=>copyText(message.content)));
    acts.append(iconButton("retry","Retry",()=>retry(message)));
    acts.append(iconButton("branch","Branch from here",()=>branchChat(state.chat,state.chat.messages.indexOf(message))));
    if(message.meta){
      const meta=String(message.meta),slash=meta.indexOf("/");
      const hasProvider=message.metaHasProvider===true || (message.metaHasProvider===undefined && source()!=="custom" && slash>0);
      if(hasProvider&&slash>0){
        const provider=meta.slice(0,slash),model=meta.slice(slash+1),group=providerText("span","");
        group.className="message-provenance";
        const providerLink=document.createElement("button");providerLink.type="button";providerLink.textContent="provider: "+provider;
        providerLink.title="Find "+provider+" in Models";providerLink.addEventListener("click",()=>window.MonsterApi?.openModelProvider(provider));
        const divider=providerText("span","·");divider.className="provenance-divider";
        const modelLink=document.createElement("button");modelLink.type="button";modelLink.textContent="model: "+model;
        modelLink.title="Find this model in Models";modelLink.addEventListener("click",()=>window.MonsterApi?.openModelEntry(meta));
        group.append(providerLink,divider,modelLink);
        if(message.stopped)group.append(providerText("span","· stopped"));
        acts.append(group);
      }else{
        const label=providerText("span","model: "+meta+(message.stopped?" · stopped":""));
        label.className="message-provenance-static";
        acts.append(label);
      }
    }
    return acts;
  }
  function retry(message){
    if(state.activeRuns.has(state.chat.id))return;
    const messages=state.chat.messages,at=messages.indexOf(message);
    if(at>=0)messages.splice(at);
    generate();
  }
  function recordActivity(item){
    state.activity.unshift({...item,id:item.id||((crypto.randomUUID&&crypto.randomUUID())||Date.now().toString(36)+"-"+Math.random().toString(36).slice(2,8))});
    state.activity=state.activity.slice(0,ACTIVITY_LIMIT);persistActivity();
    providers.setUsageHistory?.(state.activity);renderActivity();updateOverview();
  }
  async function readStream(response,onText,onModel=()=>{}){
    if(!/event-stream/i.test(response.headers.get("content-type")||"")||!response.body?.getReader){
      const body=await response.text();let data;
      try{data=JSON.parse(body);}catch{data=null;}
      if(data){
        if(data.error)throw new Error(data.error.message||String(data.error));
        if(typeof data.model==="string"&&data.model)onModel(data.model);
        const content=data.choices?.[0]?.message?.content??"";
        onText(typeof content==="string"?content:JSON.stringify(content));return;
      }
      body.split(/\r?\n/).forEach(line=>streamLine(line,onText,onModel));return;
    }
    const reader=response.body.getReader(),decoder=new TextDecoder();let buffer="",done=false;
    while(!done){
      const part=await reader.read();done=part.done;buffer+=decoder.decode(part.value||new Uint8Array(),{stream:!done});
      const lines=buffer.split(/\r?\n/);buffer=done?"":lines.pop()||"";
      lines.forEach(line=>streamLine(line,onText,onModel));
    }
  }
  function streamLine(line,onText,onModel=()=>{}){
    if(!line.startsWith("data:"))return;
    const payload=line.slice(5).trim();if(!payload||payload==="[DONE]")return;
    let event;try{event=JSON.parse(payload);}catch{return;}
    if(event.error)throw new Error(event.error.message||"Streaming response failed.");
    if(typeof event.model==="string"&&event.model)onModel(event.model);
    const delta=event.choices?.[0]?.delta?.content;
    if(typeof delta==="string")onText(delta);
    else if(Array.isArray(delta))onText(delta.filter(x=>x.type==="text").map(x=>x.text||"").join(""));
  }
  function renderFiles(){
    const box=$("attachments");box.replaceChildren();
    state.files.forEach(file=>{const chip=fileChip(file.name);chip.append(iconButton("x","Remove "+file.name,()=>{state.files=state.files.filter(f=>f!==file);renderFiles();}));box.append(chip);});
    updateSendButton();
  }
  async function addFiles(list){
    for(const file of list){
      if(file.size>MAX_FILE_BYTES){toast(file.name+" is larger than 200 KB");continue;}
      const text=await file.text();
      if(text.includes("\0")||text.includes("\uFFFD")){toast(file.name+" is not a text file");continue;}
      state.files.push({name:file.name,text});
    }
    renderFiles();el.prompt.focus();
  }
  function updateSendButton(){
    const running=Boolean(state.chat&&state.activeRuns.has(state.chat.id));
    const b=$("sendButton");b.classList.toggle("busy",running);
    b.setAttribute("aria-label",running?"Stop response":"Send message");
    b.disabled=!running&&!el.prompt.value.trim()&&!state.files.length;
  }
  function syncCurrentRun(){
    state.abort=state.chat?state.activeRuns.get(state.chat.id)||null:null;
    state.loading=Boolean(state.abort);
    updateSendButton();
  }
  function notifyRequestFailure(error,from){
    if(!error||error.name==="AbortError")return;
    const message=String(error.message||error);
    const network=error instanceof TypeError||/failed to fetch|networkerror|network request failed|connection refused|econn|offline|cannot reach|not reachable/i.test(message);
    if(from==="router"&&/HTTP 50[234]|bad gateway|service unavailable|gateway timeout|router.*disconnected/i.test(message)) { /* notify below */ } else if(!network)return;
    const title=from==="router"?"Local Router disconnected":"Provider or internet unavailable";
    window.MonsterNotifications?.notify("error",title,friendlyError(error,from));
  }
  function resizePrompt(){el.prompt.style.height="auto";el.prompt.style.height=Math.min(el.prompt.scrollHeight,320)+"px";updateSendButton();}
  function ready(){
    if(source()==="multi"){
      if(providers.active().length)return true;
      openSettings("providers");toast("Turn on a provider first");return false;
    }
    if(!currentModel()){toast("Choose a model in the model selector.");return false;}
    try{secureBase();}catch(e){openSettings("providers");showResult(e.message,"error");return false;}
    return true;
  }
  async function sendMessage(){
    await catalogReady;
    if(state.activeRuns.has(state.chat.id))return;
    const prompt=el.prompt.value.trim();if(!prompt&&!state.files.length)return;
    if(!ready())return;
    const message={role:"user",content:prompt};
    if(state.files.length){
      message.display=prompt;message.files=state.files.map(f=>f.name);
      message.content=state.files.map(f=>"File: "+f.name+"\n~~~~\n"+f.text+"\n~~~~").join("\n\n")+(prompt?"\n\n"+prompt:"");
    }
    state.chat.messages.push(message);state.files=[];renderFiles();
    el.prompt.value="";resizePrompt();touchChat(state.chat);
    generate();
  }
  async function generate(){
    if(!state.chat||state.activeRuns.has(state.chat.id)||!ready())return;
    const chat=state.chat,model=currentModel(),requestSource=source(),controller=new AbortController();
    const run={chat,controller,text:"",step:"",started:performance.now()};
    state.activeRuns.set(chat.id,run);syncCurrentRun();renderChat();
    const started=run.started;let text="",frame=0,failure=null,served=model,providerKnown=false;
    // Stream data is kept per chat. Painting is skipped while another view or tab is active.
    const paint=()=>{
      frame=0;if(state.chat!==chat||state.page!=="playground"||playgroundMode()!=="chat"||document.hidden)return;
      const bubble=el.stream.querySelector(".msg.busy .bub");if(!bubble)return;
      const follow=el.stream.scrollHeight-el.stream.scrollTop-el.stream.clientHeight<80;
      window.MonsterMarkdown.render(bubble,text);if(follow)el.stream.scrollTop=el.stream.scrollHeight;
    };
    try{
      const messages=chat.messages.map(m=>({role:m.role,content:m.content})),tools=await accountTools();
      if(tools.length){
        const answer=await window.MonsterConnections.converse({request:routerAdmin,list:tools,messages,signal:controller.signal,
          onStep:name=>{run.step="Using "+name.replace(/_/g," ")+"…";if(state.chat===chat&&state.page==="playground"&&playgroundMode()==="chat"&&!document.hidden){const bubble=el.stream.querySelector(".msg.busy .bub");if(bubble)bubble.textContent=run.step;}},
          call:async(body,signal)=>{const effort=window.MonsterFeatures?.reasoningEffort(model);const r=await requestChat({model,...body,...(effort?{reasoning_effort:effort}:{})},signal);served=r.served;providerKnown=Boolean(r.providerKnown);const data=await r.response.json();if(data.error)throw new Error(data.error.message||String(data.error));served=qualifyServedModel(served,data.model,providerKnown);return data;}});
        text=answer.text;
      }else{
        const effort=window.MonsterFeatures?.reasoningEffort(model);const answer=await requestChat({model,messages,stream:true,...(effort?{reasoning_effort:effort}:{})},controller.signal);
        served=answer.served;providerKnown=Boolean(answer.providerKnown);
        await readStream(answer.response,part=>{text+=part;run.text=text;if(!frame&&!document.hidden&&state.page==="playground"&&playgroundMode()==="chat"&&state.chat===chat)frame=requestAnimationFrame(paint);},actual=>{
          const resolved=String(actual||"").trim();if(!resolved)return;
          if(source()==="router"&&resolved.includes("/"))providerKnown=true;
          served=qualifyServedModel(served,resolved,providerKnown);
        });
      }
    }catch(error){failure=error;}
    cancelAnimationFrame(frame);
    const stopped=controller.signal.aborted,ok=!failure||stopped,duration=Math.round(performance.now()-started);
    if(state.activeRuns.get(chat.id)===run)state.activeRuns.delete(chat.id);
    syncCurrentRun();
    if(text||ok&&!stopped)chat.messages.push({role:"assistant",content:text||"(The model returned an empty response.)",meta:served,metaHasProvider:providerKnown,...(stopped||failure?{stopped:true}:{})});
    if(chat.temp||state.chats.includes(chat))touchChat(chat);
    if(state.chat===chat){if(!document.hidden&&state.page==="playground"&&playgroundMode()==="chat")renderChat();else chatRenderPending=true;}
    if(ok){if(!stopped){
      state.connected=true;recordActivity({at:new Date().toISOString(),model:served,ok:true,duration});
      if(document.hidden||state.page!=="playground"||playgroundMode()!=="chat"||state.chat!==chat){
        window.MonsterNotifications?.notify("chat","Your chat is ready",chat.title||chatTitle(chat.messages[0])||"The response has finished.",{actionLabel:"Open chat",tag:"chat-ready-"+chat.id,onClick:()=>openChat(chat)});
      }
    }}
    else{
      const detail=friendlyError(failure,requestSource);
      if(state.chat===chat){const row=appendMessage({role:"assistant",content:detail,failed:true});row.classList.add("error");el.stream.scrollTop=el.stream.scrollHeight;}
      notifyRequestFailure(failure,requestSource);
      recordActivity({at:new Date().toISOString(),model:served,ok:false,error:detail,duration});
      if(source()!=="multi")state.connected=false;
    }
    updateConnection();
    if(!document.hidden&&state.page==="playground"&&playgroundMode()==="chat")el.prompt.focus();
  }
  function activityIcon(name){
    const paths={
      clock:'<circle cx="12" cy="12" r="8.5"/><path d="M12 7v5l3 2"/>',
      model:'<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M8 9h8M8 13h5M8 17h3"/>',
      success:'<circle cx="12" cy="12" r="9"/><path d="m8 12 2.5 2.5L16 9"/>',
      failed:'<circle cx="12" cy="12" r="9"/><path d="m9 9 6 6m0-6-6 6"/>',
      duration:'<circle cx="12" cy="13" r="8"/><path d="M9 2h6M12 5V3m0 10 3-2"/>'
    };
    const svg=document.createElementNS("http://www.w3.org/2000/svg","svg");
    svg.setAttribute("viewBox","0 0 24 24");svg.setAttribute("aria-hidden","true");svg.setAttribute("focusable","false");
    svg.innerHTML=paths[name]||paths.model;return svg;
  }
  function renderActivity(){
    const records=state.activity;
    const ok=records.filter(x=>x.ok).length,failed=records.length-ok;
    $("activityTotal").textContent=records.length;
    $("activityOk").textContent=ok;
    $("activityFailed").textContent=failed;
    $("activityModels").textContent=new Set(records.map(x=>x.model)).size;
    const frequency=new Map();
    records.forEach(item=>{const model=String(item.model||"");if(model&&model!=="auto")frequency.set(model,(frequency.get(model)||0)+1);});
    const top=[...frequency.entries()].sort((a,b)=>b[1]-a[1])[0];
    const mostButton=$("activityMostUsed"),mostValue=$("activityMostUsedValue");
    if(mostButton){
      mostButton.disabled=!top;
      mostButton.textContent=activityTopModelOnly
        ?(window.MonsterI18n?.t("activity.clearModelFilter")||"Clear model filter")
        :(window.MonsterI18n?.t("activity.mostUsed")||"Most used model");
      mostButton.setAttribute("aria-pressed",String(activityTopModelOnly));
    }
    if(mostValue)mostValue.textContent=top?top[0]+" · "+top[1]+" "+(window.MonsterI18n?.t("activity.requests")||"requests"):"";
    const body=$("activityList");if(!body)return;body.replaceChildren();
    let visible=records.filter(item=>{
      if(activityStatusFilter==="success"&&!item.ok)return false;
      if(activityStatusFilter==="failed"&&item.ok)return false;
      const duration=Math.max(0,Number(item.duration)||0);
      if(activityDurationFilter==="under1"&&duration>=1000)return false;
      if(activityDurationFilter==="1to5"&&(duration<1000||duration>=5000))return false;
      if(activityDurationFilter==="5to15"&&(duration<5000||duration>=15000))return false;
      if(activityDurationFilter==="over15"&&duration<15000)return false;
      if(activityTopModelOnly&&activityTopModel&&item.model!==activityTopModel)return false;
      return true;
    });
    const translate=(key,fallback,values)=>window.MonsterI18n?.t(key,values)||fallback;
    const count=$("activityVisibleCount");if(count)count.textContent=translate("activity.shown","{count} shown",{count:visible.length});
    if(!visible.length){const tr=document.createElement("tr"),td=document.createElement("td");td.colSpan=4;const empty=document.createElement("div");empty.className="empty";empty.textContent=translate("activity.noMatches","No requests match these filters.");td.append(empty);tr.append(td);body.append(tr);return;}
    visible.forEach(item=>{
      const tr=document.createElement("tr");
      const cell=(name,label,value)=>{const td=document.createElement("td");td.className="activity-cell";const icon=document.createElement("span");icon.className="activity-cell-icon";icon.append(activityIcon(name));const text=document.createElement("span");text.textContent=value;td.append(icon,text);if(label)td.setAttribute("aria-label",label+": "+value);return td;};
      const time=cell("clock",translate("activity.time","Time"),new Date(item.at).toLocaleTimeString());
      const model=cell("model",translate("activity.model","Model"),item.model);model.lastChild.className="activity-model-name";
      const status=document.createElement("td");status.className="activity-cell";
      const statusIcon=document.createElement("span");statusIcon.className="activity-cell-icon "+(item.ok?"is-success":"is-failed");statusIcon.append(activityIcon(item.ok?"success":"failed"));
      const chip=document.createElement("span");chip.className="chip "+(item.ok?"ok":"bad");chip.textContent=item.ok?translate("activity.success","Success"):translate("activity.failedLabel","Failed");status.append(statusIcon,chip);
      const duration=cell("duration",translate("activity.duration","Duration"),Math.max(0,Number(item.duration)||0)+" ms");
      tr.append(time,model,status,duration);body.append(tr);
    });
  }
  async function pingWebsiteHosting() {
    const value = $("sitePingValue"), detail = $("sitePingDetail"), card = $("sitePingCard");
    if (!value || !detail || !card) return;
    value.textContent = "Checking…";
    card.classList.remove("is-online", "is-offline");
    const started = performance.now();
    try {
      const url = new URL("version.json", location.href);
      url.searchParams.set("ping", String(Date.now()));
      const response = await fetch(url.href, { cache: "no-store", signal: AbortSignal.timeout(6000) });
      if (!response.ok) throw new Error("HTTP " + response.status);
      const version = await response.json();
      const elapsed = Math.max(0, Math.round(performance.now() - started));
      value.textContent = "Online · " + elapsed + " ms";
      detail.textContent = "GitHub Pages responded · " + (version.build || "version checked");
      card.classList.add("is-online");
    } catch (error) {
      value.textContent = "Unreachable";
      detail.textContent = "Could not reach this website (" + String(error.message || "network error").slice(0, 70) + ")";
      card.classList.add("is-offline");
    }
  }
  async function loadRouterStatus(){
    pingWebsiteHosting();
    $("routerStats").innerHTML='<div class="card cb router-placeholder"><p class="muted">Checking Router status…</p></div>';
    try{
      if(!state.keys.router)throw new Error("Connect the local server first: Settings → Local server.");
      const s=await routerAdmin("status");
      const values=[["Providers with keys",s.providers_with_keys],["Available models",s.models],["Healthy routes",s.healthy_targets],["Uptime",Math.floor((s.uptime_s||0)/60)+" min"]];
      const box=$("routerStats");box.replaceChildren();
      values.forEach(([label,value])=>{const card=document.createElement("div");card.className="card kpi";const icon=document.createElement("span");icon.className="ic";icon.append(activityIcon("model"));const body=document.createElement("div");const b=document.createElement("b");b.textContent=value??"—";const span=document.createElement("span");span.textContent=label;body.append(b,span);card.append(icon,body);box.append(card);});
      $("routerEndpoint").textContent=state.config.routerBase;$("routerModel").textContent=state.config.models.router;$("routerAuth").textContent="Authorized · v"+(s.version||"");
    }catch(error){
      const box=$("routerStats");box.replaceChildren();const card=document.createElement("div");card.className="card cb router-placeholder";const h=document.createElement("h2");h.textContent="Router status unavailable";const p=document.createElement("p");p.className="muted";p.textContent=friendlyError(error,"router");const b=document.createElement("button");b.className="btn mt";b.textContent="Open Settings";b.onclick=()=>openSettings("local");card.append(h,p,b);box.append(card);
      $("routerAuth").textContent="Not tested";
    }
  }
  function clearHistory(){for(const run of state.activeRuns.values())run.controller.abort();state.activeRuns.clear();syncCurrentRun();state.deletedChats ||= {};for(const chat of state.chats)state.deletedChats[chat.id]=Date.now();state.chats=[];state.chat=blankChat();persistChats();renderChat();toast("Chat history cleared");}
  function clearSettings(){
    providers.clear();keysByBase.clear();window.MonsterConnections.forget();
    resetSync();state.config=blankConfig();state.keys={router:"",custom:""};state.routerProviders=null;state.customChains=[];state.models=[];state.connected=false;
    $("localBadge").textContent="Not checked";$("localBadge").className="chip";
    ["routerResult","connectionResult"].forEach(id=>$(id).classList.add("hide"));
    showSettings();saveSettings();populateModelSelect();renderModels();renderCustomChains();toast("Providers are off and keys are deleted");
  }
  function afterProviderChange(){
    refreshBrowserModels();updateConnection();
    if(state.page==="overview")updateOverview();
    if(state.page==="models")renderModels();
    if(state.page==="playground")populateModelSelect();
    if((state.page==="playground"&&playgroundMode()==="agent")||state.page==="swarm")window.dispatchEvent(new Event("free-monster:models"));
    browserList?.draw();
  }
  const maskKey=(key)=>key.length>12?key.slice(0,4)+"…"+key.slice(-4):"••••";
  const describe=(count,limit)=>plural(count,"model")+(limit?" · "+String(limit).slice(0,90):"");
  const CUSTOM_API_SLUG="aimonster:custom-api";
  // The same list for both places: providers called from this browser, and those of the local server.
  const browserSource={
    testsWithoutKey:true,
    items:()=>providers.all.map(p=>({slug:p.slug,name:p.name,meta:describe(providers.modelCount(p),p.rate_limit),on:providers.ready(p),noKey:providers.noKey(p),
      keys:providers.keyOf(p.slug)?[{id:"key",text:"Browser · "+maskKey(providers.keyOf(p.slug))}]:[],keyUrl:p.website||p.openai_base_url,website:p.website,signIn:p.slug==="openrouter"?openRouterSignIn:null})),
    toggle(slug,on){providers.toggle(slug,on);afterProviderChange();},
    async addKey(slug,key){
      const before=providers.keyOf(slug);providers.setKey(slug,key);const result=await providers.test(slug);
      if(result.status===401){providers.setKey(slug,"");providers.toggle(slug,false);result.text="The provider rejected this key, so it was not saved. "+result.text;}
      else if(!result.ok)result.text="The key is saved, but the test failed. "+result.text;
      if(result.status===401)noteKey(slug,key,"");else noteKey(slug,before,key);
      afterProviderChange();return result;
    },
    removeKey(slug){noteKey(slug,providers.keyOf(slug),"");providers.setKey(slug,"");afterProviderChange();},
    test:(slug)=>providers.test(slug)
  };
  const ROUTER_SIGN_IN={openrouter:"openrouter","huggingface-router":"huggingface"};
  // OpenRouter gives this page a key of its own (PKCE, no registration): the user leaves for its page and comes back here with a one-time code.
  const base64url=(bytes)=>btoa(String.fromCharCode(...bytes)).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"");
  async function openRouterSignIn(){
    const random=()=>base64url(crypto.getRandomValues(new Uint8Array(32))),verifier=random(),token=random();
    const challenge=base64url(new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(verifier))));
    sessionStorage.setItem(SIGN_IN_STORAGE,JSON.stringify({verifier,state:token}));
    location.assign("https://openrouter.ai/auth?"+new URLSearchParams({callback_url:location.origin+location.pathname,code_challenge:challenge,code_challenge_method:"S256",state:token,key_label:"AI Monster"}));
    return {text:"Opening OpenRouter…"};
  }
  async function finishOpenRouterSignIn(){
    const query=new URLSearchParams(location.search),code=query.get("code");
    let saved=null;try{saved=JSON.parse(sessionStorage.getItem(SIGN_IN_STORAGE));sessionStorage.removeItem(SIGN_IN_STORAGE);}catch{}
    if(!code)return;
    history.replaceState(null,"",location.pathname+"#providers");navigate("providers");
    if(!saved||query.get("state")!==saved.state){toast("This sign-in was not started here. Try again.");return;}
    try{
      const response=await fetch("https://openrouter.ai/api/v1/auth/keys",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({code,code_verifier:saved.verifier,code_challenge_method:"S256"})});
      const data=await response.json().catch(()=>({}));
      if(!response.ok||!data.key)throw new Error(data.error?.message||"HTTP "+response.status);
      await catalogReady;noteKey("openrouter",providers.keyOf("openrouter"),data.key);providers.setKey("openrouter",data.key);afterProviderChange();showProviders();toast("OpenRouter is connected");
    }catch(error){toast("OpenRouter sign-in failed: "+error.message);}
  }
  const routerProvider=(slug)=>state.routerProviders?.find(p=>p.slug===slug);
  // The router's own model list depends on what is on.
  let routerModelsTimer;const refreshRouterModels=()=>{clearTimeout(routerModelsTimer);routerModelsTimer=setTimeout(async()=>{
    try{const response=await fetch(secureBase("router")+"/models",{headers:headers(false,"router")}),data=await response.json();if(response.ok&&source()==="router"&&Array.isArray(data.data)){state.models=data.data;if(state.page==="models")renderModels();if(state.page==="playground")populateModelSelect();if(state.page==="overview")updateOverview();if((state.page==="playground"&&playgroundMode()==="agent")||state.page==="swarm")window.dispatchEvent(new Event("free-monster:models"));}}catch{}
  },600);};
  const routerSource={
    items:()=>(state.routerProviders||[]).map(p=>({slug:p.slug,name:p.name,meta:describe(p.chat_models,p.needs?.length&&!p.has_account_id?"needs an account ID: add it in the router dashboard":p.rate_limit),
      on:p.enabled&&(p.keys.length>0||p.guest&&p.guest_enabled),noKey:p.guest,keys:p.keys.map(k=>({id:"router:"+k.id,text:"Local · "+k.masked,bad:k.invalid})),keyUrl:p.website||p.base_url,website:p.website||p.base_url,
      signIn:ROUTER_SIGN_IN[p.slug]?async()=>{await window.MonsterConnections.signIn(routerAdmin,ROUTER_SIGN_IN[p.slug]);await loadRouterProviders();refreshRouterModels();return {ok:true,text:"Signed in"};}:null})),
    async toggle(slug,on){
      const p=routerProvider(slug);if(!p)return;
      await routerAdmin("providers/toggle","POST",{provider:slug,enabled:on});p.enabled=on;
      if(on&&p.guest&&!p.keys.length&&!p.guest_enabled){await routerAdmin("providers/toggle","POST",{provider:slug,guest:true});p.guest_enabled=true;}
      refreshRouterModels();
    },
    async addKey(slug,key){
      const r=await routerAdmin("keys","POST",{provider:slug,key});await loadRouterProviders();refreshRouterModels();syncKeys();
      return !r.test?{ok:true,text:"Key saved"}:r.test.ok?{ok:true,text:"The key works"}:{ok:false,text:"The key is saved, but the test failed. "+(r.test.error||"")};
    },
    async removeKey(slug,id){await routerAdmin("keys","DELETE",{provider:slug,id});await loadRouterProviders();refreshRouterModels();syncKeys();},
    async test(slug){
      const {results=[]}=await routerAdmin("keys/test","POST",{provider:slug});await loadRouterProviders();
      if(!results.length)return {ok:false,text:"Turn it on to test the key"};
      const bad=results.find(r=>!r.ok);return bad?{ok:false,text:bad.error||"The key does not work"}:{ok:true,text:"The key works"};
    }
  };
  const combinedProviderSource={
    testsWithoutKey:true,
    items(){
      const merged=new Map();
      for(const item of browserSource.items())merged.set(item.slug,{...item,browser:true,keys:[...item.keys],website:item.website||item.keyUrl});
      for(const local of routerSource.items()){
        const current=merged.get(local.slug);
        if(!current){merged.set(local.slug,{...local,local:true,keys:[...local.keys]});continue;}
        current.local=true;current.on=Boolean(current.on||local.on);current.noKey=Boolean(current.noKey||local.noKey);
        current.keys=window.MonsterProviders.mergeProviderKeys(current.keys,local.keys);current.website=current.website||local.website;current.keyUrl=current.keyUrl||local.keyUrl;
        current.signIn=local.signIn||current.signIn;
        if(!current.meta)current.meta=local.meta;
      }
      if(state.config.customBase){
        let website="",name="Custom endpoint";
        try{const endpoint=new URL(state.config.customBase);website=endpoint.origin;name=endpoint.hostname;}catch{}
        merged.set(CUSTOM_API_SLUG,{
          slug:CUSTOM_API_SLUG,name:"Custom API · "+name,meta:"OpenAI-compatible endpoint",
          on:source()==="custom"&&state.connected,noKey:false,optionalKey:true,manualOnly:true,
          keys:state.keys.custom?[{id:"custom-api",text:"Custom · "+maskKey(state.keys.custom)}]:[],
          website
        });
      }
      return [...merged.values()].sort((a,b)=>Number(b.on)-Number(a.on)||a.name.localeCompare(b.name));
    },
    async toggle(slug,on){
      if(slug===CUSTOM_API_SLUG){
        if(on)return connect("custom",false);
        if(source()==="custom")setSource("multi");
        browserList?.draw();return {ok:true,text:"Custom endpoint turned off"};
      }
      const local=state.keys.router&&routerProvider(slug),previous=local?{enabled:local.enabled,guest_enabled:local.guest_enabled}:null;
      if(providers.has(slug))providers.toggle(slug,on);
      if(local){local.enabled=on;if(on&&local.guest&&!local.keys.length)local.guest_enabled=true;}
      afterProviderChange();
      try{
        if(local)await routerSource.toggle(slug,on);
      }catch(error){
        if(local&&previous){local.enabled=previous.enabled;local.guest_enabled=previous.guest_enabled;}
        if(providers.has(slug))providers.toggle(slug,!on);
        afterProviderChange();
        throw error;
      }
    },
    async addKey(slug,key){
      if(slug===CUSTOM_API_SLUG){
        state.keys.custom=key;el.key.custom.value=key;saveSettings();
        return connect("custom",false);
      }
      if(providers.has(slug)){
        const result=await browserSource.addKey(slug,key);
        if(result.status!==401&&state.config.syncKeys&&state.keys.router)await syncKeys(true);
        return result;
      }
      if(state.keys.router&&routerProvider(slug))return routerSource.addKey(slug,key);
      return {ok:false,text:"This provider is not available in the connected catalog."};
    },
    async removeKey(slug,id){
      if(slug===CUSTOM_API_SLUG){
        state.keys.custom="";el.key.custom.value="";saveSettings();
        return connect("custom",true);
      }
      if(String(id).startsWith("router:"))return routerSource.removeKey(slug,String(id).slice(7));
      return browserSource.removeKey(slug);
    },
    async test(slug){
      if(slug===CUSTOM_API_SLUG)return connect("custom",true);
      if(providers.has(slug)&&providers.keyOf(slug))return browserSource.test(slug);
      if(state.keys.router&&routerProvider(slug))return routerSource.test(slug);
      return {ok:false,text:"Add an API key before testing this provider."};
    }
  };
  async function copyText(value){
    try{await navigator.clipboard.writeText(value);toast("Copied to clipboard");}
    catch{toast("Clipboard access is unavailable in this browser");}
  }
  function showOs(os){
    document.querySelectorAll("[data-os]").forEach(b=>{b.classList.toggle("on",b.dataset.os===os);b.setAttribute("aria-pressed",String(b.dataset.os===os));});
    document.querySelectorAll("[data-os-pane]").forEach(pane=>pane.classList.toggle("hide",pane.dataset.osPane!==os));
  }
  function detectOs(){
    const platform=String(navigator.userAgentData?.platform||navigator.platform||navigator.userAgent||"");
    return /win/i.test(platform)?"windows":/mac|iphone|ipad/i.test(platform)?"macos":"linux";
  }
  async function openChatPictureInPicture(){
    const api=window.documentPictureInPicture;
    if(!api?.requestWindow){toast("Floating chat is not supported in this browser");return;}
    if(chatPipWindow&&!chatPipWindow.closed){chatPipWindow.focus();return;}
    const page=$("page-playground");
    const placeholder=document.createComment("AI Monster chat placeholder");
    page.parentNode.insertBefore(placeholder,page);
    try{
      const pip=await api.requestWindow({width:760,height:820});
      chatPipWindow=pip;
      pip.document.title="AI Monster — Chat";
      pip.document.body.append($("sprite").cloneNode(true));
      if(document.documentElement.dataset.theme)pip.document.documentElement.dataset.theme=document.documentElement.dataset.theme;
      for(const source of document.querySelectorAll('link[rel="stylesheet"]')){
        const link=pip.document.createElement("link");link.rel="stylesheet";link.href=source.href;pip.document.head.append(link);
      }
      const style=pip.document.createElement("style");
      style.textContent="#page-playground{display:block!important;height:100vh}#pipChat{display:none}.is-empty .chatbar{top:0;left:0}";
      pip.document.head.append(style);
      pip.document.body.append(page);
      navigate("chats");
      pip.addEventListener("pagehide",()=>{
        if(placeholder.isConnected)placeholder.parentNode.insertBefore(page,placeholder);
        placeholder.remove();chatPipWindow=null;navigate("playground");
      },{once:true});
      pip.focus();
    }catch(error){
      if(placeholder.isConnected)placeholder.parentNode.insertBefore(page,placeholder);
      placeholder.remove();chatPipWindow=null;
      toast("Could not open floating chat: "+(error?.message||"browser blocked the window"));
    }
  }

  function bind(){
    window.addEventListener("free-monster:navigate",event=>onPageChanged(event.detail?.page||"playground",event.detail?.mode||"chat"));
    document.querySelectorAll("[data-section]").forEach(b=>b.addEventListener("click",()=>{toggleMenus();openSettings(b.dataset.section);}));
    document.querySelectorAll("[data-view-button]").forEach(b=>b.addEventListener("click",()=>showView(b.dataset.viewButton)));
    document.querySelectorAll("[data-link-router]").forEach(b=>b.addEventListener("click",()=>linkRouter(false)));
    $("importKeys").addEventListener("click",()=>state.config.syncKeys&&state.keys.router?syncKeys(true):linkRouter(true));
    $("unlinkRouter").addEventListener("click",unlinkRouter);
    // What changed on the other side arrives when the user comes back to this page, and once a minute.
    const pull=()=>{if(!document.hidden&&Date.now()-lastSync>5000)syncKeys();};
    window.addEventListener("storage",event=>{ // disconnected or connected in another tab
      if(event.key!==KEY_STORAGE)return;
      const key=readJson(localStorage,KEY_STORAGE)?.router||"";if(key===state.keys.router)return;
      state.keys.router=el.key.router.value=key;state.config.syncKeys=Boolean(key&&readJson(localStorage,STORAGE)?.syncKeys);
      safeStore(sessionStorage,KEY_STORAGE,JSON.stringify(state.keys));
      if(key)connect("router",true);else{state.routerProviders=null;showSettings();if(state.page==="providers")showProviders();}
    });
    // Resume only schedules a tiny layout pass; network sync stays on the slow settings/provider timer.
    const resume=()=>{
      if(document.visibilityState!=="visible"||document.hidden)return;
      refreshVisibleLayout();
      if(chatListsDirty)renderChatLists();
      if(chatRenderPending&&state.page==="playground")renderChat();
      const chat=state.chat,run=chat&&state.activeRuns.get(chat.id);
      if(run&&state.page==="playground"&&playgroundMode()==="chat")requestAnimationFrame(()=>{
        if(document.hidden||state.page!=="playground"||playgroundMode()!=="chat"||state.chat!==chat)return;
        const bubble=el.stream.querySelector(".msg.busy .bub");if(!bubble)return;
        const follow=el.stream.scrollHeight-el.stream.scrollTop-el.stream.clientHeight<80;
        if(run.text)window.MonsterMarkdown.render(bubble,run.text);
        else if(run.step)bubble.textContent=run.step;
        if(follow)el.stream.scrollTop=el.stream.scrollHeight;
      });
    };
    window.addEventListener("pageshow",event=>{if(event.persisted)resume();});
    document.addEventListener("visibilitychange",()=>{if(!document.hidden)resume();});
    window.addEventListener("resize",refreshVisibleLayout,{passive:true});
    const periodicPull=()=>{if(!document.hidden&&(state.page==="providers"||state.page==="settings"))pull();};
    setInterval(periodicPull,60000);
    $("refreshConnections").addEventListener("click",openConnections);
    document.querySelectorAll(".use-accounts").forEach(b=>b.addEventListener("click",()=>{window.MonsterConnections.setEnabled(!window.MonsterConnections.enabled());showAccountsSwitch();}));
    showAccountsSwitch();
    // Provider keys from both locations are managed in one combined list.
    document.querySelectorAll("[data-os]").forEach(b=>b.addEventListener("click",()=>showOs(b.dataset.os)));
    document.querySelectorAll("[data-show]").forEach(b=>b.addEventListener("click",()=>{const input=$(b.dataset.show);input.type=input.type==="password"?"text":"password";b.textContent=input.type==="password"?"Show":"Hide";}));
    browserList=window.MonsterProviders.createList($("combinedProviders"),combinedProviderSource,{
      onError:e=>toast(friendlyError(e,state.keys.router?"router":"multi")),
      onConnected:item=>window.MonsterNotifications?.notify("success","Provider connected",item?.name||"Provider is ready"),
      onUnavailable:(item,result)=>window.MonsterNotifications?.notify("error","Provider unavailable",(item?.name?item.name+": ":"")+(result?.text||"The connection could not be completed."))
    });
    showOs(detectOs());
    document.querySelectorAll("[data-prompt]").forEach(b=>b.addEventListener("click",()=>{
      navigate("playground");el.prompt.value=b.dataset.prompt;el.prompt.focus();el.prompt.dispatchEvent(new Event("input"));
    }));
    document.querySelectorAll(".copy-literal").forEach(b=>b.addEventListener("click",()=>copyText(b.dataset.copyText)));
    document.querySelectorAll(".copy-value").forEach(b=>b.addEventListener("click",()=>copyText($(b.dataset.copy).textContent)));
    $("theme").addEventListener("click",()=>{
      const next=isDark()?"light":"dark";
      document.documentElement.dataset.theme=next;safeStore(localStorage,"fllm_theme",next);showThemeLabel();
    });
    $("toggleSidebar").addEventListener("click",()=>{
      if(matchMedia("(max-width:900px)").matches){$("sidebar").classList.remove("open");return;}
      const collapsed=$("sidebar").parentElement.classList.toggle("collapsed");safeStore(localStorage,SIDEBAR_STORAGE,collapsed?"collapsed":"open");
    });
    $("openSidebar").addEventListener("click",()=>$("sidebar").classList.add("open"));
    $("scrim").addEventListener("click",()=>$("sidebar").classList.remove("open"));
    $("accountButton").addEventListener("click",()=>toggleMenus("accountButton"));
    ["plusButton","agentPlus"].forEach(id=>$(id).addEventListener("click",()=>toggleMenus(id)));
    // Capture phase on the chat page too: it can live in the floating window's document.
    [document,$("page-playground")].forEach(target=>target.addEventListener("click",event=>{if(!event.target.closest?.(".menu,#accountButton,#plusButton,#agentPlus,#promptActionsToggle,#chatPromptSearchToggle,.prompt-search-panel,.prompt-quick-tools,.model-picker,.chat-more,#chatMenu,#recentsMenu,#recentsFilterButton")){toggleMenus();closeModelPicker();}}));
    $("page-playground").addEventListener("click",event=>{
      const target=event.target.closest?.("[data-goto]");
      if(target&&chatPipWindow){navigate(target.dataset.goto);window.focus();}
    });
    $("attachButton").addEventListener("click",()=>{toggleMenus();$("fileInput").click();});
    $("fileInput").addEventListener("change",event=>{addFiles([...event.target.files]);event.target.value="";});
    const composer=$("composer");
    composer.addEventListener("dragover",event=>{event.preventDefault();composer.classList.add("drag");});
    composer.addEventListener("dragleave",()=>composer.classList.remove("drag"));
    composer.addEventListener("drop",event=>{event.preventDefault();composer.classList.remove("drag");addFiles([...event.dataTransfer.files]);});
    $("tempChat").addEventListener("click",()=>{if(state.chat.messages.length){newChat();return;}state.chat.temp=!state.chat.temp;renderChat();el.prompt.focus();});
    $("chatSearch").addEventListener("input",renderChatList);
    $("recentsToggle")?.addEventListener("click",()=>{state.recentsCollapsed=!state.recentsCollapsed;saveChatView();renderChatLists();});
    $("recentsNew")?.addEventListener("click",()=>newChat());
    $("recentsMore")?.addEventListener("click",()=>{state.recentsExpanded=!state.recentsExpanded;saveChatView();renderChatLists();});
    $("recentsFilterButton")?.addEventListener("click",(event)=>{event.stopPropagation();const menu=$("recentsMenu"),button=$("recentsFilterButton");if(!menu)return;if(!menu.hidden){closeChatMenus();return;}placeMenu(menu,button);button.setAttribute("aria-expanded","true");});
    $("recentsMenu")?.addEventListener("click",(event)=>{
      const sortButton=event.target.closest("[data-chat-sort]"),select=event.target.closest("[data-chat-mode]");
      if(sortButton){closeChatMenus();setChatSort(sortButton.dataset.chatSort);}
      if(select){closeChatMenus();state.selecting=true;state.selected=[];renderChatLists();}
    });
    document.querySelectorAll("[data-chats-tab]").forEach(button=>button.addEventListener("click",()=>{state.chatsTab=button.dataset.chatsTab;state.selecting=false;state.selected=[];renderChatList();renderChatLists();}));
    $("chatSortSelect")?.addEventListener("change",(event)=>setChatSort(event.target.value));
    $("chatSelectToggle")?.addEventListener("click",()=>{state.selecting=!state.selecting;state.selected=[];renderChatLists();if(state.page==="chats")renderChatList();});
    document.addEventListener("click",(event)=>{
      const action=event.target.closest("[data-select-action]");
      if(action){applySelection(action.dataset.selectAction);return;}
      if(event.target.closest("#chatMenu,#recentsMenu,#recentsFilterButton,.chat-more"))return;
      if(!$("chatMenu")?.hidden||!$("recentsMenu")?.hidden)closeChatMenus();
    });
    document.addEventListener("keydown",(event)=>{if(event.key==="Escape"&&(!$("chatMenu")?.hidden||!$("recentsMenu")?.hidden)){closeChatMenus();}});
    addEventListener("scroll",()=>{if(openMenuAnchor&&!openMenuAnchor.menu.hidden)placeMenu(openMenuAnchor.menu,openMenuAnchor.anchor);},true);
    addEventListener("resize",()=>closeChatMenus());
    el.stream.addEventListener("click",event=>{const b=event.target.closest(".copy-code");if(b)copyText(b.closest(".codeblock").querySelector("pre").textContent);});
    $("testConnection").addEventListener("click",()=>{readForm();connect("custom");});
    $("connectRouter").addEventListener("click",()=>{readForm();connect("router");});
    $("clearSettings").addEventListener("click",clearSettings);
    $("clearHistory").addEventListener("click",clearHistory);
    const chatSyncToggle=$("chatSyncEnabled");
    if(chatSyncToggle){chatSyncToggle.checked=chatSyncEnabled();chatSyncToggle.addEventListener("change",()=>{try{localStorage.setItem(CHAT_SYNC_STORAGE,String(chatSyncToggle.checked));}catch{}if(chatSyncToggle.checked){if(state.keys.router)syncChatsWithRouter(true);else toast("Connect the local Router first to sync chats.");}else toast("Chat sync with the local Router is off.");});}
    $("resetSite").addEventListener("click",()=>{if(confirm("Delete all AI Monster data in this browser: chats, keys, settings, cookies and cached pages?"))window.MonsterFresh?.clearEverything();});
    ["newChat","newChat2"].forEach(id=>$(id).addEventListener("click",newChat));
    const pipButton=$("pipChat");
    if(pipButton){
      const supported=Boolean(window.documentPictureInPicture?.requestWindow);
      pipButton.disabled=!supported;
      pipButton.title=supported?"Open the chat in a floating always-on-top window":"Floating chat requires a supported desktop Chromium browser";
      pipButton.addEventListener("click",openChatPictureInPicture);
    }
    $("sendButton").addEventListener("click",()=>{const run=state.chat&&state.activeRuns.get(state.chat.id);if(run)run.controller.abort();else sendMessage();});
    el.prompt.addEventListener("keydown",e=>{if(e.key==="Enter"&&!e.shiftKey&&!e.isComposing){e.preventDefault();sendMessage();}});
    el.prompt.addEventListener("input",resizePrompt);
    $("refreshModels").addEventListener("click",loadModels);
    $("refreshCustomChains").addEventListener("click",loadCustomChains);
    $("customChainForm").addEventListener("submit",saveCustomChain);
     document.querySelectorAll("[data-models-tab]").forEach(button=>button.addEventListener("click",()=>setModelsView(button.dataset.modelsTab)));
     setModelsView("models");
    $("addProviderKey").addEventListener("click",()=>{
      showView("catalog");
      $("providerCatalogSearch").focus();
      $("providerCatalogSearch").scrollIntoView({behavior:"smooth",block:"center"});
    });
    $("providerCatalogSearch").addEventListener("input",renderProviderDirectory);
    $("providerCategoryFilter").addEventListener("change",renderProviderDirectory);
    $("providerTierFilter").addEventListener("change",renderProviderDirectory);
    $("providerCatalogList").addEventListener("click",event=>{
      const connect=event.target.closest("[data-provider-connect]");
      const copy=event.target.closest("[data-provider-copy]");
      if(connect){
        const slug=connect.dataset.slug;
        if(providers.has(slug)||routerProvider(slug)){
          if(providers.has(slug)){
            const p=providers.all.find(item=>item.slug===slug);
            if(providers.noKey(p)&&!providers.isOn(slug)){providers.toggle(slug,true);afterProviderChange();toast(p.name+" is on");}
          }
          openSettings("providers");browserList.reveal(slug);
        }else{
          el.base.custom.value=connect.dataset.base.replace(/\/+$/,"");el.customModel.value="";readForm();
          const customApi=$("customApiDetails");if(customApi)customApi.open=true;
          setSource("custom");openSettings("providers");
        }
      }else if(copy){copyText(copy.dataset.providerCopy);}
    });
    $("modelSearch").addEventListener("input",renderModels);
    $("refreshStatus").addEventListener("click",()=>loadRouterStatus().catch(e=>showResult(friendlyError(e),"error")));
    $("clearActivity").addEventListener("click",()=>{state.activity=[];activityTopModelOnly=false;activityTopModel="";try{localStorage.removeItem(ACTIVITY_STORAGE);sessionStorage.removeItem(ACTIVITY_STORAGE);}catch{}providers.setUsageHistory?.([]);renderActivity();updateOverview();toast("Activity cleared");});
    $("activityStatusFilters").addEventListener("click",event=>{
      const button=event.target.closest("[data-activity-status]");if(!button)return;
      activityStatusFilter=button.dataset.activityStatus;
      $("activityStatusFilters").querySelectorAll("[data-activity-status]").forEach(item=>{const on=item===button;item.classList.toggle("on",on);item.setAttribute("aria-pressed",String(on));});
      renderActivity();
    });
    $("activityDurationFilter").addEventListener("change",event=>{activityDurationFilter=event.target.value;renderActivity();});
    $("activityMostUsed").addEventListener("click",()=>{
      if(activityTopModelOnly){activityTopModelOnly=false;activityTopModel="";}
      else{
        const counts=new Map();state.activity.forEach(item=>{if(item.model&&item.model!=="auto")counts.set(item.model,(counts.get(item.model)||0)+1);});
        activityTopModel=[...counts.entries()].sort((a,b)=>b[1]-a[1])[0]?.[0]||"";
        activityTopModelOnly=Boolean(activityTopModel);
      }
      renderActivity();
    });
    el.model.addEventListener("change",()=>useModel(el.model.value));
    const pickerToggle=$("modelPickerToggle"),pickerMenu=$("modelPickerMenu");
    pickerToggle.addEventListener("click",()=>{
      const open=pickerMenu.hidden;
      pickerMenu.hidden=!open;pickerToggle.setAttribute("aria-expanded",String(open));
      if(open){renderModelPicker();$("modelPickerSearch")?.focus();}
    });
    $("modelPickerSearch")?.addEventListener("input",renderModelPicker);
    pickerToggle.addEventListener("keydown",event=>{
      if(event.key==="ArrowDown"){event.preventDefault();pickerMenu.hidden=false;pickerToggle.setAttribute("aria-expanded","true");renderModelPicker();pickerMenu.querySelector('[role="option"]')?.focus();}
    });
    pickerMenu.addEventListener("keydown",event=>{
      if(event.key==="Escape"){event.preventDefault();closeModelPicker(true);return;}
      if(!["ArrowDown","ArrowUp","Home","End"].includes(event.key))return;
      const options=Array.from(pickerMenu.querySelectorAll('[role="option"]'));
      if(!options.length)return;
      event.preventDefault();
      let index=options.indexOf(event.target.closest('[role="option"]'));
      if(event.key==="Home")index=0;
      else if(event.key==="End")index=options.length-1;
      else index=(index+(event.key==="ArrowDown"?1:-1)+options.length)%options.length;
      options[index].focus();
    });
    $("modelPickerManage").addEventListener("click",()=>{closeModelPicker();openSettings("providers");});
    $("randomPromptButton").addEventListener("click",pickRandomPrompt);
    const promptMenu = $("promptActionsMenu"), promptMenuButton = $("promptActionsToggle");
    const promptSearchPanel = $("chatPromptSearchPanel"), promptSearchButton = $("chatPromptSearchToggle");
    promptMenuButton?.addEventListener("click", (event) => {
      event.stopPropagation();
      const open = promptMenu?.hidden;
      if (promptMenu) promptMenu.hidden = !open;
      promptMenuButton.setAttribute("aria-expanded", String(Boolean(open)));
    });
    promptSearchButton?.addEventListener("click", () => {
      const open = Boolean(promptSearchPanel?.hidden);
      if (promptSearchPanel) promptSearchPanel.hidden = !open;
      promptSearchButton.setAttribute("aria-expanded", String(open));
      if (promptMenu) promptMenu.hidden = true;
      promptMenuButton?.setAttribute("aria-expanded", "false");
      if (open) {
        window.MonsterFeatures?.startPromptCatalog?.();
        renderQuickPromptSearch();
        $("chatPromptSearchInput")?.focus();
      }
    });
    $("chatPromptSearchInput")?.addEventListener("input", renderQuickPromptSearch);
    window.addEventListener("aimonster:prompts-updated", renderQuickPromptSearch);
    document.addEventListener("click", (event) => {
      if (!event.target.closest?.("#chatPromptTools")) {
        if (promptMenu && !promptMenu.hidden) { promptMenu.hidden = true; promptMenuButton?.setAttribute("aria-expanded", "false"); }
      }
      if (!event.target.closest?.("#chatPromptSearchPanel,#chatPromptSearchToggle") && promptSearchPanel && !promptSearchPanel.hidden) {
        promptSearchPanel.hidden = true; promptSearchButton?.setAttribute("aria-expanded", "false");
      }
    });
    [...Object.values(el.base),...Object.values(el.key),el.customModel,el.remember].forEach(input=>input.addEventListener("change",readForm));
    document.addEventListener("keydown",e=>{
      if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==="k"){e.preventDefault();navigate("chats");return;}
      if(e.key==="Escape"){closePromptQuickTools();toggleMenus();$("sidebar").classList.remove("open");}
    });
  }
  function closePromptQuickTools() {
    const menu = $("promptActionsMenu"), menuButton = $("promptActionsToggle");
    const panel = $("chatPromptSearchPanel"), searchButton = $("chatPromptSearchToggle");
    if (menu) menu.hidden = true;
    if (menuButton) menuButton.setAttribute("aria-expanded", "false");
    if (panel) panel.hidden = true;
    if (searchButton) searchButton.setAttribute("aria-expanded", "false");
  }
  function renderQuickPromptSearch() {
    const panel = $("chatPromptSearchPanel"), input = $("chatPromptSearchInput"), results = $("chatPromptSearchResults");
    const status = $("chatPromptSearchStatus");
    if (!panel || panel.hidden || !input || !results || !window.MonsterFeatures?.searchPublicPrompts) return;
    const query = input.value.trim();
    const found = window.MonsterFeatures.searchPublicPrompts(query, 8);
    const progress = found.progress || {};
    const fragment = document.createDocumentFragment();
    if (!query) {
      fragment.append(providerText("div", "Type a keyword to search the open prompt collection."));
    } else if (!found.items.length) {
      fragment.append(providerText("div", progress.complete ? "empty" : "muted small",
        progress.error ? "The prompt collection could not be loaded: " + progress.error.message :
        progress.complete ? "No matching prompts. Try another phrase." : "No match in the files loaded so far. More prompts are still being added."));
    } else {
      found.items.forEach((item) => {
        const card = document.createElement("article"); card.className = "quick-prompt-result";
        const head = document.createElement("div"); head.className = "quick-prompt-result-head";
        const title = document.createElement("b"); title.textContent = item.title || "Untitled prompt";
        const category = document.createElement("span"); category.className = "chip"; category.textContent = item.category || "General";
        head.append(title, category);
        const body = document.createElement("p"); body.textContent = item.prompt;
        const actions = document.createElement("div"); actions.className = "quick-prompt-result-actions";
        const copy = document.createElement("button"); copy.type = "button"; copy.className = "btn s ghost"; copy.textContent = "Copy";
        copy.addEventListener("click", () => copyText(item.prompt));
        const use = document.createElement("button"); use.type = "button"; use.className = "btn s p"; use.textContent = "Use";
        use.addEventListener("click", () => {
          closePromptQuickTools();
          window.FreeMonsterNavigation?.setMode?.("chat");
          navigate("playground");
          el.prompt.value = item.prompt;
          el.prompt.dispatchEvent(new Event("input", { bubbles: true }));
          el.prompt.focus();
        });
        actions.append(copy, use); card.append(head, body, actions); fragment.append(card);
      });
    }
    results.replaceChildren(fragment);
    if (status) {
      status.textContent = progress.complete
        ? found.total + " matching prompts"
        : (progress.loadedPrompts || 0).toLocaleString() + " prompts indexed · " +
          (progress.loadedFiles || 0) + "/" + (progress.totalFiles || 0) + " files loaded";
    }
  }

  let lastRandomPromptId="",lastRandomFallback=-1;
  const fallbackRandomPrompts=[
    {act:"Writing coach",prompt:"Act as a clear, thoughtful writing coach. Help me improve the text I provide while preserving my voice. Explain the most important edits and offer a polished version."},
    {act:"Product strategist",prompt:"Act as a pragmatic product strategist. Turn my idea into a concise product brief with target users, core problem, key features, risks, and a realistic first milestone."},
    {act:"Socratic tutor",prompt:"Act as a patient Socratic tutor. Teach me the topic I name by asking one focused question at a time, adapting to my answers instead of immediately giving away the solution."},
    {act:"Code reviewer",prompt:"Act as a senior software engineer. Review the code I provide for correctness, security, and maintainability. Prioritize concrete bugs and suggest the smallest safe changes."},
    {act:"Research analyst",prompt:"Act as a skeptical research analyst. Break my question into sub-questions, separate verified facts from assumptions, and explain what evidence would change the conclusion."}
  ];

  async function pickRandomPrompt(){
    const button=$("randomPromptButton"),label=$("randomPromptLabel");
    if(!button||button.disabled)return;
    button.disabled=true;button.setAttribute("aria-busy","true");
    if(label)label.textContent="Loading…";
    let item,offline=false;
    try{
      await window.MonsterFeatures?.startPromptCatalog?.();
      const entry=window.MonsterFeatures?.randomPublicPrompt?.(lastRandomPromptId);
      if(!entry)throw new Error("No open prompt is loaded yet.");
      lastRandomPromptId=entry.id;
      item={act:String(entry.title||entry.category||"Prompt"),prompt:entry.prompt};
    }catch(error){
      offline=true;
      let index=Math.floor(Math.random()*fallbackRandomPrompts.length);
      if(fallbackRandomPrompts.length>1&&index===lastRandomFallback)index=(index+1)%fallbackRandomPrompts.length;
      lastRandomFallback=index;item=fallbackRandomPrompts[index];
    }
    navigate("playground");
    el.prompt.value=item.prompt;
    el.prompt.focus();
    el.prompt.dispatchEvent(new Event("input",{bubbles:true}));
    toast((offline?"Offline sample":"Open prompt")+(item.act?" · "+item.act:""));
    button.disabled=false;button.removeAttribute("aria-busy");
    if(label)label.textContent="Random";
  }
  function toggleMenus(openId){
    closeChatMenus();
    [["accountButton","accountMenu"],["plusButton","plusMenu"],["agentPlus","agentMenu"]].forEach(([button,menu])=>{
      const open=button===openId&&$(menu).hidden;$(menu).hidden=!open;$(button).setAttribute("aria-expanded",String(open));
    });
  }
  const isDark=()=>(document.documentElement.dataset.theme||(matchMedia("(prefers-color-scheme:dark)").matches?"dark":"light"))==="dark";
  function showThemeLabel(){$("themeLabel").textContent=window.MonsterI18n?.t(isDark()?"menu.themeLight":"menu.themeDark")||(isDark()?"Light theme":"Dark theme");}
  window.addEventListener("aimonster:language-change",()=>{
    showThemeLabel();browserList?.draw();
    if(state.view==="catalog")renderProviderDirectory();
    renderModelPicker();renderActivity();window.MonsterModelPicker?.refreshAll();
  });
  function initAppearance(){
    try{
      const saved=localStorage.getItem("fllm_theme");
      if(saved==="light"||saved==="dark")document.documentElement.dataset.theme=saved;
      if(localStorage.getItem(SIDEBAR_STORAGE)==="collapsed")$("sidebar").parentElement.classList.add("collapsed");
    }catch{}
    showThemeLabel();
  }
  // What agent.js and fresh.js need from this page.
  window.MonsterApi={
    accountTools,runAccountTool:(tools,name,args,ask)=>window.MonsterConnections.runTool(routerAdmin,tools,name,args,ask),
    searchChats(query){const q=String(query||"").toLowerCase();return state.chats.filter(chat=>!q||(chat.title+" "+chat.messages.map(m=>m.display??m.content??"").join(" ")).toLowerCase().includes(q)).slice(0,8).map(chat=>({id:chat.id,title:chat.title||"Untitled chat",excerpt:String(chat.messages[0]?.display??chat.messages[0]?.content??"").slice(0,140)}));},
    openChatById(id){const chat=state.chats.find(item=>item.id===id);if(chat)openChat(chat);},
    openSwarmHistory(id){const chat=state.chats.find(item=>item.id===id&&item.mode==="swarm");if(chat){navigate("swarm");window.dispatchEvent(new CustomEvent("free-monster:open-swarm-history",{detail:{chat}}));}},
    isPageVisible(page){return !document.hidden&&state.page===page;},
    createChat(){newChat();},
    saveHistoryChat,
    searchCatalog(query){const q=String(query||"").toLowerCase();if(!q)return {providers:[],models:[]};const providers=state.providerCatalog.filter(p=>(p.name+" "+p.slug+" "+(p.type||"")).toLowerCase().includes(q)).slice(0,6).map(p=>({slug:p.slug,name:p.name||p.slug,desc:(p.type||"Provider")+" · "+(p.models?.length||0)+" models"}));const models=state.providerCatalog.flatMap(p=>(p.models||[]).map(m=>({provider:p,model:m}))).filter(({provider,model})=>(provider.slug+"/"+model.id+" "+(model.name||"")+" "+provider.name).toLowerCase().includes(q)).slice(0,10).map(({provider,model})=>({id:provider.slug+"/"+model.id,name:model.name||model.id,desc:provider.name+" · "+model.id}));return {providers,models};},
    openProviderCatalog(query){navigate("providers");showView("catalog");const input=$("providerCatalogSearch");if(input){input.value=query||"";renderProviderDirectory();}},
    openModelCatalog(query){navigate("models");const input=$("modelSearch");if(input){input.value=query||"";renderModels();}},
    openModelProvider(provider){
      const slug=String(provider||"").trim();navigate("models");
      const input=$("modelSearch");if(input){input.value=slug;renderModels();}
      requestAnimationFrame(()=>{const row=[...$("modelList").querySelectorAll("tr[data-model-id]")].find((item)=>item.dataset.providers.split(",").includes(slug)||item.dataset.modelId.startsWith(slug+"/"));if(row){row.scrollIntoView({behavior:"smooth",block:"center"});row.classList.add("model-target-flash");setTimeout(()=>row.classList.remove("model-target-flash"),1600);}});
    },
    openModelEntry(fullId){
      const raw=String(fullId||"").trim(),slash=raw.indexOf("/"),provider=slash>0?raw.slice(0,slash):"",modelId=slash>0?raw.slice(slash+1):raw;
      const available=state.models.find((item)=>String(item.id)===raw || String(item.id)===modelId && (Array.isArray(item.providers)?item.providers:String(item.owned_by||"").split(",")).includes(provider));
      const target=String(available?.id||(provider?modelId:raw));
      navigate("models");const input=$("modelSearch");if(input){input.value=target;renderModels();}
      requestAnimationFrame(()=>{const row=[...$("modelList").querySelectorAll("tr[data-model-id]")].find((item)=>item.dataset.modelId===target);if(row){row.scrollIntoView({behavior:"smooth",block:"center"});row.classList.add("model-target-flash");setTimeout(()=>row.classList.remove("model-target-flash"),1600);}});
    },
    openPluginsSearch(query){navigate("connections");const input=$("pluginSearch");if(input){input.value=query||"";input.dispatchEvent(new Event("input",{bubbles:true}));}},
    toast,navigate,openSettings,openConnections,explain:friendlyError,closeMenus:()=>toggleMenus(),
    async exportDeviceMigration(){
      const storage={local:{},session:{}};
      for(const [name,target] of [["localStorage",storage.local],["sessionStorage",storage.session]]){
        try{const source=window[name];for(let i=0;i<source.length;i++){const key=source.key(i);target[key]=source.getItem(key);}}catch{}
      }
      let router=null;
      if(state.keys.router){try{router=await routerAdmin("migration/export");}catch(error){throw new Error("Could not export local Router data: "+error.message);}}
      return {format:"aimonster-device-migration",version:1,createdAt:new Date().toISOString(),storage,router};
    },
    async importDeviceMigration(pack){
      if(!pack||pack.format!=="aimonster-device-migration"||pack.version!==1)throw new Error("Unsupported or damaged migration package");
      const currentRouterKey=state.keys.router;
      for(const [name,values] of [["localStorage",pack.storage?.local],["sessionStorage",pack.storage?.session]]){
        if(!values||typeof values!=="object")continue;
        const target=window[name];for(let i=target.length-1;i>=0;i--)target.removeItem(target.key(i));
        for(const [key,value] of Object.entries(values))if(typeof value==="string")target.setItem(key,value);
      }
      // Preserve the destination Router's own authentication key and machine binding.
      if(currentRouterKey){
        state.keys.router=currentRouterKey;
        for(const name of ["localStorage","sessionStorage"]){try{const store=window[name],saved=JSON.parse(store.getItem(KEY_STORAGE)||"{}");saved.router=currentRouterKey;store.setItem(KEY_STORAGE,JSON.stringify(saved));}catch{}}
      }
      if(pack.router){
        if(!currentRouterKey)throw new Error("Browser data imported. Connect the destination's local Router, then repeat the transfer to import its configuration.");
        await routerAdmin("migration/import","POST",{router:pack.router});
      }
      window.MonsterNotifications?.notify("transfer","Device migration completed","Your chats, models and browser data were imported successfully.",{duration:9000});
      window.dispatchEvent(new Event("aimonster:migration-imported"));
      setTimeout(()=>location.reload(),450);
    },
    busy:()=>state.activeRuns.size>0||Boolean(state.files.length||el.prompt.value.trim())||Boolean(window.MonsterAgent?.busy?.())||Boolean(window.MonsterSwarm?.busy?.()),
    config:()=>({preset:source(),model:source()==="multi"&&!state.connected?"":currentModel(),models:state.models,activeModels:source()==="multi"?providers.models():[]}),
    async complete(body,signal,options={}){
      const started=performance.now();let ok=false,error,model=body.model;
      try{
        const {response,served,providerKnown}=await requestChat(body,signal,options);model=served;
        const data=await response.json();if(data.error)throw new Error(data.error.message||String(data.error));
        model=qualifyServedModel(served,data.model,Boolean(providerKnown));
        ok=true;return data;
      }catch(e){error=e;throw e;}
      finally{if(ok||!signal?.aborted)recordActivity({at:new Date().toISOString(),model,ok,error:error&&friendlyError(error),duration:Math.round(performance.now()-started)});}
    }
  };
  initAppearance();bind();loadSettings();populateModelSelect();
  catalogReady=loadProviderDirectory();
  syncPageFromUrl();finishOpenRouterSignIn();
  if(source()==="custom"&&state.keys.custom)connect("custom",true);
  if(state.keys.router)connect("router",true);
})();
