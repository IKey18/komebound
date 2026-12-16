'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

const LINKS = [
  { href: '/races', label: '大会を探す' },
  { href: '/sample', label: 'サンプル' },
  { href: '/about', label: 'このサービスについて', desktopOnly: true },
];

export default function SiteNav() {
  const pathname = usePathname();
  return (
    <nav aria-label="メイン" className="flex items-center gap-1 sm:gap-3">
      {LINKS.map(({ href, label, desktopOnly }) => {
        const active = pathname === href || pathname.startsWith(`${href}/`);
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? 'page' : undefined}
            className={
              (desktopOnly ? 'hidden sm:inline-flex ' : 'inline-flex ') +
              'min-h-[44px] items-center border-b-2 px-2 text-sm font-bold transition-colors ' +
              (active ? 'border-ink text-ink' : 'border-transparent text-ink hover:border-control')
            }
          >
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
