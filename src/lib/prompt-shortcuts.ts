type PromptKey = {
  key: string;
  ctrlKey: boolean;
  metaKey: boolean;
  shiftKey: boolean;
  altKey: boolean;
  isComposing: boolean;
  repeat: boolean;
};

export function promptShortcut(event: PromptKey): "submit" | "stop" | null {
  if (event.key !== "Enter" || event.isComposing || event.repeat) return null;
  if (event.ctrlKey || event.metaKey) return "stop";
  if (event.shiftKey || event.altKey) return null;
  return "submit";
}