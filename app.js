"use strict";
const $ = id => document.getElementById(id);
const show = (id, value) => { $(id).textContent = value; };
const root = document.documentElement;
let paused = matchMedia("(prefers-reduced-motion: reduce)").matches;
let capture = "", tick = 0, summary = "", request;

function sample() {
  const t = tick++ / 10;
  const pulse = Math.max(0, Math.sin(t * .81)) ** 5;
  return {t, a: 12 + .45*Math.sin(t*5) + .75*(Math.random()-.5)
    + pulse*(5 + 2.4*Math.sin(t*17) + 2*Math.random())};
}
let frames = Array.from({length: 301}, sample);

function canvas(id) {
  const el = $(id), w = el.clientWidth, h = el.clientHeight;
  const scale = Math.min(3, devicePixelRatio);
  el.width = w * scale;
  el.height = h * scale;
  const ctx = el.getContext("2d");
  ctx.scale(scale, scale);
  return {ctx,w,h};
}
const fmt = n => Number(n.toPrecision(4)).toString();
function render() {
  const color = name => getComputedStyle(root).getPropertyValue("--"+name).trim();
  const mint = color("mint"), amber = color("amber"), quiet = color("quiet");
  const {ctx,w,h} = canvas("plot"), strip = canvas("strip");
  const sorted = frames.map(f=>f.a).sort((a,b)=>a-b);
  const n = sorted.length, peak = sorted[n-1];
  const median = (sorted[Math.floor(n/2)] + sorted[Math.floor((n-1)/2)]) / 2;
  const first = frames[0].t, last = frames[n-1], span = last.t - first;
  const padding = Math.max(.01, (peak-sorted[0])*.13);
  const low = Math.max(0, sorted[0]-padding), high = peak + padding;
  const left = 57, right = w-10, bottom = h-28;
  ctx.font = "11px monospace";
  ctx.fillStyle = color("soft");
  ctx.strokeStyle = color("line");
  for(let i=0;i<=4;i++) {
    const y = 9+(bottom-9)*i/4;
    ctx.fillText(fmt(high-(high-low)*i/4),0,y+4);
    ctx.beginPath(); ctx.moveTo(left,y); ctx.lineTo(right,y); ctx.stroke();
  }
  const ticks = w<420 ? 2 : 5;
  for(let i=0;i<=ticks;i++) {
    ctx.textAlign = i===0 ? "left" : i===ticks ? "right" : "center";
    ctx.fillText(fmt(span*i/ticks)+"s",left+(right-left)*i/ticks,h-6);
  }
  const bins = new Uint8Array(strip.w);
  let changes=0, peakTime=0;
  ctx.beginPath();
  for(const {a,t} of frames) {
    const fraction = (t-first)/span;
    const x = left+(right-left)*fraction, y = bottom-(bottom-9)*(a-low)/(high-low);
    ctx.lineTo(x,y);
    const changed = Math.abs(a-median) > .15*median;
    if(changed) changes++;
    if(a===peak) peakTime=t-first;
    const bin = Math.round(fraction*(bins.length-1));
    bins[bin]=Math.max(bins[bin],changed ? 2 : 1);
  }
  ctx.strokeStyle=mint; ctx.lineWidth=2; ctx.lineJoin="round"; ctx.stroke();
  const fill=ctx.createLinearGradient(0,0,0,bottom);
  fill.addColorStop(0,mint+"66"); fill.addColorStop(1,mint+"04");
  ctx.lineTo(right,bottom); ctx.lineTo(left,bottom); ctx.closePath();
  ctx.fillStyle=fill; ctx.fill();
  const width = Math.min(6,Math.ceil(strip.w/n)+1);
  for(const state of [1,2]) {
    strip.ctx.fillStyle=state===2?amber:quiet;
    bins.forEach((v,i)=>{if(v===state) strip.ctx.fillRect(i-width/2,0,width,strip.h);});
  }
  show("source",capture ? "File · "+capture : paused ? "Paused · Simulated data" : "● Live demo · Simulated data");
  show("play",capture ? "Back to demo" : paused ? "▶　Resume" : "Ⅱ　Pause");
  show("latest",fmt(last.a)); show("peak",fmt(peak)); show("count",n.toLocaleString());
  const description = changes+" of "+n+" frames exceed the change threshold. Peak at "+fmt(peakTime)+" s.";
  show("activity",description);
  $("strip").setAttribute("aria-label",description);
  summary = (capture ? "Imported" : "Simulated")+" CSI over "+fmt(span)+" s. Median amplitude "+
    fmt(median)+", peak "+fmt(peak)+". "+description+" Threshold: >15% deviation from median.";
  show("preview",summary);
}
function theme(light) {
  root.classList.toggle("light",light);
  show("theme",light?"☾":"☼");
  render();
}
let light=false;
try { light=localStorage.getItem("wavefield-theme")==="light"; } catch {}
theme(light);
$("theme").onclick=()=>{
  theme(light=!light);
  try {localStorage.setItem("wavefield-theme",light?"light":"dark");} catch {}
};
window.addEventListener("resize",render);
setInterval(()=>{
  if(!capture && !paused && !document.hidden) {
    frames.shift(); frames.push(sample()); render();
  }
},100);
function clearResult() {
  request?.abort();
  show("response",""); show("error","");
}
$("play").onclick=()=>{
  if(capture) {
    clearResult(); capture=""; paused=false;
    frames=Array.from({length:301},sample);
  } else paused=!paused;
  render();
};
$("upload").onclick=()=>$("file").click();
$("file").onchange=async e=>{
  const file=e.target.files[0];
  if(!file) return;
  e.target.value="";
  $("upload").disabled=true;
  try {
    if(file.size>5*1024*1024) throw Error("Choose a capture up to 5 MiB.");
    frames=parseCSI(await file.text());
    capture=file.name || "Capture";
    clearResult(); render();
  } catch(err) { show("error",err.message); }
  finally { $("upload").disabled=false; }
};
$("ask").onclick=async()=>{
  const question=$("question").value.trim(), key=$("key").value.trim();
  if(!key || !question) return show("response","Enter your API key and a question.");
  if(!window.isSecureContext) return show("response","Use HTTPS or localhost to query Claude.");
  if(!capture) { paused=true; render(); }
  $("ask").disabled=true; $("key").value="";
  show("response","Waiting for Claude…");
  request=new AbortController();
  const timeout=setTimeout(()=>request.abort("timeout"),45000);
  try {
    const res=await fetch("https://api.anthropic.com/v1/messages",{
      method:"POST", credentials:"omit", redirect:"error", referrerPolicy:"no-referrer",
      signal:request.signal,
      headers:{"Content-Type":"application/json","x-api-key":key,"anthropic-version":"2023-06-01",
        "anthropic-dangerous-direct-browser-access":"true"},
      body:JSON.stringify({model:"claude-haiku-4-5",max_tokens:600,
        system:"Explain CSI signal variation concisely. Distinguish interference from possible motion. Do not infer identity, posture, occupancy or locations.",
        messages:[{role:"user",content:summary+"\n"+question}]})
    });
    if(!res.ok) {
      show("response",({401:"API key rejected.",429:"Rate limit reached. Try later."})[res.status] ||
        "Anthropic returned HTTP "+res.status+". Check API credits and model access.");
      return;
    }
    const data=await res.json();
    show("response",data.content.filter(b=>b.type==="text").map(b=>b.text).join("\n") || "No text returned.");
  } catch {
    if(!request.signal.aborted) show("response","Could not reach Anthropic. Check your connection and browser settings.");
    else if(request.signal.reason==="timeout") show("response","Request timed out. Check usage before retrying.");
  } finally {
    clearTimeout(timeout); request=null; $("ask").disabled=false;
  }
};
window.addEventListener("pagehide",()=>{ $("key").value=""; request?.abort(); });
function scorePrivacy() {
  const score = document.querySelectorAll("#privacy input:checked").length*20;
  $("meter").value=score;
  show("score",score);
}
$("privacy").addEventListener("change",scorePrivacy);
window.addEventListener("pageshow",scorePrivacy);
