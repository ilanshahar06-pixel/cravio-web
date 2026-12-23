import { useEffect, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Check, Globe, ImagePlus, LoaderCircle, Palette, Trash2, UserRound } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { LANGS, useI18n } from "@/lib/i18n";
import { updateDisplayName } from "@/lib/account.functions";
import {
  BANNER_COLORS,
  MAX_DISPLAY_NAME,
  avatarFromMetadata,
  bannerFromMetadata,
  cleanDisplayName,
} from "@/lib/prefs-core";
import { removePictures, storageMissing, uploadPicture, type SettingsAccount } from "./account";
import { isUploadableImage, toJpeg } from "./image";
import type { SettingsCopy } from "./settings-copy";
import { Card, ghostButton, inputClass, primaryButton } from "./ui";

export function ProfileTab({ c, account }: { c: SettingsCopy; account: SettingsAccount | null }) {
  const { lang, setLang } = useI18n();
  return (
    <div className="space-y-4">
      {account ? (
        <IdentityCards c={c} account={account} />
      ) : (
        <p className="rounded-2xl border border-foreground/10 bg-foreground/[0.04] p-4 text-sm text-foreground/60">
          {c.signInFirst}
        </p>
      )}
      <Card
        title={c.language}
        icon={<Globe className="h-4 w-4 text-accent" />}
        hint={c.languageHint}
      >
        <div
          role="radiogroup"
          aria-label={c.language}
          className="grid grid-cols-2 gap-2 sm:grid-cols-3"
        >
          {LANGS.map((l) => {
            const on = l.code === lang;
            return (
              <button
                key={l.code}
                type="button"
                role="radio"
                aria-checked={on}
                onClick={() => setLang(l.code)}
                className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2.5 text-sm transition ${
                  on
                    ? "border-primary/60 bg-primary/20 text-white shadow-[0_0_20px_-8px_var(--primary)]"
                    : "border-foreground/10 bg-black/20 text-foreground/70 hover:border-foreground/25 hover:text-foreground"
                }`}
              >
                <span dir={l.dir} className="flex items-center gap-2">
                  <span aria-hidden>{l.flag}</span>
                  {l.label}
                </span>
                {on && <Check className="h-4 w-4 shrink-0 text-primary" />}
              </button>
            );
          })}
        </div>
      </Card>
    </div>
  );
}

function IdentityCards({ c, account }: { c: SettingsCopy; account: SettingsAccount }) {
  const qc = useQueryClient();
  const saveNameFn = useServerFn(updateDisplayName);
  const [name, setName] = useState(account.name);
  const [savingName, setSavingName] = useState(false);
  const [busy, setBusy] = useState<"avatar" | "banner" | null>(null);
  const avatarInput = useRef<HTMLInputElement>(null);
  const bannerInput = useRef<HTMLInputElement>(null);
  useEffect(() => setName(account.name), [account.name]);

  const avatar = avatarFromMetadata(account.metadata);
  const banner = bannerFromMetadata(account.metadata);
  const cleaned = cleanDisplayName(name);
  const nameChanged = cleaned !== account.name;

  function refresh() {
    // Headers, the side menu and the profile card all read the name and picture.
    void qc.invalidateQueries();
  }

  async function saveName() {
    if (!cleaned) {
      toast.error(c.nameInvalid);
      return;
    }
    setSavingName(true);
    try {
      await saveNameFn({ data: { name: cleaned } });
      toast.success(c.saved);
      refresh();
    } catch (e) {
      const msg = e instanceof Error ? e.message : "";
      toast.error(
        msg.includes("reserved_name")
          ? c.nameReserved
          : msg.includes("invalid_name")
            ? c.nameInvalid
            : c.error,
      );
    } finally {
      setSavingName(false);
    }
  }

  async function upload(kind: "avatar" | "banner", file: File | undefined) {
    if (!file) return;
    if (!isUploadableImage(file)) {
      toast.error(c.imageOnly);
      return;
    }
    setBusy(kind);
    try {
      const blob = kind === "avatar" ? await toJpeg(file, 256, 256) : await toJpeg(file, 1200, 400);
      const url = await uploadPicture(account.id, kind, blob);
      const data =
        kind === "avatar"
          ? { cravio_avatar_url: url }
          : { cravio_banner: { color: banner.color, url } };
      const { error } = await supabase.auth.updateUser({ data });
      if (error) throw error;
      toast.success(c.saved);
      refresh();
    } catch (e) {
      toast.error(storageMissing(e) ? c.uploadNotReady : c.uploadFailed);
    } finally {
      setBusy(null);
    }
  }

  async function clearPicture(kind: "avatar" | "banner") {
    setBusy(kind);
    try {
      const data =
        kind === "avatar"
          ? { cravio_avatar_url: null }
          : { cravio_banner: { color: banner.color } };
      const { error } = await supabase.auth.updateUser({ data });
      if (error) throw error;
      await removePictures(account.id, kind);
      refresh();
    } catch {
      toast.error(c.error);
    } finally {
      setBusy(null);
    }
  }

  async function pickColor(color: string) {
    const { error } = await supabase.auth.updateUser({
      data: { cravio_banner: banner.url ? { color, url: banner.url } : { color } },
    });
    if (error) toast.error(c.error);
    else refresh();
  }

  const initial = (account.name || "?").charAt(0).toUpperCase();

  return (
    <>
      {/* Live preview of the creator header: banner, picture and name together. */}
      <div className="overflow-hidden rounded-2xl border border-foreground/10">
        <div
          className="relative h-24 sm:h-28"
          style={{
            backgroundColor: banner.color,
            backgroundImage: banner.url
              ? `url("${banner.url}")`
              : `linear-gradient(135deg, ${banner.color}, #0e0919)`,
            backgroundSize: "cover",
            backgroundPosition: "center",
          }}
        />
        <div className="flex items-end gap-3 bg-foreground/[0.04] px-4 pb-4">
          <div className="-mt-9 shrink-0">
            {avatar ? (
              <img
                src={avatar}
                alt=""
                className="h-[72px] w-[72px] rounded-full object-cover ring-4 ring-[#0e0919]"
              />
            ) : (
              <span className="grid h-[72px] w-[72px] place-items-center rounded-full bg-primary text-2xl font-bold text-primary-foreground ring-4 ring-[#0e0919]">
                {initial}
              </span>
            )}
          </div>
          <div className="min-w-0 pt-2">
            <p className="truncate font-semibold text-foreground">{cleaned || account.name}</p>
            <p dir="ltr" className="truncate text-xs text-foreground/50">
              {account.email}
            </p>
          </div>
        </div>
      </div>

      <Card
        title={c.displayName}
        icon={<UserRound className="h-4 w-4 text-accent" />}
        hint={c.displayNameHint}
      >
        <form
          className="flex flex-col gap-2 sm:flex-row"
          onSubmit={(e) => {
            e.preventDefault();
            void saveName();
          }}
        >
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={MAX_DISPLAY_NAME}
            aria-label={c.displayName}
            className={inputClass}
          />
          <button
            type="submit"
            disabled={!nameChanged || savingName}
            className={`${primaryButton} shrink-0`}
          >
            {savingName ? (
              <LoaderCircle className="h-4 w-4 animate-spin" />
            ) : (
              <Check className="h-4 w-4" />
            )}
            {c.save}
          </button>
        </form>
      </Card>

      <Card
        title={c.avatar}
        icon={<ImagePlus className="h-4 w-4 text-accent" />}
        hint={c.avatarHint}
      >
        <input
          ref={avatarInput}
          type="file"
          accept="image/png,image/jpeg,image/webp,image/gif"
          className="hidden"
          onChange={(e) => {
            void upload("avatar", e.target.files?.[0]);
            e.target.value = "";
          }}
        />
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            className={ghostButton}
            disabled={busy !== null}
            onClick={() => avatarInput.current?.click()}
          >
            {busy === "avatar" ? (
              <LoaderCircle className="h-4 w-4 animate-spin" />
            ) : (
              <ImagePlus className="h-4 w-4" />
            )}
            {c.upload}
          </button>
          {typeof account.metadata.cravio_avatar_url === "string" && (
            <button
              type="button"
              className={ghostButton}
              disabled={busy !== null}
              onClick={() => void clearPicture("avatar")}
            >
              <Trash2 className="h-4 w-4" />
              {c.remove}
            </button>
          )}
        </div>
      </Card>

      <Card title={c.banner} icon={<Palette className="h-4 w-4 text-accent" />} hint={c.bannerHint}>
        <input
          ref={bannerInput}
          type="file"
          accept="image/png,image/jpeg,image/webp,image/gif"
          className="hidden"
          onChange={(e) => {
            void upload("banner", e.target.files?.[0]);
            e.target.value = "";
          }}
        />
        <div className="flex flex-wrap items-center gap-2">
          {BANNER_COLORS.map((color) => (
            <button
              key={color}
              type="button"
              aria-label={color}
              aria-pressed={banner.color === color}
              onClick={() => void pickColor(color)}
              className={`h-8 w-8 rounded-full border-2 transition ${banner.color === color ? "scale-110 border-white" : "border-foreground/20 hover:border-foreground/60"}`}
              style={{ backgroundColor: color }}
            />
          ))}
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            className={ghostButton}
            disabled={busy !== null}
            onClick={() => bannerInput.current?.click()}
          >
            {busy === "banner" ? (
              <LoaderCircle className="h-4 w-4 animate-spin" />
            ) : (
              <ImagePlus className="h-4 w-4" />
            )}
            {c.upload}
          </button>
          {banner.url && (
            <button
              type="button"
              className={ghostButton}
              disabled={busy !== null}
              onClick={() => void clearPicture("banner")}
            >
              <Trash2 className="h-4 w-4" />
              {c.remove}
            </button>
          )}
        </div>
      </Card>
    </>
  );
}
