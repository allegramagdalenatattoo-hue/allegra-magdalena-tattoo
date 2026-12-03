/** A title that looks like an uploaded file name (underscores, extension or trailing number) is hidden from visitors. */
export function displayTitle(title: string | null | undefined): string {
  const t = (title ?? "").trim();
  if (!t) return "";
  if (/[_]/.test(t) || /\.(jpe?g|png|webp|gif|heic)$/i.test(t) || /-\d+$/.test(t) || /^(img|dsc|photo)[-\s]?\d+/i.test(t)) return "";
  return t;
}
