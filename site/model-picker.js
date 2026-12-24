(() => {
  "use strict";
  const roots=new Map();
  const $=id=>document.getElementById(id);
  const t=(key,fallback)=>{
    const value=window.MonsterI18n?.t(key);
    return !value||value===key?fallback||key:value;
  };
  function mount(root){
    if(!root||roots.has(root.id))return roots.get(root?.id);
    const select=$(root.dataset.select),trigger=root.querySelector(".model-picker-trigger");
    const menu=root.querySelector(".model-picker-menu"),search=root.querySelector(".model-picker-search input");
    const list=root.querySelector(".model-picker-list"),label=root.querySelector(".model-picker-copy b");
    const summary=root.querySelector(".model-picker-head span");
    if(!select||!trigger||!menu||!search||!list)return null;
    const close=()=>{menu.hidden=true;trigger.setAttribute("aria-expanded","false");};
    function render(){
      const all=Array.from(select.options),query=search.value.trim().toLowerCase();
      const matches=all.filter(option=>{
        const group=option.parentElement?.tagName==="OPTGROUP"?option.parentElement.label:"";
        return !query||(option.textContent+" "+option.value+" "+group).toLowerCase().includes(query);
      });
      list.replaceChildren();
      const groups=new Map(),loose=[];
      matches.forEach(option=>{
        const group=option.parentElement?.tagName==="OPTGROUP"?option.parentElement.label:"";
        if(group){if(!groups.has(group))groups.set(group,[]);groups.get(group).push(option);}
        else loose.push(option);
      });
      const heading=(name,amount)=>{
        const row=document.createElement("div");row.className="model-picker-group";
        const title=document.createElement("span");title.textContent=name;
        const count=document.createElement("small");count.textContent=amount+" models";
        row.append(title,count);list.append(row);
      };
      const add=(option,group)=>{
        const item=document.createElement("button");item.type="button";item.className="model-picker-option";
        item.setAttribute("role","option");item.setAttribute("aria-selected",String(option.value===select.value));
        const copy=document.createElement("span");copy.className="model-picker-option-copy";
        const title=document.createElement("b");title.className="model-picker-option-title";title.textContent=option.textContent||option.value||"No model";
        const sub=document.createElement("small");sub.className="model-picker-option-sub";sub.textContent=group||option.value||"";
        copy.append(title,sub);item.append(copy);
        const value=String(option.value||"");
        if(value.startsWith("auto")){const badge=document.createElement("span");badge.className="model-picker-badge";badge.textContent="AUTO";item.append(badge);}
        else if(value.startsWith("chain:")){const badge=document.createElement("span");badge.className="model-picker-badge";badge.textContent="PRESET";item.append(badge);}
        const check=document.createElement("span");check.className="model-picker-check";check.textContent=option.value===select.value?"✓":"";item.append(check);
        item.addEventListener("click",()=>{select.value=option.value;select.dispatchEvent(new Event("change",{bubbles:true}));close();});
        list.append(item);
      };
      loose.filter(o=>o.value==="auto"||o.value.startsWith("auto:")||o.value.startsWith("chain:")).forEach(o=>add(o,t("picker.automatic","Automatic routing")+" / "+t("picker.presets","saved preset")));
      for(const [name,options] of groups){heading(name,options.length);options.forEach(option=>add(option,name));}
      const ungrouped=loose.filter(o=>o.value!=="auto"&&!o.value.startsWith("auto:")&&!o.value.startsWith("chain:"));
      if(ungrouped.length){heading(t("picker.available","Available models"),ungrouped.length);ungrouped.forEach(option=>add(option,"Available model"));}
      if(!matches.length){
        const empty=document.createElement("div");empty.className="model-picker-empty";
        const title=document.createElement("b");title.textContent=query?t("picker.noMatches","No matching models"):t("picker.noModels","No models available yet");
        const copy=document.createElement("p");copy.textContent=query?t("picker.trySearch","Try another model name or provider."):"Connect a provider to load available models.";
        empty.append(title,copy);list.append(empty);
      }
      if(summary)summary.textContent=query?matches.length+" / "+all.length+" models":all.length+" models";
      if(label){const chosen=all.find(option=>option.value===select.value);label.textContent=chosen?.textContent||select.value||"Choose a model";}
    }
    trigger.addEventListener("click",()=>{
      const open=menu.hidden;menu.hidden=!open;trigger.setAttribute("aria-expanded",String(open));
      if(open){render();search.focus();}
    });
    search.addEventListener("input",render);
    select.addEventListener("change",render);
    menu.addEventListener("keydown",event=>{if(event.key==="Escape"){event.preventDefault();close();trigger.focus();}});
    menu.addEventListener("click",event=>{
      if(!event.target.closest("[data-model-picker-manage]"))return;
      close();
      window.MonsterApi?.openSettings("providers");
    });
    document.addEventListener("click",event=>{if(!root.contains(event.target))close();});
    const instance={refresh:render,open(){menu.hidden=false;trigger.setAttribute("aria-expanded","true");render();search.focus();},close};
    roots.set(root.id,instance);render();return instance;
  }
  function refreshAll(){for(const instance of roots.values())instance.refresh();}
  function refresh(id){const instance=roots.get(id);if(instance)instance.refresh();}
  document.querySelectorAll("[data-mini-model-picker]").forEach(mount);
  window.addEventListener("free-monster:models",refreshAll);
  window.addEventListener("aimonster:language-change",refreshAll);
  window.MonsterModelPicker={mount,refresh,refreshAll,closeAll(){for(const instance of roots.values())instance.close();}};
})();