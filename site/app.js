(() => {
  "use strict";
  const PRESETS = {
    router: { label:"Free Monster Router", base:"http://127.0.0.1:4000/v1", model:"auto" },
    openrouter: { label:"OpenRouter", base:"https://openrouter.ai/api/v1", model:"openrouter/auto" },
    groq: { label:"Groq", base:"https://api.groq.com/openai/v1", model:"" },
    cerebras: { label:"Cerebras", base:"https://api.cerebras.ai/v1", model:"" },
    google: { label:"Google AI Studio", base:"https://generativelanguage.googleapis.com/v1beta/openai", model:"" },
    nvidia: { label:"NVIDIA API Catalog", base:"https://integrate.api.nvidia.com/v1", model:"" },
    custom: { label:"Custom API", base:"", model:"" }
  };
  const STORAGE = "free-monster-web-v1";
  const KEY_STORAGE = "free-monster-api-key-v1";
  const CHAT_STORAGE = "free-monster-chat-v1";
  const ACTIVITY_STORAGE = "free-monster-activity-v1";
  const $ = (id) => document.getElementById(id);
  const state = {
    page:"overview", messages:[], models:[], activity:[], key:"", connected:false, loading:false,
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
    if(state.config.preset==="openrouter"){h["HTTP-Referer"]=location.origin;h["X-Title"]="Free Monster";}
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
      state.messages=JSON.parse(sessionStorage.getItem(CHAT_STORAGE)||"[]").slice(-60);
      state.activity=JSON.parse(sessionStorage.getItem(ACTIVITY_STORAGE)||"[]").slice(-100);
    }catch{state.key="";state.messages=[];state.activity=[];}
    el.preset.value=PRESETS[state.config.preset]?state.config.preset:"custom";
    el.base.value=state.config.base||"";
    el.key.value=state.key;
    el.remember.checked=Boolean(state.config.rememberKey);
    el.defaultModel.value=state.config.model||"auto";
    updateConnection();
    renderMessages();
    renderActivity();
    updateOverview();
  }
  function saveSettings(){
    const old={...state.config},oldKey=state.key;
    state.config={preset:el.preset.value,base:baseUrl(),model:el.defaultModel.value.trim()||fallbackModel(el.preset.value),rememberKey:el.remember.checked};
    state.key=el.key.value.trim();
    safeStore(localStorage,STORAGE,JSON.stringify(state.config));
    safeStore(sessionStorage,KEY_STORAGE,state.key);
    if(state.config.rememberKey&&state.key) safeStore(localStorage,KEY_STORAGE,state.key); else {try{localStorage.removeItem(KEY_STORAGE);}catch{}}
    if(old.base!==state.config.base||old.preset!==state.config.preset||oldKey!==state.key){state.connected=false;state.models=[];populateModelSelect();}
    updateConnection();
    updateOverview();
  }
  function fallbackModel(preset){return preset==="router"?"auto":preset==="openrouter"?"openrouter/auto":"";}
  function updateConnection(){
    const label=state.connected?"Connected":state.key?"Key saved · not tested":"Not connected";
    $("navstatusText").textContent=label;
    $("navaddr").textContent=state.connected?state.config.base:(state.config.base||"Connect a provider to begin");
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
    if(page==="models"&&!state.models.length) loadModels();
    if(page==="router") loadRouterStatus();
    if(page==="activity") renderActivity();
    if(page==="overview") updateOverview();
    if(page==="playground") el.prompt?.focus();
  }
  function navigate(page,{writeHistory=true}={}){
    const target=$("page-"+page);
    if(!target)return false;
    document.querySelectorAll(".page").forEach(section=>section.classList.toggle("active",section===target));
    document.querySelectorAll("nav a[data-p]").forEach(link=>{
      const active=link.dataset.p===page;
      link.classList.toggle("on",active);
      if(active)link.setAttribute("aria-current","page");else link.removeAttribute("aria-current");
    });
    $("sidebar")?.classList.remove("open");
    if(writeHistory&&location.hash!=="#"+page)history.pushState({page},"","#"+page);
    onPageChanged(page);
    return true;
  }
  function syncPageFromUrl(){
    const requested=(location.hash||"#overview").slice(1);
    navigate($("page-"+requested)?requested:"overview",{writeHistory:false});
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
        if(["localhost","127.0.0.1","[::1]"].includes(host)) return "Cannot reach the local Free Monster app. Start it with `npm run local-app`, allow Chrome to access the local network when prompted, then retry.";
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
    if(selected&&!Array.from(el.model.options).some(o=>o.value===selected))el.model.add(new Option(selected+" · manual",selected));
    if(selected)el.model.value=selected;
    else if(!auto&&state.models.length){el.model.value=state.models[0].id;el.defaultModel.value=state.models[0].id;}
    else el.model.value=fallback;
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
  function appendMessage(role,content,meta,cursor){
    const row=document.createElement("div");row.className="msg "+(role==="user"?"u":"a");
    const who=document.createElement("div");who.className="who";
    if(role==="user")who.textContent="U";else{const img=document.createElement("img");img.src="assets/free-monster.png";img.alt="";img.className="brand-mark-art";who.append(img);}
    const bubble=document.createElement("div");bubble.className="bub";bubble.textContent=content;
    if(cursor){const c=document.createElement("span");c.className="typing-cursor";c.textContent="▍";bubble.append(c);}
    const metaLine=document.createElement("small");metaLine.textContent=role==="user"?"You":(meta||"Free Monster");
    const wrap=document.createElement("div");wrap.style.minWidth="0";wrap.style.flex="1";wrap.append(bubble,metaLine);
    row.append(who,wrap);el.stream.append(row);el.stream.scrollTop=el.stream.scrollHeight;return bubble;
  }
  function renderMessages(){
    if(!el.stream)return;
    el.stream.replaceChildren();
    if(!state.messages.length){const welcome=$("welcomeState");el.stream.append(welcome);welcome.classList.remove("hide");return;}
    state.messages.forEach(m=>appendMessage(m.role,m.content,m.meta||""));
  }
  function persistChat(){safeStore(sessionStorage,CHAT_STORAGE,JSON.stringify(state.messages.slice(-60)));}
  function recordActivity(item){
    state.activity.unshift(item);state.activity=state.activity.slice(0,100);
    safeStore(sessionStorage,ACTIVITY_STORAGE,JSON.stringify(state.activity));
    renderActivity();updateOverview();
  }
  async function readStream(response,bubble){
    if(!response.body?.getReader){
      const data=await response.json();const content=data.choices?.[0]?.message?.content||"";
      bubble.textContent=typeof content==="string"?content:JSON.stringify(content);return bubble.textContent;
    }
    const reader=response.body.getReader(),decoder=new TextDecoder();let buffer="",full="",done=false;
    while(!done){
      const part=await reader.read();done=part.done;buffer+=decoder.decode(part.value||new Uint8Array(),{stream:!done});
      const lines=buffer.split(/\r?\n/);buffer=lines.pop()||"";
      for(const line of lines){
        if(!line.startsWith("data:"))continue;
        const payload=line.slice(5).trim();if(!payload||payload==="[DONE]")continue;
        try{
          const event=JSON.parse(payload),delta=event.choices?.[0]?.delta?.content;
          if(typeof delta==="string"){full+=delta;bubble.textContent=full;el.stream.scrollTop=el.stream.scrollHeight;}
          else if(Array.isArray(delta)){const text=delta.filter(x=>x.type==="text").map(x=>x.text||"").join("");full+=text;bubble.textContent=full;}
          if(event.error)throw new Error(event.error.message||"Streaming response failed.");
        }catch(error){if(error instanceof SyntaxError)continue;throw error;}
      }
    }
    return full;
  }
  async function sendMessage(){
    if(state.loading)return;
    const prompt=el.prompt.value.trim();if(!prompt)return;
    const model=el.model.value||el.defaultModel.value.trim();
    if(!model){toast("Choose a model in the model selector.");return;}
    try{secureBase();}catch(e){navigate("settings");showResult(e.message,"error");return;}
    saveSettings();
    state.messages.push({role:"user",content:prompt});el.prompt.value="";el.prompt.style.height="auto";renderMessages();
    const bubble=appendMessage("assistant","","GENERATING",true);
    state.loading=true;$("sendButton").disabled=true;
    const started=performance.now();
    try{
      const response=await fetch(endpoint("/chat/completions"),{
        method:"POST",headers:headers(true),
        body:JSON.stringify({model,messages:state.messages.map(m=>({role:m.role,content:m.content})),stream:true})
      });
      if(!response.ok)throw new Error(await responseError(response));
      const answer=await readStream(response,bubble);bubble.textContent=answer||"(The model returned an empty response.)";
      state.messages.push({role:"assistant",content:bubble.textContent,meta:model});persistChat();
      recordActivity({at:new Date().toISOString(),model,ok:true,duration:Math.round(performance.now()-started)});
      state.connected=true;updateConnection();
    }catch(error){
      bubble.textContent=friendlyError(error);bubble.parentElement.parentElement.classList.add("error");
      persistChat();
      recordActivity({at:new Date().toISOString(),model,ok:false,error:friendlyError(error),duration:Math.round(performance.now()-started)});
      state.connected=false;updateConnection();
    }finally{state.loading=false;$("sendButton").disabled=false;el.prompt.focus();}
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
      const time=document.createElement("td");time.textContent=new Date(item.at).toLocaleTimeString();
      const model=document.createElement("td");model.innerHTML="<code></code>";model.firstChild.textContent=item.model;
      const status=document.createElement("td");const chip=document.createElement("span");chip.className="chip "+(item.ok?"ok":"bad");chip.textContent=item.ok?"Success":"Failed";status.append(chip);
      const duration=document.createElement("td");duration.textContent=item.duration+" ms";tr.append(time,model,status,duration);body.append(tr);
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
      values.forEach(([label,value])=>{const card=document.createElement("div");card.className="card kpi";const icon=document.createElement("span");icon.className="ic";icon.textContent="⌁";const body=document.createElement("div");const b=document.createElement("b");b.textContent=value??"—";const span=document.createElement("span");span.textContent=label;body.append(b,span);card.append(icon,body);box.append(card);});
      $("routerEndpoint").textContent=base;$("routerModel").textContent=el.defaultModel.value||"auto";$("routerAuth").textContent="Authorized · v"+(s.version||"");
      state.connected=true;updateConnection();updateOverview();
    }catch(error){
      const box=$("routerStats");box.replaceChildren();const card=document.createElement("div");card.className="card cb router-placeholder";const h=document.createElement("h2");h.textContent="Router status unavailable";const p=document.createElement("p");p.className="muted";p.textContent=friendlyError(error);const b=document.createElement("button");b.className="btn mt";b.textContent="Open Settings";b.onclick=()=>navigate("settings");card.append(h,p,b);box.append(card);
      $("routerAuth").textContent="Not tested";
    }
  }
  function clearHistory(){state.messages=[];persistChat();renderMessages();toast("Chat history cleared");}
  function clearSettings(){
    try{localStorage.removeItem(STORAGE);localStorage.removeItem(KEY_STORAGE);sessionStorage.removeItem(KEY_STORAGE);}catch{}
    state.key="";state.models=[];state.connected=false;state.config={preset:"router",base:PRESETS.router.base,model:"auto",rememberKey:false};
    el.preset.value="router";el.base.value=state.config.base;el.key.value="";el.remember.checked=false;el.defaultModel.value="auto";
    populateModelSelect();updateConnection();updateOverview();showResult("Connection settings and remembered keys removed from this browser.","success");toast("Browser connection data removed");
  }
  function selectPreset(){
    const preset=PRESETS[el.preset.value];if(!preset)return;
    el.base.value=preset.base;el.defaultModel.value=preset.model;state.models=[];state.connected=false;
    saveSettings();populateModelSelect();renderModels();
  }
  async function copyText(value){
    try{await navigator.clipboard.writeText(value);toast("Copied to clipboard");}
    catch{toast("Clipboard access is unavailable in this browser");}
  }
  function bind(){
    document.querySelectorAll("nav a[data-p]").forEach(link=>link.addEventListener("click",event=>{event.preventDefault();navigate(link.dataset.p);}));
    document.querySelectorAll("[data-goto]").forEach(button=>button.addEventListener("click",()=>navigate(button.dataset.goto)));
    window.addEventListener("popstate",syncPageFromUrl);
    window.addEventListener("hashchange",syncPageFromUrl);
    document.querySelectorAll("[data-preset]").forEach(b=>b.addEventListener("click",()=>{
      navigate("settings");el.preset.value=b.dataset.preset;selectPreset();
    }));
    document.querySelectorAll("[data-prompt]").forEach(b=>b.addEventListener("click",()=>{
      navigate("playground");el.prompt.value=b.dataset.prompt;el.prompt.focus();el.prompt.dispatchEvent(new Event("input"));
    }));
    document.querySelectorAll(".copy-literal").forEach(b=>b.addEventListener("click",()=>copyText(b.dataset.copyText)));
    document.querySelectorAll(".copy-value").forEach(b=>b.addEventListener("click",()=>copyText($(b.dataset.copy).textContent)));
    $("theme").addEventListener("click",()=>{
      const next=document.documentElement.dataset.theme==="dark"?"light":"dark";
      document.documentElement.dataset.theme=next;safeStore(localStorage,"fllm_theme",next);
      $("theme").textContent=next==="dark"?"☼":"☾";
    });
    $("providerPreset").addEventListener("change",selectPreset);
    $("saveConnection").addEventListener("click",()=>{saveSettings();showResult("Settings saved in this browser.","success");toast("Settings saved");});
    $("testConnection").addEventListener("click",testConnection);
    $("toggleKey").addEventListener("click",()=>{el.key.type=el.key.type==="password"?"text":"password";$("toggleKey").textContent=el.key.type==="password"?"Show":"Hide";});
    $("clearSettings").addEventListener("click",clearSettings);
    $("clearHistory").addEventListener("click",clearHistory);
    $("newChat").addEventListener("click",clearHistory);
    $("sendButton").addEventListener("click",sendMessage);
    el.prompt.addEventListener("keydown",e=>{if(e.key==="Enter"&&!e.shiftKey){e.preventDefault();sendMessage();}});
    el.prompt.addEventListener("input",()=>{el.prompt.style.height="auto";el.prompt.style.height=Math.min(el.prompt.scrollHeight,190)+"px";});
    $("refreshModels").addEventListener("click",loadModels);
    $("modelSearch").addEventListener("input",renderModels);
    $("refreshStatus").addEventListener("click",()=>loadRouterStatus().catch(e=>showResult(friendlyError(e),"error")));
    $("clearActivity").addEventListener("click",()=>{state.activity=[];safeStore(sessionStorage,ACTIVITY_STORAGE,"[]");renderActivity();updateOverview();toast("Activity cleared");});
    el.model.addEventListener("change",()=>{el.defaultModel.value=el.model.value;saveSettings();});
    el.base.addEventListener("change",()=>{saveSettings();});
    el.defaultModel.addEventListener("change",()=>{saveSettings();populateModelSelect();});
    el.key.addEventListener("change",saveSettings);
    el.remember.addEventListener("change",saveSettings);
    document.addEventListener("keydown",e=>{
      if(e.target&&/INPUT|TEXTAREA|SELECT/.test(e.target.tagName))return;
      if(e.key==="Escape")$("sidebar").classList.remove("open");
    });
  }
  function initTheme(){
    try{
      const saved=localStorage.getItem("fllm_theme");
      if(saved==="light"||saved==="dark")document.documentElement.dataset.theme=saved;
    }catch{}
    $("theme").textContent=document.documentElement.dataset.theme==="dark"?"☼":"☾";
  }
  loadSettings();bind();initTheme();populateModelSelect();
  syncPageFromUrl();
})();