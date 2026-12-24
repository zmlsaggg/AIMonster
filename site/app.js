(() => {
  "use strict";
  const PRESETS = {
    router: { label:"AI Monster Router", base:"http://127.0.0.1:4000/v1", model:"auto" },
    openrouter: { label:"OpenRouter", base:"https://openrouter.ai/api/v1", model:"openrouter/auto" },
    groq: { label:"Groq", base:"https://api.groq.com/openai/v1", model:"" },
    cerebras: { label:"Cerebras", base:"https://api.cerebras.ai/v1", model:"" },
    google: { label:"Google AI Studio", base:"https://generativelanguage.googleapis.com/v1beta/openai", model:"" },
    nvidia: { label:"NVIDIA API Catalog", base:"https://integrate.api.nvidia.com/v1", model:"" },
    custom: { label:"Custom API", base:"", model:"" }
  };
  // Every provider of the directory is a preset too ("p:<slug>"), added once the catalog is loaded.
  const catalogPreset = (slug) => "p:" + slug;
  const STORAGE = "free-monster-web-v1";
  const KEY_STORAGE = "free-monster-api-key-v1";
  const LEGACY_CHAT_STORAGE = "free-monster-chat-v1";
  const CHATS_STORAGE = "free-monster-chats-v2";
  const SIDEBAR_STORAGE = "free-monster-sidebar-v1";
  const MAX_FILE_BYTES = 200*1024;
  const ACTIVITY_STORAGE = "free-monster-activity-v1";
  let chatPipWindow=null;
  // The chat page moves into another document while the floating window is open.
  const $ = (id) => document.getElementById(id) || chatPipWindow?.document.getElementById(id) || null;
  const state = {
    page:"playground", chats:[], chat:null, files:[], abort:null, models:[], activity:[], customChains:[], providerCatalog:[], providerCatalogLoaded:false, key:"", connected:false, loading:false,
    config:{preset:"router",base:PRESETS.router.base,model:"auto",rememberKey:false}
  };
  const el = {
    preset:$("providerPreset"), base:$("apiBase"), key:$("apiKey"), remember:$("rememberKey"),
    defaultModel:$("defaultModel"), model:$("chatModel"), prompt:$("promptInput"),
    stream:$("chatStream"), result:$("connectionResult"), toast:$("toast")
  };
  let toastTimer;

  function baseUrl(){ return el.base.value.trim().replace(/\/+$/,""); }
  function secureBase(){
    const base=baseUrl();
    if(!base) throw new Error("Add an API base URL in Settings.");
    let u; try{u=new URL(base);}catch{throw new Error("Enter a valid absolute API URL.");}
    const local=["localhost","127.0.0.1","[::1]"];
    if(u.protocol!=="https:" && !(u.protocol==="http:" && local.includes(u.hostname))) throw new Error("Use HTTPS for remote APIs; HTTP is allowed only for localhost.");
    if(u.username||u.password||u.search||u.hash) throw new Error("Do not put credentials, query parameters or fragments in the API URL.");
    return base;
  }
  function endpoint(path){return secureBase()+path;}
  function headers(json){
    const h={};
    if(json) h["Content-Type"]="application/json";
    if(state.key) h.Authorization="Bearer "+state.key;
    if(state.config.preset==="openrouter"){h["HTTP-Referer"]=location.origin;h["X-Title"]="AI Monster";}
    return h;
  }
  function safeStore(storage,key,value){try{storage.setItem(key,value);return true;}catch{return false;}}
  function loadSettings(){
    try{
      const saved=JSON.parse(localStorage.getItem(STORAGE)||"null");
      if(saved&&typeof saved==="object") state.config={...state.config,...saved};
    }catch{}
    try{
      state.key=(state.config.rememberKey&&localStorage.getItem(KEY_STORAGE))||sessionStorage.getItem(KEY_STORAGE)||"";
      state.activity=JSON.parse(sessionStorage.getItem(ACTIVITY_STORAGE)||"[]").slice(-100);
    }catch{state.key="";state.activity=[];}
    loadChats();
    showPreset(state.config.preset);
    el.base.value=state.config.base||"";
    el.key.value=state.key;
    el.remember.checked=Boolean(state.config.rememberKey);
    el.defaultModel.value=state.config.model||"auto";
    updateConnection();
    renderChat();
    renderActivity();
    updateOverview();
  }
  function showPreset(id){el.preset.value=PRESETS[id]?id:"custom";}
  function addCatalogPresets(){
    const group=$("catalogPresets"),known=new Set(Object.entries(PRESETS).filter(([id])=>!id.startsWith("p:")).map(([,p])=>p.base));group.replaceChildren();
    state.providerCatalog.forEach(p=>{
      const base=(p.openai_base_url||"").replace(/\/+$/,"");
      if(!base||base.includes("{")||p.openai_compatible===false||p.needs?.length||known.has(base))return;
      const chat=(p.models||[]).filter(m=>(m.kind||"chat")==="chat").map(m=>m.id),id=catalogPreset(p.slug);
      PRESETS[id]={label:p.name,base,model:chat[0]||"",models:chat,keyUrl:p.key_help_url||p.website||"",noKey:p.anonymous_key!=null};
      group.append(new Option(p.name+(p.anonymous_key!=null?" · no key needed":""),id));
    });
    // Settings saved as "custom" with a catalog address keep working; a saved catalog preset is selected again.
    if(PRESETS[state.config.preset]&&el.base.value.trim()===state.config.base)el.preset.value=state.config.preset;
    showPresetHelp();updateConnection();
  }
  function showPresetHelp(){
    const preset=PRESETS[el.preset.value]||{},hint=$("presetHint");
    $("presetModels").replaceChildren(...(preset.models||[]).map(id=>new Option(id,id)));
    hint.replaceChildren();hint.classList.toggle("hide",!preset.keyUrl&&!preset.noKey);
    if(preset.noKey)hint.textContent="This provider answers without a key.";
    else if(/^https:/.test(preset.keyUrl||"")){const a=document.createElement("a");a.href=preset.keyUrl;a.target="_blank";a.rel="noopener noreferrer";a.textContent="Get a key from "+preset.label;hint.append(a);}
  }
  function saveSettings(){
    const old={...state.config},oldKey=state.key;
    // Before the catalog has loaded, its presets still show as "Custom": keep the saved one.
    const preset=el.preset.value==="custom"&&state.config.preset?.startsWith?.("p:")&&baseUrl()===state.config.base?state.config.preset:el.preset.value;
    state.config={preset,base:baseUrl(),model:el.defaultModel.value.trim()||fallbackModel(el.preset.value),rememberKey:el.remember.checked};
    state.key=el.key.value.trim();
    safeStore(localStorage,STORAGE,JSON.stringify(state.config));
    safeStore(sessionStorage,KEY_STORAGE,state.key);
    if(state.config.rememberKey&&state.key) safeStore(localStorage,KEY_STORAGE,state.key); else {try{localStorage.removeItem(KEY_STORAGE);}catch{}}
    if(old.base!==state.config.base||old.preset!==state.config.preset||oldKey!==state.key){state.connected=false;state.models=[];state.customChains=[];renderCustomChains();populateModelSelect();}
    updateConnection();
    updateOverview();
  }
  function fallbackModel(preset){return preset==="router"?"auto":preset==="openrouter"?"openrouter/auto":"";}
  function updateConnection(){
    const label=state.connected?"Connected":state.key?"Key saved · not tested":"Not connected";
    $("navstatusText").textContent=label;
    $("navaddr").textContent=state.connected?state.config.base:(state.config.base||"Connect a provider to begin");
    $("planText").textContent=state.connected?(PRESETS[state.config.preset]?.label||"Custom API"):label;
    $("planLink").textContent=state.connected?"Settings":"Connect";
    $("navpulse").style.background=state.connected?"var(--ok)":"var(--muted)";
    $("overviewBase").textContent=state.config.base||"Not configured";
    $("overviewModel").textContent=el.defaultModel.value||"auto";
    $("overviewConnection").textContent=label;
    $("overviewProvider").textContent=state.connected?(PRESETS[state.config.preset]?.label||"Custom API"):"Not connected";
  }
  function showResult(message,type){
    el.result.textContent=message;
    el.result.className="result "+(type==="success"?"ok":type==="error"?"bad":"");
  }
  function toast(message){
    el.toast.textContent=message;el.toast.classList.add("on");
    clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.toast.classList.remove("on"),2600);
  }
  function onPageChanged(page){
    state.page=page;
    if(page==="models"){if(!state.models.length) loadModels();loadCustomChains();}
    if(page==="providers"&&!state.providerCatalogLoaded) loadProviderDirectory();
    if(page==="settings"&&!state.providerCatalogLoaded) loadProviderDirectory();
    if(page==="router") loadRouterStatus();
    if(page==="activity") renderActivity();
    if(page==="overview") updateOverview();
    if(page==="playground"){updateGreeting();el.prompt?.focus();}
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
    $("overviewProvider").textContent=state.connected?(PRESETS[state.config.preset]?.label||"Custom API"):"—";
    $("stepProvider").classList.toggle("done",Boolean(state.key));
    $("stepTest").classList.toggle("done",state.connected);
    $("stepChat").classList.toggle("done",state.activity.some(x=>x.ok));
  }
  function friendlyError(error){
    if(error instanceof TypeError){
      try{
        const host=new URL(baseUrl()).hostname;
        if(["localhost","127.0.0.1","[::1]"].includes(host)) return "Cannot reach the local AI Monster app. Start it with `npm run local-app`, allow Chrome to access the local network when prompted, then retry.";
      }catch{}
      return "The browser could not reach this endpoint. Check the URL and whether the provider allows cross-origin requests (CORS).";
    }
    return error?.message||"Unknown connection error.";
  }
  async function responseError(response){
    let detail="HTTP "+response.status;
    try{const j=await response.json();detail=(j.error&&(j.error.message||j.error))||j.message||detail;}catch{try{detail=(await response.text()).slice(0,240)||detail;}catch{}}
    if(response.status===401)return "The API key was rejected. Check it in Settings.";
    if(response.status===404)return "Endpoint not found. Check the API base URL (usually it ends in /v1).";
    if(response.status===429)return "Provider rate limit reached. Try another model or provider.";
    return String(detail);
  }
  async function testConnection(){
    saveSettings();showResult("Checking endpoint and loading models…");
    try{
      const response=await fetch(endpoint("/models"),{headers:headers(false)});
      if(!response.ok)throw new Error(await responseError(response));
      const data=await response.json();
      state.models=Array.isArray(data.data)?data.data:Array.isArray(data.models)?data.models:[];
      state.connected=true;renderModels();populateModelSelect();updateConnection();updateOverview();
      if($("page-models")?.classList.contains("active"))loadCustomChains();
      showResult("Connected successfully. "+state.models.length+" model(s) discovered.","success");
      renderActivity();toast("Provider connected");
    }catch(error){state.connected=false;updateConnection();showResult(friendlyError(error),"error");}
  }
  function populateModelSelect(){
    if(!el.model)return;
    const preset=el.preset.value;
    const auto=preset==="router"||preset==="openrouter";
    const fallback=fallbackModel(preset);
    const selected=el.defaultModel.value.trim()||fallback;
    el.model.replaceChildren();
    if(auto){const o=new Option(fallback+(preset==="router"?" · smart routing":" · automatic routing"),fallback);el.model.add(o);}
    else el.model.add(new Option("Select a model…",""));
    state.models.forEach(m=>{if(m.id)el.model.add(new Option(m.id,m.id));});
    state.customChains.forEach(chain=>el.model.add(new Option(chain.name+" · custom preset","chain:"+chain.name)));
    if(selected&&!Array.from(el.model.options).some(o=>o.value===selected))el.model.add(new Option(selected+" · manual",selected));
    if(selected)el.model.value=selected;
    else if(!auto&&state.models.length){el.model.value=state.models[0].id;el.defaultModel.value=state.models[0].id;}
    else el.model.value=fallback;
    window.dispatchEvent(new CustomEvent("free-monster:models"));
  }
  async function loadModels(){
    const body=$("modelList");if(!body)return;
    body.innerHTML='<tr><td colspan="4"><div class="empty">Loading models…</div></td></tr>';
    try{
      const response=await fetch(endpoint("/models"),{headers:headers(false)});
      if(!response.ok)throw new Error(await responseError(response));
      const data=await response.json();
      state.models=Array.isArray(data.data)?data.data:Array.isArray(data.models)?data.models:[];
      state.connected=true;renderModels();populateModelSelect();updateConnection();updateOverview();
    }catch(error){state.models=[];body.innerHTML="";const tr=document.createElement("tr"),td=document.createElement("td");td.colSpan=4;td.textContent=friendlyError(error);tr.append(td);body.append(tr);}
  }
  function renderModels(){
    const body=$("modelList");if(!body)return;
    const query=($("modelSearch")?.value||"").trim().toLowerCase();
    const visible=state.models.filter(m=>(String(m.id||"")+" "+String(m.owned_by||"")).toLowerCase().includes(query));
    body.replaceChildren();
    $("modelCount").textContent=visible.length+" / "+state.models.length+" models";
    if(!visible.length){const tr=document.createElement("tr"),td=document.createElement("td");td.colSpan=4;td.innerHTML='<div class="empty">No models found. Connect a provider and refresh the list.</div>';tr.append(td);body.append(tr);return;}
    visible.forEach(model=>{
      const tr=document.createElement("tr");
      const name=document.createElement("td");name.className="table-model";name.textContent=model.name||model.id;
      const owner=document.createElement("td");owner.textContent=model.owned_by||"Provider model";
      const id=document.createElement("td");id.innerHTML="<code></code>";id.firstChild.textContent=model.id;
      const action=document.createElement("td");const button=document.createElement("button");button.className="btn s";button.textContent="Use model";
      button.addEventListener("click",()=>{el.defaultModel.value=model.id;populateModelSelect();el.model.value=model.id;saveSettings();navigate("playground");toast("Selected "+model.id);});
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
      state.providerCatalogLoaded=true;addCatalogPresets();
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
      const mark=providerText("span",(p.name||"?").trim().charAt(0).toUpperCase());mark.className="provider-monogram";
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
      if(base&&p.openai_compatible!==false){const connect=document.createElement("button");connect.type="button";connect.className="btn p";connect.textContent="Use endpoint";connect.dataset.providerConnect="true";connect.dataset.base=base;connect.dataset.slug=p.slug;actions.append(connect);}
      card.append(actions);target.append(card);
    });
  }
  function adminEndpoint(path){
    const base=secureBase().replace(/\/v1\/?$/,"");
    return base+"/admin/api/"+path;
  }
  async function loadCustomChains(){
    const list=$("customChainsList");if(!list)return;
    try{
      const response=await fetch(adminEndpoint("chains"),{headers:headers(false)});
      if(!response.ok)throw new Error(await responseError(response));
      const data=await response.json();
      state.customChains=Array.isArray(data.chains)?data.chains:[];
      renderCustomChains();populateModelSelect();
      showChainFeedback("Loaded "+state.customChains.length+" custom model preset(s).","success");
    }catch(error){
      state.customChains=[];
      renderCustomChains();
      const msg=error instanceof TypeError
        ?"Connect to the local AI Monster Router to edit its config from this page."
        :friendlyError(error);
      showChainFeedback(msg,"error");
    }
  }
  function showChainFeedback(message,type){
    const box=$("customChainFeedback");if(!box)return;
    box.textContent=message;box.className="result "+(type==="success"?"ok":"bad");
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
      const use=document.createElement("button");use.className="btn s p";use.type="button";use.textContent="Use in chat";use.addEventListener("click",()=>{el.defaultModel.value="chain:"+chain.name;populateModelSelect();el.model.value="chain:"+chain.name;saveSettings();navigate("playground");});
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
      const response=await fetch(adminEndpoint("chains"),{method:"POST",headers:headers(true),body:JSON.stringify({name,models,fallback:$("customChainFallback").checked})});
      if(!response.ok)throw new Error(await responseError(response));
      await loadCustomChains();
      $("customChainName").value="";$("customChainModels").value="";
      showChainFeedback("Saved to the local Router config. Use model ID chain:"+name+".","success");
    }catch(error){showChainFeedback(friendlyError(error),"error");}
    finally{button.disabled=false;}
  }
  async function deleteCustomChain(name){
    if(!window.confirm("Delete custom model preset '"+name+"' from the Router config?"))return;
    try{
      const response=await fetch(adminEndpoint("chains"),{method:"DELETE",headers:headers(true),body:JSON.stringify({name})});
      if(!response.ok)throw new Error(await responseError(response));
      await loadCustomChains();showChainFeedback("Deleted "+name+".","success");
    }catch(error){showChainFeedback(friendlyError(error),"error");}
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
  function loadChats(){
    state.chats=[];
    try{
      const saved=JSON.parse(sessionStorage.getItem(CHATS_STORAGE)||"[]");
      if(Array.isArray(saved))state.chats=saved.filter(c=>c&&c.id&&Array.isArray(c.messages)&&c.messages.length);
      const legacy=JSON.parse(sessionStorage.getItem(LEGACY_CHAT_STORAGE)||"[]");
      if(Array.isArray(legacy)&&legacy.length){const chat=blankChat();chat.messages=legacy;chat.title=chatTitle(legacy[0]);state.chats.unshift(chat);persistChats();}
      sessionStorage.removeItem(LEGACY_CHAT_STORAGE);
    }catch{}
    state.chat=blankChat();
  }
  const chatTitle=(message)=>(String(message?.display??message?.content??"").trim()||message?.files?.[0]||"New chat").replace(/\s+/g," ").slice(0,80);
  function persistChats(){
    state.chats=state.chats.slice(0,50);
    if(!safeStore(sessionStorage,CHATS_STORAGE,JSON.stringify(state.chats.map(c=>({...c,messages:c.messages.slice(-60)})))))toast("Browser storage is full: this chat will not survive a reload");
  }
  function touchChat(chat){
    chat.updated=Date.now();
    if(!chat.title)chat.title=chatTitle(chat.messages[0]);
    if(!chat.temp){state.chats=[chat,...state.chats.filter(c=>c!==chat)];persistChats();}
    renderChatLists();
  }
  function openChat(chat){state.chat=chat;state.files=[];renderFiles();renderChat();
    if(chatPipWindow){chatPipWindow.focus();return;}
    navigate("playground");
  }
  function newChat(){openChat(blankChat());}
  function deleteChat(chat){
    if(state.abort?.chat===chat)state.abort.controller.abort();
    state.chats=state.chats.filter(c=>c!==chat);persistChats();
    if(state.chat===chat){state.chat=blankChat();renderChat();}else renderChatLists();
    toast("Chat deleted");
  }
  function ago(time){
    const minutes=Math.floor((Date.now()-time)/60000);
    if(minutes<1)return "just now";
    const [n,unit]=minutes<60?[minutes,"minute"]:minutes<1440?[Math.floor(minutes/60),"hour"]:[Math.floor(minutes/1440),"day"];
    return n+" "+unit+(n===1?"":"s")+" ago";
  }
  function renderChatLists(){
    const box=$("recentChats");box.replaceChildren();
    document.body.classList.toggle("in-chat",state.chat.messages.length>0);
    if(!state.chats.length){const empty=providerText("div","Your chats will show up here.");empty.className="recents-empty";box.append(empty);}
    state.chats.slice(0,20).forEach(chat=>{
      const b=document.createElement("button");b.type="button";b.className="recent"+(chat===state.chat?" on":"");b.title=chat.title;
      b.append(providerText("span",chat.title));b.addEventListener("click",()=>openChat(chat));box.append(b);
    });
    renderChatList();
  }
  function renderChatList(){
    const query=$("chatSearch").value.trim().toLowerCase(),list=$("chatList");
    const found=state.chats.filter(c=>!query||(c.title+" "+c.messages.map(m=>m.display??m.content).join(" ")).toLowerCase().includes(query));
    $("chatCount").textContent=query?found.length+" matching":state.chats.length+(state.chats.length===1?" chat":" chats")+" in this browser session";
    list.replaceChildren();
    if(!found.length){const empty=providerText("div",query?"No chats match your search.":"No chats yet.");empty.className="empty";list.append(empty);return;}
    found.forEach(chat=>{
      const row=document.createElement("div");row.className="chatitem";
      const open=document.createElement("button");open.type="button";open.className="open";
      open.append(providerText("b",chat.title),providerText("small","Last message "+ago(chat.updated)));
      open.addEventListener("click",()=>openChat(chat));
      row.append(open,iconButton("trash","Delete chat",()=>deleteChat(chat)));list.append(row);
    });
  }
  function updateGreeting(){
    const hour=new Date().getHours();
    $("greeting").textContent=state.chat.temp?"Temporary chat":hour<5||hour>=23?"Up late?":hour<12?"Good morning":hour<18?"Good afternoon":"Good evening";
  }
  function renderChat(){
    const {messages,temp}=state.chat;
    $("chatWrap").classList.toggle("is-empty",!messages.length);
    $("chatWrap").classList.toggle("is-temp",Boolean(temp));
    $("tempChat").setAttribute("aria-pressed",String(Boolean(temp)));
    $("chatTitle").textContent=messages.length?(temp?"Temporary chat":state.chat.title):"";
    el.prompt.placeholder=messages.length?"Reply...":"How can I help you today?";
    updateGreeting();
    el.stream.replaceChildren();
    messages.forEach(m=>appendMessage(m));
    if(state.abort?.chat===state.chat)appendMessage({role:"assistant",content:""},true);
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
    if(message.meta)acts.append(providerText("span",message.meta+(message.stopped?" · stopped":"")));
    return acts;
  }
  function retry(message){
    if(state.loading)return;
    const messages=state.chat.messages,at=messages.indexOf(message);
    if(at>=0)messages.splice(at);
    generate();
  }
  function recordActivity(item){
    state.activity.unshift(item);state.activity=state.activity.slice(0,100);
    safeStore(sessionStorage,ACTIVITY_STORAGE,JSON.stringify(state.activity));
    renderActivity();updateOverview();
  }
  async function readStream(response,onText){
    if(!/event-stream/i.test(response.headers.get("content-type")||"")||!response.body?.getReader){
      const body=await response.text();let data;
      try{data=JSON.parse(body);}catch{data=null;}
      if(data){
        if(data.error)throw new Error(data.error.message||String(data.error));
        const content=data.choices?.[0]?.message?.content??"";
        onText(typeof content==="string"?content:JSON.stringify(content));return;
      }
      body.split(/\r?\n/).forEach(line=>streamLine(line,onText));return;
    }
    const reader=response.body.getReader(),decoder=new TextDecoder();let buffer="",done=false;
    while(!done){
      const part=await reader.read();done=part.done;buffer+=decoder.decode(part.value||new Uint8Array(),{stream:!done});
      const lines=buffer.split(/\r?\n/);buffer=done?"":lines.pop()||"";
      lines.forEach(line=>streamLine(line,onText));
    }
  }
  function streamLine(line,onText){
    if(!line.startsWith("data:"))return;
    const payload=line.slice(5).trim();if(!payload||payload==="[DONE]")return;
    let event;try{event=JSON.parse(payload);}catch{return;}
    if(event.error)throw new Error(event.error.message||"Streaming response failed.");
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
    const b=$("sendButton");b.classList.toggle("busy",state.loading);
    b.setAttribute("aria-label",state.loading?"Stop response":"Send message");
    b.disabled=!state.loading&&!el.prompt.value.trim()&&!state.files.length;
  }
  function resizePrompt(){el.prompt.style.height="auto";el.prompt.style.height=Math.min(el.prompt.scrollHeight,320)+"px";updateSendButton();}
  function ready(){
    if(!(el.model.value||el.defaultModel.value.trim())){toast("Choose a model in the model selector.");return false;}
    try{secureBase();}catch(e){navigate("settings");showResult(e.message,"error");return false;}
    return true;
  }
  function sendMessage(){
    if(state.loading)return;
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
    if(state.loading||!ready())return;
    saveSettings();
    const chat=state.chat,model=el.model.value||el.defaultModel.value.trim(),controller=new AbortController();
    state.loading=true;state.abort={chat,controller};updateSendButton();renderChat();
    const started=performance.now();let text="",frame=0,failure=null;
    // Look the bubble up each time: the user may open another chat and come back mid-answer.
    const paint=()=>{
      frame=0;if(state.chat!==chat)return;
      const bubble=el.stream.querySelector(".msg.busy .bub");if(!bubble)return;
      const follow=el.stream.scrollHeight-el.stream.scrollTop-el.stream.clientHeight<80;
      window.MonsterMarkdown.render(bubble,text);if(follow)el.stream.scrollTop=el.stream.scrollHeight;
    };
    try{
      const response=await fetch(endpoint("/chat/completions"),{
        method:"POST",headers:headers(true),signal:controller.signal,
        body:JSON.stringify({model,messages:chat.messages.map(m=>({role:m.role,content:m.content})),stream:true})
      });
      if(!response.ok)throw new Error(await responseError(response));
      await readStream(response,part=>{text+=part;if(!frame)frame=requestAnimationFrame(paint);});
    }catch(error){failure=error;}
    cancelAnimationFrame(frame);
    const stopped=controller.signal.aborted,ok=!failure||stopped,duration=Math.round(performance.now()-started);
    state.loading=false;state.abort=null;updateSendButton();
    if(text||ok&&!stopped)chat.messages.push({role:"assistant",content:text||"(The model returned an empty response.)",meta:model,...(stopped||failure?{stopped:true}:{})});
    if(chat.temp||state.chats.includes(chat))touchChat(chat);
    if(state.chat===chat)renderChat();
    if(ok){if(!stopped){state.connected=true;recordActivity({at:new Date().toISOString(),model,ok:true,duration});}}
    else{
      const detail=friendlyError(failure);
      if(state.chat===chat){const row=appendMessage({role:"assistant",content:detail,failed:true});row.classList.add("error");el.stream.scrollTop=el.stream.scrollHeight;}
      recordActivity({at:new Date().toISOString(),model,ok:false,error:detail,duration});
      state.connected=false;
    }
    updateConnection();
    if(state.page==="playground")el.prompt.focus();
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
    const body=$("activityList");if(!body)return;body.replaceChildren();
    if(!records.length){const tr=document.createElement("tr"),td=document.createElement("td");td.colSpan=4;td.innerHTML='<div class="empty">No requests in this session yet.</div>';tr.append(td);body.append(tr);return;}
    records.forEach(item=>{
      const tr=document.createElement("tr");
      const cell=(name,label,value)=>{const td=document.createElement("td");td.className="activity-cell";const icon=document.createElement("span");icon.className="activity-cell-icon";icon.append(activityIcon(name));const text=document.createElement("span");text.textContent=value;td.append(icon,text);if(label)td.setAttribute("aria-label",label+": "+value);return td;};
      const time=cell("clock","Time",new Date(item.at).toLocaleTimeString());
      const model=cell("model","Model",item.model);model.lastChild.className="activity-model-name";
      const status=document.createElement("td");status.className="activity-cell";
      const statusIcon=document.createElement("span");statusIcon.className="activity-cell-icon "+(item.ok?"is-success":"is-failed");statusIcon.append(activityIcon(item.ok?"success":"failed"));
      const chip=document.createElement("span");chip.className="chip "+(item.ok?"ok":"bad");chip.textContent=item.ok?"Success":"Failed";status.append(statusIcon,chip);
      const duration=cell("duration","Duration",Math.max(0,Number(item.duration)||0)+" ms");
      tr.append(time,model,status,duration);body.append(tr);
    });
  }
  async function loadRouterStatus(){
    $("routerStats").innerHTML='<div class="card cb router-placeholder"><p class="muted">Checking Router status…</p></div>';
    try{
      const base=secureBase().replace(/\/v1\/?$/,"");
      const response=await fetch(base+"/admin/api/status",{headers:headers(false)});
      if(!response.ok)throw new Error(await responseError(response));
      const s=await response.json();
      const values=[["Providers with keys",s.providers_with_keys],["Available models",s.models],["Healthy routes",s.healthy_targets],["Uptime",Math.floor((s.uptime_s||0)/60)+" min"]];
      const box=$("routerStats");box.replaceChildren();
      values.forEach(([label,value])=>{const card=document.createElement("div");card.className="card kpi";const icon=document.createElement("span");icon.className="ic";icon.append(activityIcon("model"));const body=document.createElement("div");const b=document.createElement("b");b.textContent=value??"—";const span=document.createElement("span");span.textContent=label;body.append(b,span);card.append(icon,body);box.append(card);});
      $("routerEndpoint").textContent=base;$("routerModel").textContent=el.defaultModel.value||"auto";$("routerAuth").textContent="Authorized · v"+(s.version||"");
      state.connected=true;updateConnection();updateOverview();
    }catch(error){
      const box=$("routerStats");box.replaceChildren();const card=document.createElement("div");card.className="card cb router-placeholder";const h=document.createElement("h2");h.textContent="Router status unavailable";const p=document.createElement("p");p.className="muted";p.textContent=friendlyError(error);const b=document.createElement("button");b.className="btn mt";b.textContent="Open Settings";b.onclick=()=>navigate("settings");card.append(h,p,b);box.append(card);
      $("routerAuth").textContent="Not tested";
    }
  }
  function clearHistory(){state.abort?.controller.abort();state.chats=[];state.chat=blankChat();persistChats();renderChat();toast("Chat history cleared");}
  function clearSettings(){
    try{localStorage.removeItem(STORAGE);localStorage.removeItem(KEY_STORAGE);sessionStorage.removeItem(KEY_STORAGE);}catch{}
    state.key="";state.models=[];state.connected=false;state.config={preset:"router",base:PRESETS.router.base,model:"auto",rememberKey:false};
    el.preset.value="router";el.base.value=state.config.base;el.key.value="";el.remember.checked=false;el.defaultModel.value="auto";
    populateModelSelect();updateConnection();updateOverview();showResult("Connection settings and remembered keys removed from this browser.","success");toast("Browser connection data removed");
  }
  // A key belongs to one provider: never carry it over to the next one that is picked.
  const keysByBase=new Map();
  function swapKey(nextBase){
    const current=baseUrl();if(current===nextBase)return;
    keysByBase.set(current,el.key.value.trim());el.key.value=keysByBase.get(nextBase)||"";
  }
  function selectPreset(){
    const preset=PRESETS[el.preset.value];if(!preset)return;
    swapKey(preset.base);
    el.base.value=preset.base;el.defaultModel.value=preset.model;state.models=[];state.connected=false;
    saveSettings();showPresetHelp();populateModelSelect();renderModels();
  }
  async function copyText(value){
    try{await navigator.clipboard.writeText(value);toast("Copied to clipboard");}
    catch{toast("Clipboard access is unavailable in this browser");}
  }
  async function enableLocalBackend(){
    navigate("settings");
    el.preset.value="router";selectPreset();
    const guide=$("localBackendGuide"),result=$("localBackendResult"),badge=$("localBackendBadge"),button=$("enableLocalBackend");
    const isWindows=/Windows/i.test(navigator.userAgent||navigator.platform||"");
    const platform=String(navigator.userAgentData?.platform||navigator.platform||navigator.userAgent||"");
    const install=/Windows/i.test(platform)
      ?"irm https://raw.githubusercontent.com/zmlsaggg/AIMonster/main/router/install/install.ps1 | iex"
      :"curl -fsSL https://raw.githubusercontent.com/zmlsaggg/AIMonster/main/router/install/install.sh | sh";
    $("localInstallCommand").textContent=install;
    guide.classList.remove("hide");
    $("localGuideTitle").textContent="Install and start AI Monster Router";
    badge.textContent="Checking…";button.disabled=true;button.textContent="Checking localhost…";
    result.className="result";result.textContent="Checking http://127.0.0.1:4000/health …";
    try{
      const response=await fetch("http://127.0.0.1:4000/health",{cache:"no-store",signal:AbortSignal.timeout(2500)});
      if(!response.ok)throw new Error("HTTP "+response.status);
      const data=await response.json();
      badge.textContent="Running";badge.className="chip ok";
      $("localGuideTitle").textContent="Router is running — finish connection";
      result.className="result ok";result.textContent="Local Router detected"+(data.version?" (v"+data.version+")":"")+". Open its dashboard, copy the API key, paste it into the API key field above and press Test connection.";
      $("apiBase").value="http://127.0.0.1:4000/v1";
      if(!el.key.value.trim())$("apiKey").focus();
    }catch(error){
      badge.textContent="Not installed / offline";badge.className="chip warn";
      result.className="result bad";
      result.textContent="No Router answered on localhost:4000. Run the install command below in PowerShell (Windows) or Terminal (macOS/Linux), then run the start command. Return here and click Check again.";
      $("localGuideTitle").textContent="Router not found — install it first";
    }finally{
      button.disabled=false;button.textContent="Check localhost again";
    }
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
    window.addEventListener("free-monster:navigate",event=>onPageChanged(event.detail?.page||"playground"));
    document.querySelectorAll("[data-preset]").forEach(b=>b.addEventListener("click",()=>{
      if(b.dataset.preset==="router"){enableLocalBackend();return;}
      navigate("settings");el.preset.value=b.dataset.preset;selectPreset();
    }));
    $("enableLocalBackend")?.addEventListener("click",enableLocalBackend);
    $("copyLocalInstall")?.addEventListener("click",()=>copyText($("localInstallCommand").textContent));
    $("copyLocalStart")?.addEventListener("click",()=>copyText($("localStartCommand").textContent));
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
    $("plusButton").addEventListener("click",()=>toggleMenus("plusButton"));
    // Capture phase on the chat page too: it can live in the floating window's document.
    [document,$("page-playground")].forEach(target=>target.addEventListener("click",event=>{if(!event.target.closest?.(".menu,#accountButton,#plusButton"))toggleMenus();}));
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
    el.stream.addEventListener("click",event=>{const b=event.target.closest(".copy-code");if(b)copyText(b.closest(".codeblock").querySelector("pre").textContent);});
    $("providerPreset").addEventListener("change",selectPreset);
    $("saveConnection").addEventListener("click",()=>{saveSettings();showResult("Settings saved in this browser.","success");toast("Settings saved");});
    $("testConnection").addEventListener("click",testConnection);
    $("toggleKey").addEventListener("click",()=>{el.key.type=el.key.type==="password"?"text":"password";$("toggleKey").textContent=el.key.type==="password"?"Show":"Hide";});
    $("clearSettings").addEventListener("click",clearSettings);
    $("clearHistory").addEventListener("click",clearHistory);
    $("resetSite").addEventListener("click",()=>{if(confirm("Delete all AI Monster data in this browser: chats, keys, settings, cookies and cached pages?"))window.MonsterFresh?.clearEverything();});
    ["newChat","newChat2"].forEach(id=>$(id).addEventListener("click",newChat));
    const pipButton=$("pipChat");
    if(pipButton){
      const supported=Boolean(window.documentPictureInPicture?.requestWindow);
      pipButton.disabled=!supported;
      pipButton.title=supported?"Open the chat in a floating always-on-top window":"Floating chat requires a supported desktop Chromium browser";
      pipButton.addEventListener("click",openChatPictureInPicture);
    }
    $("sendButton").addEventListener("click",()=>state.loading?state.abort.controller.abort():sendMessage());
    el.prompt.addEventListener("keydown",e=>{if(e.key==="Enter"&&!e.shiftKey&&!e.isComposing){e.preventDefault();sendMessage();}});
    el.prompt.addEventListener("input",resizePrompt);
    $("refreshModels").addEventListener("click",loadModels);
    $("refreshCustomChains").addEventListener("click",loadCustomChains);
    $("customChainForm").addEventListener("submit",saveCustomChain);
    $("providerCatalogSearch").addEventListener("input",renderProviderDirectory);
    $("providerCategoryFilter").addEventListener("change",renderProviderDirectory);
    $("providerTierFilter").addEventListener("change",renderProviderDirectory);
    $("providerCatalogList").addEventListener("click",event=>{
      const connect=event.target.closest("[data-provider-connect]");
      const copy=event.target.closest("[data-provider-copy]");
      if(connect){
        const id=catalogPreset(connect.dataset.slug),base=connect.dataset.base.replace(/\/+$/,"");
        const known=PRESETS[id]?id:Object.keys(PRESETS).find(key=>PRESETS[key].base===base);
        if(known){el.preset.value=known;selectPreset();}
        else{swapKey(base);el.preset.value="custom";el.base.value=base;el.defaultModel.value="";saveSettings();showPresetHelp();}
        navigate("settings");toast("Provider endpoint added to Settings");
      }else if(copy){copyText(copy.dataset.providerCopy);}
    });
    $("modelSearch").addEventListener("input",renderModels);
    $("refreshStatus").addEventListener("click",()=>loadRouterStatus().catch(e=>showResult(friendlyError(e),"error")));
    $("clearActivity").addEventListener("click",()=>{state.activity=[];safeStore(sessionStorage,ACTIVITY_STORAGE,"[]");renderActivity();updateOverview();toast("Activity cleared");});
    el.model.addEventListener("change",()=>{el.defaultModel.value=el.model.value;saveSettings();});
    el.base.addEventListener("change",()=>{saveSettings();});
    el.defaultModel.addEventListener("change",()=>{saveSettings();populateModelSelect();});
    el.key.addEventListener("change",saveSettings);
    el.remember.addEventListener("change",saveSettings);
    document.addEventListener("keydown",e=>{
      if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==="k"){e.preventDefault();navigate("chats");return;}
      if(e.key==="Escape"){toggleMenus();$("sidebar").classList.remove("open");}
    });
  }
  function toggleMenus(openId){
    [["accountButton","accountMenu"],["plusButton","plusMenu"]].forEach(([button,menu])=>{
      const open=button===openId&&$(menu).hidden;$(menu).hidden=!open;$(button).setAttribute("aria-expanded",String(open));
    });
  }
  const isDark=()=>(document.documentElement.dataset.theme||(matchMedia("(prefers-color-scheme:dark)").matches?"dark":"light"))==="dark";
  function showThemeLabel(){$("themeLabel").textContent=isDark()?"Light theme":"Dark theme";}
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
    toast,navigate,explain:friendlyError,
    busy:()=>state.loading||Boolean(state.files.length||el.prompt.value.trim())||Boolean(window.MonsterAgent?.busy?.()),
    config:()=>({preset:state.config.preset,model:el.defaultModel.value.trim(),models:state.models}),
    async complete(body,signal){
      const started=performance.now();let ok=false,error;
      try{
        const response=await fetch(endpoint("/chat/completions"),{method:"POST",headers:headers(true),signal,body:JSON.stringify(body)});
        if(!response.ok)throw new Error(await responseError(response));
        const data=await response.json();if(data.error)throw new Error(data.error.message||String(data.error));
        ok=true;return data;
      }catch(e){error=e;throw e;}
      finally{if(ok||!signal?.aborted)recordActivity({at:new Date().toISOString(),model:body.model,ok,error:error&&friendlyError(error),duration:Math.round(performance.now()-started)});}
    }
  };
  initAppearance();loadSettings();bind();populateModelSelect();
  if(state.config.preset?.startsWith?.("p:"))loadProviderDirectory();
  syncPageFromUrl();
})();