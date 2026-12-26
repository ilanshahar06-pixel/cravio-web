import type { Lang } from "@/lib/i18n";
import { localized } from "@/lib/langs";

export const ARCADE_CATEGORIES = [
  "space",
  "racing",
  "action",
  "arcade",
  "puzzle",
  "reflex",
  "strategy",
  "versus",
  "rhythm",
] as const;
export type ArcadeCategory = (typeof ARCADE_CATEGORIES)[number];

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
  /** 1 (relaxed) to 5 (insane), shown on the trailer. */
  difficulty: 1 | 2 | 3 | 4 | 5;
  /** The best combo reached in testing, shown on the trailer. */
  maxCombo: number;
  flagship?: boolean;
};

// `growth` is only a curated sort order for the catalog (which games show first). It is not a
// measurement and is never shown as a percentage; `weeks` is unused (no badges are invented).
type Row = [id: string, name: string, cat: ArcadeCategory, hue: number, lines: number, difficulty: ArcadeGame["difficulty"], maxCombo: number, growth: number, weeks: number];

// Five curated games in each of the nine categories.
const ROWS: Row[] = [
  ["neon-cyber-strike", "Neon Cyber Strike", "space", 295, 4200, 4, 128, 0, 0],
  ["starship-invaders", "Starship Invaders", "space", 270, 1180, 3, 64, 120, 1],
  ["asteroid-orbit-dash", "Asteroid Orbit Dash", "space", 230, 940, 3, 48, 75, 0],
  ["black-hole-escape", "Black Hole Escape", "space", 305, 1060, 4, 36, 66, 0],
  ["quantum-fleet-3000", "Quantum Fleet 3000", "space", 250, 1640, 5, 92, 44, 0],

  ["cyber-drift-2088", "Cyber Drift 2088", "racing", 200, 1250, 3, 40, 340, 2],
  ["highway-overdrive", "Highway Overdrive", "racing", 185, 980, 3, 55, 88, 0],
  ["neon-moto-stunt", "Neon Moto Stunt", "racing", 320, 1120, 4, 30, 70, 0],
  ["micro-cyber-kart", "Micro Cyber Kart", "racing", 140, 860, 2, 24, 52, 0],
  ["warp-speed-runner", "Warp Speed Runner", "racing", 180, 890, 4, 72, 18, 0],

  ["shadow-blade", "Shadow Blade: Cyber Ninja", "action", 340, 1480, 4, 99, 210, 1],
  ["neon-mech-brawler", "Neon Mech Brawler", "action", 15, 1390, 3, 58, 81, 0],
  ["laser-archer", "Laser Archer", "action", 95, 870, 3, 42, 63, 0],
  ["cyber-zombie-siege", "Cyber Zombie Siege", "action", 120, 1310, 4, 150, 57, 0],
  ["pixel-dungeon-slayer", "Pixel Dungeon Slayer", "action", 35, 1720, 3, 66, 49, 0],

  ["cyber-snake", "Cyber Snake Neon", "arcade", 130, 420, 2, 80, 60, 0],
  ["neon-flap", "Neon Flap Wings", "arcade", 55, 380, 3, 45, 48, 0],
  ["neon-breaker", "Neon Breaker DX", "arcade", 10, 510, 2, 120, 35, 0],
  ["cyber-pong-360", "Cyber Pong 360", "arcade", 260, 350, 2, 30, 40, 0],
  ["cyber-pac-maze", "Cyber Pac Maze", "arcade", 50, 760, 3, 64, 33, 0],

  ["grid-2048", "2048 Cyber Grid", "puzzle", 220, 460, 2, 11, 30, 0],
  ["laser-line-circuit", "Laser Line Circuit", "puzzle", 190, 640, 3, 18, 27, 0],
  ["quantum-box-physics", "Quantum Box Physics", "puzzle", 275, 820, 3, 14, 24, 0],
  ["neon-color-match", "Neon Color Match 3", "puzzle", 330, 690, 1, 40, 38, 0],
  ["memory-matrix", "Memory Matrix", "puzzle", 165, 410, 2, 16, 21, 0],

  ["gravity-shift", "Gravity Shift", "reflex", 160, 980, 4, 60, 150, 3],
  ["helix-neon-drop", "Helix Neon Drop", "reflex", 300, 560, 3, 75, 46, 0],
  ["jump-jump-cyber", "Jump Jump Cyber Guy", "reflex", 45, 520, 3, 88, 39, 0],
  ["orbit-tap-reflex", "Orbit Tap Reflex", "reflex", 205, 340, 4, 110, 31, 0],
  ["dodge-the-storm", "Dodge The Storm", "reflex", 240, 480, 5, 70, 26, 0],

  ["void-defense", "Void Base Defense", "strategy", 280, 1320, 3, 50, 22, 0],
  ["ant-cyber-colony", "Ant Cyber Colony", "strategy", 70, 1540, 2, 20, 29, 0],
  ["tiny-castle-siege", "Tiny Castle Siege", "strategy", 25, 1210, 3, 34, 36, 0],
  ["neon-tactics-grid", "Neon Tactics Grid", "strategy", 215, 1380, 4, 12, 25, 0],
  ["planetary-shield", "Planetary Shield Control", "strategy", 195, 1090, 3, 45, 20, 0],

  ["neon-duel", "Cyber Duel Reflex", "versus", 25, 760, 2, 21, 95, 1],
  ["cyber-pong", "Split Pong 1v1", "versus", 265, 420, 2, 26, 42, 0],
  ["laser-soccer", "Laser Soccer 2D", "versus", 150, 930, 3, 15, 37, 0],
  ["space-tank-battle", "Space Tank Battle", "versus", 100, 1150, 3, 22, 34, 0],
  ["finger-tug-of-war", "Finger Tug of War", "versus", 0, 260, 1, 99, 28, 0],

  ["neon-beat-pulse", "Neon Beat Pulse", "rhythm", 310, 880, 3, 256, 58, 0],
  ["cyber-dj-mixer", "Cyber DJ Mixer", "rhythm", 285, 1260, 2, 64, 45, 0],
  ["piano-neon-glow", "Piano Neon Glow", "rhythm", 230, 640, 2, 180, 41, 0],
  ["sound-wave-surfer", "Sound Wave Surfer", "rhythm", 175, 790, 3, 140, 32, 0],
  ["beat-blaster", "Beat Blaster", "rhythm", 345, 950, 4, 200, 30, 0],
];

const day = (offset: number) => new Date(Date.UTC(2026, 10, 30 - offset)).toISOString().slice(0, 10);

export const ARCADE_GAMES: ArcadeGame[] = ROWS.map(([id, name, category, hue, lines, difficulty, maxCombo, weeklyGrowth], i) =>
  id === "neon-cyber-strike"
    ? { id, name, category, creator: "אילן שחר", hue, lines, builtAt: "2026-12-02", publishedAt: "2026-12-03", weeklyGrowth, weeksInTop5: 0, difficulty, maxCombo, flagship: true }
    : { id, name, category, creator: "Cravio Studio", hue, lines, builtAt: day(i % 29), publishedAt: day(Math.max(0, (i % 29) - 2)), weeklyGrowth, weeksInTop5: 0, difficulty, maxCombo },
);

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
export const ARCADE_COPY: Record<Lang, Copy> = localized({
  he: { title: "הארקייד של Cravio", subtitle: "משחקים שנבנו ב-Cravio. שחק, דרג ועשה Remix.", search: "חיפוש משחק או יוצר…", all: "הכל", space: "חלל", racing: "מרוצים", action: "אקשן", arcade: "ארקייד", puzzle: "פאזל", versus: "ראש בראש", top5: "היכל התהילה · Top 5 השבועי", reset: "הדירוג מתאפס בכל יום ראשון ב-00:00 UTC", flagship: "משחק הדגל הרשמי", by: "נוצר ע״י", week: "השבוע", play: "שחק", remix: "רמיקס", details: "פרטים", lines: "שורות קוד", builder: "מי בנה", built: "מתי נבנה", published: "מתי פורסם", growth: "צמיחה שבועית", weeks: "שבועות בטופ 5", soonTitle: "בקרוב בארקייד!", soonBody: "המשחק הזה נמצא כרגע בבנייה. הוא יעלה לכאן ממש בקרוב.", allGames: "כל המשחקים", empty: "לא נמצאו משחקים", back: "חזרה", badge1: "נבחרת הטופ 5", badge2: "שבועיים ברצף", badge3: "אגדת Cravio" , reflex: "רפלקסים", strategy: "אסטרטגיה", rhythm: "קצב ומוזיקה", trailer: "טריילר", maxCombo: "קומבו שיא", difficulty: "קושי", diff1: "רגוע", diff2: "קל", diff3: "מאתגר", diff4: "קשה", diff5: "מטורף", estLines: "שורות קוד (הערכה)", creatorBadge: "יוצר", playTeaser: "שחק בטיזר", playDemo: "שחק בדמו", remixStudio: "רמיקס בסטודיו", teaserHint: "זוזו עם החצים או גררו – אספו אורות, התחמקו מהאדום", score: "ניקוד", combo: "קומבו", time: "זמן", teaserOver: "הטיזר נגמר!", playAgain: "שחק שוב", close: "סגור", remixPrompt: "צור לי משחק בהשראת \"{name}\": {genre}. עיצוב ניאון סייברפאנק כהה, שליטה במקלדת ובמגע, ניקוד, קומבו ורמות קושי.", genre_space: "משחק יריות בחלל עם חללית, אויבים וגלי בוסים", genre_racing: "משחק מרוצים מהיר עם החלקות, האצות ומכשולים", genre_action: "משחק אקשן וקרבות עם התקפות, קומבואים ואויבים", genre_arcade: "משחק ארקייד קלאסי עם שיאים וקושי עולה", genre_puzzle: "משחק פאזל וחשיבה עם שלבים שהולכים ומסתבכים", genre_reflex: "משחק רפלקסים מהיר שבו כל שנייה קובעת", genre_strategy: "משחק אסטרטגיה והגנה עם בנייה, משאבים וגלים", genre_versus: "משחק לשני שחקנים על אותו מסך, אחד נגד השני", genre_rhythm: "משחק קצב ומוזיקה שבו לוחצים בדיוק עם הביט"},
  en: { title: "Cravio Arcade", subtitle: "Games built with Cravio. Play, rate and remix.", search: "Search a game or creator…", all: "All", space: "Space", racing: "Racing", action: "Action", arcade: "Arcade", puzzle: "Puzzle", versus: "1v1", top5: "Hall of Fame · Weekly Top 5", reset: "Rankings reset every Sunday at 00:00 UTC", flagship: "Official flagship game", by: "Created by", week: "this week", play: "Play", remix: "Remix", details: "Details", lines: "Lines of code", builder: "Built by", built: "Built on", published: "Published on", growth: "Weekly growth", weeks: "Weeks in Top 5", soonTitle: "Coming soon to the Arcade!", soonBody: "This game is being built right now. It will land here very soon.", allGames: "All games", empty: "No games found", back: "Back", badge1: "Top 5 pick", badge2: "2 weeks in a row", badge3: "Cravio legend" , reflex: "Reflex", strategy: "Strategy", rhythm: "Rhythm", trailer: "Trailer", maxCombo: "Max combo", difficulty: "Difficulty", diff1: "Chill", diff2: "Easy", diff3: "Challenging", diff4: "Hard", diff5: "Insane", estLines: "Lines of code (est.)", creatorBadge: "Creator", playTeaser: "Play teaser", playDemo: "Play demo", remixStudio: "Remix in Studio", teaserHint: "Move with arrows or drag – grab the lights, dodge the red", score: "Score", combo: "Combo", time: "Time", teaserOver: "Teaser over!", playAgain: "Play again", close: "Close", remixPrompt: "Make me a game inspired by \"{name}\": {genre}. Dark cyberpunk neon look, keyboard and touch controls, score, combos and difficulty levels.", genre_space: "a space shooter with a starship, enemies and boss waves", genre_racing: "a fast racing game with drifts, boosts and obstacles", genre_action: "an action combat game with attacks, combos and enemies", genre_arcade: "a classic arcade game with high scores and rising difficulty", genre_puzzle: "a puzzle and logic game with levels that keep getting trickier", genre_reflex: "a fast reflex game where every second counts", genre_strategy: "a strategy and defense game with building, resources and waves", genre_versus: "a two-player game on one screen, head to head", genre_rhythm: "a rhythm and music game where you tap right on the beat"},
  ar: { title: "أركيد Cravio", subtitle: "ألعاب صُنعت في Cravio. العب وقيّم واعمل Remix.", search: "ابحث عن لعبة أو صانع…", all: "الكل", space: "فضاء", racing: "سباقات", action: "أكشن", arcade: "أركيد", puzzle: "ألغاز", versus: "واحد ضد واحد", top5: "قاعة المشاهير · أفضل 5 أسبوعيًا", reset: "يُعاد الترتيب كل يوم أحد عند 00:00 UTC", flagship: "اللعبة الرسمية الرائدة", by: "من صنع", week: "هذا الأسبوع", play: "العب", remix: "ريمكس", details: "التفاصيل", lines: "أسطر الكود", builder: "من صنعها", built: "تاريخ البناء", published: "تاريخ النشر", growth: "النمو الأسبوعي", weeks: "أسابيع في أفضل 5", soonTitle: "قريبًا في الأركيد!", soonBody: "هذه اللعبة قيد البناء الآن وستصل قريبًا جدًا.", allGames: "كل الألعاب", empty: "لا توجد ألعاب", back: "رجوع", badge1: "ضمن أفضل 5", badge2: "أسبوعان متتاليان", badge3: "أسطورة Cravio" , reflex: "ردود الفعل", strategy: "استراتيجية", rhythm: "إيقاع وموسيقى", trailer: "العرض التشويقي", maxCombo: "أعلى كومبو", difficulty: "الصعوبة", diff1: "هادئ", diff2: "سهل", diff3: "مليء بالتحدي", diff4: "صعب", diff5: "جنوني", estLines: "أسطر الكود (تقديري)", creatorBadge: "الصانع", playTeaser: "العب العرض التشويقي", playDemo: "العب النسخة التجريبية", remixStudio: "Remix في الاستوديو", teaserHint: "تحرّك بالأسهم أو بالسحب – اجمع الأضواء وتجنّب الأحمر", score: "النقاط", combo: "كومبو", time: "الوقت", teaserOver: "انتهى العرض!", playAgain: "العب مجددًا", close: "إغلاق", remixPrompt: "اصنع لي لعبة مستوحاة من \"{name}\": {genre}. مظهر نيون سايبربانك داكن، تحكم بلوحة المفاتيح واللمس، نقاط وكومبو ومستويات صعوبة.", genre_space: "لعبة إطلاق نار فضائية مع مركبة وأعداء وموجات زعماء", genre_racing: "لعبة سباق سريعة مع انجراف وتسارع وعوائق", genre_action: "لعبة أكشن وقتال مع هجمات وكومبو وأعداء", genre_arcade: "لعبة أركيد كلاسيكية مع أرقام قياسية وصعوبة متزايدة", genre_puzzle: "لعبة ألغاز وتفكير بمراحل تزداد تعقيدًا", genre_reflex: "لعبة ردود فعل سريعة حيث كل ثانية مهمة", genre_strategy: "لعبة استراتيجية ودفاع مع بناء وموارد وموجات", genre_versus: "لعبة لاعبين على شاشة واحدة وجهًا لوجه", genre_rhythm: "لعبة إيقاع وموسيقى تضغط فيها مع الإيقاع تمامًا"},
  ru: { title: "Аркада Cravio", subtitle: "Игры, созданные в Cravio. Играйте, оценивайте, делайте ремикс.", search: "Поиск игры или автора…", all: "Все", space: "Космос", racing: "Гонки", action: "Экшен", arcade: "Аркада", puzzle: "Головоломки", versus: "1 на 1", top5: "Зал славы · Топ-5 недели", reset: "Рейтинг обнуляется каждое воскресенье в 00:00 UTC", flagship: "Официальная флагманская игра", by: "Автор", week: "за неделю", play: "Играть", remix: "Ремикс", details: "Подробнее", lines: "Строк кода", builder: "Автор", built: "Создана", published: "Опубликована", growth: "Рост за неделю", weeks: "Недель в топ-5", soonTitle: "Скоро в Аркаде!", soonBody: "Эта игра сейчас создаётся и совсем скоро появится здесь.", allGames: "Все игры", empty: "Игры не найдены", back: "Назад", badge1: "Выбор топ-5", badge2: "2 недели подряд", badge3: "Легенда Cravio" , reflex: "Реакция", strategy: "Стратегия", rhythm: "Ритм", trailer: "Трейлер", maxCombo: "Макс. комбо", difficulty: "Сложность", diff1: "Спокойно", diff2: "Легко", diff3: "Непросто", diff4: "Сложно", diff5: "Безумно", estLines: "Строк кода (оценка)", creatorBadge: "Автор", playTeaser: "Играть в тизер", playDemo: "Играть в демо", remixStudio: "Ремикс в студии", teaserHint: "Двигайтесь стрелками или пальцем – собирайте огни, уклоняйтесь от красного", score: "Очки", combo: "Комбо", time: "Время", teaserOver: "Тизер окончен!", playAgain: "Ещё раз", close: "Закрыть", remixPrompt: "Сделай мне игру по мотивам «{name}»: {genre}. Тёмный неоновый киберпанк, управление клавиатурой и касанием, очки, комбо и уровни сложности.", genre_space: "космический шутер с кораблём, врагами и волнами боссов", genre_racing: "быстрые гонки с дрифтом, ускорениями и препятствиями", genre_action: "боевик с атаками, комбо и врагами", genre_arcade: "классическая аркада с рекордами и растущей сложностью", genre_puzzle: "головоломка с уровнями, которые всё сложнее", genre_reflex: "быстрая игра на реакцию, где важна каждая секунда", genre_strategy: "стратегия и оборона со строительством, ресурсами и волнами", genre_versus: "игра для двоих на одном экране, один на один", genre_rhythm: "ритм-игра, где нажимаешь точно в бит"},
  es: { title: "Arcade de Cravio", subtitle: "Juegos creados con Cravio. Juega, valora y haz remix.", search: "Busca un juego o creador…", all: "Todos", space: "Espacio", racing: "Carreras", action: "Acción", arcade: "Arcade", puzzle: "Puzle", versus: "1 contra 1", top5: "Salón de la fama · Top 5 semanal", reset: "El ranking se reinicia cada domingo a las 00:00 UTC", flagship: "Juego insignia oficial", by: "Creado por", week: "esta semana", play: "Jugar", remix: "Remezclar", details: "Detalles", lines: "Líneas de código", builder: "Creado por", built: "Creado el", published: "Publicado el", growth: "Crecimiento semanal", weeks: "Semanas en el Top 5", soonTitle: "¡Muy pronto en el Arcade!", soonBody: "Este juego se está creando ahora mismo. Llegará muy pronto.", allGames: "Todos los juegos", empty: "No se encontraron juegos", back: "Volver", badge1: "Elegido Top 5", badge2: "2 semanas seguidas", badge3: "Leyenda de Cravio" , reflex: "Reflejos", strategy: "Estrategia", rhythm: "Ritmo", trailer: "Tráiler", maxCombo: "Combo máximo", difficulty: "Dificultad", diff1: "Relajado", diff2: "Fácil", diff3: "Desafiante", diff4: "Difícil", diff5: "Demencial", estLines: "Líneas de código (aprox.)", creatorBadge: "Creador", playTeaser: "Jugar el teaser", playDemo: "Jugar la demo", remixStudio: "Remix en el Studio", teaserHint: "Muévete con las flechas o arrastrando – atrapa las luces, esquiva el rojo", score: "Puntos", combo: "Combo", time: "Tiempo", teaserOver: "¡Fin del teaser!", playAgain: "Jugar otra vez", close: "Cerrar", remixPrompt: "Créame un juego inspirado en «{name}»: {genre}. Estética neón cyberpunk oscura, controles de teclado y táctiles, puntuación, combos y niveles de dificultad.", genre_space: "un shooter espacial con nave, enemigos y oleadas de jefes", genre_racing: "un juego de carreras rápido con derrapes, turbos y obstáculos", genre_action: "un juego de acción y combate con ataques, combos y enemigos", genre_arcade: "un arcade clásico con récords y dificultad creciente", genre_puzzle: "un juego de lógica con niveles cada vez más difíciles", genre_reflex: "un juego de reflejos rápido donde cada segundo cuenta", genre_strategy: "un juego de estrategia y defensa con construcción, recursos y oleadas", genre_versus: "un juego para dos en la misma pantalla, cara a cara", genre_rhythm: "un juego de ritmo donde pulsas justo al compás"},
});

/** The prompt "Remix in Studio" puts on the home page, in the page's language. */
export function remixPromptFor(game: ArcadeGame, lang: Lang): string {
  const c = ARCADE_COPY[lang] ?? ARCADE_COPY.en;
  return c.remixPrompt!.replace("{name}", game.name).replace("{genre}", c[`genre_${game.category}`] ?? "");
}

/** The difficulty's word, e.g. "Hard". */
export function difficultyLabel(game: ArcadeGame, lang: Lang): string {
  return (ARCADE_COPY[lang] ?? ARCADE_COPY.en)[`diff${game.difficulty}`] ?? "";
}
