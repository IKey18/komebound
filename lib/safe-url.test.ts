import { describe, it, expect } from 'vitest';
import { safeHttpUrl } from './safe-url';

describe('safeHttpUrl', () => {
  it('accepts https and http URLs', () => {
    expect(safeHttpUrl('https://www.ironman.com/im-texas')).toBe('https://www.ironman.com/im-texas');
    expect(safeHttpUrl('http://example.com')).toBe('http://example.com/');
  });

  it('trims surrounding whitespace', () => {
    expect(safeHttpUrl('  https://example.com/a  ')).toBe('https://example.com/a');
  });

  it.each([
    'javascript:alert(1)',
    'JAVASCRIPT:alert(1)',
    'data:text/html,<script>alert(1)</script>',
    'vbscript:msgbox(1)',
    'file:///etc/passwd',
    '//evil.example.com',
    'not a url',
    '',
  ])('rejects %s', (value) => {
    expect(safeHttpUrl(value)).toBeUndefined();
  });

  it('rejects non-strings', () => {
    expect(safeHttpUrl(undefined)).toBeUndefined();
    expect(safeHttpUrl(null)).toBeUndefined();
    expect(safeHttpUrl(42)).toBeUndefined();
    expect(safeHttpUrl({ href: 'https://example.com' })).toBeUndefined();
  });
});
