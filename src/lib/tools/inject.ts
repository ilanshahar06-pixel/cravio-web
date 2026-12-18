/** Puts a <script id=...> into a page, replacing an older one with the same id. */
export function injectScript(html: string, id: string, script: string): string {
  const safe = script.replace(/<\/script/gi, "<\\/script");
  const tag = `<script id="${id}">\n${safe}\n</script>`;
  const re = new RegExp(`<script id="${id}">[\\s\\S]*?<\\/script>`);
  if (re.test(html)) return html.replace(re, () => tag);
  const i = html.toLowerCase().lastIndexOf("</body>");
  return i >= 0 ? html.slice(0, i) + tag + "\n" + html.slice(i) : html + "\n" + tag;
}

export function hasScript(html: string, id: string): boolean {
  return html.includes(`<script id="${id}">`);
}
