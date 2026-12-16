import { safeHttpUrl } from '@/lib/safe-url';

interface Props {
  sources: readonly unknown[] | undefined;
}

/** Source links from model output. Briefings cached before validation existed may hold any string. */
export default function SourceChips({ sources }: Props) {
  const urls = (sources ?? []).map(safeHttpUrl).filter((u): u is string => Boolean(u));
  if (urls.length === 0) return null;

  return (
    <div className="mt-5 pt-4 border-t border-line">
      <p className="mb-3 text-xs font-bold text-muted">
        参照元 {urls.length}件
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
                className="inline-flex items-center gap-1.5 px-2 py-1 rounded-md border border-line bg-surface text-xs text-ink hover:border-ink hover:text-ink hover:bg-sunken transition-all"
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
