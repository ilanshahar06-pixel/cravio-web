import { useEffect, useMemo, useRef, useState } from "react";
import { useScrollFades } from "@/hooks/useScrollFades";
import { useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import {
  Code2,
  Compass,
  Gamepad2,
  History,
  Home,
  LayoutGrid,
  Map as MapIcon,
  MessageSquare,
  Plus,
  ScrollText,
  Search,
  Settings,
  Smartphone,
  Sparkles,
  type LucideIcon,
} from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { supabase } from "@/integrations/supabase/client";
import { listMyProjects } from "@/lib/projects.functions";
import { quickCopy } from "@/lib/quick/copy";
import {
  availableCommands,
  isPaletteShortcut,
  rankItems,
  runCommand,
  type CommandId,
  type PaletteItem,
} from "@/lib/quick/commands";
import { CreateCreationModal } from "@/components/CreateCreationModal";
import { SettingsDialog } from "@/components/SettingsModal";

export const OPEN_PALETTE_EVENT = "cravio:palette";

/** Opens the palette from anywhere (the header's search button). */
export function openCommandPalette() {
  window.dispatchEvent(new Event(OPEN_PALETTE_EVENT));
}

export const OPEN_CREATE_EVENT = "cravio:create";

/** Opens the new-creation templates window from anywhere (the side menu's New creation). */
export function openCreateWindow() {
  window.dispatchEvent(new Event(OPEN_CREATE_EVENT));
}

type Item = PaletteItem & { icon: LucideIcon; run: () => void };

/** ⌘K / Ctrl+K spotlight: jump to any creation, run builder actions, open pages. */
export function CommandPalette() {
  const { lang, dir, t } = useI18n();
  const c = quickCopy(lang).palette;
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const [signedIn, setSignedIn] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [commands, setCommands] = useState<CommandId[]>([]);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  useScrollFades(listRef, "y", [open, query]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (isPaletteShortcut(e)) {
        e.preventDefault();
        setOpen((o) => !o);
      }
    };
    const onOpen = () => setOpen(true);
    const onCreate = () => setCreateOpen(true);
    window.addEventListener("keydown", onKey);
    window.addEventListener(OPEN_PALETTE_EVENT, onOpen);
    window.addEventListener(OPEN_CREATE_EVENT, onCreate);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener(OPEN_PALETTE_EVENT, onOpen);
      window.removeEventListener(OPEN_CREATE_EVENT, onCreate);
    };
  }, []);

  useEffect(() => {
    if (!open) return;
    setQuery("");
    setActive(0);
    setCommands(availableCommands());
    void supabase.auth.getSession().then(({ data }) => setSignedIn(!!data.session));
    setTimeout(() => inputRef.current?.focus(), 20);
  }, [open]);

  const listFn = useServerFn(listMyProjects);
  const projects = useQuery({
    queryKey: ["projects"],
    queryFn: () => listFn(),
    enabled: open && signedIn,
    staleTime: 30_000,
  });

  const items: Item[] = useMemo(() => {
    const close = (fn: () => void) => () => {
      setOpen(false);
      fn();
    };
    const builder: { id: CommandId; label: string; icon: LucideIcon }[] = [
      { id: "phone-frame", label: c.phoneFrame, icon: Smartphone },
      { id: "export-code", label: c.exportCode, icon: Code2 },
      { id: "capabilities", label: c.capabilities, icon: Sparkles },
      { id: "rules", label: c.rules, icon: ScrollText },
      { id: "time-machine", label: c.timeMachine, icon: History },
      { id: "canvas", label: c.canvas, icon: MapIcon },
    ];
    const out: Item[] = [];
    if (signedIn)
      out.push({
        id: "new",
        label: c.newCreation,
        group: "actions",
        keywords: "new create חדש",
        icon: Plus,
        run: close(() => setCreateOpen(true)),
      });
    for (const b of builder)
      if (commands.includes(b.id))
        out.push({
          id: b.id,
          label: b.label,
          group: "actions",
          icon: b.icon,
          run: close(() => runCommand(b.id)),
        });
    if (signedIn)
      out.push({
        id: "settings",
        label: c.settings,
        group: "actions",
        keywords: "settings הגדרות",
        icon: Settings,
        run: close(() => setSettingsOpen(true)),
      });
    const pages: [string, string, LucideIcon][] = [
      ["/", c.home, Home],
      ["/projects", c.myCreations, LayoutGrid],
      ["/arcade", c.arcade, Gamepad2],
      ["/advisory", c.advisory, MessageSquare],
    ];
    for (const [to, label, icon] of pages)
      out.push({
        id: `page:${to}`,
        label,
        group: "pages",
        icon,
        run: close(() => void navigate({ to })),
      });
    for (const p of projects.data ?? [])
      out.push({
        id: `project:${p.id}`,
        label: p.name === "יצירה חדשה" ? t("יצירה חדשה") : p.name,
        group: "projects",
        icon: Compass,
        run: close(() => void navigate({ to: "/build/$projectId", params: { projectId: p.id } })),
      });
    return out;
  }, [c, commands, navigate, projects.data, signedIn, t]);

  const shown = useMemo(() => rankItems(items, query, 40), [items, query]);
  useEffect(() => setActive(0), [query]);
  useEffect(() => {
    listRef.current
      ?.querySelector<HTMLElement>(`[data-idx="${active}"]`)
      ?.scrollIntoView({ block: "nearest" });
  }, [active]);

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((a) => (shown.length ? (a + 1) % shown.length : 0));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((a) => (shown.length ? (a - 1 + shown.length) % shown.length : 0));
    } else if (e.key === "Enter") {
      e.preventDefault();
      shown[active]?.run();
    } else if (e.key === "Escape") {
      e.preventDefault();
      setOpen(false);
    }
  };

  const groups: { key: PaletteItem["group"]; label: string }[] = [
    { key: "actions", label: c.actions },
    { key: "projects", label: c.projects },
    { key: "pages", label: c.pages },
  ];

  return (
    <>
      {open && (
        <div
          className="fixed inset-0 z-[120] flex items-start justify-center bg-black/55 px-3 pt-[12vh] backdrop-blur-sm"
          onMouseDown={() => setOpen(false)}
        >
          <div
            dir={dir}
            role="dialog"
            aria-modal="true"
            aria-label={c.open}
            onMouseDown={(e) => e.stopPropagation()}
            onKeyDown={onKeyDown}
            className="w-full max-w-xl overflow-hidden rounded-2xl border border-purple-500/40 bg-[#0e0919]/90 text-foreground shadow-[0_0_50px_rgba(124,58,237,.35)] backdrop-blur-2xl animate-in fade-in zoom-in-95"
          >
            <div className="flex items-center gap-3 border-b border-foreground/10 px-4 py-3">
              <Search className="h-5 w-5 shrink-0 text-purple-700 dark:text-purple-300" aria-hidden />
              <input
                ref={inputRef}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={c.placeholder}
                aria-label={c.placeholder}
                role="combobox"
                aria-expanded="true"
                aria-controls="cravio-palette-list"
                aria-activedescendant={shown[active] ? `cp-${shown[active].id}` : undefined}
                className="min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-muted-foreground/80"
              />
              <kbd
                className="hidden rounded-md border border-foreground/15 px-1.5 py-0.5 text-[10px] text-foreground/50 sm:block"
                dir="ltr"
              >
                Esc
              </kbd>
            </div>
            <div
              ref={listRef}
              id="cravio-palette-list"
              role="listbox"
              className="max-h-[55vh] overflow-y-auto p-2"
            >
              {shown.length === 0 && (
                <p className="px-3 py-8 text-center text-sm text-foreground/50">{c.empty}</p>
              )}
              {groups.map((g) => {
                const rows = shown.filter((s) => s.group === g.key);
                if (!rows.length) return null;
                return (
                  <div key={g.key} className="mb-1">
                    <div className="px-3 pb-1 pt-2 text-[11px] font-semibold uppercase tracking-wide text-foreground/40">
                      {g.label}
                    </div>
                    {rows.map((it) => {
                      const i = shown.indexOf(it);
                      const Icon = it.icon;
                      const on = i === active;
                      return (
                        <button
                          key={it.id}
                          id={`cp-${it.id}`}
                          role="option"
                          aria-selected={on}
                          data-idx={i}
                          onMouseMove={() => setActive(i)}
                          onClick={it.run}
                          className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-start text-sm transition ${on ? "bg-gradient-to-r from-purple-600/45 to-cyan-500/25 text-white shadow-[inset_0_0_0_1px_rgba(168,85,247,.5)]" : "text-white/80 hover:bg-white/5"}`}
                        >
                          <Icon
                            className={`h-4 w-4 shrink-0 ${on ? "text-cyan-300" : "text-foreground/45"}`}
                            aria-hidden
                          />
                          <span className="min-w-0 flex-1 truncate">{it.label}</span>
                          {on && (
                            <span className="text-[10px] text-foreground/50" dir="ltr">
                              ↵
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                );
              })}
            </div>
            <div className="border-t border-foreground/10 px-4 py-2 text-[11px] text-foreground/40">
              {c.hint}
            </div>
          </div>
        </div>
      )}
      <CreateCreationModal open={createOpen} onOpenChange={setCreateOpen} />
      <SettingsDialog open={settingsOpen} onOpenChange={setSettingsOpen} />
    </>
  );
}

/** The header's magnifying-glass button. */
export function CommandPaletteButton() {
  const { lang } = useI18n();
  const c = quickCopy(lang).palette;
  const [mac, setMac] = useState(false);
  useEffect(() => setMac(/Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent)), []);
  return (
    <button
      type="button"
      onClick={openCommandPalette}
      aria-label={c.open}
      title={`${c.open} (${mac ? "⌘K" : "Ctrl+K"})`}
      className="home-glass flex h-10 items-center gap-2 rounded-full px-3 text-sm text-foreground/80 transition hover:border-primary/50 hover:text-foreground"
    >
      <Search className="h-4 w-4" aria-hidden />
      <kbd className="hidden text-[10px] text-muted-foreground md:inline" dir="ltr">
        {mac ? "⌘K" : "Ctrl K"}
      </kbd>
    </button>
  );
}
