// Core UI strings (navigation, sign-in, onboarding, common actions, appearance, voice, language
// picker) for every language. Keys are the Hebrew source strings used with t(). Generated as aligned
// rows so each language has exactly one entry per key (checked by i18n.test.ts).
//
// he/en/ar/ru/es keep their existing translations in the other tables first; these rows only fill in
// what those tables lack. Any key missing for a language falls back to English (see translate()).

import type { Lang } from "./langs";

export const CORE_KEYS = [
  "התחברות",
  "התנתקות",
  "הגדרות",
  "פרופיל",
  "שפה",
  "חיפוש שפה…",
  "לא נמצאה שפה",
  "בית",
  "יצירות",
  "ארקייד",
  "ייעוץ",
  "יצירה חדשה",
  "היצירות שלי 🎨",
  "אורח",
  "מסלול חינמי",
  "ביטול",
  "אישור",
  "סגירה",
  "חזרה",
  "המשך ←",
  "דלג",
  "נסה שוב",
  "שגיאה",
  "משהו השתבש",
  "טוען…",
  "הועתק!",
  "שיתוף",
  "שליחה",
  "ברוך הבא ל‑Cravio!",
  "מה תרצה לבנות היום עם קרביו?",
  "סיים ✨",
  "חיפוש יצירות...",
  "נקה חיפוש",
  "מראה",
  "כהה",
  "בהיר",
  "אוטומטי",
  "דבר",
  "מקשיב…",
  "עצור",
  "פרסם",
  "חזרה הביתה",
  "עודכן",
  "נמחק",
  "ניהול"
] as const;
export type CoreKey = (typeof CORE_KEYS)[number];

export const CORE_ROWS: Record<Exclude<Lang, "he">, readonly string[]> = {
  en: ["Sign in", "Log out", "Settings", "Profile", "Language", "Search languages…", "No language found", "Home", "Creations", "Arcade", "Advisory", "New creation", "My creations 🎨", "Guest", "Free plan", "Cancel", "OK", "Close", "Back", "Continue →", "Skip", "Try again", "Error", "Something went wrong", "Loading…", "Copied!", "Share", "Send", "Welcome to Cravio!", "What would you like to build with Cravio today?", "Finish ✨", "Search creations...", "Clear search", "Appearance", "Dark", "Light", "Auto", "Speak", "Listening…", "Stop", "Publish", "Back home", "Updated", "Deleted", "Admin"],
  ar: ["تسجيل الدخول", "تسجيل الخروج", "الإعدادات", "الملف الشخصي", "اللغة", "ابحث عن لغة…", "لم يتم العثور على لغة", "الرئيسية", "إبداعاتي", "أركيد", "استشارة", "إبداع جديد", "إبداعاتي 🎨", "ضيف", "الخطة المجانية", "إلغاء", "موافق", "إغلاق", "رجوع", "متابعة ←", "تخطٍّ", "حاول مرة أخرى", "خطأ", "حدث خطأ ما", "جارٍ التحميل…", "تم النسخ!", "مشاركة", "إرسال", "مرحباً بك في Cravio!", "ماذا تريد أن تبني اليوم مع Cravio؟", "إنهاء ✨", "ابحث في الإبداعات...", "مسح البحث", "المظهر", "داكن", "فاتح", "تلقائي", "تحدّث", "أستمع…", "إيقاف", "نشر", "العودة للرئيسية", "تم التحديث", "تم الحذف", "الإدارة"],
  ru: ["Войти", "Выйти", "Настройки", "Профиль", "Язык", "Поиск языка…", "Язык не найден", "Главная", "Проекты", "Аркада", "Советник", "Новый проект", "Мои проекты 🎨", "Гость", "Бесплатный план", "Отмена", "ОК", "Закрыть", "Назад", "Далее →", "Пропустить", "Попробовать снова", "Ошибка", "Что-то пошло не так", "Загрузка…", "Скопировано!", "Поделиться", "Отправить", "Добро пожаловать в Cravio!", "Что вы хотите создать сегодня с Cravio?", "Готово ✨", "Поиск творений...", "Очистить поиск", "Оформление", "Тёмная", "Светлая", "Авто", "Говорите", "Слушаю…", "Стоп", "Опубликовать", "На главную", "Обновлено", "Удалено", "Админка"],
  es: ["Iniciar sesión", "Cerrar sesión", "Ajustes", "Perfil", "Idioma", "Buscar idioma…", "No se encontró ningún idioma", "Inicio", "Creaciones", "Arcade", "Asesor", "Nueva creación", "Mis creaciones 🎨", "Invitado", "Plan gratuito", "Cancelar", "Aceptar", "Cerrar", "Atrás", "Continuar →", "Omitir", "Reintentar", "Error", "Algo salió mal", "Cargando…", "¡Copiado!", "Compartir", "Enviar", "¡Bienvenido a Cravio!", "¿Qué quieres crear hoy con Cravio?", "Terminar ✨", "Buscar creaciones...", "Borrar búsqueda", "Apariencia", "Oscuro", "Claro", "Auto", "Habla", "Escuchando…", "Detener", "Publicar", "Volver al inicio", "Actualizado", "Eliminado", "Admin"],
  zh: ["登录", "退出登录", "设置", "个人资料", "语言", "搜索语言…", "未找到语言", "首页", "作品", "游戏厅", "顾问", "新建作品", "我的作品 🎨", "访客", "免费方案", "取消", "确定", "关闭", "返回", "继续 →", "跳过", "重试", "错误", "出了点问题", "加载中…", "已复制！", "分享", "发送", "欢迎来到 Cravio！", "今天想用 Cravio 创作什么？", "完成 ✨", "搜索作品...", "清除搜索", "外观", "深色", "浅色", "自动", "说话", "正在聆听…", "停止", "发布", "返回首页", "已更新", "已删除", "管理"],
  hi: ["साइन इन करें", "लॉग आउट", "सेटिंग्स", "प्रोफ़ाइल", "भाषा", "भाषा खोजें…", "कोई भाषा नहीं मिली", "होम", "रचनाएँ", "आर्केड", "सलाह", "नई रचना", "मेरी रचनाएँ 🎨", "अतिथि", "मुफ़्त प्लान", "रद्द करें", "ठीक है", "बंद करें", "वापस", "जारी रखें →", "छोड़ें", "फिर से कोशिश करें", "त्रुटि", "कुछ गलत हो गया", "लोड हो रहा है…", "कॉपी हो गया!", "शेयर करें", "भेजें", "Cravio में आपका स्वागत है!", "आज आप Cravio के साथ क्या बनाना चाहेंगे?", "पूरा करें ✨", "रचनाएँ खोजें...", "खोज साफ़ करें", "दिखावट", "डार्क", "लाइट", "ऑटो", "बोलें", "सुन रहा है…", "रोकें", "प्रकाशित करें", "होम पर वापस", "अपडेट किया गया", "हटाया गया", "एडमिन"],
  fr: ["Se connecter", "Se déconnecter", "Paramètres", "Profil", "Langue", "Rechercher une langue…", "Aucune langue trouvée", "Accueil", "Créations", "Arcade", "Conseil", "Nouvelle création", "Mes créations 🎨", "Invité", "Offre gratuite", "Annuler", "OK", "Fermer", "Retour", "Continuer →", "Passer", "Réessayer", "Erreur", "Une erreur s'est produite", "Chargement…", "Copié !", "Partager", "Envoyer", "Bienvenue sur Cravio !", "Que voulez-vous créer aujourd'hui avec Cravio ?", "Terminer ✨", "Rechercher des créations...", "Effacer la recherche", "Apparence", "Sombre", "Clair", "Auto", "Parlez", "Écoute…", "Arrêter", "Publier", "Retour à l'accueil", "Mis à jour", "Supprimé", "Admin"],
  pt: ["Entrar", "Sair", "Configurações", "Perfil", "Idioma", "Buscar idioma…", "Nenhum idioma encontrado", "Início", "Criações", "Arcade", "Consultoria", "Nova criação", "Minhas criações 🎨", "Visitante", "Plano gratuito", "Cancelar", "OK", "Fechar", "Voltar", "Continuar →", "Pular", "Tentar novamente", "Erro", "Algo deu errado", "Carregando…", "Copiado!", "Compartilhar", "Enviar", "Bem-vindo ao Cravio!", "O que você quer criar hoje com o Cravio?", "Concluir ✨", "Buscar criações...", "Limpar busca", "Aparência", "Escuro", "Claro", "Automático", "Fale", "Ouvindo…", "Parar", "Publicar", "Voltar ao início", "Atualizado", "Excluído", "Admin"],
  de: ["Anmelden", "Abmelden", "Einstellungen", "Profil", "Sprache", "Sprache suchen…", "Keine Sprache gefunden", "Start", "Kreationen", "Arcade", "Beratung", "Neue Kreation", "Meine Kreationen 🎨", "Gast", "Gratis-Tarif", "Abbrechen", "OK", "Schließen", "Zurück", "Weiter →", "Überspringen", "Erneut versuchen", "Fehler", "Etwas ist schiefgelaufen", "Wird geladen…", "Kopiert!", "Teilen", "Senden", "Willkommen bei Cravio!", "Was möchtest du heute mit Cravio bauen?", "Fertig ✨", "Kreationen suchen...", "Suche löschen", "Darstellung", "Dunkel", "Hell", "Auto", "Sprich", "Hört zu…", "Stopp", "Veröffentlichen", "Zur Startseite", "Aktualisiert", "Gelöscht", "Admin"],
  ja: ["ログイン", "ログアウト", "設定", "プロフィール", "言語", "言語を検索…", "言語が見つかりません", "ホーム", "作品", "アーケード", "相談", "新しい作品", "マイ作品 🎨", "ゲスト", "無料プラン", "キャンセル", "OK", "閉じる", "戻る", "続ける →", "スキップ", "再試行", "エラー", "問題が発生しました", "読み込み中…", "コピーしました！", "共有", "送信", "Cravio へようこそ！", "今日は Cravio で何を作りますか？", "完了 ✨", "作品を検索...", "検索をクリア", "外観", "ダーク", "ライト", "自動", "話す", "聞いています…", "停止", "公開", "ホームに戻る", "更新しました", "削除しました", "管理"],
  ko: ["로그인", "로그아웃", "설정", "프로필", "언어", "언어 검색…", "언어를 찾을 수 없습니다", "홈", "작품", "아케이드", "상담", "새 작품", "내 작품 🎨", "게스트", "무료 플랜", "취소", "확인", "닫기", "뒤로", "계속 →", "건너뛰기", "다시 시도", "오류", "문제가 발생했습니다", "불러오는 중…", "복사했습니다!", "공유", "보내기", "Cravio에 오신 것을 환영합니다!", "오늘 Cravio로 무엇을 만들고 싶으세요?", "완료 ✨", "작품 검색...", "검색 지우기", "화면 모드", "다크", "라이트", "자동", "말하기", "듣는 중…", "중지", "게시", "홈으로", "업데이트됨", "삭제됨", "관리"],
  it: ["Accedi", "Esci", "Impostazioni", "Profilo", "Lingua", "Cerca una lingua…", "Nessuna lingua trovata", "Home", "Creazioni", "Arcade", "Consulenza", "Nuova creazione", "Le mie creazioni 🎨", "Ospite", "Piano gratuito", "Annulla", "OK", "Chiudi", "Indietro", "Continua →", "Salta", "Riprova", "Errore", "Qualcosa è andato storto", "Caricamento…", "Copiato!", "Condividi", "Invia", "Benvenuto su Cravio!", "Cosa vuoi creare oggi con Cravio?", "Fine ✨", "Cerca creazioni...", "Cancella ricerca", "Aspetto", "Scuro", "Chiaro", "Auto", "Parla", "In ascolto…", "Ferma", "Pubblica", "Torna alla home", "Aggiornato", "Eliminato", "Admin"],
  tr: ["Giriş yap", "Çıkış yap", "Ayarlar", "Profil", "Dil", "Dil ara…", "Dil bulunamadı", "Ana sayfa", "Eserler", "Arcade", "Danışman", "Yeni eser", "Eserlerim 🎨", "Misafir", "Ücretsiz plan", "İptal", "Tamam", "Kapat", "Geri", "Devam →", "Atla", "Tekrar dene", "Hata", "Bir şeyler ters gitti", "Yükleniyor…", "Kopyalandı!", "Paylaş", "Gönder", "Cravio'ya hoş geldin!", "Bugün Cravio ile ne yapmak istersin?", "Bitir ✨", "Eserlerde ara...", "Aramayı temizle", "Görünüm", "Koyu", "Açık", "Otomatik", "Konuş", "Dinliyor…", "Durdur", "Yayınla", "Ana sayfaya dön", "Güncellendi", "Silindi", "Yönetim"],
  nl: ["Inloggen", "Uitloggen", "Instellingen", "Profiel", "Taal", "Taal zoeken…", "Geen taal gevonden", "Home", "Creaties", "Arcade", "Advies", "Nieuwe creatie", "Mijn creaties 🎨", "Gast", "Gratis abonnement", "Annuleren", "OK", "Sluiten", "Terug", "Doorgaan →", "Overslaan", "Opnieuw proberen", "Fout", "Er ging iets mis", "Laden…", "Gekopieerd!", "Delen", "Verzenden", "Welkom bij Cravio!", "Wat wil je vandaag met Cravio maken?", "Klaar ✨", "Creaties zoeken...", "Zoekopdracht wissen", "Weergave", "Donker", "Licht", "Auto", "Spreek", "Luistert…", "Stoppen", "Publiceren", "Terug naar home", "Bijgewerkt", "Verwijderd", "Beheer"],
  pl: ["Zaloguj się", "Wyloguj się", "Ustawienia", "Profil", "Język", "Szukaj języka…", "Nie znaleziono języka", "Start", "Projekty", "Arcade", "Doradca", "Nowy projekt", "Moje projekty 🎨", "Gość", "Plan darmowy", "Anuluj", "OK", "Zamknij", "Wstecz", "Dalej →", "Pomiń", "Spróbuj ponownie", "Błąd", "Coś poszło nie tak", "Ładowanie…", "Skopiowano!", "Udostępnij", "Wyślij", "Witaj w Cravio!", "Co chcesz dziś zbudować z Cravio?", "Zakończ ✨", "Szukaj projektów...", "Wyczyść wyszukiwanie", "Wygląd", "Ciemny", "Jasny", "Auto", "Mów", "Słucham…", "Zatrzymaj", "Opublikuj", "Wróć do strony głównej", "Zaktualizowano", "Usunięto", "Admin"],
  uk: ["Увійти", "Вийти", "Налаштування", "Профіль", "Мова", "Пошук мови…", "Мову не знайдено", "Головна", "Проєкти", "Аркада", "Порадник", "Новий проєкт", "Мої проєкти 🎨", "Гість", "Безкоштовний план", "Скасувати", "OK", "Закрити", "Назад", "Далі →", "Пропустити", "Спробувати ще раз", "Помилка", "Щось пішло не так", "Завантаження…", "Скопійовано!", "Поділитися", "Надіслати", "Ласкаво просимо до Cravio!", "Що ви хочете створити сьогодні з Cravio?", "Готово ✨", "Пошук проєктів...", "Очистити пошук", "Вигляд", "Темна", "Світла", "Авто", "Говоріть", "Слухаю…", "Стоп", "Опублікувати", "На головну", "Оновлено", "Видалено", "Адмінка"],
  fa: ["ورود", "خروج", "تنظیمات", "نمایه", "زبان", "جستجوی زبان…", "زبانی پیدا نشد", "خانه", "ساخته‌ها", "آرکید", "مشاوره", "ساخته‌ی جدید", "ساخته‌های من 🎨", "مهمان", "طرح رایگان", "لغو", "تأیید", "بستن", "بازگشت", "ادامه ←", "رد شدن", "تلاش دوباره", "خطا", "مشکلی پیش آمد", "در حال بارگذاری…", "کپی شد!", "اشتراک‌گذاری", "ارسال", "به Cravio خوش آمدید!", "امروز می‌خواهید با Cravio چه بسازید؟", "پایان ✨", "جستجوی ساخته‌ها...", "پاک کردن جستجو", "ظاهر", "تیره", "روشن", "خودکار", "صحبت کنید", "در حال گوش دادن…", "توقف", "انتشار", "بازگشت به خانه", "به‌روزرسانی شد", "حذف شد", "مدیریت"],
  bn: ["সাইন ইন", "লগ আউট", "সেটিংস", "প্রোফাইল", "ভাষা", "ভাষা খুঁজুন…", "কোনো ভাষা পাওয়া যায়নি", "হোম", "সৃষ্টি", "আর্কেড", "পরামর্শ", "নতুন সৃষ্টি", "আমার সৃষ্টি 🎨", "অতিথি", "ফ্রি প্ল্যান", "বাতিল", "ঠিক আছে", "বন্ধ করুন", "পেছনে", "চালিয়ে যান →", "এড়িয়ে যান", "আবার চেষ্টা করুন", "ত্রুটি", "কিছু একটা ভুল হয়েছে", "লোড হচ্ছে…", "কপি হয়েছে!", "শেয়ার", "পাঠান", "Cravio-তে স্বাগতম!", "আজ Cravio দিয়ে কী বানাতে চান?", "শেষ করুন ✨", "সৃষ্টি খুঁজুন...", "খোঁজ মুছুন", "চেহারা", "ডার্ক", "লাইট", "স্বয়ংক্রিয়", "বলুন", "শুনছি…", "থামুন", "প্রকাশ করুন", "হোমে ফিরে যান", "আপডেট হয়েছে", "মুছে ফেলা হয়েছে", "অ্যাডমিন"],
  id: ["Masuk", "Keluar", "Pengaturan", "Profil", "Bahasa", "Cari bahasa…", "Bahasa tidak ditemukan", "Beranda", "Kreasi", "Arcade", "Konsultasi", "Kreasi baru", "Kreasi saya 🎨", "Tamu", "Paket gratis", "Batal", "OK", "Tutup", "Kembali", "Lanjut →", "Lewati", "Coba lagi", "Kesalahan", "Terjadi kesalahan", "Memuat…", "Tersalin!", "Bagikan", "Kirim", "Selamat datang di Cravio!", "Mau membuat apa hari ini dengan Cravio?", "Selesai ✨", "Cari kreasi...", "Hapus pencarian", "Tampilan", "Gelap", "Terang", "Otomatis", "Bicara", "Mendengarkan…", "Berhenti", "Terbitkan", "Kembali ke beranda", "Diperbarui", "Dihapus", "Admin"],
  ur: ["سائن ان", "لاگ آؤٹ", "ترتیبات", "پروفائل", "زبان", "زبان تلاش کریں…", "کوئی زبان نہیں ملی", "ہوم", "تخلیقات", "آرکیڈ", "مشاورت", "نئی تخلیق", "میری تخلیقات 🎨", "مہمان", "مفت پلان", "منسوخ کریں", "ٹھیک ہے", "بند کریں", "واپس", "جاری رکھیں ←", "چھوڑیں", "دوبارہ کوشش کریں", "خرابی", "کچھ غلط ہو گیا", "لوڈ ہو رہا ہے…", "کاپی ہو گیا!", "شیئر کریں", "بھیجیں", "Cravio میں خوش آمدید!", "آج آپ Cravio کے ساتھ کیا بنانا چاہیں گے؟", "مکمل کریں ✨", "تخلیقات تلاش کریں...", "تلاش صاف کریں", "ظاہری شکل", "ڈارک", "لائٹ", "خودکار", "بولیں", "سن رہا ہے…", "روکیں", "شائع کریں", "ہوم پر واپس", "اپ ڈیٹ ہو گیا", "حذف ہو گیا", "ایڈمن"],
  pcm: ["Sign in", "Log out", "Settings", "Profile", "Language", "Find language…", "We no see dat language", "Home", "Creations", "Arcade", "Advice", "New creation", "My creations 🎨", "Guest", "Free plan", "Cancel", "OK", "Close am", "Go back", "Continue →", "Skip am", "Try again", "Wahala", "Something don spoil", "E dey load…", "E don copy!", "Share", "Send", "Welcome to Cravio!", "Wetin you wan build with Cravio today?", "Finish ✨", "Find creations...", "Clear search", "How e go look", "Dark", "Light", "Auto", "Talk", "I dey listen…", "Stop", "Publish", "Go back home", "E don update", "E don delete", "Admin"],
  arz: ["تسجيل الدخول", "تسجيل الخروج", "الإعدادات", "البروفايل", "اللغة", "دوّر على لغة…", "مفيش لغة بالاسم ده", "الرئيسية", "إبداعاتي", "أركيد", "استشارة", "إبداع جديد", "إبداعاتي 🎨", "ضيف", "الباقة المجانية", "إلغاء", "تمام", "اقفل", "رجوع", "كمّل ←", "اتخطّى", "جرّب تاني", "غلط", "حصلت مشكلة", "بيحمّل…", "اتنسخ!", "شارك", "ابعت", "أهلاً بيك في Cravio!", "عايز تبني إيه النهارده مع Cravio؟", "خلّصت ✨", "دوّر في الإبداعات...", "امسح البحث", "الشكل", "غامق", "فاتح", "تلقائي", "اتكلم", "بسمعك…", "وقّف", "انشر", "ارجع للرئيسية", "اتحدّث", "اتمسح", "الإدارة"],
  mr: ["साइन इन करा", "लॉग आउट", "सेटिंग्ज", "प्रोफाइल", "भाषा", "भाषा शोधा…", "कोणतीही भाषा सापडली नाही", "होम", "निर्मिती", "आर्केड", "सल्ला", "नवीन निर्मिती", "माझ्या निर्मिती 🎨", "पाहुणे", "मोफत प्लॅन", "रद्द करा", "ठीक आहे", "बंद करा", "मागे", "पुढे चला →", "वगळा", "पुन्हा प्रयत्न करा", "त्रुटी", "काहीतरी चुकले", "लोड होत आहे…", "कॉपी झाले!", "शेअर करा", "पाठवा", "Cravio मध्ये आपले स्वागत आहे!", "आज Cravio सोबत तुम्हाला काय बनवायचे आहे?", "पूर्ण करा ✨", "निर्मिती शोधा...", "शोध साफ करा", "स्वरूप", "डार्क", "लाइट", "ऑटो", "बोला", "ऐकत आहे…", "थांबवा", "प्रकाशित करा", "होमवर परत", "अपडेट झाले", "हटवले", "अ‍ॅडमिन"],
  vi: ["Đăng nhập", "Đăng xuất", "Cài đặt", "Hồ sơ", "Ngôn ngữ", "Tìm ngôn ngữ…", "Không tìm thấy ngôn ngữ", "Trang chủ", "Sáng tạo", "Arcade", "Tư vấn", "Sáng tạo mới", "Sáng tạo của tôi 🎨", "Khách", "Gói miễn phí", "Hủy", "OK", "Đóng", "Quay lại", "Tiếp tục →", "Bỏ qua", "Thử lại", "Lỗi", "Đã xảy ra lỗi", "Đang tải…", "Đã sao chép!", "Chia sẻ", "Gửi", "Chào mừng đến với Cravio!", "Hôm nay bạn muốn tạo gì với Cravio?", "Hoàn tất ✨", "Tìm sáng tạo...", "Xóa tìm kiếm", "Giao diện", "Tối", "Sáng", "Tự động", "Nói", "Đang nghe…", "Dừng", "Xuất bản", "Về trang chủ", "Đã cập nhật", "Đã xóa", "Quản trị"],
  te: ["సైన్ ఇన్", "లాగ్ అవుట్", "సెట్టింగ్‌లు", "ప్రొఫైల్", "భాష", "భాషను వెతకండి…", "భాష కనబడలేదు", "హోమ్", "సృష్టులు", "ఆర్కేడ్", "సలహా", "కొత్త సృష్టి", "నా సృష్టులు 🎨", "అతిథి", "ఉచిత ప్లాన్", "రద్దు చేయి", "సరే", "మూసివేయి", "వెనుకకు", "కొనసాగించు →", "దాటవేయి", "మళ్ళీ ప్రయత్నించండి", "లోపం", "ఏదో తప్పు జరిగింది", "లోడ్ అవుతోంది…", "కాపీ అయింది!", "షేర్ చేయి", "పంపు", "Cravio కి స్వాగతం!", "ఈరోజు Cravio తో మీరు ఏమి తయారు చేయాలనుకుంటున్నారు?", "పూర్తి ✨", "సృష్టులను వెతకండి...", "శోధనను తుడిచివేయి", "రూపం", "డార్క్", "లైట్", "ఆటో", "మాట్లాడండి", "వింటోంది…", "ఆపు", "ప్రచురించు", "హోమ్‌కు తిరిగి", "అప్‌డేట్ అయింది", "తొలగించబడింది", "అడ్మిన్"],
  sw: ["Ingia", "Toka", "Mipangilio", "Wasifu", "Lugha", "Tafuta lugha…", "Hakuna lugha iliyopatikana", "Nyumbani", "Ubunifu", "Arcade", "Ushauri", "Ubunifu mpya", "Ubunifu wangu 🎨", "Mgeni", "Mpango wa bure", "Ghairi", "Sawa", "Funga", "Rudi", "Endelea →", "Ruka", "Jaribu tena", "Hitilafu", "Kuna tatizo limetokea", "Inapakia…", "Imenakiliwa!", "Shiriki", "Tuma", "Karibu Cravio!", "Ungependa kuunda nini leo na Cravio?", "Maliza ✨", "Tafuta ubunifu...", "Futa utafutaji", "Mwonekano", "Giza", "Mwanga", "Otomatiki", "Ongea", "Inasikiliza…", "Simamisha", "Chapisha", "Rudi nyumbani", "Imesasishwa", "Imefutwa", "Usimamizi"],
  ha: ["Shiga", "Fita", "Saituna", "Bayanan martaba", "Harshe", "Nemo harshe…", "Ba a sami harshe ba", "Gida", "Ayyuka", "Arcade", "Shawara", "Sabon aiki", "Ayyukana 🎨", "Baƙo", "Tsarin kyauta", "Soke", "To", "Rufe", "Koma", "Ci gaba →", "Tsallake", "Sake gwadawa", "Kuskure", "Wani abu ya faru ba daidai ba", "Ana lodawa…", "An kwafa!", "Raba", "Aika", "Barka da zuwa Cravio!", "Me kake son ginawa yau da Cravio?", "Gama ✨", "Nemo ayyuka...", "Share bincike", "Kamanni", "Duhu", "Haske", "Kai-tsaye", "Yi magana", "Ina saurare…", "Tsaya", "Wallafa", "Koma gida", "An sabunta", "An goge", "Gudanarwa"],
  "pa-PK": ["سائن ان", "لاگ آؤٹ", "سیٹنگاں", "پروفائل", "بولی", "بولی لبھو…", "کوئی بولی نئیں لبھی", "گھر", "تخلیقاں", "آرکیڈ", "صلاح", "نویں تخلیق", "میریاں تخلیقاں 🎨", "پراہنا", "مفت پلان", "منسوخ کرو", "ٹھیک اے", "بند کرو", "واپس", "جاری رکھو ←", "چھڈو", "فیر کوشش کرو", "غلطی", "کجھ غلط ہو گیا", "لوڈ ہو رہیا اے…", "کاپی ہو گیا!", "شیئر کرو", "گھلو", "Cravio وچ جی آیاں نوں!", "اج تسی Cravio نال کی بنانا چاہندے او؟", "مکمل کرو ✨", "تخلیقاں لبھو...", "تلاش صاف کرو", "شکل", "ڈارک", "لائٹ", "آپوں آپ", "بولو", "سن رہیا اے…", "روکو", "شائع کرو", "گھر واپس", "اپ ڈیٹ ہو گیا", "مٹا دتا گیا", "ایڈمن"],
  tl: ["Mag-sign in", "Mag-log out", "Mga setting", "Profile", "Wika", "Maghanap ng wika…", "Walang nahanap na wika", "Home", "Mga likha", "Arcade", "Payo", "Bagong likha", "Mga likha ko 🎨", "Bisita", "Libreng plano", "Kanselahin", "OK", "Isara", "Bumalik", "Magpatuloy →", "Laktawan", "Subukan muli", "Error", "May nangyaring mali", "Naglo-load…", "Nakopya!", "Ibahagi", "Ipadala", "Maligayang pagdating sa Cravio!", "Ano ang gusto mong buuin ngayon gamit ang Cravio?", "Tapusin ✨", "Maghanap ng likha...", "I-clear ang paghahanap", "Hitsura", "Madilim", "Maliwanag", "Awtomatiko", "Magsalita", "Nakikinig…", "Ihinto", "I-publish", "Bumalik sa home", "Na-update", "Nabura", "Admin"],
  ta: ["உள்நுழை", "வெளியேறு", "அமைப்புகள்", "சுயவிவரம்", "மொழி", "மொழியைத் தேடு…", "மொழி எதுவும் கிடைக்கவில்லை", "முகப்பு", "படைப்புகள்", "ஆர்கேட்", "ஆலோசனை", "புதிய படைப்பு", "என் படைப்புகள் 🎨", "விருந்தினர்", "இலவசத் திட்டம்", "ரத்துசெய்", "சரி", "மூடு", "பின்செல்", "தொடர் →", "தவிர்", "மீண்டும் முயல்க", "பிழை", "ஏதோ தவறு நடந்தது", "ஏற்றுகிறது…", "நகலெடுக்கப்பட்டது!", "பகிர்", "அனுப்பு", "Cravio-க்கு வரவேற்கிறோம்!", "இன்று Cravio மூலம் என்ன உருவாக்க விரும்புகிறீர்கள்?", "முடி ✨", "படைப்புகளைத் தேடு...", "தேடலை அழி", "தோற்றம்", "இருண்ட", "ஒளிர்வு", "தானியங்கி", "பேசுங்கள்", "கேட்கிறது…", "நிறுத்து", "வெளியிடு", "முகப்புக்குத் திரும்பு", "புதுப்பிக்கப்பட்டது", "நீக்கப்பட்டது", "நிர்வாகம்"],
  yue: ["登入", "登出", "設定", "個人檔案", "語言", "搜尋語言…", "搵唔到語言", "主頁", "作品", "遊戲機中心", "顧問", "新作品", "我嘅作品 🎨", "訪客", "免費計劃", "取消", "確定", "關閉", "返回", "繼續 →", "略過", "再試一次", "錯誤", "出咗啲問題", "載入緊…", "複製咗！", "分享", "傳送", "歡迎嚟到 Cravio！", "今日想用 Cravio 整啲咩？", "完成 ✨", "搜尋作品...", "清除搜尋", "外觀", "深色", "淺色", "自動", "講嘢", "聽緊…", "停止", "發佈", "返主頁", "已更新", "已刪除", "管理"],
};

/** CORE_ROWS as a t() table: Hebrew key → { lang: text }. */
export const CORE_DICT: Record<string, Partial<Record<Lang, string>>> = Object.fromEntries(
  CORE_KEYS.map((key, i) => [
    key,
    Object.fromEntries(Object.entries(CORE_ROWS).map(([code, row]) => [code, row[i]])) as Partial<Record<Lang, string>>,
  ]),
);

/** A core string in a language, outside React (Hebrew returns the key; unknown → English). */
export function coreText(key: CoreKey, lang: Lang): string {
  if (lang === "he") return key;
  const i = CORE_KEYS.indexOf(key);
  const row = (CORE_ROWS as Partial<Record<Lang, readonly string[]>>)[lang] ?? (lang === "arz" ? CORE_ROWS.ar : undefined) ?? CORE_ROWS.en;
  return row[i] || CORE_ROWS.en[i] || key;
}

const isCore = (l: string) => l === "he" || l === "en" || l === "ar" || l === "ru" || l === "es";

/**
 * Gives a copy table the core translations for languages beyond the five: each listed field is set
 * from its core key (e.g. `{ signIn: "התחברות" }`), so those languages show their own words for the
 * most visible labels instead of English. The five core languages keep their own text.
 */
export function withCore<T extends object>(
  table: Record<Lang, T>,
  fields: { [K in keyof T]?: CoreKey | ((lang: Lang) => T[K]) },
): Record<Lang, T> {
  const out = { ...table };
  for (const code of Object.keys(out) as Lang[]) {
    if (isCore(code)) continue;
    const next = { ...out[code] } as T;
    for (const [field, src] of Object.entries(fields) as [keyof T, CoreKey | ((lang: Lang) => T[keyof T])][]) {
      next[field] = (typeof src === "function" ? src(code) : coreText(src, code)) as T[keyof T];
    }
    out[code] = next;
  }
  return out;
}
