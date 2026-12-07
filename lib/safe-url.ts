/**
 * Returns a normalized URL only if it uses http(s). Model output and cached data are
 * untrusted, and React 18 still renders `javascript:` hrefs, so every link built from
 * them goes through this.
 */
export function safeHttpUrl(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined;
  try {
    const url = new URL(value.trim());
    return url.protocol === 'https:' || url.protocol === 'http:' ? url.toString() : undefined;
  } catch {
    return undefined;
  }
}
