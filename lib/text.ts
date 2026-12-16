/** First bullet of a section body (or its first line), with **bold** markers removed. */
export function previewLine(content: string): string {
  const lines = content
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);
  for (const l of lines) {
    const m = l.match(/^[・\-\*•]\s*(.+)/) || l.match(/^\d+[.．]\s*(.+)/);
    if (m) return m[1].replace(/\*\*(.+?)\*\*/g, '$1');
  }
  return (lines[0] || '').replace(/\*\*(.+?)\*\*/g, '$1');
}

/**
 * A section title without its leading emoji. Plans (including ones already saved or shared)
 * carry titles such as "🛂 ビザ・入国"; the UI shows its own icon instead.
 */
export function plainTitle(title: string): string {
  return title.replace(/^[\p{Extended_Pictographic}\u{FE0F}\u{200D}\s]+/u, '') || title;
}
