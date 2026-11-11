import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { LanguageSwitcher, useI18n } from "@/lib/i18n";

export function SettingsButton() {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState("");
  useEffect(() => {
    if (open) supabase.auth.getUser().then(({ data }) => setEmail(data.user?.email ?? ""));
  }, [open]);
  return (
    <>
      <button onClick={() => setOpen(true)} aria-label={t("הגדרות")}
        className="btn-toy bg-cream !px-3 !py-2 text-sm sm:text-base">⚙️</button>
      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/70 p-4 backdrop-blur-sm" onClick={() => setOpen(false)}>
          <div onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-3xl border border-primary/30 bg-card/85 p-6 shadow-2xl backdrop-blur-xl">
            <div className="mb-5 flex items-center justify-between">
              <h2 className="text-2xl font-display">⚙️ {t("הגדרות")}</h2>
              <button onClick={() => setOpen(false)} aria-label={t("סגירה")} className="text-xl text-muted-foreground">✕</button>
            </div>
            <section className="mb-5">
              <h3 className="mb-2 text-sm text-muted-foreground">{t("שפה")}</h3>
              <LanguageSwitcher />
            </section>
            <section className="mb-5">
              <h3 className="mb-2 text-sm text-muted-foreground">{t("חשבון")}</h3>
              <p className="truncate rounded-xl border border-border bg-background/40 px-3 py-2" dir="ltr">{email || "—"}</p>
            </section>
            <section>
              <h3 className="mb-2 text-sm text-muted-foreground">{t("קיצורי מקלדת")}</h3>
              <ul className="space-y-1 text-sm">
                <li><kbd>Enter</kbd> — {t("שליחה")}</li>
                <li><kbd>Shift+Enter</kbd> / <kbd>Ctrl</kbd> — {t("ירידת שורה")}</li>
                <li><kbd>Ctrl+Enter</kbd> — {t("עצירה")}</li>
              </ul>
            </section>
          </div>
        </div>
      )}
    </>
  );
}
