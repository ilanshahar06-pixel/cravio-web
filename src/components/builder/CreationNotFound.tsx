import { Link } from "@tanstack/react-router";
import { FolderOpen, Sparkles, ZapOff } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { notFoundCopy } from "@/lib/not-found";
import { CravioBolt } from "@/components/brand/CravioBolt";

/** Shown in the builder when the creation is gone, not yours, or the link is broken. */
export function CreationNotFound() {
  const { lang, dir } = useI18n();
  const c = notFoundCopy(lang);
  return (
    <main dir={dir} className="flex min-h-[80dvh] items-center justify-center p-4">
      <div className="bolt-backdrop w-full max-w-md overflow-hidden rounded-3xl border border-white/10 bg-[#120d1f]/80 p-8 text-center shadow-[0_20px_60px_rgba(0,0,0,0.5),0_0_40px_rgba(124,58,237,0.15)] backdrop-blur-xl">
        <CravioBolt className="bolt-mark text-white" size="100%" />
        <div className="mx-auto grid h-20 w-20 place-items-center rounded-2xl border border-white/10 bg-white/[0.03] shadow-[inset_0_0_24px_rgba(124,58,237,0.15)]">
          <ZapOff className="h-10 w-10 text-purple-700/40 dark:text-purple-300/40" aria-hidden />
        </div>
        <h1 className="mt-6 font-display text-2xl font-bold text-white">{c.title}</h1>
        <p className="mt-2 text-sm leading-relaxed text-white/60">{c.subtitle}</p>
        <div className="mt-7 flex flex-col gap-2.5 sm:flex-row sm:justify-center">
          <Link
            to="/projects"
            className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/5 px-4 text-sm font-semibold text-white/85 transition hover:border-purple-400/40 hover:bg-white/10 hover:text-white"
          >
            <FolderOpen className="h-4 w-4" aria-hidden />
            {c.back}
          </Link>
          <Link
            to="/"
            className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-purple-600 to-cyan-500 px-4 text-sm font-bold text-white shadow-[0_0_20px_rgba(124,58,237,0.45)] transition hover:shadow-[0_0_28px_rgba(34,211,238,0.5)]"
          >
            <Sparkles className="h-4 w-4" aria-hidden />
            {c.create}
          </Link>
        </div>
      </div>
    </main>
  );
}
