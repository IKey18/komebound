import Link from 'next/link';
import Icon from './ui/Icon';
import Logo from './ui/Logo';

const REPO = 'https://github.com/IKey18/komebound';

const PAGES = [
  { href: '/', label: '遠征プランを作る' },
  { href: '/races', label: '大会を探す' },
  { href: '/compare', label: '2つの大会を比べる' },
  { href: '/sample', label: 'サンプルプラン' },
  { href: '/about', label: 'このサービスについて' },
];

const PROJECT = [
  { href: REPO, label: 'ソースコード（GitHub）' },
  { href: `${REPO}/issues`, label: 'ご意見・不具合の報告' },
];

const linkClass = 'inline-flex min-h-[44px] items-center sm:min-h-[32px] gap-1.5 text-sm hover:underline underline-offset-4';

export default function SiteFooter() {
  return (
    <footer className="no-print on-dark mt-24 bg-forest text-paper">
      <div className="mx-auto max-w-6xl px-5 py-12">
        <div className="flex flex-col gap-10 sm:flex-row sm:justify-between">
          <div>
            <Link href="/" className="inline-flex min-h-[44px] items-center" aria-label="KomeBound ホーム">
              <Logo className="text-2xl" />
            </Link>
            <p className="mt-1 text-sm text-muted-on-dark">海外レースの遠征準備を、ひとつに。</p>
          </div>
          <div className="flex flex-wrap gap-x-16 gap-y-8">
            <nav aria-label="ページ">
              <ul className="space-y-1">
                {PAGES.map((item) => (
                  <li key={item.href}>
                    <Link href={item.href} className={linkClass}>
                      {item.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
            <nav aria-label="プロジェクト">
              <ul className="space-y-1">
                {PROJECT.map((item) => (
                  <li key={item.href}>
                    <a href={item.href} target="_blank" rel="noopener noreferrer" className={linkClass}>
                      {item.label}
                      <Icon name="external" size={14} />
                    </a>
                  </li>
                ))}
              </ul>
            </nav>
          </div>
        </div>
        <p className="mt-10 border-t border-forest-line pt-6 text-xs leading-relaxed text-muted-on-dark">
          掲載内容は参考情報です。ビザや入国条件などの重要事項は、必ず公式機関でご確認ください。
        </p>
      </div>
    </footer>
  );
}
