// Pinpoint editing: in inspect mode the preview highlights what is under the pointer; a click
// pauses the creation and tells the builder which element was picked and where it is, so the
// builder can open a small editor next to it and send an instruction about that element only.
import type { Lang } from "./i18n";
import { localized } from "@/lib/langs";

/**
 * Script that is always part of the preview, switched off. The builder turns picking on and off
 * with a message (see `pickCommand`), so the preview is never reloaded: a person can play, scroll
 * or open any screen first, then pick exactly what is on screen. It runs before the creation's own
 * code, so it can hold the creation's animation frames while an element is picked.
 * Messages it reads (only from the builder): { __cravioCmd: { type: "pick", enabled } } and
 * { __cravioCmd: { type: "resume" } }.
 */
export const PICK_HOOK = `<script>(function(){var PO="";try{PO=new URL(document.referrer).origin}catch(e){}var on=false,paused=false,held=[],raf=window.requestAnimationFrame,stopped=[],media=[];window.__cravioPickOn=function(){return on};window.requestAnimationFrame=function(cb){if(paused){held.push(cb);return 0}return raf.call(window,cb)};var b=document.createElement("div");b.style.cssText="position:fixed;pointer-events:none;z-index:2147483647;border:2px solid #a855f7;background:rgba(168,85,247,.12);border-radius:6px;box-shadow:0 0 14px rgba(168,85,247,.85),inset 0 0 10px rgba(168,85,247,.35);transition:all .07s;display:none";var l=document.createElement("div");l.style.cssText="position:fixed;pointer-events:none;z-index:2147483647;background:#a855f7;color:#fff;font:600 11px system-ui,sans-serif;padding:2px 7px;border-radius:6px;box-shadow:0 0 10px rgba(168,85,247,.8);display:none;max-width:70vw;overflow:hidden;text-overflow:ellipsis;white-space:nowrap";function mount(){if(!b.parentNode&&document.body){document.body.appendChild(b);document.body.appendChild(l)}}function hide(){b.style.display=l.style.display="none"}function txt(e){return(e.innerText||e.getAttribute("alt")||e.getAttribute("placeholder")||e.getAttribute("aria-label")||"").trim().replace(/\\s+/g," ").slice(0,40)}function d(e){var t=e.tagName.toLowerCase(),x=txt(e);return t+(e.id?"#"+e.id:"")+(x?' "'+x+'"':"")}function place(e){if(!e||e===document.documentElement||e===b||e===l)return;mount();var r=e.getBoundingClientRect();b.style.display=l.style.display="block";b.style.left=r.left+"px";b.style.top=r.top+"px";b.style.width=r.width+"px";b.style.height=r.height+"px";l.textContent="<"+e.tagName.toLowerCase()+">"+(e.id?" #"+e.id:"");l.style.left=Math.max(0,r.left)+"px";l.style.top=(r.top>20?r.top-20:r.bottom+4)+"px"}function pause(){paused=true;b.style.borderColor="#e879f9";b.style.boxShadow="0 0 0 9999px rgba(5,3,12,.45),0 0 20px #e879f9";try{stopped=document.getAnimations().filter(function(a){return a.playState==="running"});stopped.forEach(function(a){a.pause()})}catch(_){}media=[].slice.call(document.querySelectorAll("video,audio")).filter(function(m){return!m.paused});media.forEach(function(m){m.pause()})}function resume(){if(!paused)return;paused=false;b.style.borderColor="#a855f7";b.style.boxShadow="0 0 14px rgba(168,85,247,.85),inset 0 0 10px rgba(168,85,247,.35)";stopped.forEach(function(a){try{a.play()}catch(_){}});stopped=[];media.forEach(function(m){try{m.play()}catch(_){}});media=[];var h=held;held=[];h.forEach(function(cb){raf.call(window,cb)})}function setOn(v){on=!!v;if(!on){resume();hide()}}document.addEventListener("mouseover",function(e){if(on&&!paused)place(e.target)},true);["pointerdown","mousedown","touchstart","pointerup","mouseup","touchend","dblclick","submit","keydown"].forEach(function(t){document.addEventListener(t,function(e){if(!on)return;if(t==="keydown"){if(e.key==="Escape")parent.postMessage({__cravioPickEsc:1},"*");if(paused||e.key!=="Tab")e.stopPropagation();return}e.stopPropagation();if(t==="submit"||t==="dblclick")e.preventDefault()},true)});document.addEventListener("click",function(e){if(!on)return;e.preventDefault();e.stopPropagation();if(paused)return;var t=e.target;if(!t||t===document.documentElement)return;place(t);pause();var r=t.getBoundingClientRect(),W=innerWidth||1,H=innerHeight||1;parent.postMessage({__cravioPick:d(t),__cravioPickEl:{tag:t.tagName.toLowerCase(),id:t.id||"",cls:(typeof t.className==="string"?t.className:"").trim().split(/\\s+/).filter(Boolean).slice(0,3).join(" "),text:txt(t),rect:[r.left/W,r.top/H,r.width/W,r.height/H]}},"*")},true);addEventListener("message",function(m){var c=m.data&&m.data.__cravioCmd;if(!c||m.source!==parent||m.origin!==PO)return;if(c.type==="resume")resume();else if(c.type==="pick")setOn(c.enabled)})})();</script>`;

/** The message that turns picking on or off in a preview that has `PICK_HOOK` (no reload). */
export function pickCommand(enabled: boolean) {
  return { __cravioCmd: { type: "pick" as const, enabled } };
}

/** The message that lets a paused preview (after a pick) run again. */
export const RESUME_COMMAND = { __cravioCmd: { type: "resume" as const } };

export type PickedElement = {
  /** The short description used in requests, like `button#go "Start"`. */
  desc: string;
  tag: string;
  id: string;
  cls: string;
  text: string;
  /** left, top, width, height as fractions of the preview. */
  rect: [number, number, number, number];
};

const str = (v: unknown, max: number) =>
  typeof v === "string" ? v.replace(/[<>\n\r]/g, " ").slice(0, max) : "";
const frac = (v: unknown) =>
  typeof v === "number" && Number.isFinite(v) ? Math.min(2, Math.max(-1, v)) : 0;

/** The picked element from a preview message, cleaned (the preview runs creation code), or null. */
export function readPick(data: unknown): PickedElement | null {
  const o = data as { __cravioPick?: unknown; __cravioPickEl?: Record<string, unknown> } | null;
  if (!o || typeof o.__cravioPick !== "string") return null;
  const el = o.__cravioPickEl ?? {};
  const tag =
    str(el.tag, 20)
      .toLowerCase()
      .replace(/[^a-z0-9-]/g, "") || "div";
  const rect = Array.isArray(el.rect) ? el.rect : [];
  return {
    desc: str(o.__cravioPick, 100),
    tag,
    id: str(el.id, 40),
    cls: str(el.cls, 80),
    text: str(el.text, 40),
    rect: [frac(rect[0]), frac(rect[1]), Math.max(0, frac(rect[2])), Math.max(0, frac(rect[3]))],
  };
}

export type PinpointPreset = "color" | "bigger" | "glow" | "remove";
export const PINPOINT_PRESETS: PinpointPreset[] = ["color", "bigger", "glow", "remove"];

const COPY: Record<
  Lang,
  {
    title: string;
    placeholder: string;
    chips: Record<PinpointPreset, string>;
    fills: Record<PinpointPreset, string>;
    instruction: string;
    send: string;
    close: string;
  }
> = localized({
  he: {
    title: "עריכה ממוקדת",
    placeholder: "איך לשנות את האלמנט הזה?",
    chips: {
      color: "🎨 שינוי צבע",
      bigger: "📐 להגדיל",
      glow: "✨ להוסיף זוהר",
      remove: "🗑️ להסיר",
    },
    fills: {
      color: "לשנות את הצבע ל",
      bigger: "להגדיל אותו",
      glow: "להוסיף לו זוהר ניאון עדין",
      remove: "להסיר אותו",
    },
    instruction: "שנה רק את האלמנט {el} ושום דבר אחר ביצירה. הבקשה: {req}",
    send: "החל",
    close: "סגירה והמשך",
  },
  en: {
    title: "Pinpoint edit",
    placeholder: "How do you want to modify this element?",
    chips: {
      color: "🎨 Change color",
      bigger: "📐 Make bigger",
      glow: "✨ Add glow",
      remove: "🗑️ Remove",
    },
    fills: {
      color: "Change its color to ",
      bigger: "Make it bigger",
      glow: "Add a soft neon glow to it",
      remove: "Remove it",
    },
    instruction: "Change only the element {el} and nothing else in the creation. Request: {req}",
    send: "Apply",
    close: "Close and resume",
  },
  ar: {
    title: "تعديل دقيق",
    placeholder: "كيف تريد تعديل هذا العنصر؟",
    chips: {
      color: "🎨 تغيير اللون",
      bigger: "📐 تكبير",
      glow: "✨ إضافة توهج",
      remove: "🗑️ إزالة",
    },
    fills: {
      color: "غيّر لونه إلى ",
      bigger: "كبّره",
      glow: "أضف إليه توهج نيون خفيف",
      remove: "أزله",
    },
    instruction: "غيّر العنصر {el} فقط ولا شيء آخر في الإبداع. الطلب: {req}",
    send: "تطبيق",
    close: "إغلاق ومتابعة",
  },
  ru: {
    title: "Точечная правка",
    placeholder: "Как изменить этот элемент?",
    chips: { color: "🎨 Цвет", bigger: "📐 Крупнее", glow: "✨ Свечение", remove: "🗑️ Удалить" },
    fills: {
      color: "Сделай его цвет ",
      bigger: "Сделай его крупнее",
      glow: "Добавь ему мягкое неоновое свечение",
      remove: "Удали его",
    },
    instruction: "Измени только элемент {el} и ничего больше в творении. Запрос: {req}",
    send: "Применить",
    close: "Закрыть и продолжить",
  },
  es: {
    title: "Edición precisa",
    placeholder: "¿Cómo quieres modificar este elemento?",
    chips: {
      color: "🎨 Cambiar color",
      bigger: "📐 Más grande",
      glow: "✨ Añadir brillo",
      remove: "🗑️ Quitar",
    },
    fills: {
      color: "Cambia su color a ",
      bigger: "Hazlo más grande",
      glow: "Añádele un brillo neón suave",
      remove: "Quítalo",
    },
    instruction: "Cambia solo el elemento {el} y nada más de la creación. Petición: {req}",
    send: "Aplicar",
    close: "Cerrar y seguir",
  },
});

export const pinpointCopy = (lang: Lang) => COPY[lang] ?? COPY.en;

/** How the element is named in the instruction: `<button id="go" class="cta"> "Start"`. */
export function elementLabel(p: Pick<PickedElement, "tag" | "id" | "cls" | "text">): string {
  const attrs = `${p.id ? ` id="${p.id}"` : ""}${p.cls ? ` class="${p.cls}"` : ""}`;
  return `<${p.tag}${attrs}>${p.text ? ` "${p.text}"` : ""}`;
}

/** The instruction for Cravio: the request, about this element only, in the person's language. */
export function pinpointInstruction(pick: PickedElement, request: string, lang: Lang): string {
  const c = pinpointCopy(lang);
  const req = request.trim().replace(/\s+/g, " ").slice(0, 600);
  return c.instruction.replace("{el}", elementLabel(pick)).replace("{req}", req);
}
