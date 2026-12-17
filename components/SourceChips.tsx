import { classifySources, SourceKind } from '@/lib/plan-view';
import Icon from './ui/Icon';
import { badge } from './ui/styles';

const KIND_LABEL: Partial<Record<SourceKind, string>> = {
  government: '公的機関',
  race: '大会公式',
};

interface Props {
  sources: readonly unknown[] | undefined;
  /** The race's official site from the directory, if it is listed there. */
  raceSite?: string;
  /** When the sources were read, e.g. "2026年12月7日". */
  readOn: string;
}

/** Where a section's text comes from. Sites without a label are neither public bodies nor the organiser. */
export default function SourceChips({ sources, raceSite, readOn }: Props) {
  const list = classifySources(sources, raceSite);

  if (list.length === 0) {
    return (
      <p className="mt-4 flex items-start gap-2 text-sm text-caution">
        <Icon name="alert" size={16} className="mt-1" />
        参照元はありません。一般的な内容のため、公式の情報で確認してください。
      </p>
    );
  }

  return (
    <div className="mt-4">
      <p className="text-xs text-muted">
        参照元 {list.length}件（{readOn}に参照）
      </p>
      <ul className="mt-1 text-sm">
        {list.map(({ url, host, path, kind }) => (
          <li key={url}>
            <a
              href={url}
              target="_blank"
              rel="noopener noreferrer"
              title={url}
              className="group/source inline-flex min-h-[32px] max-w-full items-center gap-2 text-ink"
            >
              <Icon name="external" size={14} className="text-muted" />
              <span className="min-w-0 truncate">
                <span className="underline decoration-control underline-offset-4 group-hover/source:decoration-ink">
                  {host}
                </span>
                <span className="text-muted">{path}</span>
              </span>
              {KIND_LABEL[kind] && <span className={`${badge()} shrink-0`}>{KIND_LABEL[kind]}</span>}
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}
