(() => {
  "use strict";
  const A=Atlas, $=id=>document.getElementById(id), STORE="overlap-atlas-v1";
  const el=(tag,cls,txt)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(txt!==undefined)e.textContent=txt;return e};
  const btn=(txt,cls,fn)=>{const b=el("button",cls,txt);b.type="button";b.addEventListener("click",fn);return b};
  const clear=e=>e.replaceChildren();
  let polls=[], current, selected=null, timer;
  function toast(s){$("toast").textContent=s;$("toast").classList.add("show");clearTimeout(timer);timer=setTimeout(()=>$("toast").classList.remove("show"),2800)}
  function save(){
    if(current){const i=polls.findIndex(p=>p.id===current.id);if(i<0)polls.push(current);else polls[i]=current}
    try{localStorage.setItem(STORE,JSON.stringify(polls))}catch{toast("Browser storage is unavailable. Export your poll to keep it.")}
  }
  function nextDate(){const d=new Date();d.setDate(d.getDate()+1);while(d.getDay()===0||d.getDay()===6)d.setDate(d.getDate()+1);return A.dateKey(d)}
  function sample(){
    const p=A.makePoll("Studio planning session",nextDate(),5,9,13,60);
    const slots=A.allSlots(p);
    [["Maya",[0,1,2,4,5,6,8,9,10,12,13,16,17]],["Leo",[0,1,4,5,8,9,10,12,14,16]],["Nina",[1,2,5,6,8,9,12,13,16,17,18]],["Owen",[0,1,5,8,9,12,13,16,19]]].forEach(([name,idx])=>p.responses.push({id:A.uid(),name,slots:idx.map(i=>slots[i])}));
    p.sample=true;return p;
  }
  function modal(title,build){
    $("modalTitle").textContent=title;clear($("modalBody"));build($("modalBody"));
    if(!$("modal").open)$("modal").showModal();
  }
  const close=()=>$("modal").close();
  $("closeBtn").onclick=close;
  function field(parent,label,tag,attrs={}){
    const l=el("label","field",label),e=el(tag);Object.assign(e,attrs);l.append(e);parent.append(l);return e;
  }
  function actionRow(parent){const row=el("div","dialog-actions");parent.append(row);return row}
  function describe(slot,zone,opts){return A.format(slot,zone,opts)}
  function pretty(slot,zone){return describe(slot,zone,{weekday:"short",month:"short",day:"numeric",hour:"numeric",minute:"2-digit"})}
  function clock(slot,zone){return describe(slot,zone,{hour:"numeric",minute:"2-digit"})}
  function keyTime(slot,zone){
    const parts=new Intl.DateTimeFormat("en-GB",{timeZone:zone,hour:"2-digit",minute:"2-digit",hourCycle:"h23"}).formatToParts(new Date(slot));
    return parts.find(x=>x.type==="hour").value+":"+parts.find(x=>x.type==="minute").value;
  }
  function render(){
    const p=current;selected=null;
    $("pollKind").textContent=p.sample?"SAMPLE POLL":"GROUP POLL";
    $("pollTitle").textContent=p.title;
    $("pollMeta").textContent=p.days.length+" day"+(p.days.length===1?"":"s")+" · "+p.step+" min slots · "+p.zone;
    const grid=$("grid");clear(grid);
    const timeKeys=new Map(A.allSlots(p).map(s=>[s,keyTime(s,p.zone)]));
    const dayMaps=p.days.map(d=>new Map(d.slots.map(s=>[timeKeys.get(s),s])));
    const keys=[...new Set(timeKeys.values())].sort();
    grid.style.gridTemplateColumns="58px repeat("+p.days.length+", minmax(42px, 1fr))";
    grid.style.minWidth=(63+p.days.length*47)+"px";
    grid.append(el("span"));
    p.days.forEach(d=>{
      const h=el("div","day-label",describe(d.slots[0],p.zone,{weekday:"short"}));
      h.append(el("small","",describe(d.slots[0],p.zone,{month:"short",day:"numeric"})));grid.append(h);
    });
    keys.forEach(k=>{
      const representative=[...timeKeys.keys()].find(s=>timeKeys.get(s)===k);
      grid.append(el("div","hour-label",clock(representative,p.zone)));
      dayMaps.forEach(d=>{
        const slot=d.get(k);
        if(!slot){grid.append(el("span"));return}
        const names=p.responses.filter(r=>r.slots.includes(slot)).map(r=>r.name);
        const level=names.length?Math.min(4,Math.ceil(names.length/Math.max(1,p.responses.length)*4)):0;
        const b=btn(names.length||"·","slot level"+level,()=>inspect(slot,names,b));
        b.setAttribute("aria-label",pretty(slot,p.zone)+", "+names.length+" available");
        b.title=pretty(slot,p.zone)+" · "+names.length+" available";grid.append(b);
      });
    });
    const ranking=$("ranking");clear(ranking);
    const ranked=A.rank(p).filter(x=>x.names.length).slice(0,3);
    if(!ranked.length)ranking.append(el("p","empty","Add availability to see the best times."));
    ranked.forEach((r,i)=>{
      const b=btn("","rank",()=>{
        const slotBtn=[...grid.querySelectorAll(".slot")].find(x=>x.dataset.slot===r.slot);
        inspect(r.slot,r.names,slotBtn);
      });
      b.append(el("span","rank-num",i+1));
      const desc=el("span");desc.append(el("strong","",pretty(r.slot,p.zone)),el("small","",r.names.length+" of "+p.responses.length+" available"));b.append(desc);ranking.append(b);
    });
    let idx=0;
    keys.forEach(k=>dayMaps.forEach(d=>{const s=d.get(k);if(s)grid.querySelectorAll(".slot")[idx++].dataset.slot=s}));
    $("selection").textContent="Select any cell to see who can make it.";
    $("peopleCount").textContent=p.responses.length+" response"+(p.responses.length===1?"":"s");
    $("peopleNames").textContent=p.responses.map(r=>r.name).join(" · ")||"No responses yet";
    renderSaved();
  }
  function inspect(slot,names,b){
    selected=slot;$("grid").querySelectorAll(".active").forEach(x=>x.classList.remove("active"));b?.classList.add("active");
    const s=$("selection");clear(s);s.append(el("strong","",pretty(slot,current.zone)),el("div","",names.length?names.join(", "):"Nobody available yet."));
    if(A.zone()!==current.zone)s.append(el("div","","Your time · "+pretty(slot,A.zone())));
  }
  function renderSaved(){
    const box=$("saved");clear(box);
    if(!polls.length){box.append(el("p","empty","Your saved polls will appear here after you create or update one."));return}
    polls.forEach(p=>{
      const card=el("div","saved-card");
      const open=btn("","",()=>{current=p;save();render();toast("Poll opened")});
      open.append(el("strong","",p.title),el("small","",p.responses.length+" responses"+(p.id===current.id?" · Open":"")));
      const del=btn("×","remove",()=>modal("Remove saved poll?",body=>{
        body.append(el("p","dialog-copy","This removes the poll from this browser. Export it first if you want a backup."));
        const row=actionRow(body);row.append(btn("Cancel","outline",close),btn("Remove","primary",()=>{
          polls=polls.filter(x=>x.id!==p.id);
          if(current.id===p.id)current=polls[0]||sample();
          try{localStorage.setItem(STORE,JSON.stringify(polls))}catch{}
          close();render();toast("Poll removed");
        }));
      }));del.setAttribute("aria-label","Remove "+p.title);
      card.append(open,del);box.append(card);
    });
  }
  $("newBtn").onclick=()=>modal("Create a poll",body=>{
    const form=el("form");body.append(form);
    const title=field(form,"Poll name","input",{required:true,maxLength:80,placeholder:"e.g. Friday project sync"});
    const start=field(form,"First day","input",{type:"date",required:true,value:nextDate()});
    const row=el("div","fields");form.append(row);
    const count=field(row,"Number of days","select");
    for(let i=1;i<=7;i++){const o=el("option","",i);o.value=i;count.append(o)}count.value="5";
    const step=field(row,"Slot length","select");
    [30,60].forEach(n=>{const o=el("option","",n+" minutes");o.value=n;step.append(o)});step.value="60";
    const hours=el("div","fields");form.append(hours);
    const first=field(hours,"Start hour","select"),last=field(hours,"End hour","select");
    for(let h=0;h<=24;h++){
      const label=String(h).padStart(2,"0")+":00";
      if(h<24){const o=el("option","",label);o.value=h;first.append(o)}
      const o=el("option","",label);o.value=h;last.append(o);
    }first.value="9";last.value="13";
    form.append(el("p","dialog-copy","Times are created in your browser’s time zone: "+A.zone()+". Days are consecutive."));
    const err=el("p","error");form.append(err);
    const row2=actionRow(form),submit=el("button","primary","Create poll");submit.type="submit";row2.append(submit);
    form.onsubmit=e=>{e.preventDefault();try{
      current=A.makePoll(title.value,start.value,+count.value,+first.value,+last.value,+step.value);
      save();render();close();toast("Poll created");
    }catch(ex){err.textContent=ex.message}};
  });
  async function copy(text,area){
    try{await navigator.clipboard.writeText(text);toast("Copied to clipboard")}
    catch{area?.focus();area?.select();toast("Select and copy the text manually")}
  }
  function copyBox(body,text,label){
    const area=field(body,label,"textarea",{value:text,readOnly:true,rows:3});area.className="share-code";
    const row=actionRow(body);row.append(btn("Copy","primary",()=>copy(text,area)));return area;
  }
  $("shareBtn").onclick=()=>modal("Share this poll",body=>{
    body.append(el("p","dialog-copy","Send this link to participants. They can mark their times and send you a response code to import. Polls do not sync automatically."));
    const snapshot={...current,responses:[],sample:false};
    const link=location.href.split("#")[0]+"#poll="+A.encode(snapshot);
    copyBox(body,link,"Participant link");
    if(link.length>8000)body.append(el("p","error","This link is long. Export the poll as a file for reliable sharing."));
  });
  $("respondBtn").onclick=()=>modal("Add availability",body=>{
    const form=el("form");body.append(form);
    const name=field(form,"Your name","input",{required:true,maxLength:50,placeholder:"Name shown to the group"});
    form.append(el("p","dialog-copy","Choose every slot you can attend. Times below are in "+A.zone()+"."));
    const choices=el("div","choice-grid"),chosen=new Set();form.append(choices);
    A.allSlots(current).forEach(s=>{
      const b=btn(pretty(s,A.zone()),"choice",()=>{if(chosen.has(s))chosen.delete(s);else chosen.add(s);b.setAttribute("aria-pressed",String(chosen.has(s)))});
      b.setAttribute("aria-pressed","false");choices.append(b);
    });
    const err=el("p","error");form.append(err);
    const row=actionRow(form),submit=el("button","primary","Save & get response code");submit.type="submit";row.append(submit);
    form.onsubmit=e=>{e.preventDefault();if(!chosen.size){err.textContent="Choose at least one time.";return}
      const r={v:1,pollId:current.id,id:A.uid(),name:name.value.trim(),slots:[...chosen]};
      try{A.mergeResponse(current,r);save();render();modal("Response ready",b=>{
        b.append(el("p","dialog-copy","Your response is saved on this device. Send this code to the poll organizer, who can import it into their board."));
        copyBox(b,"OA1:"+A.encode(r),"Response code");
      })}catch(ex){err.textContent=ex.message}
    };
  });
  $("importBtn").onclick=()=>modal("Import a response or poll",body=>{
    const form=el("form");body.append(form);
    form.append(el("p","dialog-copy","Paste a response code or a poll JSON backup, or choose a saved JSON file."));
    const input=field(form,"Code or JSON","textarea",{rows:5,required:true});
    const file=field(form,"Backup file","input",{type:"file",accept:".json,application/json"});
    file.onchange=async()=>{if(file.files[0]){if(file.files[0].size>200000){err.textContent="File is too large.";return}input.value=await file.files[0].text()}};
    const err=el("p","error");form.append(err);
    const row=actionRow(form),submit=el("button","primary","Import");submit.type="submit";row.append(submit);
    form.onsubmit=e=>{e.preventDefault();try{
      const raw=input.value.trim();if(raw.length>200000)throw Error("Input is too large.");
      if(raw.startsWith("OA1:"))A.mergeResponse(current,A.decode(raw.slice(4)));
      else {
        const p=A.validate(JSON.parse(raw));
        if(polls.some(x=>x.id===p.id)||current.id===p.id)throw Error("This poll is already saved. Import individual responses to update it.");
        current=p;
      }
      save();render();close();toast("Import complete");
    }catch(ex){err.textContent=ex.message}};
  });
  $("exportBtn").onclick=()=>{
    const blob=new Blob([JSON.stringify(current,null,2)],{type:"application/json"});
    const url=URL.createObjectURL(blob),a=el("a");a.href=url;a.download=current.title.toLowerCase().replace(/[^a-z0-9]+/g,"-")+".json";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
  };
  $("helpBtn").onclick=()=>modal("How it works",body=>{
    ["Create a poll with consecutive dates and a time range.","Share the participant link. Each person selects their available slots in their own time zone.","Participants copy their response code to you. Import each code to update the overlap map.","Choose a ranked window and confirm the meeting with your group."].forEach((s,i)=>{
      const p=el("p","dialog-copy",(i+1)+". "+s);body.append(p);
    });
    body.append(el("p","dialog-copy","Data stays in your browser unless you share a link, code or backup. Links contain poll details. Responses are exchanged manually and are not live-synced."));
  });
  try{
    const raw=JSON.parse(localStorage.getItem(STORE)||"[]");
    if(Array.isArray(raw))polls=raw.flatMap(p=>{try{return [A.validate(p)]}catch{return []}});
  }catch{}
  current=polls[0]||sample();
  if(location.hash.startsWith("#poll=")){
    try{
      const incoming=A.validate(A.decode(location.hash.slice(6)));
      current=polls.find(p=>p.id===incoming.id)||incoming;
      save();history.replaceState(null,"",location.pathname+location.search);
    }catch{toast("This poll link is invalid or incomplete.")}
  }
  render();
})();
