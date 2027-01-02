import { ScanChip } from "@/components/scan/PaperScanSheet";
import { DraftChip, useOfflineDraft } from "@/components/offline/DraftChip";
import { PrepTile, useFilePrep } from "@/components/FilePrep";
import { PROMPT_ATTACH_ACCEPT } from "@/lib/large-files";
import { DropOverlay, useWindowFileDrop } from "@/components/DropOverlay";
import { draftScope } from "@/lib/offline-drafts";
import { useEffect, useRef, useState, type RefObject } from "react";
import { useQuery } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { Zap } from "lucide-react";
import { toast } from "sonner";
import { AttachmentChip, Composer } from "@/components/Composer";
import { supabase } from "@/integrations/supabase/client";
import { useI18n, type Lang } from "@/lib/i18n";
import type { Attachment, ModelTier } from "@/components/PromptBar";
import { NameSkeleton, useAccountView } from "@/components/AuthSkeleton";
import { AppHeader } from "@/components/AppHeader";
import type { CreationDraft } from "@/lib/creation-handoff";
import { takeHomeSeed } from "@/lib/home-seed";
import type { EngineId } from "@/lib/engines";
import { CreateCreationModal } from "@/components/CreateCreationModal";
import { CONNECTOR_ORDER, ConnectorIcon, ConnectorsModal } from "@/components/ConnectorsModal";
import { CookieBanner } from "@/components/CookieBanner";
import { greetingFor } from "@/lib/greeting";
import { useSeason } from "@/hooks/useSeason";
import { seasonCopy, seasonalHints } from "@/lib/seasonal/season";
import { Fireworks, HolidayLights, SnowCap, Snowfall } from "@/components/seasonal/Decor";
import { localized } from "@/lib/langs";
import { withCore } from "@/lib/i18n-core";

type Pill = { emoji: string; label: string; prompt?: string; surprise?: boolean };
type HomeCopy = {
  badgeStart: string; greetingBefore: string; greetingAfter: string; sub: string;
  placeholders: string[]; attach: string; record: string; stopRecord: string; listening: string;
  send: string; creating: string; hint: string; pills: Pill[]; surprises: string[];
  language: string; settings: string; profile: string; logout: string; signIn: string; free: string; pro: string;
  guest: string; allTypes: string;
  remove: string; unsupportedVoice: string; fileLimit: string; fileSize: string;
  filesOnlyPrompt: string;
  connectAll: string;
};

export const HOME_COPY_TABLE: Record<Lang, HomeCopy> = withCore(localized({
  he: {
    connectAll: "חברו את כל הכלים שלכם",
    badgeStart: "התחילו ליצור ב-AI", greetingBefore: "מה החזון שלך היום,", greetingAfter: "?",
    sub: "תארו רעיון, ו-Cravio יהפוך אותו לאפליקציה או משחק עובדים, תוך כדקה.",
    placeholders: ["בנה משחק חלל עתידני עם אויבים ובוסים…", "צור משחק פאזל צבעוני של שלוש בשורה עם קומבו…", "עצב משחק מרוצים עם מסלולי ניאון וניטרו…", "בנה משחק פלטפורמה עם מטבעות, אויבים ושלבים…"],
    attach: "צירוף קבצים ותמונות", record: "הקלטה קולית", stopRecord: "עצירת הקלטה", listening: "מקשיב…", send: "יצירת פרויקט", creating: "יוצר פרויקט…",
    hint: "Enter לשליחה · Shift+Enter לשורה חדשה",
    pills: [{ emoji: "🎮", label: "משחק ארקייד", prompt: "בנה משחק ארקייד רטרו עם ניקוד, חיים ושלבים מתקדמים" }, { emoji: "📊", label: "דשבורד", prompt: "צור דשבורד אנליטיקה כהה עם גרפים, KPI וסינון לפי תאריכים" }, { emoji: "📱", label: "דף נחיתה", prompt: "עצב דף נחיתה מודרני למוצר SaaS עם Hero, מחירים ו-FAQ" }, { emoji: "✨", label: "הפתע אותי", surprise: true }],
    surprises: ["בנה משחק פאזל שבו מחברים כוכבים לקבוצות כוכבים", "צור אפליקציה שממליצה על מתכון לפי מה שיש במקרר", "בנה סימולטור גן זן אינטראקטיבי עם מוזיקה רגועה"],
    language: "שפה", settings: "הגדרות", profile: "פרופיל", logout: "התנתקות", signIn: "התחברות", free: "מסלול חינמי", pro: "Cravio Pro", guest: "אורח", allTypes: "יצירה חדשה: כל הסוגים והמידות",
    remove: "הסרת קובץ", unsupportedVoice: "הדפדפן לא תומך בהקלטה קולית", fileLimit: "אפשר לצרף עד 6 קבצים", fileSize: "עד 4MB לקובץ",
    filesOnlyPrompt: "נתח את הקבצים והתמונות המצורפים ובנה מהם יצירה מלאה ומעוצבת.",
  },
  en: {
    connectAll: "Connect all your tools",
    badgeStart: "Start creating with AI", greetingBefore: "What's the vision,", greetingAfter: "?",
    sub: "Describe an idea and Cravio turns it into a working app or game in about a minute.",
    placeholders: ["Build a futuristic space shooter with bosses…", "Create a colorful match-3 puzzle game with combos…", "Design a racing game with neon tracks and nitro…", "Build a platformer with coins, enemies and levels…"],
    attach: "Attach files & images", record: "Voice input", stopRecord: "Stop recording", listening: "Listening…", send: "Create project", creating: "Creating project…",
    hint: "Enter to send · Shift+Enter for new line",
    pills: [{ emoji: "🎮", label: "Arcade game", prompt: "Build a retro arcade game with score, lives and progressive levels" }, { emoji: "📊", label: "Dashboard", prompt: "Create a dark analytics dashboard with charts, KPIs and date filters" }, { emoji: "📱", label: "Landing page", prompt: "Design a modern SaaS landing page with hero, pricing and FAQ" }, { emoji: "✨", label: "Surprise me", surprise: true }],
    surprises: ["Build a puzzle game where you connect stars into constellations", "Create an app that suggests a recipe from what's in your fridge", "Build an interactive zen garden simulator with calm music"],
    language: "Language", settings: "Settings", profile: "Profile", logout: "Log out", signIn: "Sign in", free: "Free plan", pro: "Cravio Pro", guest: "Guest", allTypes: "New creation: all types & sizes",
    remove: "Remove file", unsupportedVoice: "This browser does not support voice input", fileLimit: "You can attach up to 6 files", fileSize: "Maximum 4MB per file",
    filesOnlyPrompt: "Analyze the attached files and images and turn them into a complete, polished creation.",
  },
  ar: {
    connectAll: "اربط كل أدواتك",
    badgeStart: "ابدأ الإنشاء بالذكاء الاصطناعي", greetingBefore: "ما هي رؤيتك اليوم يا", greetingAfter: "؟",
    sub: "صف فكرتك وسيحوّلها Cravio إلى تطبيق أو لعبة تعمل خلال دقيقة تقريبًا.",
    placeholders: ["أنشئ لعبة فضاء مستقبلية مع أعداء وزعماء…", "أنشئ لعبة ألغاز ملونة لمطابقة ثلاثة مع كومبو…", "صمم لعبة سباق بمسارات نيون ونيترو…", "أنشئ لعبة منصات مع عملات وأعداء ومراحل…"],
    attach: "إرفاق ملفات وصور", record: "إدخال صوتي", stopRecord: "إيقاف التسجيل", listening: "أستمع…", send: "إنشاء مشروع", creating: "جارٍ إنشاء المشروع…",
    hint: "Enter للإرسال · Shift+Enter لسطر جديد",
    pills: [{ emoji: "🎮", label: "لعبة أركيد", prompt: "أنشئ لعبة أركيد كلاسيكية مع نقاط وأرواح ومراحل متقدمة" }, { emoji: "📊", label: "لوحة بيانات", prompt: "أنشئ لوحة تحليلات داكنة مع رسوم ومؤشرات ومرشحات تاريخ" }, { emoji: "📱", label: "صفحة هبوط", prompt: "صمم صفحة هبوط حديثة لمنتج SaaS مع مقدمة وأسعار وأسئلة شائعة" }, { emoji: "✨", label: "فاجئني", surprise: true }],
    surprises: ["أنشئ لعبة ألغاز تربط فيها النجوم لتكوين الأبراج", "أنشئ تطبيقاً يقترح وصفة بحسب محتويات الثلاجة", "أنشئ محاكي حديقة زن تفاعلياً مع موسيقى هادئة"],
    language: "اللغة", settings: "الإعدادات", profile: "الملف الشخصي", logout: "تسجيل الخروج", signIn: "تسجيل الدخول", free: "الخطة المجانية", pro: "Cravio Pro", guest: "ضيف", allTypes: "إبداع جديد: كل الأنواع والمقاسات",
    remove: "إزالة الملف", unsupportedVoice: "هذا المتصفح لا يدعم الإدخال الصوتي", fileLimit: "يمكنك إرفاق 6 ملفات كحد أقصى", fileSize: "الحد الأقصى 4MB لكل ملف",
    filesOnlyPrompt: "حلّل الملفات والصور المرفقة وحوّلها إلى إبداع كامل ومصقول.",
  },
  ru: {
    connectAll: "Подключите все свои инструменты",
    badgeStart: "Начните создавать с ИИ", greetingBefore: "Какая у вас идея сегодня,", greetingAfter: "?",
    sub: "Опишите идею, и Cravio примерно за минуту превратит её в работающее приложение или игру.",
    placeholders: ["Создай футуристический космический шутер с боссами…", "Создай яркую игру «три в ряд» с комбо…", "Сделай гонку с неоновыми трассами и нитро…", "Создай платформер с монетами, врагами и уровнями…"],
    attach: "Прикрепить файлы и изображения", record: "Голосовой ввод", stopRecord: "Остановить запись", listening: "Слушаю…", send: "Создать проект", creating: "Создаём проект…",
    hint: "Enter — отправить · Shift+Enter — новая строка",
    pills: [{ emoji: "🎮", label: "Аркадная игра", prompt: "Создай ретро-аркаду со счётом, жизнями и уровнями" }, { emoji: "📊", label: "Дашборд", prompt: "Создай тёмную аналитическую панель с графиками, KPI и фильтрами дат" }, { emoji: "📱", label: "Лендинг", prompt: "Создай современный лендинг SaaS с обложкой, ценами и FAQ" }, { emoji: "✨", label: "Удиви меня", surprise: true }],
    surprises: ["Создай головоломку, где звёзды соединяются в созвездия", "Создай приложение, предлагающее рецепт по содержимому холодильника", "Создай интерактивный сад дзен со спокойной музыкой"],
    language: "Язык", settings: "Настройки", profile: "Профиль", logout: "Выйти", signIn: "Войти", free: "Бесплатный план", pro: "Cravio Pro", guest: "Гость", allTypes: "Новый проект: все типы и размеры",
    remove: "Удалить файл", unsupportedVoice: "Этот браузер не поддерживает голосовой ввод", fileLimit: "Можно прикрепить до 6 файлов", fileSize: "Максимум 4MB на файл",
    filesOnlyPrompt: "Проанализируй прикреплённые файлы и изображения и преврати их в законченное качественное творение.",
  },
  es: {
    connectAll: "Conecta todas tus herramientas",
    badgeStart: "Empieza a crear con IA", greetingBefore: "¿Cuál es tu visión hoy,", greetingAfter: "?",
    sub: "Describe una idea y Cravio la convertirá en una app o juego funcional en aproximadamente un minuto.",
    placeholders: ["Crea un juego espacial futurista con enemigos y jefes…", "Crea un colorido juego de combinar tres con combos…", "Diseña un juego de carreras con pistas de neón y nitro…", "Crea un juego de plataformas con monedas, enemigos y niveles…"],
    attach: "Adjuntar archivos e imágenes", record: "Entrada de voz", stopRecord: "Detener grabación", listening: "Escuchando…", send: "Crear proyecto", creating: "Creando proyecto…",
    hint: "Enter para enviar · Shift+Enter para nueva línea",
    pills: [{ emoji: "🎮", label: "Juego arcade", prompt: "Crea un juego arcade retro con puntuación, vidas y niveles progresivos" }, { emoji: "📊", label: "Panel", prompt: "Crea un panel de analítica oscuro con gráficos, KPI y filtros de fecha" }, { emoji: "📱", label: "Página de aterrizaje", prompt: "Diseña una landing SaaS moderna con portada, precios y FAQ" }, { emoji: "✨", label: "Sorpréndeme", surprise: true }],
    surprises: ["Crea un puzle donde conectas estrellas para formar constelaciones", "Crea una app que sugiera recetas según lo que hay en la nevera", "Crea un simulador interactivo de jardín zen con música tranquila"],
    language: "Idioma", settings: "Ajustes", profile: "Perfil", logout: "Cerrar sesión", signIn: "Iniciar sesión", free: "Plan gratuito", pro: "Cravio Pro", guest: "Invitado", allTypes: "Nueva creación: todos los tipos y tamaños",
    remove: "Quitar archivo", unsupportedVoice: "Este navegador no admite entrada de voz", fileLimit: "Puedes adjuntar hasta 6 archivos", fileSize: "Máximo 4MB por archivo",
    filesOnlyPrompt: "Analiza los archivos e imágenes adjuntos y conviértelos en una creación completa y pulida.",
  },
}), {
  listening: "מקשיב…", language: "שפה", settings: "הגדרות", profile: "פרופיל", logout: "התנתקות",
  signIn: "התחברות", free: "מסלול חינמי", guest: "אורח", allTypes: "יצירה חדשה",
});


function PromptCard({ copy, value, setValue, textareaRef, busy, onSubmit }: {
  copy: HomeCopy; value: string; setValue: (value: string) => void; textareaRef: RefObject<HTMLTextAreaElement | null>;
  busy: boolean; onSubmit: (draft: CreationDraft) => Promise<boolean>;
}) {
  const [files, setFiles] = useState<Attachment[]>([]);
  const holiday = useSeason();
  const { lang: hintLang } = useI18n();
  // The engine is picked automatically from the request.
  const engine: EngineId = "auto";
  const [createOpen, setCreateOpen] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  // Big pictures, videos (all of them, with their words) and ZIPs (their code) are prepared on the device first.
  const filePrep = useFilePrep();
  const canSend = !busy && !filePrep.prep && (value.trim().length > 0 || files.length > 0);
  async function submit() {
    if (!canSend) return;
    const prompt = value.trim() || copy.filesOnlyPrompt;
    const accepted = await onSubmit({ prompt, attachments: files, tier: "fast", engine });
    if (accepted) { setValue(""); setFiles([]); }
  }
  async function attach(selected: FileList | File[] | null) {
    if (!selected) return;
    const room = 6 - files.length;
    if (selected.length > room) toast.error(copy.fileLimit);
    await filePrep.prepare(Array.from(selected), room, (att) => setFiles((cur) => (cur.length < 6 ? [...cur, att] : cur)), files);
  }
  // Files dragged anywhere over the home screen join the prompt.
  const dropOver = useWindowFileDrop((f) => void attach(f), !busy);
  return <div className="home-fade-up relative w-full" style={{ animationDelay: ".25s" }}>
    <DropOverlay show={dropOver} />
    <input ref={fileRef} type="file" multiple accept={PROMPT_ATTACH_ACCEPT} className="hidden" onChange={(event) => { void attach(event.target.files); event.target.value = ""; }} />
    <div className="mb-3 flex justify-center">
      <button
        type="button"
        onClick={() => setCreateOpen(true)}
        className="inline-flex items-center gap-1.5 rounded-full border border-purple-400/30 bg-purple-500/10 px-3.5 py-1.5 text-xs font-semibold text-purple-100 transition hover:border-purple-300/60 hover:bg-purple-500/20 hover:shadow-[0_0_18px_rgba(168,85,247,0.4)]"
      >
        <span aria-hidden>✨</span>
        {copy.allTypes}
      </button>
    </div>
    <CreateCreationModal open={createOpen} onOpenChange={setCreateOpen} />
    <div className="relative">
    {holiday.winter && <SnowCap />}
    <Composer
      value={value}
      onChange={setValue}
      onSubmit={() => void submit()}
      canSend={canSend}
      busy={busy}
      disabled={busy}
      placeholders={seasonalHints(copy.placeholders, holiday.season, hintLang, holiday.on)}
      textareaRef={textareaRef}
      onAttach={() => fileRef.current?.click()}
      onAttachFiles={(f) => void attach(f)}
      attachAccept={PROMPT_ATTACH_ACCEPT}
      extra={<ScanChip onScan={(r) => {
        // "Build the app" in the scanner starts the creation, with any words already typed.
        const typed = value.trim();
        void onSubmit({ prompt: typed ? `${typed}\n\n${r.prompt}` : r.prompt, attachments: [...files, r.attachment].slice(-6), tier: "fast", engine })
          .then((ok) => { if (ok) { setValue(""); setFiles([]); } });
      }} />}
      files={files.length > 0 || filePrep.prep ? <>{files.map((file, index) => <AttachmentChip key={`${file.name}-${index}`} name={file.name} mime={file.mime} video={!!file.parts} videoId={file.video} image={file.mime.startsWith("image/") ? file.dataUrl : undefined} removeLabel={copy.remove} onRemove={() => setFiles(files.filter((_, i) => i !== index))} />)}<PrepTile prep={filePrep.prep} /></> : undefined}
    />
    </div>
  </div>;
}

export function CravioHome({ onCreateProject }: { onCreateProject: (draft: CreationDraft) => Promise<boolean> }) {
  const { lang, dir } = useI18n();
  const copy = HOME_COPY_TABLE[lang];
  const navigate = useNavigate();
  const [connectorsOpen, setConnectorsOpen] = useState(false);
  // The greeting follows the person's own clock, so it is set in the browser and kept current.
  const [hour, setHour] = useState<number | null>(null);
  useEffect(() => {
    const tick = () => setHour(new Date().getHours());
    tick();
    const id = window.setInterval(tick, 60_000);
    return () => window.clearInterval(id);
  }, []);
  const greeting = hour === null ? null : greetingFor(hour, lang);
  const holiday = useSeason();
  // New Year: one small greeting per year (a toast, so nothing on the page moves).
  useEffect(() => {
    if (!holiday.newYear) return;
    const now = new Date();
    const year = now.getMonth() === 11 ? now.getFullYear() + 1 : now.getFullYear();
    const key = `cravio_newyear_greeted_${year}`;
    try {
      if (localStorage.getItem(key)) return;
      localStorage.setItem(key, "1");
    } catch {
      return;
    }
    toast(seasonCopy(lang).newYear, { duration: 6000 });
  }, [holiday.newYear, lang]);
  const [prompt, setPrompt] = useState("");
  const [busy, setBusy] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  // A prompt left by another page ("Remix in Studio" in the Arcade): it fills the box, never sends.
  useEffect(() => {
    const seed = takeHomeSeed();
    if (!seed) return;
    setPrompt(seed);
    requestAnimationFrame(() => {
      const el = textareaRef.current;
      el?.focus();
      el?.setSelectionRange(seed.length, seed.length);
    });
  }, []);
  const account = useQuery({ queryKey: ["home-account"], queryFn: async () => {
    const { data } = await supabase.auth.getUser();
    const authUser = data.user;
    if (!authUser) return null;
    const { data: profile } = await supabase.from("creator_profiles").select("display_name").eq("user_id", authUser.id).maybeSingle();
    const metadata = authUser.user_metadata as { full_name?: unknown; name?: unknown; avatar_url?: unknown };
    const fullName = typeof metadata.full_name === "string" ? metadata.full_name : typeof metadata.name === "string" ? metadata.name : "";
    return { id: authUser.id, name: profile?.display_name || fullName || authUser.email?.split("@")[0] || copy.guest };
  }, staleTime: 30_000 });
  const { data: me, pending: mePending } = useAccountView(account);
  const name = mePending ? <NameSkeleton guest={copy.guest} /> : <span className="home-gradient-text">{me?.name ?? copy.guest}</span>;
  const offline = useOfflineDraft(draftScope("home"), prompt, setPrompt);
  async function submit(draft: CreationDraft) {
    if (busy) return false;
    if (!account.data) { navigate({ to: "/auth" }); return false; }
    setBusy(true);
    try {
      const ok = await onCreateProject(draft);
      if (ok) offline.sent();
      return ok;
    } finally { setBusy(false); }
  }
  return <div dir={dir} lang={lang} className="relative min-h-screen w-full overflow-x-hidden antialiased">
    <div aria-hidden className="pointer-events-none fixed inset-0 overflow-hidden bg-background">
      <div className="home-orb absolute -top-40 left-1/2 h-[36rem] w-[36rem] -translate-x-1/2 rounded-full bg-primary/25 blur-[120px]" />
      <div className="home-orb absolute bottom-[-10rem] start-[-6rem] h-[28rem] w-[28rem] rounded-full bg-accent/15 blur-[120px]" style={{ animationDelay: "-5s" }} />
      <div className="home-orb absolute end-[-8rem] top-1/3 h-[24rem] w-[24rem] rounded-full bg-pink/15 blur-[120px]" style={{ animationDelay: "-9s" }} />
      <div className="home-grid absolute inset-0" />
      {holiday.winter && <Snowfall />}
      {holiday.newYear && <Fireworks />}
    </div>
    {holiday.winter && <HolidayLights />}
    <div className="relative flex min-h-screen flex-col">
      {/* The shared top bar: lightning-bolt side menu, alerts and the account menu (settings live there). */}
      <AppHeader />
      <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col items-center justify-center px-4 pb-36 pt-10 sm:px-6">
        <button type="button" onClick={() => textareaRef.current?.focus()} className="home-float home-fade-up group relative mb-7 inline-flex items-center gap-2 overflow-hidden rounded-full border border-primary/30 bg-primary/10 px-4 py-1.5 text-sm text-primary shadow-[0_0_30px_-8px_var(--primary)] backdrop-blur-xl transition hover:border-primary/60">
          <span className="home-shimmer absolute inset-0" /><Zap className="relative h-4 w-4 fill-sun text-sun" /><span className="relative font-medium">{copy.badgeStart}</span><span className="relative transition group-hover:translate-x-0.5 rtl:rotate-180">→</span>
        </button>
        <h1 className="home-fade-up text-center font-display text-4xl font-bold leading-tight tracking-tight sm:text-5xl md:text-6xl" style={{ animationDelay: ".1s" }}>
          {greeting ? <>
            {greeting.before}{name} <span aria-hidden>{greeting.emoji}</span>
            <span className="mt-2 block text-2xl font-semibold text-foreground/85 sm:text-3xl md:text-4xl">{greeting.ask}</span>
          </> : <>{copy.greetingBefore} {name}{copy.greetingAfter}</>}
        </h1>
        <p className="home-fade-up mt-4 max-w-xl text-center text-base text-muted-foreground sm:text-lg" style={{ animationDelay: ".18s" }}>{copy.sub}</p>
        <DraftChip offer={offline.offer} onRestore={offline.restore} onDiscard={offline.discard} className="mt-8 w-full" />
        <div className={`${offline.offer ? "mt-3" : "mt-10"} w-full`}><PromptCard copy={copy} value={prompt} setValue={setPrompt} textareaRef={textareaRef} busy={busy || account.isPending} onSubmit={submit} /></div>
        <button type="button" onClick={() => setConnectorsOpen(true)} className="home-fade-up group mt-6 inline-flex max-w-full items-center gap-2.5 rounded-full border border-white/10 bg-white/[0.05] py-1.5 pe-3.5 ps-2 text-sm text-foreground/80 shadow-[0_0_24px_-10px_var(--primary)] backdrop-blur-xl transition hover:border-primary/50 hover:text-foreground" style={{ animationDelay: ".3s" }}>
          <span className="flex shrink-0 -space-x-1.5 rtl:space-x-reverse" aria-hidden>
            {CONNECTOR_ORDER.map((id) => <span key={id} className="grid h-6 w-6 place-items-center rounded-full border border-white/15 bg-[#120d1f]"><ConnectorIcon id={id} className="h-3.5 w-3.5" /></span>)}
          </span>
          <span className="truncate font-medium">⚡ {copy.connectAll}</span>
          <span className="shrink-0 transition group-hover:translate-x-0.5 rtl:rotate-180 rtl:group-hover:-translate-x-0.5">→</span>
        </button>
      </main>
      <ConnectorsModal open={connectorsOpen} onOpenChange={setConnectorsOpen} lang={lang} dir={dir} />
      <CookieBanner lang={lang} dir={dir} />
    </div>
  </div>;
}
