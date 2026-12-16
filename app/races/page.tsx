import type { Metadata } from 'next';
import RaceList from '@/components/RaceList';
import Icon from '@/components/ui/Icon';
import { button } from '@/components/ui/styles';
import { RACES } from '@/lib/races';

export const metadata: Metadata = {
  title: '海外レース一覧 — KomeBound',
  description:
    'IRONMAN・World Marathon Majors・HYROX・UTMBなど厳選海外レース。検索して、あなたの次の挑戦を見つけよう。',
};

export default function RacesPage() {
  const total = RACES.length;
  const countries = new Set(RACES.map((r) => r.country)).size;

  return (
    <div>
      <section className="mb-10">
        <h1 className="mb-4 text-4xl font-bold leading-tight text-ink sm:text-5xl">
          次の挑戦を、ここから探す。
        </h1>
        <p className="max-w-2xl text-base leading-relaxed text-muted">
          {countries}の国と地域から{total}大会を掲載しています。大会を選ぶと、遠征プランの作成へ進めます。
        </p>
      </section>

      <RaceList />

      <section className="mt-20 border-t border-line pt-10">
        <h2 className="mb-2 text-xl font-bold text-ink">載っていない大会があれば教えてください</h2>
        <p className="mb-5 text-sm text-muted">
          GitHubで受け付けています（アカウントが必要です）。一覧にない大会でも、遠征プランは作成できます。
        </p>
        <a
          href="https://github.com/IKey18/komebound/issues/new?title=%E5%A4%A7%E4%BC%9A%E3%81%AE%E8%BF%BD%E5%8A%A0%EF%BC%9A"
          target="_blank"
          rel="noopener noreferrer"
          className={button('secondary')}
        >
          大会の追加を提案する
          <Icon name="external" size={16} />
        </a>
      </section>
    </div>
  );
}
