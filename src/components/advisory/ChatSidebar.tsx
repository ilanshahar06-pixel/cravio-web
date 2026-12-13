import { useEffect } from "react";
import { MessageSquare, SquarePen, Trash2, X } from "lucide-react";
import type { AdvisoryConversation } from "@/lib/advisory-chat";
import type { AdvisoryCopy } from "./copy";

interface ChatSidebarProps {
  copy: AdvisoryCopy;
  conversations: AdvisoryConversation[];
  activeId: string | null;
  /** Phone drawer state. */
  mobileOpen: boolean;
  /** Computer panel state. */
  desktopOpen: boolean;
  onCloseMobile: () => void;
  onSelect: (id: string) => void;
  onNewChat: () => void;
  onDelete: (id: string) => void;
}

/**
 * Saved conversations. On phones: a drawer that slides in from the start side,
 * above the bottom navigation. On computers (lg+): a panel beside the chat.
 */
export function ChatSidebar({
  copy,
  conversations,
  activeId,
  mobileOpen,
  desktopOpen,
  onCloseMobile,
  onSelect,
  onNewChat,
  onDelete,
}: ChatSidebarProps) {
  useEffect(() => {
    if (!mobileOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onCloseMobile();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [mobileOpen, onCloseMobile]);

  return (
    <>
      {/* Phone backdrop */}
      <div
        aria-hidden
        onClick={onCloseMobile}
        className={`fixed inset-0 z-50 bg-background/60 backdrop-blur-sm transition-opacity duration-300 lg:hidden ${
          mobileOpen ? "opacity-100" : "pointer-events-none opacity-0"
        }`}
      />

      <aside
        aria-label={copy.chats}
        className={`fixed inset-y-0 start-0 z-50 flex w-[85vw] max-w-xs flex-col border-e border-border bg-popover/95 p-3 backdrop-blur-2xl transition-transform duration-300 ease-out motion-reduce:transition-none ${
          mobileOpen ? "translate-x-0" : "max-lg:ltr:-translate-x-full max-lg:rtl:translate-x-full"
        } lg:inset-y-auto lg:top-[5.5rem] lg:bottom-28 lg:start-4 lg:z-20 lg:w-72 lg:max-w-none lg:rounded-3xl lg:border lg:bg-card/80 ${
          desktopOpen ? "lg:flex" : "lg:hidden"
        }`}
      >
        <div className="mb-3 flex items-center justify-between gap-2 px-1 pt-1">
          <h2 className="font-display text-base font-bold">{copy.chats}</h2>
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label={copy.closeSidebar}
            className="grid h-9 w-9 place-items-center rounded-full text-muted-foreground transition hover:bg-secondary hover:text-foreground lg:hidden"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <button
          type="button"
          onClick={onNewChat}
          className="home-send mb-3 flex items-center justify-center gap-2 rounded-2xl px-4 py-2.5 text-sm font-semibold text-primary-foreground transition hover:brightness-110"
        >
          <SquarePen className="h-4 w-4" />
          {copy.newChat}
        </button>

        <div className="-mx-1 min-h-0 flex-1 space-y-1 overflow-y-auto px-1">
          {conversations.length === 0 ? (
            <p className="px-2 py-6 text-center text-sm text-muted-foreground">{copy.noChats}</p>
          ) : (
            conversations.map((c) => {
              const active = c.id === activeId;
              return (
                <div
                  key={c.id}
                  className={`group flex items-center gap-1 rounded-xl transition ${
                    active
                      ? "bg-primary/15 text-foreground"
                      : "text-muted-foreground hover:bg-secondary hover:text-foreground"
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => onSelect(c.id)}
                    aria-current={active ? "true" : undefined}
                    className="flex min-w-0 flex-1 items-center gap-2.5 px-3 py-2.5 text-start text-sm"
                  >
                    <MessageSquare className={`h-4 w-4 shrink-0 ${active ? "text-primary" : ""}`} />
                    <span className="truncate">{c.title}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onDelete(c.id)}
                    aria-label={`${copy.deleteChat}: ${c.title}`}
                    className="me-1 grid h-8 w-8 shrink-0 place-items-center rounded-lg text-muted-foreground opacity-100 transition hover:bg-destructive/15 hover:text-destructive lg:opacity-0 lg:group-hover:opacity-100 lg:focus-visible:opacity-100"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              );
            })
          )}
        </div>
      </aside>
    </>
  );
}
