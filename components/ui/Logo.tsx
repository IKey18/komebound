/** Wordmark. The full stop is the only decoration: a finish line, not an icon. */
export default function Logo({ className = '' }: { className?: string }) {
  return (
    <span className={`font-display font-bold italic uppercase leading-none tracking-tight ${className}`}>
      KomeBound<span aria-hidden>.</span>
    </span>
  );
}
