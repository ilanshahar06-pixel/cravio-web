import { useState } from "react";
import { SITE_ORIGIN } from "@/lib/share-page";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import {
  Check,
  ChevronDown,
  Copy,
  ExternalLink,
  FolderInput,
  Pin,
  PinOff,
  Info,
  Share2,
  ImageIcon,
  Link2,
  LoaderCircle,
  MoreHorizontal,
  Pencil,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { deleteProject, duplicateProject, updateProject } from "@/lib/projects.functions";
import { useCreatorAccount } from "@/lib/creator-account";
import { ShareSheet } from "@/components/ShareSheet";
import { useI18n, type Lang } from "@/lib/i18n";
import { creationLink, type CardProject } from "@/lib/creation-link";
import { CoverDialog } from "@/components/CoverDialog";
import { localized } from "@/lib/langs";
import { currentFolderLabel } from "@/lib/project-card";

const COPY: Record<
  Lang,
  {
    more: string;
    share: string;
    specs: string;
    deleted: string;
    copyLink: string;
    rename: string;
    duplicate: string;
    cover: string;
    openFull: string;
    remove: string;
    copied: string;
    copiedPrivate: string;
    copyFailed: string;
    renameTitle: string;
    save: string;
    cancel: string;
    renamed: string;
    duplicated: string;
    copySuffix: string;
    deleteTitle: string;
    deleteBody: string;
    deleteConfirm: string;
    error: string;
  }
> = localized({
  he: {
    more: "אפשרויות נוספות",
    share: "שיתוף",
    specs: "מפרט מלא",
    deleted: "היצירה נמחקה",
    copyLink: "העתק קישור",
    rename: "שנה שם",
    duplicate: "שכפל יצירה",
    cover: "שנה תמונת קאבר",
    openFull: "פתח בחלון מלא",
    remove: "מחק יצירה",
    copied: "הקישור הועתק",
    copiedPrivate: "הקישור הועתק. רק אתה יכול לפתוח אותו עד שתשתף או תפרסם את היצירה.",
    copyFailed: "לא הצלחתי להעתיק את הקישור",
    renameTitle: "שינוי שם היצירה",
    save: "שמירה",
    cancel: "ביטול",
    renamed: "השם עודכן",
    duplicated: "היצירה שוכפלה",
    copySuffix: "(עותק)",
    deleteTitle: "למחוק את היצירה?",
    deleteBody: "״{name}״ תימחק לצמיתות, כולל כל הגרסאות. אי אפשר לבטל.",
    deleteConfirm: "מחק לצמיתות",
    error: "משהו השתבש, נסה שוב",
  },
  en: {
    more: "More options",
    share: "Share",
    specs: "Full specs",
    deleted: "Creation deleted",
    copyLink: "Copy link",
    rename: "Rename",
    duplicate: "Duplicate creation",
    cover: "Change cover",
    openFull: "Open in new tab",
    remove: "Delete creation",
    copied: "Link copied",
    copiedPrivate: "Link copied. Only you can open it until you share or publish the creation.",
    copyFailed: "Couldn't copy the link",
    renameTitle: "Rename creation",
    save: "Save",
    cancel: "Cancel",
    renamed: "Name updated",
    duplicated: "Creation duplicated",
    copySuffix: "(copy)",
    deleteTitle: "Delete this creation?",
    deleteBody: "“{name}” will be deleted forever, with all its versions. This can't be undone.",
    deleteConfirm: "Delete forever",
    error: "Something went wrong, try again",
  },
  ar: {
    more: "خيارات إضافية",
    share: "مشاركة",
    specs: "المواصفات الكاملة",
    deleted: "تم حذف العمل",
    copyLink: "نسخ الرابط",
    rename: "إعادة التسمية",
    duplicate: "تكرار العمل",
    cover: "تغيير صورة الغلاف",
    openFull: "فتح في نافذة كاملة",
    remove: "حذف العمل",
    copied: "تم نسخ الرابط",
    copiedPrivate: "تم نسخ الرابط. أنت فقط يمكنك فتحه حتى تشارك العمل أو تنشره.",
    copyFailed: "تعذّر نسخ الرابط",
    renameTitle: "إعادة تسمية العمل",
    save: "حفظ",
    cancel: "إلغاء",
    renamed: "تم تحديث الاسم",
    duplicated: "تم تكرار العمل",
    copySuffix: "(نسخة)",
    deleteTitle: "حذف هذا العمل؟",
    deleteBody: "سيُحذف «{name}» نهائيًا مع كل نسخه. لا يمكن التراجع.",
    deleteConfirm: "احذف نهائيًا",
    error: "حدث خطأ، حاول مجددًا",
  },
  ru: {
    more: "Ещё",
    share: "Поделиться",
    specs: "Характеристики",
    deleted: "Работа удалена",
    copyLink: "Копировать ссылку",
    rename: "Переименовать",
    duplicate: "Дублировать",
    cover: "Сменить обложку",
    openFull: "Открыть в новой вкладке",
    remove: "Удалить работу",
    copied: "Ссылка скопирована",
    copiedPrivate:
      "Ссылка скопирована. Открыть её можешь только ты, пока не поделишься работой или не опубликуешь её.",
    copyFailed: "Не удалось скопировать ссылку",
    renameTitle: "Переименовать работу",
    save: "Сохранить",
    cancel: "Отмена",
    renamed: "Название обновлено",
    duplicated: "Работа продублирована",
    copySuffix: "(копия)",
    deleteTitle: "Удалить эту работу?",
    deleteBody: "«{name}» будет удалена навсегда, со всеми версиями. Отменить нельзя.",
    deleteConfirm: "Удалить навсегда",
    error: "Что-то пошло не так, попробуй ещё раз",
  },
  es: {
    more: "Más opciones",
    share: "Compartir",
    specs: "Ficha completa",
    deleted: "Creación eliminada",
    copyLink: "Copiar enlace",
    rename: "Cambiar nombre",
    duplicate: "Duplicar creación",
    cover: "Cambiar portada",
    openFull: "Abrir en pestaña nueva",
    remove: "Eliminar creación",
    copied: "Enlace copiado",
    copiedPrivate:
      "Enlace copiado. Solo tú puedes abrirlo hasta que compartas o publiques la creación.",
    copyFailed: "No se pudo copiar el enlace",
    renameTitle: "Cambiar el nombre",
    save: "Guardar",
    cancel: "Cancelar",
    renamed: "Nombre actualizado",
    duplicated: "Creación duplicada",
    copySuffix: "(copia)",
    deleteTitle: "¿Eliminar esta creación?",
    deleteBody:
      "«{name}» se eliminará para siempre, con todas sus versiones. No se puede deshacer.",
    deleteConfirm: "Eliminar para siempre",
    error: "Algo salió mal, inténtalo de nuevo",
  },
});

async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

// Finger-sized rows on touch screens (44px), compact with a mouse.
const itemClass =
  "min-h-11 cursor-pointer gap-2.5 rounded-lg px-2.5 py-2 text-sm text-white/80 focus:bg-white/10 focus:text-white data-[highlighted]:bg-white/10 data-[highlighted]:text-white sm:min-h-9";
const sepClass = "mx-1 my-1 bg-white/[0.07]";

/**
 * The "•••" menu of a creation, wherever it appears (My Creations, Arcade, a creator's profile, the
 * published page). Its owner gets every action: copy link, rename, duplicate, cover, open full,
 * share and delete. Anyone else gets only the safe public ones: copy link, open full, share, specs.
 * Clicks inside never reach the card around it (which may open the builder).
 */
export function ProjectCardMenu({
  project,
  displayName,
  ownerId,
  onDelete,
  onDeleted,
  onShare,
  onSpecs,
  onOpenFull,
  organize,
  triggerClassName,
}: {
  project: CardProject & { cover_url?: string | null };
  /** The name as shown on the card (translated when it is the default name). */
  displayName: string;
  /** Who owns it. Left out on the person's own list (My Creations): they own it. */
  ownerId?: string;
  /** The list's own delete (My Creations); without it the menu deletes by itself. */
  onDelete?: (id: string) => void;
  /** After the menu deleted the creation by itself. */
  onDeleted?: () => void;
  /** A share window of the page's own; without it the menu opens the share sheet itself. */
  onShare?: () => void;
  /** Shows "Full specs" (published creations). */
  onSpecs?: () => void;
  /** In place of opening a new tab (the published page goes full screen instead). */
  onOpenFull?: () => void;
  /** My Creations only: pin and folder actions (kept on this device). */
  organize?: {
    pinned: boolean;
    folderId: string | null;
    folders: { id: string; label: string }[];
    labels: { pin: string; unpin: string; moveTo: string; noFolder: string };
    onTogglePin: () => void;
    onMove: (folderId: string | null) => void;
  };
  triggerClassName?: string;
}) {
  const { lang, dir } = useI18n();
  const c = COPY[lang] ?? COPY.en;
  const qc = useQueryClient();
  const renameFn = useServerFn(updateProject);
  const duplicateFn = useServerFn(duplicateProject);
  const [renaming, setRenaming] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [covering, setCovering] = useState(false);
  const [name, setName] = useState(displayName);
  const [sharing, setSharing] = useState(false);
  // The folder list folds out inside the menu (works by touch, never off-screen like a side sub-menu).
  const [foldersOpen, setFoldersOpen] = useState(false);
  const { data: viewerId = null } = useCreatorAccount();
  const isOwner = ownerId === undefined || (!!viewerId && viewerId === ownerId);
  const deleteFn = useServerFn(deleteProject);
  const refresh = () => {
    for (const key of [["projects"], ["published-games"], ["creator-profile"], ["project", project.id]])
      void qc.invalidateQueries({ queryKey: key });
  };
  const remove = useMutation({
    mutationFn: () => deleteFn({ data: { id: project.id } }),
    onSuccess: () => {
      refresh();
      toast.success(c.deleted);
      onDeleted?.();
    },
    onError: () => toast.error(c.error),
  });

  const rename = useMutation({
    mutationFn: (next: string) => renameFn({ data: { id: project.id, name: next } }),
    onSuccess: () => {
      refresh();
      toast.success(c.renamed);
      setRenaming(false);
    },
    onError: () => toast.error(c.error),
  });

  const duplicate = useMutation({
    mutationFn: () =>
      duplicateFn({
        data: { id: project.id, name: `${displayName} ${c.copySuffix}`.slice(0, 120) },
      }),
    onSuccess: () => {
      refresh();
      toast.success(c.duplicated);
    },
    onError: () => toast.error(c.error),
  });

  async function copyLink() {
    const { url, isPublic } = creationLink(project, SITE_ORIGIN);
    if (await copyText(url)) toast.success(isPublic ? c.copied : c.copiedPrivate);
    else toast.error(c.copyFailed);
  }

  function openFull() {
    if (onOpenFull) return onOpenFull();
    const { url } = creationLink(project, window.location.origin);
    window.open(url, "_blank", "noopener,noreferrer");
  }

  const trimmed = name.replace(/\s+/g, " ").trim();

  return (
    // Portaled menus and dialogs still bubble React events to the card, so they stop here.
    <span className="contents" onClick={(e) => e.stopPropagation()}>
      <DropdownMenu dir={dir} modal={false} onOpenChange={(o) => !o && setFoldersOpen(false)}>
        <DropdownMenuTrigger
          aria-label={c.more}
          title={c.more}
          className={triggerClassName ?? "grid h-8 w-8 shrink-0 place-items-center rounded-lg text-white/50 transition hover:bg-white/10 hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-ring data-[state=open]:bg-white/10 data-[state=open]:text-white sm:text-white/35 sm:group-hover:text-white/75"}
        >
          <MoreHorizontal className="h-4 w-4" />
        </DropdownMenuTrigger>
        <DropdownMenuContent
          align="end"
          side="bottom"
          collisionPadding={12}
          sideOffset={6}
          className="max-h-[min(75vh,var(--radix-dropdown-menu-content-available-height),34rem)] w-60 max-w-[calc(100vw-24px)] overflow-y-auto overscroll-contain rounded-2xl border border-white/10 bg-[#140d24]/95 p-1.5 text-white shadow-[0_20px_50px_-12px_rgba(0,0,0,0.85),0_0_30px_-12px_rgba(168,85,247,0.45)] backdrop-blur-2xl"
        >
          {/* View and share */}
          <DropdownMenuItem className={itemClass} onSelect={() => void copyLink()}>
            <Link2 className="text-white/60" />
            {c.copyLink}
          </DropdownMenuItem>
          <DropdownMenuItem className={itemClass} onSelect={openFull}>
            <ExternalLink className="text-white/60" />
            {c.openFull}
          </DropdownMenuItem>
          <DropdownMenuItem className={itemClass} onSelect={() => (onShare ? onShare() : setSharing(true))}>
            <Share2 className="text-white/60" />
            {c.share}
          </DropdownMenuItem>
          {onSpecs && (
            <DropdownMenuItem className={itemClass} onSelect={onSpecs}>
              <Info className="text-white/60" />
              {c.specs}
            </DropdownMenuItem>
          )}
          {/* Organize (My Creations) */}
          {organize && (
            <>
              <DropdownMenuSeparator className={sepClass} />
              <DropdownMenuItem className={itemClass} onSelect={organize.onTogglePin}>
                {organize.pinned ? <PinOff className="text-white/60" /> : <Pin className="text-white/60" />}
                {organize.pinned ? organize.labels.unpin : organize.labels.pin}
              </DropdownMenuItem>
              <DropdownMenuItem
                className={itemClass}
                aria-expanded={foldersOpen}
                onSelect={(e) => {
                  e.preventDefault();
                  setFoldersOpen((o) => !o);
                }}
              >
                <FolderInput className="text-white/60" />
                <span className="min-w-0 flex-1 truncate">{organize.labels.moveTo}</span>
                <span className="max-w-[6.5rem] truncate text-xs text-white/40">
                  {currentFolderLabel(organize.folders, organize.folderId, organize.labels.noFolder)}
                </span>
                <ChevronDown className={`text-white/45 transition-transform duration-200 ${foldersOpen ? "rotate-180" : ""}`} />
              </DropdownMenuItem>
              {foldersOpen && (
                <div role="group" aria-label={organize.labels.moveTo} className="mx-1 mb-1 max-h-48 overflow-y-auto rounded-xl bg-white/[0.04] p-1">
                  {[{ id: null as string | null, label: organize.labels.noFolder }, ...organize.folders].map((f) => {
                    const on = organize.folderId === f.id;
                    return (
                      <DropdownMenuItem
                        key={f.id ?? "none"}
                        className={`${itemClass} ps-8 ${on ? "text-white" : ""}`}
                        onSelect={() => organize.onMove(f.id)}
                        aria-checked={on}
                        role="menuitemradio"
                      >
                        <span className="min-w-0 flex-1 truncate">{f.label}</span>
                        {on && <Check className="text-primary" />}
                      </DropdownMenuItem>
                    );
                  })}
                </div>
              )}
            </>
          )}
          {/* Edit (owner) */}
          {isOwner && (
            <>
              <DropdownMenuSeparator className={sepClass} />
              <DropdownMenuItem
                className={itemClass}
                onSelect={() => {
                  setName(displayName);
                  setRenaming(true);
                }}
              >
                <Pencil className="text-white/60" />
                {c.rename}
              </DropdownMenuItem>
              <DropdownMenuItem className={itemClass} disabled={duplicate.isPending} onSelect={() => duplicate.mutate()}>
                {duplicate.isPending ? <LoaderCircle className="animate-spin text-white/60" /> : <Copy className="text-white/60" />}
                {c.duplicate}
              </DropdownMenuItem>
              <DropdownMenuItem className={itemClass} onSelect={() => setCovering(true)}>
                <ImageIcon className="text-white/60" />
                {c.cover}
              </DropdownMenuItem>
              <DropdownMenuSeparator className={sepClass} />
              <DropdownMenuItem
                className={`${itemClass} text-red-300 focus:bg-red-500/15 focus:text-red-200 data-[highlighted]:bg-red-500/15 data-[highlighted]:text-red-200`}
                onSelect={() => setDeleting(true)}
              >
                <Trash2 />
                {c.remove}
              </DropdownMenuItem>
            </>
          )}
        </DropdownMenuContent>
      </DropdownMenu>

      <Dialog open={renaming} onOpenChange={setRenaming}>
        <DialogContent
          dir={dir}
          className="w-[calc(100%-2rem)] max-w-md rounded-3xl border border-white/10 bg-[#0e0919]/95 p-6 text-white backdrop-blur-2xl"
        >
          <DialogTitle className="pr-8 text-lg font-semibold tracking-normal">
            {c.renameTitle}
          </DialogTitle>
          <DialogDescription className="sr-only">{displayName}</DialogDescription>
          <form
            className="space-y-4"
            onSubmit={(e) => {
              e.preventDefault();
              if (trimmed && trimmed !== displayName) rename.mutate(trimmed);
              else setRenaming(false);
            }}
          >
            <input
              autoFocus
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={120}
              aria-label={c.renameTitle}
              className="w-full rounded-xl border border-white/10 bg-black/30 px-3 py-2.5 text-sm text-white outline-none transition focus:border-primary/60 focus:ring-2 focus:ring-primary/25"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setRenaming(false)}
                className="rounded-full border border-white/15 px-4 py-2 text-sm text-white/80 transition hover:bg-white/10"
              >
                {c.cancel}
              </button>
              <button
                type="submit"
                disabled={!trimmed || rename.isPending}
                className="inline-flex items-center gap-2 rounded-full bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground transition hover:opacity-95 disabled:opacity-50"
              >
                {rename.isPending && <LoaderCircle className="h-4 w-4 animate-spin" />}
                {c.save}
              </button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      <CoverDialog
        open={covering}
        onOpenChange={setCovering}
        projectId={project.id}
        current={project.cover_url}
      />

      {sharing && (() => {
        const link = creationLink(project, SITE_ORIGIN);
        return (
          <ShareSheet
            open
            onClose={() => setSharing(false)}
            url={link.url}
            name={displayName}
            creatorId={ownerId}
            isPublic={link.isPublic}
          />
        );
      })()}

      <Dialog open={deleting} onOpenChange={setDeleting}>
        <DialogContent
          dir={dir}
          className="w-[calc(100%-2rem)] max-w-md rounded-3xl border border-red-500/25 bg-[#0e0919]/95 p-6 text-white backdrop-blur-2xl"
        >
          <div className="flex items-start gap-3">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl border border-red-500/30 bg-red-500/15 text-red-300">
              <Trash2 className="h-5 w-5" />
            </span>
            <div className="min-w-0 pr-6">
              <DialogTitle className="text-lg font-semibold tracking-normal">
                {c.deleteTitle}
              </DialogTitle>
              <DialogDescription className="mt-1 break-words text-sm leading-relaxed text-white/65">
                {c.deleteBody.replace("{name}", displayName)}
              </DialogDescription>
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              autoFocus
              onClick={() => setDeleting(false)}
              className="rounded-full border border-white/15 px-4 py-2 text-sm text-white/80 transition hover:bg-white/10"
            >
              {c.cancel}
            </button>
            <button
              type="button"
              onClick={() => {
                setDeleting(false);
                if (onDelete) onDelete(project.id);
                else remove.mutate();
              }}
              className="inline-flex items-center gap-2 rounded-full border border-red-500/50 bg-red-500/20 px-4 py-2 text-sm font-semibold text-red-100 transition hover:bg-red-500/30"
            >
              <Trash2 className="h-4 w-4" />
              {c.deleteConfirm}
            </button>
          </div>
        </DialogContent>
      </Dialog>
    </span>
  );
}
