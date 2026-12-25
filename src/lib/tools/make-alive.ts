// "Make Alive with AI": one-tap presets that ask the builder to add living, reactive content to a
// creation — a smart character, a dynamic story, or a smart quiz. Everything added runs inside the
// creation itself (scripted logic, local state, randomness): no network calls and no API keys.
// Pure, browser- and Node-safe.

import { localized } from "@/lib/langs";

export type AliveMode = "npc" | "story" | "quiz";
export const ALIVE_MODES: AliveMode[] = ["npc", "story", "quiz"];

/** Rules every preset carries, so nothing secret or remote ends up in the creation. */
export const ALIVE_SAFETY =
  "Implement it entirely inside this creation's own HTML/CSS/JavaScript: no fetch/XHR/WebSocket calls, no external AI services, no API keys or secrets, no new external scripts. Keep everything that already works (design, features, controls) and make the new part feel native to the existing style, mobile-friendly and in the creation's current language and text direction.";

const PRESET: Record<AliveMode, string> = {
  npc: `Make this creation feel alive with a smart character (an NPC / helper):
- Add a friendly character with a name, an avatar (emoji or drawn) and a clear personality that fits this creation.
- It speaks in short speech bubbles that react to what the person does (start, progress, mistakes, success, being idle for a while), choosing from varied lines so it rarely repeats itself.
- Give it a small mood/memory state (e.g. happy, curious, worried) that changes its lines, and let the person tap it for a tip or a joke.
- It can be minimized and never blocks the main content.`,
  story: `Make this creation feel alive with a dynamic story and events:
- Add a light narrative layer: a short intro, then branching choices (2-3 options) at key moments that change what happens next.
- Add adaptive random events and surprise twists (bonuses, challenges, discoveries) whose chance and strength depend on how the person is doing.
- Keep a small story state (choices made, flags) so later moments reference earlier ones, and show a fitting ending summary.
- Events appear as polished, dismissible cards or banners with smooth animation.`,
  quiz: `Make this creation feel alive with smart, contextual questions:
- Add a quiz/challenge layer with varied questions generated from the creation's own content and theme (several question types: multiple choice, true/false, quick pick).
- It reacts to answers: encouraging feedback, a short explanation for wrong answers, and a hint button that gives progressively stronger hints.
- Difficulty adapts to the person's streak (easier after mistakes, harder after a streak), with a score, streak counter and a final result screen.
- Questions are shuffled so each play feels different.`,
};

/** The build prompt for a mode, ready for the builder's normal pipeline. */
export function aliveBuildPrompt(mode: AliveMode): string {
  return `${PRESET[mode]}\n\n${ALIVE_SAFETY}`;
}

export type AliveCopy = {
  tab: string;
  title: string;
  sub: string;
  modes: Record<AliveMode, { name: string; hint: string; emoji: string }>;
  go: string;
};

export const ALIVE_COPY = localized<AliveCopy>({
  he: {
    tab: "הפוך לחי",
    title: "הפוך לחי עם AI",
    sub: "בחר מצב — קרביו יוסיף ליצירה תוכן חי שמגיב לשחקן, ישירות בתוך היצירה וללא מפתחות API.",
    go: "הפוך לחי",
    modes: {
      npc: { emoji: "🧙", name: "דמות חכמה / NPC", hint: "דמות עוזרת עם אישיות ודיאלוג משתנה" },
      story: { emoji: "📜", name: "סיפור ואירועים דינמיים", hint: "בחירות מסתעפות, אירועים משתנים והפתעות" },
      quiz: { emoji: "🧠", name: "חידון ושאלות חכמות", hint: "אתגרים ורמזים שמגיבים לתשובות" },
    },
  },
  en: {
    tab: "Make Alive",
    title: "Make Alive with AI",
    sub: "Pick a mode — Cravio adds living content that reacts to players, built right into your creation, with no API keys.",
    go: "Make it alive",
    modes: {
      npc: { emoji: "🧙", name: "Smart Character / NPC", hint: "A helper with personality and dynamic dialogue" },
      story: { emoji: "📜", name: "Dynamic Story / Events", hint: "Branching choices, adaptive events and twists" },
      quiz: { emoji: "🧠", name: "Smart Quiz / Questions", hint: "Challenges and hints that react to answers" },
    },
  },
  ar: {
    tab: "اجعله حيًا",
    title: "اجعله حيًا بالذكاء الاصطناعي",
    sub: "اختر وضعًا — يضيف Cravio محتوى حيًا يتفاعل مع اللاعبين داخل إبداعك مباشرة، دون مفاتيح API.",
    go: "اجعله حيًا",
    modes: {
      npc: { emoji: "🧙", name: "شخصية ذكية / NPC", hint: "مساعد بشخصية وحوار متغيّر" },
      story: { emoji: "📜", name: "قصة وأحداث ديناميكية", hint: "خيارات متفرعة وأحداث متكيّفة ومفاجآت" },
      quiz: { emoji: "🧠", name: "اختبار وأسئلة ذكية", hint: "تحديات وتلميحات تتفاعل مع الإجابات" },
    },
  },
  ru: {
    tab: "Оживить",
    title: "Оживить с ИИ",
    sub: "Выберите режим — Cravio добавит живой контент, реагирующий на игрока, прямо внутри творения, без API-ключей.",
    go: "Оживить",
    modes: {
      npc: { emoji: "🧙", name: "Умный персонаж / NPC", hint: "Помощник с характером и живыми диалогами" },
      story: { emoji: "📜", name: "Динамичный сюжет / события", hint: "Ветвящиеся выборы, события и сюрпризы" },
      quiz: { emoji: "🧠", name: "Умная викторина", hint: "Задания и подсказки, реагирующие на ответы" },
    },
  },
  es: {
    tab: "Darle vida",
    title: "Dale vida con IA",
    sub: "Elige un modo — Cravio añade contenido vivo que reacciona al jugador, dentro de tu creación y sin claves de API.",
    go: "Darle vida",
    modes: {
      npc: { emoji: "🧙", name: "Personaje inteligente / NPC", hint: "Un ayudante con personalidad y diálogo dinámico" },
      story: { emoji: "📜", name: "Historia y eventos dinámicos", hint: "Decisiones ramificadas, eventos y giros" },
      quiz: { emoji: "🧠", name: "Quiz y preguntas inteligentes", hint: "Retos y pistas que reaccionan a las respuestas" },
    },
  },
});
