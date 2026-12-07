import { Metadata } from 'next';
import Link from 'next/link';
import BriefingReport from '@/components/BriefingReport';
import { SAMPLE_BRIEFING, SAMPLE_ID } from '@/lib/sample';

const generated = new Date(SAMPLE_BRIEFING.generatedAt);
const generatedLabel = `${generated.getUTCFullYear()}年${generated.getUTCMonth() + 1}月`;

export const metadata: Metadata = {
  title: `サンプル遠征プラン（${SAMPLE_BRIEFING.raceName}） — KomeBound`,
  description:
    '東京からゴールドコーストマラソンへ遠征する場合の実際の出力例。ビザ・フライト・宿泊・食事・天気・機材・通貨・注意事項・現地アプリの9セクションと、時差・入国・準備タイムライン。',
  openGraph: { url: '/sample' },
};

export default function SamplePage() {
  return (
    <div className="relative">
      <div
        role="note"
        className="no-print mb-6 flex flex-col sm:flex-row sm:items-center gap-3 rounded-xl border border-cyan-400/30 bg-cyan-400/5 px-4 py-3"
      >
        <div className="flex items-center gap-3 flex-1 min-w-0">
          <span className="shrink-0 px-2 py-0.5 rounded bg-cyan-400/15 text-cyan-300 text-[10px] font-black uppercase tracking-[0.2em]">
            Sample
          </span>
          <p className="text-sm text-zinc-300 leading-snug">
            {generatedLabel}に作成した実際の出力例です（東京発・日本国籍）。最新情報で作り直すには、トップから大会名を入力してください。
          </p>
        </div>
        <Link
          href={`/?race=${encodeURIComponent(SAMPLE_BRIEFING.raceName)}&sport=${SAMPLE_BRIEFING.input?.sport ?? 'marathon'}`}
          className="shrink-0 inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-lime-400 hover:bg-lime-300 text-zinc-950 text-xs font-black uppercase tracking-[0.16em] transition-colors"
        >
          自分のプランを作る →
        </Link>
      </div>
      <BriefingReport briefing={SAMPLE_BRIEFING} briefingId={SAMPLE_ID} />
    </div>
  );
}
