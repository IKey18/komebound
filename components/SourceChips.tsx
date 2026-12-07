import { safeHttpUrl } from '@/lib/safe-url';

interface Props {
  sources: readonly unknown[] | undefined;
}

/** Source links from model output. Briefings cached before validation existed may hold any string. */
export default function SourceChips({ sources }: Props) {
  const urls = (sources ?? []).map(safeHttpUrl).filter((u): u is string => Boolean(u));
  if (urls.length === 0) return null;

  return (
    <div className="mt-5 pt-4 border-t border-zinc-800">
      <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-zinc-500 mb-3">
        Sources · {urls.length}
      </p>
      <ul className="flex flex-wrap gap-1.5">
        {urls.map((url) => {
          const host = new URL(url).hostname.replace(/^www\./, '');
          return (
            <li key={url}>
              <a
                href={url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-2 py-1 rounded-md border border-zinc-800 bg-zinc-900/60 text-xs text-zinc-300 hover:border-lime-400/50 hover:text-white hover:bg-zinc-900 transition-all"
                title={url}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={`https://www.google.com/s2/favicons?domain=${encodeURIComponent(host)}&sz=32`}
                  alt=""
                  width={14}
                  height={14}
                  className="rounded-sm"
                  loading="lazy"
                />
                <span className="truncate max-w-[200px]">{host}</span>
              </a>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
