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
