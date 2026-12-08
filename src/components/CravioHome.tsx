import { useEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import { useQuery } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { ArrowUp, Check, ChevronDown, Crown, File, Gamepad2, Globe, Home, LayoutGrid, LoaderCircle, LogIn, LogOut, MessageCircle, Mic, Plus, Settings, Sparkles, Square, UserRound, X, Zap } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { LANGS, useI18n, type Lang } from "@/lib/i18n";
import { getMyCredits } from "@/lib/credits.functions";
import { promptShortcut, createCtrlTap } from "@/lib/prompt-shortcuts";
import type { Attachment, ModelTier } from "@/components/PromptBar";
import { CreatorNotifications } from "@/components/CreatorNotifications";
import { CreatorProfileCard } from "@/components/CreatorProfileCard";
import { SettingsDialog } from "@/components/SettingsModal";
import cravioLogo from "@/assets/cravio-logo.png";
import type { CreationDraft } from "@/lib/creation-handoff";

type Pill = { emoji: string; label: string; prompt?: string; surprise?: boolean };
type HomeCopy = {
  badgeNew: string; badgeStart: string; greetingBefore: string; greetingAfter: string; sub: string;
  placeholders: string[]; attach: string; record: string; stopRecord: string; listening: string;
  send: string; creating: string; hint: string; pills: Pill[]; surprises: string[];
  language: string; settings: string; profile: string; logout: string; signIn: string; free: string; pro: string;
  guest: string; nav: { home: string; projects: string; advisory: string; arcade: string };
  remove: string; unsupportedVoice: string; fileLimit: string; fileSize: string;
  filesOnlyPrompt: string; advisoryHint: string;
};

const COPY: Record<Lang, HomeCopy> = {
  he: {
    badgeNew: "מה חדש בקרביו", badgeStart: "התחילו ליצור ב-AI", greetingBefore: "מה החזון שלך היום,", greetingAfter: "?",
    sub: "תארו רעיון, ו-Cravio יהפוך אותו לאפליקציה או משחק עובדים, תוך שניות.",
    placeholders: ["בנה משחק חלל עתידני עם אויבים ובוסים…", "צור מחשבון הוצאות מעוצב עם גרפים…", "עצב דף נחיתה לסטארט-אפ קפה…", "בנה אפליקציית הרגלים עם רצפים ותגים…"],
    attach: "צירוף קבצים ותמונות", record: "הקלטה קולית", stopRecord: "עצירת הקלטה", listening: "מקשיב…", send: "יצירת פרויקט", creating: "יוצר פרויקט…",
    hint: "Enter לשליחה · Shift+Enter לשורה חדשה",
    pills: [{ emoji: "🎮", label: "משחק ארקייד", prompt: "בנה משחק ארקייד רטרו עם ניקוד, חיים ושלבים מתקדמים" }, { emoji: "📊", label: "דשבורד", prompt: "צור דשבורד אנליטיקה כהה עם גרפים, KPI וסינון לפי תאריכים" }, { emoji: "📱", label: "דף נחיתה", prompt: "עצב דף נחיתה מודרני למוצר SaaS עם Hero, מחירים ו-FAQ" }, { emoji: "✨", label: "הפתע אותי", surprise: true }],
    surprises: ["בנה משחק פאזל שבו מחברים כוכבים לקבוצות כוכבים", "צור אפליקציה שממליצה על מתכון לפי מה שיש במקרר", "בנה סימולטור גן זן אינטראקטיבי עם מוזיקה רגועה"],
    language: "שפה", settings: "הגדרות", profile: "פרופיל", logout: "התנתקות", signIn: "התחברות", free: "מסלול חינמי", pro: "Cravio Pro", guest: "אורח",
    nav: { home: "בית", projects: "יצירות", advisory: "ייעוץ", arcade: "ארקייד" }, remove: "הסרת קובץ", unsupportedVoice: "הדפדפן לא תומך בהקלטה קולית", fileLimit: "אפשר לצרף עד 6 קבצים", fileSize: "עד 4MB לקובץ",
    filesOnlyPrompt: "נתח את הקבצים והתמונות המצורפים ובנה מהם יצירה מלאה ומעוצבת.", advisoryHint: "בחר יצירה ופתח את הייעוץ מתוך הבילדר.",
  },
  en: {
    badgeNew: "What's new in Cravio", badgeStart: "Start creating with AI", greetingBefore: "What's the vision,", greetingAfter: "?",
    sub: "Describe an idea and Cravio turns it into a working app or game in seconds.",
    placeholders: ["Build a futuristic space shooter with bosses…", "Create a beautiful expense calculator with charts…", "Design a landing page for a coffee startup…", "Build a habit tracker with streaks and badges…"],
    attach: "Attach files & images", record: "Voice input", stopRecord: "Stop recording", listening: "Listening…", send: "Create project", creating: "Creating project…",
    hint: "Enter to send · Shift+Enter for new line",
    pills: [{ emoji: "🎮", label: "Arcade game", prompt: "Build a retro arcade game with score, lives and progressive levels" }, { emoji: "📊", label: "Dashboard", prompt: "Create a dark analytics dashboard with charts, KPIs and date filters" }, { emoji: "📱", label: "Landing page", prompt: "Design a modern SaaS landing page with hero, pricing and FAQ" }, { emoji: "✨", label: "Surprise me", surprise: true }],
    surprises: ["Build a puzzle game where you connect stars into constellations", "Create an app that suggests a recipe from what's in your fridge", "Build an interactive zen garden simulator with calm music"],
    language: "Language", settings: "Settings", profile: "Profile", logout: "Log out", signIn: "Sign in", free: "Free plan", pro: "Cravio Pro", guest: "Guest",
    nav: { home: "Home", projects: "Projects", advisory: "Advisory", arcade: "Arcade" }, remove: "Remove file", unsupportedVoice: "This browser does not support voice input", fileLimit: "You can attach up to 6 files", fileSize: "Maximum 4MB per file",
    filesOnlyPrompt: "Analyze the attached files and images and turn them into a complete, polished creation.", advisoryHint: "Choose a creation and open Advisory from the builder.",
  },
  ar: {
    badgeNew: "ما الجديد في Cravio", badgeStart: "ابدأ الإنشاء بالذكاء الاصطناعي", greetingBefore: "ما هي رؤيتك اليوم يا", greetingAfter: "؟",
    sub: "صف فكرتك وسيحوّلها Cravio إلى تطبيق أو لعبة تعمل خلال ثوانٍ.",
    placeholders: ["أنشئ لعبة فضاء مستقبلية مع أعداء وزعماء…", "أنشئ حاسبة مصروفات جميلة مع رسوم بيانية…", "صمم صفحة هبوط لشركة قهوة ناشئة…", "أنشئ تطبيق عادات مع سلاسل وشارات…"],
    attach: "إرفاق ملفات وصور", record: "إدخال صوتي", stopRecord: "إيقاف التسجيل", listening: "أستمع…", send: "إنشاء مشروع", creating: "جارٍ إنشاء المشروع…",
    hint: "Enter للإرسال · Shift+Enter لسطر جديد",
    pills: [{ emoji: "🎮", label: "لعبة أركيد", prompt: "أنشئ لعبة أركيد كلاسيكية مع نقاط وأرواح ومراحل متقدمة" }, { emoji: "📊", label: "لوحة بيانات", prompt: "أنشئ لوحة تحليلات داكنة مع رسوم ومؤشرات ومرشحات تاريخ" }, { emoji: "📱", label: "صفحة هبوط", prompt: "صمم صفحة هبوط حديثة لمنتج SaaS مع مقدمة وأسعار وأسئلة شائعة" }, { emoji: "✨", label: "فاجئني", surprise: true }],
    surprises: ["أنشئ لعبة ألغاز تربط فيها النجوم لتكوين الأبراج", "أنشئ تطبيقاً يقترح وصفة بحسب محتويات الثلاجة", "أنشئ محاكي حديقة زن تفاعلياً مع موسيقى هادئة"],
    language: "اللغة", settings: "الإعدادات", profile: "الملف الشخصي", logout: "تسجيل الخروج", signIn: "تسجيل الدخول", free: "الخطة المجانية", pro: "Cravio Pro", guest: "ضيف",
    nav: { home: "الرئيسية", projects: "الإبداعات", advisory: "استشارة", arcade: "أركيد" }, remove: "إزالة الملف", unsupportedVoice: "هذا المتصفح لا يدعم الإدخال الصوتي", fileLimit: "يمكنك إرفاق 6 ملفات كحد أقصى", fileSize: "الحد الأقصى 4MB لكل ملف",
    filesOnlyPrompt: "حلّل الملفات والصور المرفقة وحوّلها إلى إبداع كامل ومصقول.", advisoryHint: "اختر إبداعاً وافتح الاستشارة من صفحة البناء.",
  },
  ru: {
    badgeNew: "Что нового в Cravio", badgeStart: "Начните создавать с ИИ", greetingBefore: "Какая у вас идея сегодня,", greetingAfter: "?",
    sub: "Опишите идею, и Cravio за секунды превратит её в работающее приложение или игру.",
    placeholders: ["Создай футуристический космический шутер с боссами…", "Создай красивый калькулятор расходов с графиками…", "Сделай лендинг для кофейного стартапа…", "Создай трекер привычек с сериями и значками…"],
    attach: "Прикрепить файлы и изображения", record: "Голосовой ввод", stopRecord: "Остановить запись", listening: "Слушаю…", send: "Создать проект", creating: "Создаём проект…",
    hint: "Enter — отправить · Shift+Enter — новая строка",
    pills: [{ emoji: "🎮", label: "Аркадная игра", prompt: "Создай ретро-аркаду со счётом, жизнями и уровнями" }, { emoji: "📊", label: "Дашборд", prompt: "Создай тёмную аналитическую панель с графиками, KPI и фильтрами дат" }, { emoji: "📱", label: "Лендинг", prompt: "Создай современный лендинг SaaS с обложкой, ценами и FAQ" }, { emoji: "✨", label: "Удиви меня", surprise: true }],
    surprises: ["Создай головоломку, где звёзды соединяются в созвездия", "Создай приложение, предлагающее рецепт по содержимому холодильника", "Создай интерактивный сад дзен со спокойной музыкой"],
    language: "Язык", settings: "Настройки", profile: "Профиль", logout: "Выйти", signIn: "Войти", free: "Бесплатный план", pro: "Cravio Pro", guest: "Гость",
    nav: { home: "Главная", projects: "Проекты", advisory: "Советник", arcade: "Аркада" }, remove: "Удалить файл", unsupportedVoice: "Этот браузер не поддерживает голосовой ввод", fileLimit: "Можно прикрепить до 6 файлов", fileSize: "Максимум 4MB на файл",
    filesOnlyPrompt: "Проанализируй прикреплённые файлы и изображения и преврати их в законченное качественное творение.", advisoryHint: "Выберите проект и откройте Советник в конструкторе.",
  },
  es: {
    badgeNew: "Novedades de Cravio", badgeStart: "Empieza a crear con IA", greetingBefore: "¿Cuál es tu visión hoy,", greetingAfter: "?",
    sub: "Describe una idea y Cravio la convertirá en una app o juego funcional en segundos.",
    placeholders: ["Crea un juego espacial futurista con enemigos y jefes…", "Crea una calculadora de gastos con gráficos…", "Diseña una landing para una startup de café…", "Crea una app de hábitos con rachas e insignias…"],
    attach: "Adjuntar archivos e imágenes", record: "Entrada de voz", stopRecord: "Detener grabación", listening: "Escuchando…", send: "Crear proyecto", creating: "Creando proyecto…",
    hint: "Enter para enviar · Shift+Enter para nueva línea",
    pills: [{ emoji: "🎮", label: "Juego arcade", prompt: "Crea un juego arcade retro con puntuación, vidas y niveles progresivos" }, { emoji: "📊", label: "Panel", prompt: "Crea un panel de analítica oscuro con gráficos, KPI y filtros de fecha" }, { emoji: "📱", label: "Landing page", prompt: "Diseña una landing SaaS moderna con portada, precios y FAQ" }, { emoji: "✨", label: "Sorpréndeme", surprise: true }],
    surprises: ["Crea un puzle donde conectas estrellas para formar constelaciones", "Crea una app que sugiera recetas según lo que hay en la nevera", "Crea un simulador interactivo de jardín zen con música tranquila"],
    language: "Idioma", settings: "Ajustes", profile: "Perfil", logout: "Cerrar sesión", signIn: "Iniciar sesión", free: "Plan gratuito", pro: "Cravio Pro", guest: "Invitado",
    nav: { home: "Inicio", projects: "Creaciones", advisory: "Asesoría", arcade: "Arcade" }, remove: "Quitar archivo", unsupportedVoice: "Este navegador no admite entrada de voz", fileLimit: "Puedes adjuntar hasta 6 archivos", fileSize: "Máximo 4MB por archivo",
    filesOnlyPrompt: "Analiza los archivos e imágenes adjuntos y conviértelos en una creación completa y pulida.", advisoryHint: "Elige una creación y abre Asesoría desde el constructor.",
  },
};

function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

function HomeIconButton({ label, onClick, children }: { label: string; onClick: () => void; children: ReactNode }) {
  return <button type="button" aria-label={label} title={label} onClick={onClick} className="home-glass grid h-10 w-10 place-items-center rounded-full text-muted-foreground transition hover:border-primary/50 hover:text-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-ring">{children}</button>;
}

function TopBar({ copy, user, avatarUrl, isPro, onSettings, onProfile, onSignOut }: {
  copy: HomeCopy; user: { id: string; name: string } | null; avatarUrl?: string; isPro: boolean;
  onSettings: () => void; onProfile: () => void; onSignOut: () => void;
}) {
  const { lang, setLang } = useI18n();
  const navigate = useNavigate();
  const [open, setOpen] = useState<"user" | "lang" | null>(null);
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    const close = (event: MouseEvent) => { if (ref.current && !ref.current.contains(event.target as Node)) setOpen(null); };
    const escape = (event: KeyboardEvent) => { if (event.key === "Escape") setOpen(null); };
    document.addEventListener("mousedown", close); document.addEventListener("keydown", escape);
    return () => { document.removeEventListener("mousedown", close); document.removeEventListener("keydown", escape); };
  }, []);
  return <header ref={ref} className="relative z-40 mx-auto flex w-full max-w-6xl items-center justify-between gap-3 px-4 pt-5 sm:px-6">
    <div className="flex min-w-0 items-center gap-3">
      <button type="button" onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })} className="group flex shrink-0 items-center gap-2" aria-label="Cravio">
        <img src={cravioLogo} alt="Cravio" className="home-logo-glow h-10 w-10 rounded-xl transition group-hover:rotate-6 group-hover:scale-105" />
        <span className="hidden font-display text-lg font-bold sm:inline" dir="ltr">Cravio<sup className="ms-0.5 text-[10px] font-medium text-primary">™</sup></span>
      </button>
      <span className="hidden h-6 w-px bg-border sm:block" />
      {user ? <div className="relative min-w-0">
        <button type="button" onClick={() => setOpen(open === "user" ? null : "user")} aria-expanded={open === "user"} className="home-glass flex min-w-0 items-center gap-2 rounded-full py-1 pe-3 ps-1 text-sm transition hover:border-primary/50">
          {avatarUrl ? <img src={avatarUrl} alt="" className="h-8 w-8 rounded-full object-cover ring-2 ring-primary/60" /> : <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-primary font-semibold text-primary-foreground ring-2 ring-primary/40">{user.name.charAt(0).toUpperCase()}</span>}
          <span className="max-w-24 truncate font-medium sm:max-w-40">{user.name}</span><ChevronDown className={`h-4 w-4 shrink-0 text-muted-foreground transition ${open === "user" ? "rotate-180" : ""}`} />
        </button>
        {open === "user" && <div className="home-dropdown absolute start-0 top-full mt-3 w-56 p-2">
          <div className="px-3 py-2"><p className="truncate text-sm font-semibold">{user.name}</p><p className="mt-1 inline-flex items-center gap-1 rounded-full bg-primary/15 px-2 py-0.5 text-[11px] text-primary"><Crown className="h-3 w-3" />{isPro ? copy.pro : copy.free}</p></div>
          <div className="my-1 h-px bg-border" />
          <button onClick={() => { setOpen(null); onProfile(); }} className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-start text-sm text-muted-foreground hover:bg-secondary hover:text-foreground"><UserRound className="h-4 w-4" />{copy.profile}</button>
          <button onClick={() => { setOpen(null); onSettings(); }} className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-start text-sm text-muted-foreground hover:bg-secondary hover:text-foreground"><Settings className="h-4 w-4" />{copy.settings}</button>
          <button onClick={onSignOut} className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-start text-sm text-muted-foreground hover:bg-secondary hover:text-foreground"><LogOut className="h-4 w-4" />{copy.logout}</button>
        </div>}
      </div> : <button onClick={() => navigate({ to: "/auth" })} className="home-glass flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold transition hover:border-primary/50"><LogIn className="h-4 w-4" />{copy.signIn}</button>}
    </div>
    <div className="flex shrink-0 items-center gap-2">
      <div className="relative">
        <button type="button" onClick={() => setOpen(open === "lang" ? null : "lang")} aria-expanded={open === "lang"} aria-label={copy.language} className="home-glass flex h-10 items-center gap-1.5 rounded-full px-3 text-sm text-muted-foreground transition hover:border-primary/50 hover:text-foreground"><Globe className="h-4 w-4" /><span className="hidden font-medium sm:inline">{lang.toUpperCase()}</span></button>
        {open === "lang" && <div className="home-dropdown absolute end-0 top-full mt-3 w-44 p-2">{LANGS.map((item) => <button key={item.code} onClick={() => { setLang(item.code); setOpen(null); }} className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-sm text-muted-foreground hover:bg-secondary hover:text-foreground"><span dir={item.dir}>{item.label}</span>{lang === item.code && <Check className="h-4 w-4 text-primary" />}</button>)}</div>}
      </div>
      <CreatorNotifications />
      <HomeIconButton label={copy.settings} onClick={onSettings}><Settings className="h-[18px] w-[18px] transition duration-500 hover:rotate-90" /></HomeIconButton>
    </div>
  </header>;
}

function PromptCard({ copy, value, setValue, textareaRef, busy, onSubmit }: {
  copy: HomeCopy; value: string; setValue: (value: string) => void; textareaRef: RefObject<HTMLTextAreaElement | null>;
  busy: boolean; onSubmit: (draft: CreationDraft) => Promise<boolean>;
}) {
  const [files, setFiles] = useState<Attachment[]>([]);
  const [recording, setRecording] = useState(false);
  const [placeholder, setPlaceholder] = useState(0);
  const [focused, setFocused] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const recognitionRef = useRef<{ stop: () => void } | null>(null);
  const ctrlTap = useRef(createCtrlTap());
  useEffect(() => {
    if (value) return;
    const id = window.setInterval(() => setPlaceholder((index) => (index + 1) % copy.placeholders.length), 3200);
    return () => window.clearInterval(id);
  }, [value, copy.placeholders.length]);
  useEffect(() => {
    const element = textareaRef.current;
    if (!element) return;
    element.style.height = "auto"; element.style.height = `${Math.min(element.scrollHeight, 240)}px`;
  }, [value, textareaRef]);
  useEffect(() => () => recognitionRef.current?.stop(), []);
  const canSend = !busy && (value.trim().length > 0 || files.length > 0);
  async function submit() {
    if (!canSend) return;
    const prompt = value.trim() || copy.filesOnlyPrompt;
    const accepted = await onSubmit({ prompt, attachments: files, tier: "fast" });
    if (accepted) { setValue(""); setFiles([]); }
  }
  async function attach(selected: FileList | null) {
    if (!selected) return;
    const room = 6 - files.length;
    if (selected.length > room) toast.error(copy.fileLimit);
    const next = [...files];
    for (const file of Array.from(selected).slice(0, Math.max(0, room))) {
      if (file.size > 4 * 1024 * 1024) { toast.error(`${file.name}: ${copy.fileSize}`); continue; }
      next.push({ name: file.name, mime: file.type || "application/octet-stream", dataUrl: await fileToDataUrl(file) });
    }
    setFiles(next);
  }
  function toggleRecording() {
    if (recording) { recognitionRef.current?.stop(); setRecording(false); return; }
    const speechWindow = window as unknown as { SpeechRecognition?: new () => { lang: string; interimResults: boolean; onresult: (event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void; onend: () => void; onerror: () => void; start: () => void; stop: () => void }; webkitSpeechRecognition?: new () => { lang: string; interimResults: boolean; onresult: (event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void; onend: () => void; onerror: () => void; start: () => void; stop: () => void } };
    const Recognition = speechWindow.SpeechRecognition || speechWindow.webkitSpeechRecognition;
    if (!Recognition) { toast.error(copy.unsupportedVoice); return; }
    const recognition = new Recognition();
    recognition.lang = document.documentElement.lang || "he-IL"; recognition.interimResults = false;
    recognition.onresult = (event) => { const text = Array.from(event.results).map((result) => result[0]?.transcript ?? "").join(" "); setValue(`${value}${value ? " " : ""}${text}`); };
    recognition.onend = () => setRecording(false); recognition.onerror = () => setRecording(false);
    recognitionRef.current = recognition; setRecording(true); recognition.start();
  }
  return <div className="home-fade-up relative w-full" style={{ animationDelay: ".25s" }}>
    <div className={`home-prompt-glow pointer-events-none absolute -inset-4 rounded-[2.5rem] blur-3xl transition-opacity duration-700 ${focused ? "opacity-100" : "opacity-50"}`} />
    <div className={`home-ring relative rounded-[1.75rem] p-px transition-shadow ${focused ? "home-neon" : ""}`}>
      <div className="relative rounded-[1.7rem] bg-popover/80 backdrop-blur-2xl">
        {files.length > 0 && <div className="flex flex-wrap gap-2 px-5 pt-4">{files.map((file, index) => <span key={`${file.name}-${index}`} className="flex items-center gap-2 rounded-xl border border-border bg-secondary/60 py-1.5 pe-1.5 ps-2 text-xs text-muted-foreground">
          {file.mime.startsWith("image/") ? <img src={file.dataUrl} alt="" className="h-6 w-6 rounded-md object-cover" /> : <File className="h-3.5 w-3.5 text-primary" />}
          <span className="max-w-36 truncate">{file.name}</span><button onClick={() => setFiles(files.filter((_, i) => i !== index))} className="grid h-5 w-5 place-items-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground" aria-label={copy.remove}><X className="h-3 w-3" /></button>
        </span>)}</div>}
        <div className="relative px-5 pt-5">
          {!value && <div aria-hidden className="pointer-events-none absolute inset-x-5 top-5 text-base text-muted-foreground/70 sm:text-lg">{recording ? <span className="text-primary">{copy.listening}</span> : <span key={placeholder} className="home-placeholder block truncate">{copy.placeholders[placeholder]}</span>}</div>}
          <textarea ref={textareaRef} value={value} rows={3} disabled={busy} onChange={(event) => setValue(event.target.value)} onFocus={() => setFocused(true)} onBlur={() => setFocused(false)}
            onKeyUp={(event) => {
              if (!ctrlTap.current.up(event.key)) return;
              const area = event.currentTarget; const start = area.selectionStart; const end = area.selectionEnd;
              setValue(`${value.slice(0, start)}\n${value.slice(end)}`);
              requestAnimationFrame(() => { area.selectionStart = area.selectionEnd = start + 1; });
            }}
            onKeyDown={(event) => {
              ctrlTap.current.down(event.key, event.repeat);
              const action = promptShortcut({ key: event.key, ctrlKey: event.ctrlKey, metaKey: event.metaKey, shiftKey: event.shiftKey, altKey: event.altKey, isComposing: event.nativeEvent.isComposing, repeat: event.repeat, isMobile: window.matchMedia("(pointer: coarse)").matches });
              if (action !== "submit") return;
              event.preventDefault(); void submit();
            }}
            aria-label={copy.placeholders[0]} className="block min-h-[84px] w-full resize-none bg-transparent text-base leading-relaxed caret-primary outline-none placeholder:text-transparent disabled:opacity-60 sm:text-lg" />
        </div>
        <div className="flex items-center justify-between gap-3 px-3 pb-3 pt-2 sm:px-4">
          <div className="flex items-center gap-1.5">
            <input ref={fileRef} type="file" multiple accept="image/*,.txt,.md,.json,.csv,.html,.css,.js,.ts,.tsx" className="hidden" onChange={(event) => { void attach(event.target.files); event.target.value = ""; }} />
            <button type="button" onClick={() => fileRef.current?.click()} title={copy.attach} aria-label={copy.attach} className="grid h-10 w-10 place-items-center rounded-full border border-border bg-secondary/60 text-muted-foreground transition hover:rotate-90 hover:border-primary/50 hover:text-foreground"><Plus className="h-5 w-5" /></button>
            <button type="button" onClick={toggleRecording} title={recording ? copy.stopRecord : copy.record} aria-label={recording ? copy.stopRecord : copy.record} aria-pressed={recording} className={`relative flex h-10 items-center justify-center gap-2 rounded-full border transition ${recording ? "border-accent/50 bg-accent/15 px-3 text-accent home-neon" : "w-10 border-border bg-secondary/60 text-muted-foreground hover:border-primary/50 hover:text-foreground"}`}>
              {recording ? <><span className="flex h-4 items-center gap-[3px]">{[0, .15, .3, .45].map((delay) => <span key={delay} className="home-sound-bar block h-4 w-[3px] rounded-full bg-accent" style={{ animationDelay: `${delay}s` }} />)}</span><Square className="h-3.5 w-3.5 fill-current" /></> : <Mic className="h-[18px] w-[18px]" />}
            </button>
          </div>
          <div className="flex items-center gap-3"><span className="hidden text-[11px] text-muted-foreground/60 md:inline">{copy.hint}</span>
            <button type="button" onClick={() => void submit()} disabled={!canSend} aria-label={busy ? copy.creating : copy.send} title={busy ? copy.creating : copy.send} className={`group relative grid h-11 w-11 place-items-center overflow-hidden rounded-full transition focus:outline-none focus-visible:ring-2 focus-visible:ring-ring ${canSend ? "home-send text-primary-foreground hover:scale-105 active:scale-95" : "cursor-not-allowed bg-muted text-muted-foreground/50"}`}>
              {canSend && <span className="home-shimmer absolute inset-0" />}{busy ? <LoaderCircle className="relative h-5 w-5 animate-spin" /> : <ArrowUp className="relative h-5 w-5 transition group-hover:-translate-y-0.5" strokeWidth={2.5} />}
            </button>
          </div>
        </div>
      </div>
    </div>
  </div>;
}

export function CravioHome({ onCreateProject }: { onCreateProject: (draft: CreationDraft) => Promise<boolean> }) {
  const { lang, dir } = useI18n();
  const copy = COPY[lang];
  const navigate = useNavigate();
  const creditsFn = useServerFn(getMyCredits);
  const [badge, setBadge] = useState(0);
  const [prompt, setPrompt] = useState("");
  const [busy, setBusy] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const account = useQuery({ queryKey: ["home-account"], queryFn: async () => {
    const { data } = await supabase.auth.getUser();
    const authUser = data.user;
    if (!authUser) return null;
    const { data: profile } = await supabase.from("creator_profiles").select("display_name").eq("user_id", authUser.id).maybeSingle();
    const metadata = authUser.user_metadata as { full_name?: unknown; name?: unknown; avatar_url?: unknown };
    const fullName = typeof metadata.full_name === "string" ? metadata.full_name : typeof metadata.name === "string" ? metadata.name : "";
    return { id: authUser.id, name: profile?.display_name || fullName || authUser.email?.split("@")[0] || copy.guest, avatarUrl: typeof metadata.avatar_url === "string" ? metadata.avatar_url : undefined };
  }, staleTime: 30_000 });
  const credits = useQuery({ queryKey: ["my-credits"], queryFn: () => creditsFn(), enabled: !!account.data, staleTime: 10_000 });
  useEffect(() => { const id = window.setInterval(() => setBadge((value) => (value + 1) % 2), 4000); return () => window.clearInterval(id); }, []);
  function fillPrompt(text: string) {
    setPrompt(text);
    requestAnimationFrame(() => { textareaRef.current?.focus(); textareaRef.current?.setSelectionRange(text.length, text.length); });
  }
  async function submit(draft: CreationDraft) {
    if (busy) return false;
    if (!account.data) { navigate({ to: "/auth" }); return false; }
    setBusy(true);
    try { return await onCreateProject(draft); } finally { setBusy(false); }
  }
  async function signOut() {
    await supabase.auth.signOut();
    setProfileOpen(false);
    navigate({ to: "/auth" });
  }
  const navItems = [{ id: "home", label: copy.nav.home, icon: Home }, { id: "projects", label: copy.nav.projects, icon: LayoutGrid }, { id: "advisory", label: copy.nav.advisory, icon: MessageCircle }, { id: "arcade", label: copy.nav.arcade, icon: Gamepad2 }] as const;
  return <div dir={dir} lang={lang} className="relative min-h-screen w-full overflow-x-hidden antialiased">
    <div aria-hidden className="pointer-events-none fixed inset-0 overflow-hidden bg-background">
      <div className="home-orb absolute -top-40 left-1/2 h-[36rem] w-[36rem] -translate-x-1/2 rounded-full bg-primary/25 blur-[120px]" />
      <div className="home-orb absolute bottom-[-10rem] start-[-6rem] h-[28rem] w-[28rem] rounded-full bg-accent/15 blur-[120px]" style={{ animationDelay: "-5s" }} />
      <div className="home-orb absolute end-[-8rem] top-1/3 h-[24rem] w-[24rem] rounded-full bg-pink/15 blur-[120px]" style={{ animationDelay: "-9s" }} />
      <div className="home-grid absolute inset-0" />
    </div>
    <div className="relative flex min-h-screen flex-col">
      <TopBar copy={copy} user={account.data ?? null} {...(account.data?.avatarUrl ? { avatarUrl: account.data.avatarUrl } : {})} isPro={credits.data?.isPro === true} onSettings={() => setSettingsOpen(true)} onProfile={() => setProfileOpen(true)} onSignOut={() => void signOut()} />
      <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col items-center justify-center px-4 pb-36 pt-10 sm:px-6">
        <button type="button" onClick={() => textareaRef.current?.focus()} className="home-float home-fade-up group relative mb-7 inline-flex items-center gap-2 overflow-hidden rounded-full border border-primary/30 bg-primary/10 px-4 py-1.5 text-sm text-primary shadow-[0_0_30px_-8px_var(--primary)] backdrop-blur-xl transition hover:border-primary/60">
          <span className="home-shimmer absolute inset-0" /><Zap className="relative h-4 w-4 fill-sun text-sun" /><span key={badge} className="home-placeholder relative font-medium">{badge === 0 ? copy.badgeNew : copy.badgeStart}</span><span className="relative transition group-hover:translate-x-0.5 rtl:rotate-180">→</span>
        </button>
        <h1 className="home-fade-up text-center font-display text-4xl font-bold leading-tight tracking-tight sm:text-5xl md:text-6xl" style={{ animationDelay: ".1s" }}>{copy.greetingBefore} <span className="home-gradient-text">{account.data?.name ?? copy.guest}</span>{copy.greetingAfter}</h1>
        <p className="home-fade-up mt-4 max-w-xl text-center text-base text-muted-foreground sm:text-lg" style={{ animationDelay: ".18s" }}>{copy.sub}</p>
        <div className="mt-10 w-full"><PromptCard copy={copy} value={prompt} setValue={setPrompt} textareaRef={textareaRef} busy={busy || account.isPending} onSubmit={submit} /></div>
        <div className="home-fade-up mt-6 flex flex-wrap justify-center gap-2.5" style={{ animationDelay: ".4s" }}>{copy.pills.map((pill) => <button key={pill.label} type="button" onClick={() => { const options = copy.surprises; const text = pill.surprise ? options[Math.floor(Math.random() * options.length)] : pill.prompt; if (text) fillPrompt(text); }} className={`home-glass group flex items-center gap-2 rounded-full px-4 py-2 text-sm text-muted-foreground transition hover:-translate-y-0.5 hover:border-primary/50 hover:bg-primary/10 hover:text-foreground ${pill.surprise ? "border-primary/30 text-primary" : ""}`}><span className="transition group-hover:scale-125">{pill.emoji}</span><span className="font-medium">{pill.label}</span></button>)}</div>
      </main>
      <nav className="fixed inset-x-0 bottom-5 z-40 flex justify-center px-4" aria-label={copy.nav.home}><div className="home-glass home-bottom-nav flex items-center gap-1 rounded-full bg-popover/80 p-1.5">
        {navItems.map(({ id, label, icon: Icon }) => <button key={id} type="button" onClick={() => {
          if (id === "home") { textareaRef.current?.focus(); return; }
          if (id === "arcade") { navigate({ to: "/arcade" }); return; }
          if (id === "advisory") toast(copy.advisoryHint);
          navigate({ to: "/projects" });
        }} aria-current={id === "home" ? "page" : undefined} className={`relative flex items-center gap-2 rounded-full px-4 py-2.5 text-sm font-medium transition ${id === "home" ? "home-send text-primary-foreground" : "text-muted-foreground hover:bg-secondary hover:text-foreground"}`}><Icon className="h-[18px] w-[18px]" /><span className={id === "home" ? "inline" : "hidden sm:inline"}>{label}</span></button>)}
      </div></nav>
    </div>
    <SettingsDialog open={settingsOpen} onOpenChange={setSettingsOpen} />
    {profileOpen && account.data && <CreatorProfileCard creatorId={account.data.id} onClose={() => setProfileOpen(false)} onPlay={() => navigate({ to: "/arcade" })} />}
  </div>;
}
