(function (root) {
  "use strict";
  const zone = () => Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
  const uid = () => globalThis.crypto?.randomUUID?.() || Date.now().toString(36) + Math.random().toString(36).slice(2);
  const dateKey = d => [d.getFullYear(), String(d.getMonth()+1).padStart(2,"0"), String(d.getDate()).padStart(2,"0")].join("-");
  function makePoll(title, start, count, firstHour, lastHour, step) {
    if (!title.trim() || title.length > 80 || !/^\d{4}-\d{2}-\d{2}$/.test(start) ||
      !Number.isInteger(count) || count < 1 || count > 7 || ![30,60].includes(step) ||
      !Number.isInteger(firstHour) || !Number.isInteger(lastHour) || firstHour < 0 || lastHour > 24 || firstHour >= lastHour) throw Error("Check the poll details.");
    const [y,m,d] = start.split("-").map(Number);
    const base = new Date(y,m-1,d,12);
    if (dateKey(base) !== start) throw Error("Choose a valid start date.");
    const days = [];
    for (let i=0;i<count;i++) {
      const day = new Date(y,m-1,d+i,12), slots = [];
      for (let mins=firstHour*60;mins<lastHour*60;mins+=step) {
        const at = new Date(day.getFullYear(),day.getMonth(),day.getDate(),Math.floor(mins/60),mins%60);
        // Skip nonexistent local times during daylight-saving transitions.
        if (at.getHours()*60+at.getMinutes() === mins) slots.push(at.toISOString());
      }
      days.push({date:dateKey(day),slots});
    }
    return {v:1,id:uid(),title:title.trim(),zone:zone(),step,days,responses:[]};
  }
  const allSlots = p => [...new Set(p.days.flatMap(d=>d.slots))];
  function rank(p) {
    return allSlots(p).map(slot=>({slot,names:p.responses.filter(r=>r.slots.includes(slot)).map(r=>r.name)}))
      .sort((a,b)=>b.names.length-a.names.length || a.slot.localeCompare(b.slot));
  }
  function validate(p) {
    if (!p || p.v!==1 || typeof p.id!=="string" || !p.id || p.id.length>100 ||
      typeof p.title!=="string" || !p.title.trim() || p.title.length>80 ||
      typeof p.zone!=="string" || ![30,60].includes(p.step) ||
      !Array.isArray(p.days) || p.days.length<1 || p.days.length>7 ||
      !Array.isArray(p.responses) || p.responses.length>100) throw Error("Invalid poll data.");
    try { new Intl.DateTimeFormat("en",{timeZone:p.zone}).format(); } catch { throw Error("Invalid time zone."); }
    const validSlot = s => typeof s==="string" && /^\d{4}-\d\d-\d\dT\d\d:\d\d:00\.000Z$/.test(s) && Number.isFinite(Date.parse(s)) && new Date(s).toISOString()===s;
    if (p.days.some(d=>!d || typeof d.date!=="string" || !/^\d{4}-\d\d-\d\d$/.test(d.date) ||
      !Array.isArray(d.slots) || !d.slots.length || d.slots.length>48 || d.slots.some(s=>!validSlot(s)))) throw Error("Invalid time slots.");
    const slots=new Set(allSlots(p));
    if (slots.size!==p.days.reduce((n,d)=>n+d.slots.length,0) ||
      p.responses.some(r=>!r || typeof r.id!=="string" || typeof r.name!=="string" || !r.name.trim() || r.name.length>50 ||
      !Array.isArray(r.slots) || r.slots.some(s=>!slots.has(s)))) throw Error("Invalid responses.");
    return p;
  }
  function mergeResponse(p,r) {
    if (!r || r.v!==1 || r.pollId!==p.id || typeof r.id!=="string" || typeof r.name!=="string" ||
      !r.name.trim() || r.name.length>50 || !Array.isArray(r.slots)) throw Error("This response does not match the current poll.");
    const allowed=new Set(allSlots(p));
    if (r.slots.some(s=>!allowed.has(s))) throw Error("Response contains unknown times.");
    const entry={id:r.id,name:r.name.trim(),slots:[...new Set(r.slots)]};
    const index=p.responses.findIndex(x=>x.id===entry.id);
    if (index<0) { if(p.responses.length>=100) throw Error("This poll has reached its response limit."); p.responses.push(entry); }
    else p.responses[index]=entry;
    return p;
  }
  function encode(obj) {
    const bytes=new TextEncoder().encode(JSON.stringify(obj));
    let binary=""; for (const b of bytes) binary+=String.fromCharCode(b);
    return btoa(binary).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"");
  }
  function decode(s) {
    if(typeof s!=="string" || s.length>200000) throw Error("Invalid or oversized code.");
    const binary=atob(s.replace(/-/g,"+").replace(/_/g,"/"));
    return JSON.parse(new TextDecoder().decode(Uint8Array.from(binary,c=>c.charCodeAt(0))));
  }
  function format(s,z,opts) { return new Intl.DateTimeFormat("en", {timeZone:z,...opts}).format(new Date(s)); }
  const api={zone,uid,dateKey,makePoll,allSlots,rank,validate,mergeResponse,encode,decode,format};
  if(typeof module!=="undefined" && module.exports) module.exports=api;
  else root.Atlas=api;
})(globalThis);
