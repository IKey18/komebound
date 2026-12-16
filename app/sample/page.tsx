import { Metadata } from 'next';
import Link from 'next/link';
import BriefingReport from '@/components/BriefingReport';
import { badge, button } from '@/components/ui/styles';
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
        className="no-print mb-6 flex flex-col sm:flex-row sm:items-center gap-3 rounded-lg border border-line bg-surface px-4 py-3"
      >
        <div className="flex items-center gap-3 flex-1 min-w-0">
          <span className={`${badge('accent')} shrink-0`}>サンプル</span>
          <p className="text-sm text-ink leading-snug">
            {generatedLabel}に作成した実際の出力例です（東京発・日本国籍）。最新情報で作り直すには、トップから大会名を入力してください。
          </p>
        </div>
        <Link
          href={`/?race=${encodeURIComponent(SAMPLE_BRIEFING.raceName)}&sport=${SAMPLE_BRIEFING.input?.sport ?? 'marathon'}`}
          className={`${button('primary')} shrink-0`}
        >
          自分のプランを作る
        </Link>
      </div>
      <BriefingReport briefing={SAMPLE_BRIEFING} briefingId={SAMPLE_ID} />
    </div>
  );
}
