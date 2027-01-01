import { useCallback, useEffect, useMemo, useState } from "react";
import { localized } from "@/lib/langs";
import { useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import {
  KeyRound,
  LoaderCircle,
  LogOut,
  MessageSquare,
  MonitorSmartphone,
  ShieldCheck,
  Trash2,
  TriangleAlert,
} from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { ACCOUNT_PREFS_KEY, saveAccountPrefs, useAccountPrefs } from "@/lib/account-prefs";
import { deleteAllChatHistory, deleteMyAccount } from "@/lib/account.functions";
import { clearSavedConversations } from "@/lib/advisory-chat";
import { CHATS_CLEARED_EVENT } from "@/lib/device-prefs";
import {
  deviceName,
  keepOnlyThisDevice,
  readDevices,
  dedupeDevices,
  revokeDevice,
  thisDeviceId,
  type DeviceEntry,
} from "@/lib/account-sync";
import { useI18n } from "@/lib/i18n";
import { authCopy } from "@/lib/auth/copy";
import { autoLoginOn, setAutoLogin } from "@/lib/auth/session";
import { DEFAULT_ACCOUNT_PREFS } from "@/lib/prefs-core";
import type { SettingsAccount } from "./account";
import { fill, type SettingsCopy } from "./settings-copy";
import { Card, SignInPrompt, ToggleRow, dangerButton, ghostButton, inputClass, primaryButton } from "./ui";
import { groupsCopy } from "./groups-copy";

export function SecurityTab({ c, account }: { c: SettingsCopy; account: SettingsAccount | null }) {
  const { lang } = useI18n();
  if (!account) return <SignInPrompt text={groupsCopy(lang).signInAccount} cta={groupsCopy(lang).signInCta} />;
  return (
    <div className="space-y-4">
      <SignInCard />
      <HistoryCard c={c} account={account} />
      <PasswordCard c={c} account={account} />
      <DevicesCard c={c} />
      <DangerCard c={c} account={account} />
    </div>
  );
}

/** "Auto-login to saved account": on, opening Cravio resumes the session with no question. */
function SignInCard() {
  const { lang } = useI18n();
  const a = authCopy(lang);
  const [on, setOn] = useState(true);
  useEffect(() => setOn(autoLoginOn()), []);
  return (
    <Card title={a.autoLogin} icon={<KeyRound className="h-4 w-4 text-purple-700 dark:text-purple-300" />}>
      <ToggleRow
        id="cravio-auto-login"
        label={a.autoLogin}
        hint={a.autoLoginTip}
        checked={on}
        onChange={(next) => {
          setOn(next);
          setAutoLogin(next);
        }}
      />
    </Card>
  );
}

function HistoryCard({ c, account }: { c: SettingsCopy; account: SettingsAccount }) {
  const qc = useQueryClient();
  const prefs = useAccountPrefs();
  const clearFn = useServerFn(deleteAllChatHistory);
  const [confirming, setConfirming] = useState(false);
  const [deleting, setDeleting] = useState(false);

  async function setSave(on: boolean) {
    qc.setQueryData(ACCOUNT_PREFS_KEY, { ...DEFAULT_ACCOUNT_PREFS, ...prefs.data, saveChats: on });
    try {
      await saveAccountPrefs({ saveChats: on });
    } catch {
      toast.error(c.error);
    }
    void qc.invalidateQueries({ queryKey: ACCOUNT_PREFS_KEY });
  }

  async function deleteAll() {
    setDeleting(true);
    try {
      await clearFn();
      clearSavedConversations(account.id, window.localStorage);
      window.dispatchEvent(new Event(CHATS_CLEARED_EVENT));
      void qc.invalidateQueries({ queryKey: ["project"] });
      toast.success(c.deleteChatsDone);
      setConfirming(false);
    } catch {
      toast.error(c.error);
    } finally {
      setDeleting(false);
    }
  }

  return (
    <Card title={c.history} icon={<MessageSquare className="h-4 w-4 text-accent" />}>
      <ToggleRow
        id="set-save-chats"
        label={c.saveChats}
        hint={c.saveChatsHint}
        checked={prefs.data?.saveChats !== false}
        disabled={prefs.isPending}
        onChange={(on) => void setSave(on)}
      />
      {confirming ? (
        <div
          role="alertdialog"
          aria-label={c.deleteChats}
          className="space-y-3 rounded-xl border border-red-500/30 bg-red-500/[0.07] p-3"
        >
          <p className="text-sm text-red-100/90">{c.deleteChatsBody}</p>
          <div className="flex flex-wrap justify-end gap-2">
            <button
              type="button"
              className={ghostButton}
              onClick={() => setConfirming(false)}
              disabled={deleting}
            >
              {c.cancel}
            </button>
            <button
              type="button"
              className={dangerButton}
              onClick={() => void deleteAll()}
              disabled={deleting}
              autoFocus
            >
              {deleting ? (
                <LoaderCircle className="h-4 w-4 animate-spin" />
              ) : (
                <Trash2 className="h-4 w-4" />
              )}
              {c.deleteChatsConfirm}
            </button>
          </div>
        </div>
      ) : (
        <button
          type="button"
          className={`${ghostButton} text-red-200 hover:border-red-500/50`}
          onClick={() => setConfirming(true)}
        >
          <Trash2 className="h-4 w-4" />
          {c.deleteChats}
        </button>
      )}
    </Card>
  );
}

function PasswordCard({ c, account }: { c: SettingsCopy; account: SettingsAccount }) {
  const [open, setOpen] = useState(false);
  const [pw, setPw] = useState("");
  const [pw2, setPw2] = useState("");
  const [saving, setSaving] = useState(false);
  const problem =
    pw.length > 0 && pw.length < 8
      ? c.passwordShort
      : pw2.length > 0 && pw !== pw2
        ? c.passwordMismatch
        : "";

  async function save() {
    if (pw.length < 8) {
      toast.error(c.passwordShort);
      return;
    }
    if (pw !== pw2) {
      toast.error(c.passwordMismatch);
      return;
    }
    setSaving(true);
    const { error } = await supabase.auth.updateUser({ password: pw });
    setSaving(false);
    if (error) {
      toast.error(error.message || c.error);
      return;
    }
    toast.success(c.passwordSaved);
    setPw("");
    setPw2("");
    setOpen(false);
  }

  return (
    <Card
      title={c.password}
      icon={<KeyRound className="h-4 w-4 text-accent" />}
      {...(account.viaGoogle && !account.hasPassword ? { hint: c.googleNote } : {})}
    >
      {open ? (
        <form
          className="space-y-2"
          onSubmit={(e) => {
            e.preventDefault();
            void save();
          }}
        >
          {/* Lets password managers file the new password under the right account. */}
          <input type="email" autoComplete="username" value={account.email} readOnly hidden />
          <input
            type="password"
            autoComplete="new-password"
            value={pw}
            onChange={(e) => setPw(e.target.value)}
            placeholder={c.newPassword}
            aria-label={c.newPassword}
            className={inputClass}
            dir="ltr"
          />
          <input
            type="password"
            autoComplete="new-password"
            value={pw2}
            onChange={(e) => setPw2(e.target.value)}
            placeholder={c.confirmPassword}
            aria-label={c.confirmPassword}
            className={inputClass}
            dir="ltr"
          />
          {problem && (
            <p role="alert" className="text-xs text-red-300">
              {problem}
            </p>
          )}
          <div className="flex flex-wrap justify-end gap-2">
            <button
              type="button"
              className={ghostButton}
              onClick={() => {
                setOpen(false);
                setPw("");
                setPw2("");
              }}
            >
              {c.cancel}
            </button>
            <button
              type="submit"
              className={primaryButton}
              disabled={saving || !pw || !pw2 || !!problem}
            >
              {saving && <LoaderCircle className="h-4 w-4 animate-spin" />}
              {c.save}
            </button>
          </div>
        </form>
      ) : (
        <button type="button" className={ghostButton} onClick={() => setOpen(true)}>
          <KeyRound className="h-4 w-4" />
          {c.changePassword}
        </button>
      )}
      <div className="flex items-center justify-between gap-3 border-t border-foreground/10 pt-4">
        <span className="flex items-center gap-2 text-sm text-foreground/85">
          <ShieldCheck className="h-4 w-4 text-foreground/50" />
          {c.twoFactor}
        </span>
        <span className="flex shrink-0 items-center gap-1.5">
          <span
            className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${account.mfaOn ? "border border-emerald-400/40 bg-emerald-400/15 text-emerald-200" : "border border-foreground/15 bg-foreground/5 text-foreground/60"}`}
          >
            {account.mfaOn ? c.tfaOn : c.tfaOff}
          </span>
          {!account.mfaOn && (
            <span className="rounded-full border border-primary/40 bg-primary/15 px-2 py-0.5 text-[10px] font-semibold text-purple-200">
              {c.soon}
            </span>
          )}
        </span>
      </div>
    </Card>
  );
}

function DevicesCard({ c }: { c: SettingsCopy }) {
  const { locale } = useI18n();
  const [busy, setBusy] = useState<string | null>(null);
  const [devices, setDevices] = useState<DeviceEntry[]>([]);
  const [me, setMe] = useState("");
  const name = useMemo(deviceName, []);

  const load = useCallback(async () => {
    const { data } = await supabase.auth.getUser();
    setDevices(dedupeDevices(readDevices(data.user?.user_metadata), Date.now()));
  }, []);
  useEffect(() => {
    setMe(thisDeviceId());
    void load();
  }, [load]);

  const others = devices.filter((d) => d.id !== me && !d.revoked);
  const ago = (t: number) => {
    const minutes = Math.round((t - Date.now()) / 60000);
    const rtf = new Intl.RelativeTimeFormat(locale, { numeric: "auto" });
    if (Math.abs(minutes) < 60) return rtf.format(minutes, "minute");
    const hours = Math.round(minutes / 60);
    if (Math.abs(hours) < 24) return rtf.format(hours, "hour");
    return rtf.format(Math.round(hours / 24), "day");
  };

  async function signOutOthers() {
    setBusy("all");
    const { error } = await supabase.auth.signOut({ scope: "others" });
    if (!error) await keepOnlyThisDevice().catch(() => null);
    setBusy(null);
    if (error) toast.error(c.error);
    else toast.success(c.signedOutOthers);
    void load();
  }
  async function signOutOne(id: string) {
    setBusy(id);
    try {
      await revokeDevice(id);
      toast.success(c.deviceWillSignOut);
    } catch {
      toast.error(c.error);
    }
    setBusy(null);
    void load();
  }

  return (
    <Card title={c.devices} icon={<MonitorSmartphone className="h-4 w-4 text-accent" />}>
      <ul className="space-y-2">
        <li className="flex items-center gap-3 rounded-xl border border-primary/30 bg-primary/10 px-3 py-2.5">
          <MonitorSmartphone className="h-5 w-5 shrink-0 text-foreground/70" />
          <div className="min-w-0 flex-1">
            <p className="text-sm text-foreground/90">{c.thisDevice}</p>
            <p dir="ltr" className="truncate text-start text-xs text-foreground/45">
              {name}
            </p>
          </div>
          <span className="flex shrink-0 items-center gap-1.5 text-xs text-emerald-300">
            <span className="h-2 w-2 rounded-full bg-emerald-400 shadow-[0_0_8px_rgb(52_211_153)]" />
            {c.activeNow}
          </span>
        </li>
        {others.map((d) => (
          <li
            key={d.id}
            className="flex items-center gap-3 rounded-xl border border-foreground/10 bg-black/20 px-3 py-2.5"
          >
            <MonitorSmartphone className="h-5 w-5 shrink-0 text-foreground/45" />
            <div className="min-w-0 flex-1">
              <p dir="ltr" className="truncate text-start text-sm text-foreground/85">
                {d.name || "—"}
              </p>
              <p className="text-xs text-foreground/45">
                {fill(c.lastActive, { when: ago(d.lastSeen) })}
              </p>
            </div>
            <button
              type="button"
              disabled={busy !== null}
              onClick={() => void signOutOne(d.id)}
              className="flex shrink-0 items-center gap-1.5 rounded-full border border-foreground/10 px-3 py-1.5 text-xs text-foreground/75 transition hover:border-red-500/50 hover:text-red-200 disabled:opacity-50"
            >
              {busy === d.id ? (
                <LoaderCircle className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <LogOut className="h-3.5 w-3.5" />
              )}
              {c.signOutDevice}
            </button>
          </li>
        ))}
      </ul>
      {others.length === 0 && <p className="text-xs text-foreground/45">{c.noOtherDevices}</p>}
      <button
        type="button"
        className={ghostButton}
        disabled={busy !== null}
        onClick={() => void signOutOthers()}
      >
        {busy === "all" ? (
          <LoaderCircle className="h-4 w-4 animate-spin" />
        ) : (
          <LogOut className="h-4 w-4" />
        )}
        {c.signOutOthers}
      </button>
    </Card>
  );
}

/** Shown when the subscription couldn't be cancelled, so the account was kept (and not billed blindly). */
const BILLING_CANCEL_FAILED = localized({
  he: "לא הצלחנו לבטל את המנוי שלך, ולכן החשבון לא נמחק. נסו שוב בעוד רגע או בטלו את המנוי מ\"ניהול המנוי\".",
  en: "We couldn't cancel your subscription, so your account was not deleted. Try again in a moment, or cancel it from “Manage subscription”.",
  ar: "تعذّر إلغاء اشتراكك، لذلك لم يُحذف حسابك. حاول مجددًا بعد قليل أو ألغِ الاشتراك من «إدارة الاشتراك».",
  ru: "Не удалось отменить подписку, поэтому аккаунт не удалён. Попробуйте ещё раз чуть позже или отмените её в «Управление подпиской».",
  es: "No pudimos cancelar tu suscripción, así que tu cuenta no se eliminó. Inténtalo de nuevo en un momento o cancélala desde «Gestionar suscripción».",
});

function DangerCard({ c, account }: { c: SettingsCopy; account: SettingsAccount }) {
  const { lang } = useI18n();
  const deleteFn = useServerFn(deleteMyAccount);
  const [open, setOpen] = useState(false);
  const [typed, setTyped] = useState("");
  const [busy, setBusy] = useState(false);
  // The person types their display name (or email when there is no name) to confirm.
  const expected = (account.name || account.email).trim();
  const matches =
    typed.trim().toLocaleLowerCase() === expected.toLocaleLowerCase() && expected.length > 0;

  async function remove() {
    if (!matches) return;
    setBusy(true);
    try {
      await deleteFn({ data: { confirm: "DELETE" } });
      toast.success(c.accountDeleted);
      await supabase.auth.signOut().catch(() => null);
      window.location.assign("/");
    } catch (e) {
      toast.error(e instanceof Error && e.message.includes("BILLING_CANCEL_FAILED") ? BILLING_CANCEL_FAILED[lang] : c.error);
      setBusy(false);
    }
  }

  return (
    <Card title={c.danger} icon={<TriangleAlert className="h-4 w-4 text-red-400" />} tone="danger">
      <p className="text-sm leading-relaxed text-red-100/80">{c.deleteAccountBody}</p>
      {open ? (
        <form
          className="space-y-2"
          onSubmit={(e) => {
            e.preventDefault();
            void remove();
          }}
        >
          <label className="block space-y-1.5">
            <span className="text-xs text-red-100/80">
              {fill(c.typeToConfirm, { name: expected })}
            </span>
            <input
              value={typed}
              onChange={(e) => setTyped(e.target.value)}
              autoComplete="off"
              className={`${inputClass} border-red-500/30 focus:border-red-400/70 focus:ring-red-500/25`}
            />
          </label>
          <div className="flex flex-wrap justify-end gap-2">
            <button
              type="button"
              className={ghostButton}
              onClick={() => {
                setOpen(false);
                setTyped("");
              }}
              disabled={busy}
            >
              {c.cancel}
            </button>
            <button type="submit" className={dangerButton} disabled={!matches || busy}>
              {busy ? (
                <LoaderCircle className="h-4 w-4 animate-spin" />
              ) : (
                <Trash2 className="h-4 w-4" />
              )}
              {c.deleteForever}
            </button>
          </div>
        </form>
      ) : (
        <button type="button" className={dangerButton} onClick={() => setOpen(true)}>
          <Trash2 className="h-4 w-4" />
          {c.deleteAccount}
        </button>
      )}
    </Card>
  );
}
