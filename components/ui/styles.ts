/**
 * Class recipes for the shared controls. They are strings rather than wrapper components so
 * the same look works on <button>, <a> and next/link. Rules: DESIGN.md.
 */
const BUTTON_BASE =
  'inline-flex items-center justify-center gap-2 rounded-md font-bold transition-colors ' +
  'disabled:cursor-not-allowed disabled:opacity-50';

const BUTTON_VARIANT = {
  /** The one main action of a view. */
  primary: 'bg-lime text-ink hover:bg-lime-strong',
  secondary: 'border border-control bg-surface text-ink hover:border-ink hover:bg-sunken',
  /** Secondary action on a forest or photo background. */
  onDark: 'border border-muted-on-dark text-white hover:bg-white/10',
} as const;

const BUTTON_SIZE = {
  sm: 'min-h-[36px] px-3 py-1.5 text-sm',
  md: 'min-h-[44px] px-5 py-2.5 text-sm',
  lg: 'min-h-[52px] px-6 py-3 text-base',
} as const;

export function button(
  variant: keyof typeof BUTTON_VARIANT = 'primary',
  size: keyof typeof BUTTON_SIZE = 'md',
): string {
  return `${BUTTON_BASE} ${BUTTON_VARIANT[variant]} ${BUTTON_SIZE[size]}`;
}

/** Text input, select and date field. 16px text so iOS does not zoom in on focus. */
export const field =
  'w-full min-h-[48px] rounded-md border border-control bg-surface px-3.5 py-2.5 text-base text-ink ' +
  'placeholder:text-muted focus:border-ink focus:outline focus:outline-2 focus:outline-offset-0 focus:outline-ink';

export const label = 'mb-1.5 block text-sm font-bold text-ink';

/** Native checkbox: keeps keyboard, form and screen-reader behaviour for free. */
export const checkbox =
  'h-5 w-5 shrink-0 cursor-pointer appearance-none rounded border-2 border-control bg-surface ' +
  "checked:border-ink checked:bg-lime checked:bg-[url('/check.svg')] checked:bg-center checked:bg-no-repeat hover:border-ink";

/** Filter or tab. Pair with aria-pressed; selection is shown by fill and border, not hue alone. */
export function toggle(active: boolean): string {
  return (
    'inline-flex min-h-[36px] items-center gap-1.5 rounded-md border px-3 py-1.5 text-sm font-bold transition-colors ' +
    'disabled:cursor-not-allowed disabled:opacity-40 ' +
    (active ? 'border-ink bg-lime text-ink' : 'border-line bg-surface text-ink hover:border-ink')
  );
}

/** A bordered group. Use for things that are one object, not to decorate every paragraph. */
export const card = 'rounded-lg border border-line bg-surface';
/** A card that is a link as a whole. */
export const cardLink = `${card} transition-colors hover:border-ink`;

export const link = 'font-bold text-moss underline underline-offset-4 hover:text-ink';

const BADGE_TONE = {
  neutral: 'bg-sunken text-ink',
  accent: 'bg-lime text-ink',
  caution: 'bg-caution-soft text-caution',
} as const;

export function badge(tone: keyof typeof BADGE_TONE = 'neutral'): string {
  return `inline-flex items-center gap-1 rounded px-2 py-0.5 text-xs font-bold ${BADGE_TONE[tone]}`;
}
