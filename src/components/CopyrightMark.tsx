export function CopyrightMark() {
  const text = "© 2026 Cravio. All rights reserved to Ilan Shahar.";
  return (
    <span className="group relative inline-flex items-center" dir="ltr">
      <span
        title={text}
        aria-label={text}
        className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-purple text-[11px] font-bold leading-none text-white shadow-[0_0_8px_var(--color-purple)] transition group-hover:scale-110"
      >C</span>
      <span className="pointer-events-none absolute left-1/2 top-full z-50 mt-2 -translate-x-1/2 whitespace-nowrap rounded-lg bg-foreground px-2 py-1 text-xs text-background opacity-0 transition group-hover:opacity-100">
        {text}
      </span>
    </span>
  );
}
