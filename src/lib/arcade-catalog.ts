import type { Lang } from "@/lib/i18n";

export type ArcadeCategory = "space" | "racing" | "action" | "arcade" | "puzzle" | "versus";

export type ArcadeGame = {
  id: string;
  name: string;
  category: ArcadeCategory;
  creator: string;
  hue: number;
  lines: number;
  builtAt: string;
  publishedAt: string;
  weeklyGrowth: number;
  weeksInTop5: number;
  flagship?: boolean;
};

export const ARCADE_GAMES: ArcadeGame[] = [
  { id: "neon-cyber-strike", name: "Neon Cyber Strike", category: "space", creator: "אילן שחר", hue: 295, lines: 4200, builtAt: "2026-12-02", publishedAt: "2026-12-03", weeklyGrowth: 0, weeksInTop5: 0, flagship: true },
  { id: "cyber-drift-2088", name: "Cyber Drift 2088", category: "racing", creator: "Cravio Studio", hue: 200, lines: 1250, builtAt: "2026-11-20", publishedAt: "2026-11-22", weeklyGrowth: 340, weeksInTop5: 2 },
  { id: "shadow-blade", name: "Shadow Blade", category: "action", creator: "Cravio Studio", hue: 340, lines: 1480, builtAt: "2026-11-18", publishedAt: "2026-11-21", weeklyGrowth: 210, weeksInTop5: 1 },
  { id: "gravity-shift", name: "Gravity Shift", category: "puzzle", creator: "Cravio Studio", hue: 160, lines: 980, builtAt: "2026-11-15", publishedAt: "2026-11-17", weeklyGrowth: 150, weeksInTop5: 3 },
  { id: "neon-duel", name: "Neon Duel", category: "versus", creator: "Cravio Studio", hue: 25, lines: 760, builtAt: "2026-11-12", publishedAt: "2026-11-14", weeklyGrowth: 95, weeksInTop5: 1 },
  { id: "cyber-snake", name: "Cyber Snake", category: "arcade", creator: "Cravio Studio", hue: 130, lines: 420, builtAt: "2026-11-10", publishedAt: "2026-11-11", weeklyGrowth: 60, weeksInTop5: 0 },
  { id: "neon-flap", name: "Neon Flap", category: "arcade", creator: "Cravio Studio", hue: 55, lines: 380, builtAt: "2026-11-09", publishedAt: "2026-11-10", weeklyGrowth: 48, weeksInTop5: 0 },
  { id: "cyber-pong", name: "Cyber Pong", category: "versus", creator: "Cravio Studio", hue: 260, lines: 350, builtAt: "2026-11-08", publishedAt: "2026-11-09", weeklyGrowth: 40, weeksInTop5: 0 },
  { id: "neon-breaker", name: "Neon Breaker", category: "arcade", creator: "Cravio Studio", hue: 10, lines: 510, builtAt: "2026-11-07", publishedAt: "2026-11-08", weeklyGrowth: 35, weeksInTop5: 0 },
  { id: "grid-2048", name: "2048 Cyber Grid", category: "puzzle", creator: "Cravio Studio", hue: 220, lines: 460, builtAt: "2026-11-06", publishedAt: "2026-11-07", weeklyGrowth: 30, weeksInTop5: 0 },
  { id: "void-defense", name: "Void Base Defense", category: "space", creator: "Cravio Studio", hue: 280, lines: 1320, builtAt: "2026-11-05", publishedAt: "2026-11-06", weeklyGrowth: 22, weeksInTop5: 0 },
  { id: "turbo-rush", name: "Turbo Rush", category: "racing", creator: "Cravio Studio", hue: 180, lines: 890, builtAt: "2026-11-04", publishedAt: "2026-11-05", weeklyGrowth: 18, weeksInTop5: 0 },
];

/** Flagship always #1; the rest ranked only by this week's growth. */
export function weeklyTop5(games: ArcadeGame[]): ArcadeGame[] {
  const flagship = games.filter((g) => g.flagship);
  const rest = games.filter((g) => !g.flagship).sort((a, b) => b.weeklyGrowth - a.weeklyGrowth);
  return [...flagship, ...rest].slice(0, 5);
}

export function filterGames(games: ArcadeGame[], q: string, cat: ArcadeCategory | "all"): ArcadeGame[] {
  const s = q.trim().toLowerCase();
  return games.filter((g) => (cat === "all" || g.category === cat) && (!s || g.name.toLowerCase().includes(s) || g.creator.toLowerCase().includes(s)));
}

type Copy = Record<string, string>;
export const ARCADE_COPY: Record<Lang, Copy> = {
  he: { title: "הארקייד של Cravio", subtitle: "משחקים שנבנו ב-Cravio. שחק, דרג ועשה Remix.", search: "חיפוש משחק או יוצר…", all: "הכל", space: "חלל", racing: "מרוצים", action: "אקשן", arcade: "ארקייד", puzzle: "פאזל", versus: "ראש בראש", top5: "היכל התהילה · Top 5 השבועי", reset: "הדירוג מתאפס כל מוצאי שבת בחצות", flagship: "משחק הדגל הרשמי", by: "נוצר ע״י", week: "השבוע", play: "שחק", remix: "Remix", details: "פרטים", lines: "שורות קוד", builder: "מי בנה", built: "מתי נבנה", published: "מתי פורסם", growth: "צמיחה שבועית", weeks: "שבועות בטופ 5", soonTitle: "בקרוב בארקייד!", soonBody: "המשחק הזה נמצא כרגע בבנייה. הוא יעלה לכאן ממש בקרוב.", allGames: "כל המשחקים", empty: "לא נמצאו משחקים", back: "היצירות שלי", badge1: "נבחרת הטופ 5", badge2: "שבועיים ברצף", badge3: "אגדת Cravio" },
  en: { title: "Cravio Arcade", subtitle: "Games built with Cravio. Play, rate and remix.", search: "Search a game or creator…", all: "All", space: "Space", racing: "Racing", action: "Action", arcade: "Arcade", puzzle: "Puzzle", versus: "1v1", top5: "Hall of Fame · Weekly Top 5", reset: "Rankings reset every Saturday at midnight", flagship: "Official flagship game", by: "Created by", week: "this week", play: "Play", remix: "Remix", details: "Details", lines: "Lines of code", builder: "Built by", built: "Built on", published: "Published on", growth: "Weekly growth", weeks: "Weeks in Top 5", soonTitle: "Coming soon to the Arcade!", soonBody: "This game is being built right now. It will land here very soon.", allGames: "All games", empty: "No games found", back: "My creations", badge1: "Top 5 pick", badge2: "2 weeks in a row", badge3: "Cravio legend" },
  ar: { title: "أركيد Cravio", subtitle: "ألعاب صُنعت في Cravio. العب وقيّم واعمل Remix.", search: "ابحث عن لعبة أو صانع…", all: "الكل", space: "فضاء", racing: "سباقات", action: "أكشن", arcade: "أركيد", puzzle: "ألغاز", versus: "واحد ضد واحد", top5: "قاعة المشاهير · أفضل 5 أسبوعيًا", reset: "يُعاد الترتيب كل ليلة سبت عند منتصف الليل", flagship: "اللعبة الرسمية الرائدة", by: "من صنع", week: "هذا الأسبوع", play: "العب", remix: "Remix", details: "التفاصيل", lines: "أسطر الكود", builder: "من صنعها", built: "تاريخ البناء", published: "تاريخ النشر", growth: "النمو الأسبوعي", weeks: "أسابيع في أفضل 5", soonTitle: "قريبًا في الأركيد!", soonBody: "هذه اللعبة قيد البناء الآن وستصل قريبًا جدًا.", allGames: "كل الألعاب", empty: "لا توجد ألعاب", back: "إبداعاتي", badge1: "ضمن أفضل 5", badge2: "أسبوعان متتاليان", badge3: "أسطورة Cravio" },
  ru: { title: "Аркада Cravio", subtitle: "Игры, созданные в Cravio. Играйте, оценивайте, делайте ремикс.", search: "Поиск игры или автора…", all: "Все", space: "Космос", racing: "Гонки", action: "Экшен", arcade: "Аркада", puzzle: "Головоломки", versus: "1 на 1", top5: "Зал славы · Топ-5 недели", reset: "Рейтинг обнуляется каждую субботу в полночь", flagship: "Официальная флагманская игра", by: "Автор", week: "за неделю", play: "Играть", remix: "Ремикс", details: "Подробнее", lines: "Строк кода", builder: "Автор", built: "Создана", published: "Опубликована", growth: "Рост за неделю", weeks: "Недель в топ-5", soonTitle: "Скоро в Аркаде!", soonBody: "Эта игра сейчас создаётся и совсем скоро появится здесь.", allGames: "Все игры", empty: "Игры не найдены", back: "Мои работы", badge1: "Выбор топ-5", badge2: "2 недели подряд", badge3: "Легенда Cravio" },
  es: { title: "Arcade de Cravio", subtitle: "Juegos creados con Cravio. Juega, valora y haz remix.", search: "Busca un juego o creador…", all: "Todos", space: "Espacio", racing: "Carreras", action: "Acción", arcade: "Arcade", puzzle: "Puzle", versus: "1 contra 1", top5: "Salón de la fama · Top 5 semanal", reset: "El ranking se reinicia cada sábado a medianoche", flagship: "Juego insignia oficial", by: "Creado por", week: "esta semana", play: "Jugar", remix: "Remix", details: "Detalles", lines: "Líneas de código", builder: "Creado por", built: "Creado el", published: "Publicado el", growth: "Crecimiento semanal", weeks: "Semanas en el Top 5", soonTitle: "¡Muy pronto en el Arcade!", soonBody: "Este juego se está creando ahora mismo. Llegará muy pronto.", allGames: "Todos los juegos", empty: "No se encontraron juegos", back: "Mis creaciones", badge1: "Elegido Top 5", badge2: "2 semanas seguidas", badge3: "Leyenda de Cravio" },
};
