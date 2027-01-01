import type { Lang } from "@/lib/i18n";
import { localized } from "@/lib/langs";

export type AuthCopy = {
  titleIn: string;
  titleUp: string;
  subIn: string;
  subUp: string;
  google: string;
  github: string;
  providerFailed: (p: string) => string;
  providerOff: (p: string) => string;
  or: string;
  email: string;
  password: string;
  signIn: string;
  signUp: string;
  toSignUp: string;
  toSignIn: string;
  wait: string;
  welcome: string;
  failed: string;
  checkTitle: string;
  checkBody: (email: string) => string;
  resend: string;
  resent: string;
  strength: [string, string, string, string, string];
  guessable: string;
  savedTitle: string;
  continueAs: (name: string) => string;
  signInAgain: string;
  autoLogin: string;
  autoLoginTip: string;
  accounts: string;
  addAccount: string;
  switchTo: (name: string) => string;
  switched: (name: string) => string;
  expired: string;
  remove: string;
  showPassword: string;
  hidePassword: string;
  backHome: string;
  tooShort: (n: number) => string;
};

export const AUTH_COPY: Record<Lang, AuthCopy> = localized({
  he: {
    titleIn: "ברוכים השבים",
    titleUp: "הצטרפות ל-Cravio",
    subIn: "מתגעגעים אליכם. נכנסים ומתחילים ליצור.",
    subUp: "משאירים אימייל וסיסמה, מאשרים במייל, ויוצרים.",
    google: "המשך עם Google",
    github: "המשך עם GitHub",
    providerFailed: (p) => `ההתחברות עם ${p} נכשלה`,
    providerOff: (p) => `ההתחברות עם ${p} עוד לא זמינה. אפשר להתחבר עם Google או עם אימייל.`,
    or: "או",
    email: "אימייל",
    password: "סיסמה",
    signIn: "התחברות",
    signUp: "יצירת חשבון",
    toSignUp: "אין עדיין חשבון? הצטרפו",
    toSignIn: "כבר יש חשבון? התחברו",
    wait: "רגע…",
    welcome: "ברוכים הבאים 👋",
    failed: "משהו השתבש",
    checkTitle: "בדקו את המייל ✉️",
    checkBody: (e) => `שלחנו קישור אימות אל ${e}. לוחצים עליו, וזהו: אתם בפנים.`,
    resend: "שליחה חוזרת",
    resent: "שלחנו שוב",
    strength: ["קלה מאוד לניחוש", "חלשה", "סבירה", "טובה", "חזקה"],
    guessable: "סיסמה זו ניתנת לניחוש – כניסה על אחריותך",
    savedTitle: "חשבונות במכשיר הזה",
    continueAs: (n) => `המשך בתור ${n}`,
    signInAgain: "צריך להתחבר שוב",
    autoLogin: "התחברות אוטומטית לחשבון שמור",
    autoLoginTip: "כשפותחים את Cravio, ממשיכים ישר לחשבון בלי לשאול.",
    accounts: "החלפת חשבון",
    addAccount: "הוספת חשבון",
    switchTo: (n) => `מעבר אל ${n}`,
    switched: (n) => `עברת אל ${n}`,
    expired: "החיבור של החשבון הזה פג. התחברו אליו שוב.",
    remove: "הסרה מהמכשיר",
    showPassword: "הצגת הסיסמה",
    hidePassword: "הסתרת הסיסמה",
    backHome: "חזרה לדף הבית",
    tooShort: (n) => `לפחות ${n} תווים`,
  },
  en: {
    titleIn: "Welcome back",
    titleUp: "Join Cravio",
    subIn: "We missed you. Sign in and start creating.",
    subUp: "Leave an email and password, confirm by email, and create.",
    google: "Continue with Google",
    github: "Continue with GitHub",
    providerFailed: (p) => `Signing in with ${p} failed`,
    providerOff: (p) => `Signing in with ${p} is not available yet. You can use Google or email.`,
    or: "or",
    email: "Email",
    password: "Password",
    signIn: "Sign in",
    signUp: "Create account",
    toSignUp: "No account yet? Join",
    toSignIn: "Already have an account? Sign in",
    wait: "One moment…",
    welcome: "Welcome 👋",
    failed: "Something went wrong",
    checkTitle: "Check your email ✉️",
    checkBody: (e) => `We sent a verification link to ${e}. Tap it and you're in.`,
    resend: "Send again",
    resent: "Sent again",
    strength: ["Very easy to guess", "Weak", "Fair", "Good", "Strong"],
    guessable: "This password can be guessed – sign up at your own risk",
    savedTitle: "Accounts on this device",
    continueAs: (n) => `Continue as ${n}`,
    signInAgain: "Needs a new sign-in",
    autoLogin: "Auto-login to saved account",
    autoLoginTip: "Opening Cravio goes straight to your account, no questions.",
    accounts: "Switch account",
    addAccount: "Add account",
    switchTo: (n) => `Switch to ${n}`,
    switched: (n) => `Switched to ${n}`,
    expired: "This account's sign-in expired. Sign in to it again.",
    remove: "Remove from device",
    showPassword: "Show password",
    hidePassword: "Hide password",
    backHome: "Back to home",
    tooShort: (n) => `At least ${n} characters`,
  },
  ar: {
    titleIn: "مرحبًا بعودتك",
    titleUp: "انضم إلى Cravio",
    subIn: "اشتقنا إليك. سجّل الدخول وابدأ الإبداع.",
    subUp: "أدخل بريدك وكلمة مرور، أكّد عبر البريد، وابدأ.",
    google: "المتابعة مع Google",
    github: "المتابعة مع GitHub",
    providerFailed: (p) => `فشل تسجيل الدخول عبر ${p}`,
    providerOff: (p) => `تسجيل الدخول عبر ${p} غير متاح بعد. يمكنك استخدام Google أو البريد الإلكتروني.`,
    or: "أو",
    email: "البريد الإلكتروني",
    password: "كلمة المرور",
    signIn: "تسجيل الدخول",
    signUp: "إنشاء حساب",
    toSignUp: "ليس لديك حساب؟ انضم",
    toSignIn: "لديك حساب؟ سجّل الدخول",
    wait: "لحظة…",
    welcome: "أهلًا بك 👋",
    failed: "حدث خطأ ما",
    checkTitle: "تحقق من بريدك ✉️",
    checkBody: (e) => `أرسلنا رابط تأكيد إلى ${e}. اضغط عليه وستدخل.`,
    resend: "إرسال مجددًا",
    resent: "أُرسل مجددًا",
    strength: ["سهلة التخمين جدًا", "ضعيفة", "مقبولة", "جيدة", "قوية"],
    guessable: "يمكن تخمين كلمة المرور هذه – التسجيل على مسؤوليتك",
    savedTitle: "الحسابات على هذا الجهاز",
    continueAs: (n) => `المتابعة باسم ${n}`,
    signInAgain: "يلزم تسجيل الدخول مجددًا",
    autoLogin: "تسجيل الدخول التلقائي إلى الحساب المحفوظ",
    autoLoginTip: "عند فتح Cravio تدخل مباشرة إلى حسابك دون أسئلة.",
    accounts: "تبديل الحساب",
    addAccount: "إضافة حساب",
    switchTo: (n) => `التبديل إلى ${n}`,
    switched: (n) => `تم التبديل إلى ${n}`,
    expired: "انتهت صلاحية دخول هذا الحساب. سجّل الدخول إليه مجددًا.",
    remove: "إزالة من الجهاز",
    showPassword: "إظهار كلمة المرور",
    hidePassword: "إخفاء كلمة المرور",
    backHome: "العودة إلى الرئيسية",
    tooShort: (n) => `${n} أحرف على الأقل`,
  },
  ru: {
    titleIn: "С возвращением",
    titleUp: "Присоединяйтесь к Cravio",
    subIn: "Мы скучали. Входите и создавайте.",
    subUp: "Почта и пароль, подтверждение по письму — и вперёд.",
    google: "Продолжить с Google",
    github: "Продолжить с GitHub",
    providerFailed: (p) => `Не удалось войти через ${p}`,
    providerOff: (p) => `Вход через ${p} пока недоступен. Войдите через Google или по почте.`,
    or: "или",
    email: "Почта",
    password: "Пароль",
    signIn: "Войти",
    signUp: "Создать аккаунт",
    toSignUp: "Нет аккаунта? Присоединяйтесь",
    toSignIn: "Уже есть аккаунт? Войти",
    wait: "Секунду…",
    welcome: "Добро пожаловать 👋",
    failed: "Что-то пошло не так",
    checkTitle: "Проверьте почту ✉️",
    checkBody: (e) => `Мы отправили ссылку для подтверждения на ${e}. Нажмите её — и вы внутри.`,
    resend: "Отправить снова",
    resent: "Отправлено снова",
    strength: ["Очень легко угадать", "Слабый", "Средний", "Хороший", "Сильный"],
    guessable: "Этот пароль можно угадать – регистрация на ваш риск",
    savedTitle: "Аккаунты на этом устройстве",
    continueAs: (n) => `Продолжить как ${n}`,
    signInAgain: "Нужно войти снова",
    autoLogin: "Автовход в сохранённый аккаунт",
    autoLoginTip: "Cravio сразу открывает ваш аккаунт, без вопросов.",
    accounts: "Сменить аккаунт",
    addAccount: "Добавить аккаунт",
    switchTo: (n) => `Перейти в ${n}`,
    switched: (n) => `Вы перешли в ${n}`,
    expired: "Вход в этот аккаунт истёк. Войдите в него снова.",
    remove: "Убрать с устройства",
    showPassword: "Показать пароль",
    hidePassword: "Скрыть пароль",
    backHome: "На главную",
    tooShort: (n) => `Минимум ${n} символов`,
  },
  es: {
    titleIn: "Bienvenido de nuevo",
    titleUp: "Únete a Cravio",
    subIn: "Te extrañamos. Entra y empieza a crear.",
    subUp: "Deja un email y contraseña, confirma por correo y crea.",
    google: "Continuar con Google",
    github: "Continuar con GitHub",
    providerFailed: (p) => `No se pudo entrar con ${p}`,
    providerOff: (p) => `Entrar con ${p} aún no está disponible. Usa Google o tu correo.`,
    or: "o",
    email: "Correo electrónico",
    password: "Contraseña",
    signIn: "Entrar",
    signUp: "Crear cuenta",
    toSignUp: "¿Sin cuenta? Únete",
    toSignIn: "¿Ya tienes cuenta? Entra",
    wait: "Un momento…",
    welcome: "Bienvenido 👋",
    failed: "Algo salió mal",
    checkTitle: "Revisa tu correo ✉️",
    checkBody: (e) => `Enviamos un enlace de verificación a ${e}. Tócalo y listo.`,
    resend: "Reenviar",
    resent: "Reenviado",
    strength: ["Muy fácil de adivinar", "Débil", "Aceptable", "Buena", "Fuerte"],
    guessable: "Esta contraseña se puede adivinar – regístrate bajo tu responsabilidad",
    savedTitle: "Cuentas en este dispositivo",
    continueAs: (n) => `Continuar como ${n}`,
    signInAgain: "Necesita entrar de nuevo",
    autoLogin: "Inicio automático en la cuenta guardada",
    autoLoginTip: "Al abrir Cravio entras directo a tu cuenta, sin preguntas.",
    accounts: "Cambiar de cuenta",
    addAccount: "Añadir cuenta",
    switchTo: (n) => `Cambiar a ${n}`,
    switched: (n) => `Cambiaste a ${n}`,
    expired: "El acceso a esta cuenta caducó. Entra de nuevo.",
    remove: "Quitar del dispositivo",
    showPassword: "Mostrar contraseña",
    hidePassword: "Ocultar contraseña",
    backHome: "Volver al inicio",
    tooShort: (n) => `Al menos ${n} caracteres`,
  },
});

export const authCopy = (lang: Lang): AuthCopy => AUTH_COPY[lang] ?? AUTH_COPY.en;
