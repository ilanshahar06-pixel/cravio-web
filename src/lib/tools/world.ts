/** One-Tap World Mode: a language switcher and translated UI injected into a creation. */
export const WORLD_LANGS = ["he", "en", "ar", "ru", "es"] as const;
export type WorldLang = (typeof WORLD_LANGS)[number];
export type WorldDict = Record<string, Partial<Record<WorldLang, string>>>;

const decode = (s: string) =>
  s
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'");

/** Visible UI text of a page: text between tags and placeholder/title/aria-label/value of buttons. */
export function extractUiStrings(html: string, max = 160): string[] {
  const body = html
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<!--[\s\S]*?-->/g, " ")
    .replace(/<head[\s\S]*?<\/head>/i, " ");
  const out = new Set<string>();
  const add = (raw: string) => {
    const s = decode(raw).replace(/\s+/g, " ").trim();
    if (s.length < 1 || s.length > 120) return;
    if (!/\p{L}/u.test(s)) return;
    out.add(s);
  };
  for (const m of body.matchAll(/>([^<>]+)</g)) add(m[1]);
  for (const m of body.matchAll(/\s(?:placeholder|title|aria-label)="([^"]+)"/g)) add(m[1]);
  for (const m of body.matchAll(/<input[^>]*type="(?:button|submit)"[^>]*value="([^"]+)"/g))
    add(m[1]);
  // Strings the game's script writes into the page (textContent = "...", innerText = '...').
  for (const m of html.matchAll(
    /(?:textContent|innerText|placeholder)\s*=\s*(["'])((?:(?!\1).){1,80})\1/g,
  ))
    add(m[2]);
  return [...out].slice(0, max);
}

/** Keeps only well-formed translations of strings that were asked for. */
export function sanitizeDict(raw: unknown, asked: string[]): WorldDict {
  const out: WorldDict = {};
  if (!raw || typeof raw !== "object") return out;
  const set = new Set(asked);
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    if (!set.has(k) || !v || typeof v !== "object") continue;
    const row: Partial<Record<WorldLang, string>> = {};
    for (const l of WORLD_LANGS) {
      const t = (v as Record<string, unknown>)[l];
      if (typeof t === "string" && t.trim() && t.length <= 240) row[l] = t.trim();
    }
    if (Object.keys(row).length) out[k] = row;
  }
  return out;
}

/** Guesses the page's own language from its text. */
export function guessLang(strings: string[]): WorldLang {
  const t = strings.join(" ");
  if (/[\u0590-\u05FF]/.test(t)) return "he";
  if (/[\u0600-\u06FF]/.test(t)) return "ar";
  if (/[\u0400-\u04FF]/.test(t)) return "ru";
  if (/[ñ¿¡áéíóú]/i.test(t)) return "es";
  return "en";
}

/** ES5 runtime: floating 🌐 switcher, translates text nodes and attributes, follows changes. */
export function worldRuntime(dict: WorldDict, source: WorldLang): string {
  return `(function(){
var D=${JSON.stringify(dict)};var SRC=${JSON.stringify(source)};
var L=[["he","עברית"],["en","English"],["ar","العربية"],["ru","Русский"],["es","Español"]];
var KEY="cravio-world-lang";var cur=SRC;try{cur=localStorage.getItem(KEY)||(navigator.language||"").slice(0,2)||SRC;}catch(e){}
var rev={};for(var k in D){for(var l in D[k]){rev[D[k][l]]=k;}}
function tr(s){var t=s.replace(/\\s+/g," ").replace(/^ | $/g,"");if(!t)return null;var key=D[t]?t:rev[t];if(!key)return null;
var out=cur===SRC?key:(D[key][cur]||key);return s.replace(t,out);}
var busy=false;
function walk(root){busy=true;var w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT,null);var n;
while((n=w.nextNode())){var p=n.parentNode;if(!p||p.nodeName==="SCRIPT"||p.nodeName==="STYLE"||(p.closest&&p.closest("#cravio-world-ui")))continue;var r=tr(n.nodeValue);if(r!==null&&r!==n.nodeValue)n.nodeValue=r;}
var els=(root.querySelectorAll?root:document).querySelectorAll("[placeholder],[title],[aria-label],input[type=button],input[type=submit]");
for(var i=0;i<els.length;i++){var e=els[i];["placeholder","title","aria-label","value"].forEach(function(a){var v=e.getAttribute(a);if(v){var r=tr(v);if(r!==null&&r!==v)e.setAttribute(a,r);}});}
busy=false;}
function apply(){document.documentElement.lang=cur;document.documentElement.dir=(cur==="he"||cur==="ar")?"rtl":"ltr";walk(document.body);sel.value=cur;}
var ui=document.createElement("div");ui.id="cravio-world-ui";
ui.setAttribute("style","position:fixed;z-index:2147483000;bottom:12px;inset-inline-end:12px;display:flex;align-items:center;gap:6px;padding:6px 10px;border-radius:999px;background:rgba(18,11,34,.82);color:#fff;font:600 13px system-ui,sans-serif;border:1px solid rgba(168,85,247,.5);box-shadow:0 0 18px rgba(168,85,247,.45);backdrop-filter:blur(10px)");
var sel=document.createElement("select");sel.setAttribute("aria-label","Language");sel.setAttribute("style","background:transparent;color:#fff;border:0;font:inherit;outline:none");
L.forEach(function(x){var o=document.createElement("option");o.value=x[0];o.textContent=x[1];o.style.color="#000";sel.appendChild(o);});
ui.appendChild(document.createTextNode("🌐"));ui.appendChild(sel);
sel.onchange=function(){cur=sel.value;try{localStorage.setItem(KEY,cur);}catch(e){}apply();};
function start(){document.body.appendChild(ui);if(!/^(he|en|ar|ru|es)$/.test(cur))cur=SRC;apply();
new MutationObserver(function(ms){if(busy)return;for(var i=0;i<ms.length;i++){var m=ms[i];if(m.type==="characterData"){walk(m.target.parentNode||document.body);}else{for(var j=0;j<m.addedNodes.length;j++){var a=m.addedNodes[j];if(a.nodeType===3)walk(a.parentNode||document.body);else if(a.nodeType===1&&a.id!=="cravio-world-ui")walk(a);}}}}).observe(document.body,{childList:true,subtree:true,characterData:true});}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",start);else start();
window.CravioWorld={set:function(l){sel.value=l;sel.onchange();},lang:function(){return cur;}};
})();`;
}
