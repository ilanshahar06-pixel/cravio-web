// The home screen's greeting, by the time of day on the person's own clock.
import type { Lang } from "./i18n";
import { localized } from "@/lib/langs";

export type DayPart = "morning" | "afternoon" | "evening" | "night";

/** Morning 05-12, afternoon 12-18, evening 18-22, night 22-05. */
export function dayPartOf(hour: number): DayPart {
  const h = ((Math.floor(hour) % 24) + 24) % 24;
  if (h >= 5 && h < 12) return "morning";
  if (h >= 12 && h < 18) return "afternoon";
  if (h >= 18 && h < 22) return "evening";
  return "night";
}

type Line = { hello: string; emoji: string; ask: string };

const GREETINGS: Record<Lang, { comma: string } & Record<DayPart, Line>> = localized({
  he: {
    comma: ",",
    morning: { hello: "בוקר טוב", emoji: "☀️", ask: "מה נבנה היום?" },
    afternoon: { hello: "צהריים טובים", emoji: "🚀", ask: "מוכן ליצור?" },
    evening: { hello: "ערב טוב", emoji: "✨", ask: "מה החזון הבא שלך?" },
    night: { hello: "לילה טוב", emoji: "🌙", ask: "השראה לילית?" },
  },
  en: {
    comma: ",",
    morning: { hello: "Good morning", emoji: "☀️", ask: "What shall we build today?" },
    afternoon: { hello: "Good afternoon", emoji: "🚀", ask: "Ready to create?" },
    evening: { hello: "Good evening", emoji: "✨", ask: "What's your next vision?" },
    night: { hello: "Up late", emoji: "🌙", ask: "Feeling inspired tonight?" },
  },
  ar: {
    comma: "،",
    morning: { hello: "صباح الخير", emoji: "☀️", ask: "ماذا سنبني اليوم؟" },
    afternoon: { hello: "نهارك سعيد", emoji: "🚀", ask: "مستعد للإبداع؟" },
    evening: { hello: "مساء الخير", emoji: "✨", ask: "ما رؤيتك التالية؟" },
    night: { hello: "تصبح على خير", emoji: "🌙", ask: "إلهام ليلي؟" },
  },
  ru: {
    comma: ",",
    morning: { hello: "Доброе утро", emoji: "☀️", ask: "Что построим сегодня?" },
    afternoon: { hello: "Добрый день", emoji: "🚀", ask: "Готовы творить?" },
    evening: { hello: "Добрый вечер", emoji: "✨", ask: "Какая ваша следующая идея?" },
    night: { hello: "Доброй ночи", emoji: "🌙", ask: "Ночное вдохновение?" },
  },
  es: {
    comma: ",",
    morning: { hello: "Buenos días", emoji: "☀️", ask: "¿Qué construimos hoy?" },
    afternoon: { hello: "Buenas tardes", emoji: "🚀", ask: "¿Listo para crear?" },
    evening: { hello: "Buenas noches", emoji: "✨", ask: "¿Cuál es tu próxima visión?" },
    night: { hello: "Buenas noches", emoji: "🌙", ask: "¿Inspiración nocturna?" },
  },
  zh: {
    comma: "，",
    morning: { hello: "早上好", emoji: "☀️", ask: "今天想创作什么？" },
    afternoon: { hello: "下午好", emoji: "🚀", ask: "准备好创作了吗？" },
    evening: { hello: "晚上好", emoji: "✨", ask: "你的下一个灵感是什么？" },
    night: { hello: "夜深了", emoji: "🌙", ask: "今晚有灵感吗？" },
  },
  hi: {
    comma: ",",
    morning: { hello: "सुप्रभात", emoji: "☀️", ask: "आज क्या बनाएँ?" },
    afternoon: { hello: "नमस्कार", emoji: "🚀", ask: "बनाने के लिए तैयार?" },
    evening: { hello: "शुभ संध्या", emoji: "✨", ask: "आपका अगला विचार क्या है?" },
    night: { hello: "शुभ रात्रि", emoji: "🌙", ask: "आज रात कुछ प्रेरणा?" },
  },
  fr: {
    comma: ",",
    morning: { hello: "Bonjour", emoji: "☀️", ask: "Que construisons-nous aujourd'hui ?" },
    afternoon: { hello: "Bon après-midi", emoji: "🚀", ask: "Prêt à créer ?" },
    evening: { hello: "Bonsoir", emoji: "✨", ask: "Quelle est votre prochaine idée ?" },
    night: { hello: "Bonne nuit", emoji: "🌙", ask: "Une inspiration nocturne ?" },
  },
  pt: {
    comma: ",",
    morning: { hello: "Bom dia", emoji: "☀️", ask: "O que vamos criar hoje?" },
    afternoon: { hello: "Boa tarde", emoji: "🚀", ask: "Pronto para criar?" },
    evening: { hello: "Boa noite", emoji: "✨", ask: "Qual é sua próxima ideia?" },
    night: { hello: "Boa noite", emoji: "🌙", ask: "Inspiração noturna?" },
  },
  de: {
    comma: ",",
    morning: { hello: "Guten Morgen", emoji: "☀️", ask: "Was bauen wir heute?" },
    afternoon: { hello: "Guten Tag", emoji: "🚀", ask: "Bereit zum Erschaffen?" },
    evening: { hello: "Guten Abend", emoji: "✨", ask: "Was ist deine nächste Idee?" },
    night: { hello: "Noch wach", emoji: "🌙", ask: "Nächtliche Inspiration?" },
  },
  ja: {
    comma: "、",
    morning: { hello: "おはようございます", emoji: "☀️", ask: "今日は何を作りましょう？" },
    afternoon: { hello: "こんにちは", emoji: "🚀", ask: "作る準備はできましたか？" },
    evening: { hello: "こんばんは", emoji: "✨", ask: "次のアイデアは何ですか？" },
    night: { hello: "夜更かしですね", emoji: "🌙", ask: "今夜はひらめきがありますか？" },
  },
  ko: {
    comma: ",",
    morning: { hello: "좋은 아침이에요", emoji: "☀️", ask: "오늘은 무엇을 만들까요?" },
    afternoon: { hello: "좋은 오후예요", emoji: "🚀", ask: "만들 준비 되셨나요?" },
    evening: { hello: "좋은 저녁이에요", emoji: "✨", ask: "다음 아이디어는 무엇인가요?" },
    night: { hello: "늦은 밤이네요", emoji: "🌙", ask: "오늘 밤 영감이 떠오르나요?" },
  },
  it: {
    comma: ",",
    morning: { hello: "Buongiorno", emoji: "☀️", ask: "Cosa costruiamo oggi?" },
    afternoon: { hello: "Buon pomeriggio", emoji: "🚀", ask: "Pronto a creare?" },
    evening: { hello: "Buonasera", emoji: "✨", ask: "Qual è la tua prossima idea?" },
    night: { hello: "Buonanotte", emoji: "🌙", ask: "Ispirazione notturna?" },
  },
  tr: {
    comma: ",",
    morning: { hello: "Günaydın", emoji: "☀️", ask: "Bugün ne yapalım?" },
    afternoon: { hello: "Tünaydın", emoji: "🚀", ask: "Üretmeye hazır mısın?" },
    evening: { hello: "İyi akşamlar", emoji: "✨", ask: "Sıradaki fikrin ne?" },
    night: { hello: "İyi geceler", emoji: "🌙", ask: "Gece ilhamı mı geldi?" },
  },
  nl: {
    comma: ",",
    morning: { hello: "Goedemorgen", emoji: "☀️", ask: "Wat bouwen we vandaag?" },
    afternoon: { hello: "Goedemiddag", emoji: "🚀", ask: "Klaar om te creëren?" },
    evening: { hello: "Goedenavond", emoji: "✨", ask: "Wat is je volgende idee?" },
    night: { hello: "Nog wakker", emoji: "🌙", ask: "Nachtelijke inspiratie?" },
  },
  pl: {
    comma: ",",
    morning: { hello: "Dzień dobry", emoji: "☀️", ask: "Co dziś zbudujemy?" },
    afternoon: { hello: "Dzień dobry", emoji: "🚀", ask: "Gotowy do tworzenia?" },
    evening: { hello: "Dobry wieczór", emoji: "✨", ask: "Jaki jest Twój kolejny pomysł?" },
    night: { hello: "Dobranoc", emoji: "🌙", ask: "Nocna inspiracja?" },
  },
  uk: {
    comma: ",",
    morning: { hello: "Доброго ранку", emoji: "☀️", ask: "Що збудуємо сьогодні?" },
    afternoon: { hello: "Добрий день", emoji: "🚀", ask: "Готові творити?" },
    evening: { hello: "Добрий вечір", emoji: "✨", ask: "Яка ваша наступна ідея?" },
    night: { hello: "Доброї ночі", emoji: "🌙", ask: "Нічне натхнення?" },
  },
  fa: {
    comma: "،",
    morning: { hello: "صبح بخیر", emoji: "☀️", ask: "امروز چه بسازیم؟" },
    afternoon: { hello: "ظهر بخیر", emoji: "🚀", ask: "آماده‌ی ساختن هستید؟" },
    evening: { hello: "عصر بخیر", emoji: "✨", ask: "ایده‌ی بعدی شما چیست؟" },
    night: { hello: "شب بخیر", emoji: "🌙", ask: "الهام شبانه؟" },
  },
  bn: {
    comma: ",",
    morning: { hello: "সুপ্রভাত", emoji: "☀️", ask: "আজ কী বানাবো?" },
    afternoon: { hello: "শুভ অপরাহ্ন", emoji: "🚀", ask: "তৈরি করতে প্রস্তুত?" },
    evening: { hello: "শুভ সন্ধ্যা", emoji: "✨", ask: "আপনার পরের ভাবনা কী?" },
    night: { hello: "শুভ রাত্রি", emoji: "🌙", ask: "রাতের অনুপ্রেরণা?" },
  },
  id: {
    comma: ",",
    morning: { hello: "Selamat pagi", emoji: "☀️", ask: "Mau bikin apa hari ini?" },
    afternoon: { hello: "Selamat siang", emoji: "🚀", ask: "Siap berkreasi?" },
    evening: { hello: "Selamat malam", emoji: "✨", ask: "Apa ide berikutnya?" },
    night: { hello: "Masih begadang", emoji: "🌙", ask: "Dapat inspirasi malam ini?" },
  },
  ur: {
    comma: "،",
    morning: { hello: "صبح بخیر", emoji: "☀️", ask: "آج کیا بنائیں؟" },
    afternoon: { hello: "دوپہر بخیر", emoji: "🚀", ask: "تخلیق کے لیے تیار؟" },
    evening: { hello: "شام بخیر", emoji: "✨", ask: "آپ کا اگلا خیال کیا ہے؟" },
    night: { hello: "شب بخیر", emoji: "🌙", ask: "رات کا الہام؟" },
  },
  pcm: {
    comma: ",",
    morning: { hello: "Good morning", emoji: "☀️", ask: "Wetin we go build today?" },
    afternoon: { hello: "Good afternoon", emoji: "🚀", ask: "You ready to create?" },
    evening: { hello: "Good evening", emoji: "✨", ask: "Wetin be your next idea?" },
    night: { hello: "You still dey awake", emoji: "🌙", ask: "Night time inspiration?" },
  },
  arz: {
    comma: "،",
    morning: { hello: "صباح الخير", emoji: "☀️", ask: "هنبني إيه النهارده؟" },
    afternoon: { hello: "نهارك سعيد", emoji: "🚀", ask: "جاهز تبدع؟" },
    evening: { hello: "مساء الخير", emoji: "✨", ask: "إيه فكرتك الجاية؟" },
    night: { hello: "سهران", emoji: "🌙", ask: "إلهام بالليل؟" },
  },
  mr: {
    comma: ",",
    morning: { hello: "सुप्रभात", emoji: "☀️", ask: "आज काय बनवूया?" },
    afternoon: { hello: "नमस्कार", emoji: "🚀", ask: "निर्मितीसाठी तयार?" },
    evening: { hello: "शुभ संध्याकाळ", emoji: "✨", ask: "तुमची पुढची कल्पना कोणती?" },
    night: { hello: "शुभ रात्री", emoji: "🌙", ask: "रात्रीची प्रेरणा?" },
  },
  vi: {
    comma: ",",
    morning: { hello: "Chào buổi sáng", emoji: "☀️", ask: "Hôm nay mình tạo gì nhỉ?" },
    afternoon: { hello: "Chào buổi chiều", emoji: "🚀", ask: "Sẵn sàng sáng tạo chưa?" },
    evening: { hello: "Chào buổi tối", emoji: "✨", ask: "Ý tưởng tiếp theo của bạn là gì?" },
    night: { hello: "Khuya rồi", emoji: "🌙", ask: "Có cảm hứng đêm nay không?" },
  },
  te: {
    comma: ",",
    morning: { hello: "శుభోదయం", emoji: "☀️", ask: "ఈరోజు ఏమి తయారు చేద్దాం?" },
    afternoon: { hello: "శుభ మధ్యాహ్నం", emoji: "🚀", ask: "సృష్టించడానికి సిద్ధమా?" },
    evening: { hello: "శుభ సాయంత్రం", emoji: "✨", ask: "మీ తదుపరి ఆలోచన ఏమిటి?" },
    night: { hello: "శుభ రాత్రి", emoji: "🌙", ask: "రాత్రి ప్రేరణ?" },
  },
  sw: {
    comma: ",",
    morning: { hello: "Habari za asubuhi", emoji: "☀️", ask: "Tutaunda nini leo?" },
    afternoon: { hello: "Habari za mchana", emoji: "🚀", ask: "Uko tayari kuunda?" },
    evening: { hello: "Habari za jioni", emoji: "✨", ask: "Wazo lako lijalo ni lipi?" },
    night: { hello: "Usiku mwema", emoji: "🌙", ask: "Msukumo wa usiku?" },
  },
  ha: {
    comma: ",",
    morning: { hello: "Barka da safiya", emoji: "☀️", ask: "Me za mu gina yau?" },
    afternoon: { hello: "Barka da rana", emoji: "🚀", ask: "Ka shirya ƙirƙira?" },
    evening: { hello: "Barka da yamma", emoji: "✨", ask: "Menene ra'ayinka na gaba?" },
    night: { hello: "Barka da dare", emoji: "🌙", ask: "Wahayi na dare?" },
  },
  "pa-PK": {
    comma: "،",
    morning: { hello: "سویر بخیر", emoji: "☀️", ask: "اج کی بنائیے؟" },
    afternoon: { hello: "دوپہر بخیر", emoji: "🚀", ask: "بنان لئی تیار او؟" },
    evening: { hello: "شام بخیر", emoji: "✨", ask: "تہاڈا اگلا خیال کی اے؟" },
    night: { hello: "رات بخیر", emoji: "🌙", ask: "رات دا الہام؟" },
  },
  tl: {
    comma: ",",
    morning: { hello: "Magandang umaga", emoji: "☀️", ask: "Ano ang bubuuin natin ngayon?" },
    afternoon: { hello: "Magandang hapon", emoji: "🚀", ask: "Handa ka nang lumikha?" },
    evening: { hello: "Magandang gabi", emoji: "✨", ask: "Ano ang susunod mong ideya?" },
    night: { hello: "Gising ka pa", emoji: "🌙", ask: "May inspirasyon ngayong gabi?" },
  },
  ta: {
    comma: ",",
    morning: { hello: "காலை வணக்கம்", emoji: "☀️", ask: "இன்று என்ன உருவாக்கலாம்?" },
    afternoon: { hello: "மதிய வணக்கம்", emoji: "🚀", ask: "உருவாக்கத் தயாரா?" },
    evening: { hello: "மாலை வணக்கம்", emoji: "✨", ask: "உங்கள் அடுத்த யோசனை என்ன?" },
    night: { hello: "இனிய இரவு", emoji: "🌙", ask: "இரவு உத்வேகம்?" },
  },
  yue: {
    comma: "，",
    morning: { hello: "早晨", emoji: "☀️", ask: "今日整啲咩好？" },
    afternoon: { hello: "午安", emoji: "🚀", ask: "準備好創作未？" },
    evening: { hello: "晚安", emoji: "✨", ask: "你下一個諗法係咩？" },
    night: { hello: "夜深喇", emoji: "🌙", ask: "今晚有冇靈感？" },
  },
});

/** The greeting's parts, so the name can be styled on its own: `${before}${name} ${emoji}` then `ask`. */
export function greetingFor(
  hour: number,
  lang: Lang,
): { before: string; emoji: string; ask: string; part: DayPart } {
  const g = GREETINGS[lang] ?? GREETINGS.en;
  const part = dayPartOf(hour);
  const line = g[part];
  return { before: `${line.hello}${g.comma}${/[，、]/.test(g.comma) ? "" : " "}`, emoji: line.emoji, ask: line.ask, part };
}

/** The whole greeting as one line, e.g. "בוקר טוב, דנה ☀️ מה נבנה היום?". */
export function greetingText(hour: number, lang: Lang, name: string): string {
  const g = greetingFor(hour, lang);
  return `${g.before}${name} ${g.emoji} ${g.ask}`;
}
