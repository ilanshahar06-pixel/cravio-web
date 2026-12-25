import type { Lang } from "@/lib/langs";
import { localized } from "@/lib/langs";
// Neon Cyber Strike interface text in Cravio's five languages (level names stay as code names).

export type FlagLang = Lang;

export type FlagCopy = {
  tagline: string;
  start: string;
  level: string;
  score: string;
  best: string;
  combo: string;
  bombArm: string;
  pause: string;
  resume: string;
  crt: string;
  sound: string;
  clear: string;
  next: string;
  over: string;
  win: string;
  again: string;
  leaderboard: string;
  empty: string;
  signIn: string;
  saved: string;
  newBest: string;
  notReady: string;
  you: string;
  hintKeys: string;
  hintTouch: string;
  boss: string;
  shieldDown: string;
  newShield: string;
  ambush: string;
  close: string;
  crate: Record<"heart" | "bomb" | "power" | "shield", string>;
  enemies: string;
};

export const FLAG_COPY: Record<FlagLang, FlagCopy> = localized({
  he: {
    tagline: "20 שלבים, ספינת-אם חייזרית ומלכודות בתיבות. כמה רחוק תגיע?",
    start: "התחל משימה",
    level: "שלב",
    score: "ניקוד",
    best: "שיא",
    combo: "קומבו",
    bombArm: "לחץ שוב ל-EMP",
    pause: "השהה",
    resume: "המשך",
    crt: "מסך CRT",
    sound: "צליל",
    clear: "השלב הושלם!",
    next: "לשלב הבא",
    over: "המשחק נגמר",
    win: "הצלת את הגלקסיה!",
    again: "שחק שוב",
    leaderboard: "טבלת השיאים",
    empty: "עוד אין שיאים. היה הראשון!",
    signIn: "התחבר כדי לשמור את השיא שלך בענן",
    saved: "השיא נשמר בטבלה ☁️",
    newBest: "שיא אישי חדש!",
    notReady: "טבלת השיאים בענן תיפתח בקרוב. השיא נשמר במכשיר שלך.",
    you: "אתה",
    hintKeys: "חצים / WASD לזוז · ירי אוטומטי · רווח = EMP · P = השהיה",
    hintTouch: "גרור את האצבע כדי לזוז · ירי אוטומטי · כפתור ⚡ = EMP",
    boss: "⚠ ספינת-האם מתקרבת",
    shieldDown: "המגן קרס! תקוף עכשיו",
    newShield: "מגן חדש! ספינת-האם משנה התקפה",
    ambush: "מארב!",
    close: "סגור",
    crate: { heart: "+1 לב", bomb: "+1 EMP", power: "שדרוג נשק", shield: "מגן אנרגיה" },
    enemies: "רחפנים · מיירטי זיגזג · מפציצי חמקן",
  },
  en: {
    tagline: "20 levels, an alien mothership and booby-trapped crates. How far can you go?",
    start: "Start mission",
    level: "Level",
    score: "Score",
    best: "Best",
    combo: "Combo",
    bombArm: "Tap again for EMP",
    pause: "Pause",
    resume: "Resume",
    crt: "CRT screen",
    sound: "Sound",
    clear: "Level cleared!",
    next: "Next level",
    over: "Game over",
    win: "You saved the galaxy!",
    again: "Play again",
    leaderboard: "Leaderboard",
    empty: "No scores yet. Be the first!",
    signIn: "Sign in to save your score to the cloud",
    saved: "Score saved to the leaderboard ☁️",
    newBest: "New personal best!",
    notReady: "The cloud leaderboard opens soon. Your best is kept on this device.",
    you: "You",
    hintKeys: "Arrows / WASD to move · auto-fire · Space = EMP · P = pause",
    hintTouch: "Drag to move · auto-fire · ⚡ button = EMP",
    boss: "⚠ Mothership incoming",
    shieldDown: "Shield down! Attack now",
    newShield: "New shield! The mothership changes attack",
    ambush: "Ambush!",
    close: "Close",
    crate: { heart: "+1 heart", bomb: "+1 EMP", power: "Weapon upgrade", shield: "Energy shield" },
    enemies: "Drones · zig-zag interceptors · stealth bombers",
  },
  ar: {
    tagline: "20 مرحلة، سفينة أم فضائية وصناديق مفخخة. إلى أي مدى ستصل؟",
    start: "ابدأ المهمة",
    level: "المرحلة",
    score: "النقاط",
    best: "الأفضل",
    combo: "كومبو",
    bombArm: "اضغط مجددًا لـ EMP",
    pause: "إيقاف مؤقت",
    resume: "متابعة",
    crt: "شاشة CRT",
    sound: "الصوت",
    clear: "اكتملت المرحلة!",
    next: "المرحلة التالية",
    over: "انتهت اللعبة",
    win: "أنقذت المجرة!",
    again: "العب مجددًا",
    leaderboard: "لوحة الصدارة",
    empty: "لا توجد نتائج بعد. كن الأول!",
    signIn: "سجّل الدخول لحفظ نتيجتك في السحابة",
    saved: "تم حفظ النتيجة في لوحة الصدارة ☁️",
    newBest: "رقم قياسي شخصي جديد!",
    notReady: "لوحة الصدارة السحابية ستفتح قريبًا. أفضل نتيجة محفوظة على جهازك.",
    you: "أنت",
    hintKeys: "الأسهم / WASD للتحرك · إطلاق تلقائي · المسافة = EMP · P = إيقاف",
    hintTouch: "اسحب للتحرك · إطلاق تلقائي · زر ⚡ = EMP",
    boss: "⚠ السفينة الأم تقترب",
    shieldDown: "سقط الدرع! هاجم الآن",
    newShield: "درع جديد! السفينة الأم تغيّر هجومها",
    ambush: "كمين!",
    close: "إغلاق",
    crate: { heart: "+1 قلب", bomb: "+1 EMP", power: "ترقية السلاح", shield: "درع طاقة" },
    enemies: "طائرات مسيّرة · معترضات متعرجة · قاذفات شبحية",
  },
  ru: {
    tagline: "20 уровней, инопланетный корабль-матка и ящики-ловушки. Как далеко вы зайдёте?",
    start: "Начать миссию",
    level: "Уровень",
    score: "Очки",
    best: "Рекорд",
    combo: "Комбо",
    bombArm: "Нажмите ещё раз для ЭМИ",
    pause: "Пауза",
    resume: "Продолжить",
    crt: "Экран CRT",
    sound: "Звук",
    clear: "Уровень пройден!",
    next: "Следующий уровень",
    over: "Игра окончена",
    win: "Вы спасли галактику!",
    again: "Играть снова",
    leaderboard: "Таблица рекордов",
    empty: "Рекордов пока нет. Станьте первым!",
    signIn: "Войдите, чтобы сохранить рекорд в облаке",
    saved: "Рекорд сохранён в таблице ☁️",
    newBest: "Новый личный рекорд!",
    notReady: "Облачная таблица скоро откроется. Рекорд сохранён на устройстве.",
    you: "Вы",
    hintKeys: "Стрелки / WASD · автоогонь · Пробел = ЭМИ · P = пауза",
    hintTouch: "Ведите пальцем · автоогонь · кнопка ⚡ = ЭМИ",
    boss: "⚠ Приближается корабль-матка",
    shieldDown: "Щит пал! Атакуйте",
    newShield: "Новый щит! Корабль-матка меняет атаку",
    ambush: "Засада!",
    close: "Закрыть",
    crate: { heart: "+1 сердце", bomb: "+1 ЭМИ", power: "Усиление оружия", shield: "Энергощит" },
    enemies: "Дроны · зигзаг-перехватчики · стелс-бомбардировщики",
  },
  es: {
    tagline: "20 niveles, una nave nodriza alienígena y cajas trampa. ¿Hasta dónde llegarás?",
    start: "Iniciar misión",
    level: "Nivel",
    score: "Puntos",
    best: "Récord",
    combo: "Combo",
    bombArm: "Toca otra vez para EMP",
    pause: "Pausa",
    resume: "Continuar",
    crt: "Pantalla CRT",
    sound: "Sonido",
    clear: "¡Nivel superado!",
    next: "Siguiente nivel",
    over: "Fin del juego",
    win: "¡Salvaste la galaxia!",
    again: "Jugar otra vez",
    leaderboard: "Clasificación",
    empty: "Aún no hay récords. ¡Sé el primero!",
    signIn: "Inicia sesión para guardar tu récord en la nube",
    saved: "Récord guardado en la clasificación ☁️",
    newBest: "¡Nuevo récord personal!",
    notReady: "La clasificación en la nube abrirá pronto. Tu récord queda en este dispositivo.",
    you: "Tú",
    hintKeys: "Flechas / WASD · disparo automático · Espacio = EMP · P = pausa",
    hintTouch: "Arrastra para moverte · disparo automático · botón ⚡ = EMP",
    boss: "⚠ Se acerca la nave nodriza",
    shieldDown: "¡Escudo caído! Ataca ahora",
    newShield: "¡Nuevo escudo! La nave nodriza cambia de ataque",
    ambush: "¡Emboscada!",
    close: "Cerrar",
    crate: {
      heart: "+1 corazón",
      bomb: "+1 EMP",
      power: "Mejora de arma",
      shield: "Escudo de energía",
    },
    enemies: "Drones · interceptores en zigzag · bombarderos furtivos",
  },
});

export function flagCopy(lang: string): FlagCopy {
  return FLAG_COPY[(lang in FLAG_COPY ? lang : "en") as FlagLang];
}
