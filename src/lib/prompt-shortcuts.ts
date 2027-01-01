type PromptKey = {
  key: string;
  ctrlKey: boolean;
  metaKey: boolean;
  shiftKey: boolean;
  altKey: boolean;
  isComposing: boolean;
  repeat: boolean;
  isMobile?: boolean;
  /** Settings → "Enter key": "newline" makes Enter a new line and Ctrl/⌘+Enter send. */
  enterKey?: "send" | "newline";
};

export function promptShortcut(event: PromptKey): "submit" | "stop" | null {
  if (event.key !== "Enter" || event.isComposing || event.repeat) return null;
  if (event.isMobile) return null;
  if (event.enterKey === "newline") return (event.ctrlKey || event.metaKey) && !event.shiftKey && !event.altKey ? "submit" : null;
  if (event.ctrlKey || event.metaKey) return "stop";
  if (event.shiftKey || event.altKey) return null;
  return "submit";
}

/** Tracks a lone Ctrl tap (pressed and released with no other key) → newline. */
export function createCtrlTap() {
  let armed = false;
  return {
    down(key: string, repeat = false) {
      if (key === "Control") { if (!repeat) armed = true; }
      else armed = false;
    },
    up(key: string): boolean {
      const fire = key === "Control" && armed;
      armed = false;
      return fire;
    },
  };
}