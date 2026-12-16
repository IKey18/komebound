import Link from 'next/link';
import { button } from '@/components/ui/styles';

export default function NotFound() {
  return (
    <div className="min-h-[60vh] flex flex-col items-center justify-center text-center px-5 py-20">
      <p className="mb-3 font-display text-7xl font-bold leading-none text-ink">404</p>
      <h1 className="mb-6 text-4xl font-bold leading-tight text-ink sm:text-5xl">コース外です</h1>

      <p className="text-muted text-base max-w-md leading-relaxed mb-10">
        ページが見つかりませんでした。
        <br />
        URLが変わったか、間違っている可能性があります。
      </p>

      <div className="flex flex-wrap gap-3 justify-center">
        <Link
          href="/"
          className={button('primary')}
        >
          ホームへ
        </Link>
        <Link
          href="/races"
          className={button('secondary')}
        >
          大会一覧を見る
        </Link>
      </div>
    </div>
  );
}
