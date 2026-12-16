'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Briefing } from '@/lib/types';
import { readSavedPlan, rememberPlan } from '@/lib/plan-store';
import BriefingReport from '@/components/BriefingReport';
import Icon from '@/components/ui/Icon';
import { button } from '@/components/ui/styles';

/** The copy a generation just left in this tab (see InputForm). */
function readSessionBriefing(id: string): Briefing | null {
  try {
    const raw = sessionStorage.getItem(`briefing_${id}`);
    return raw ? (JSON.parse(raw) as Briefing) : null;
  } catch {
    return null; // storage blocked or corrupted: fall back to the next copy
  }
}

function readLocalBriefing(id: string): Briefing | null {
  try {
    return readSavedPlan(localStorage, id);
  } catch {
    return null; // localStorage itself can throw when blocked
  }
}

function remember(id: string, briefing: Briefing) {
  try {
    rememberPlan(localStorage, id, briefing);
  } catch {}
}

type LoadError = 'missing' | 'unavailable' | 'network';

const ERROR_TEXT: Record<LoadError, { title: string; body: string }> = {
  missing: {
    title: '遠征プランが見つかりませんでした',
    body: '保存期間（30日）が過ぎたか、URLが正しくない可能性があります。同じ条件でもう一度作成できます。',
  },
  unavailable: {
    title: '共有プランを一時的に開けません',
    body: 'プランの保存先に接続できませんでした。しばらくしてから開き直してください。この端末で最近見たプランは、トップページの「最近のプラン」から開けます。',
  },
  network: {
    title: '読み込みに失敗しました',
    body: '通信状況を確認して、ページを再読み込みしてください。',
  },
};

interface BriefingClientProps {
  id: string;
}

export default function BriefingClient({ id }: BriefingClientProps) {
  const router = useRouter();
  const [briefing, setBriefing] = useState<Briefing | null>(null);
  const [error, setError] = useState<LoadError | null>(null);
  const [fetching, setFetching] = useState(false);

  useEffect(() => {
    const stored = readSessionBriefing(id) ?? readLocalBriefing(id);
    if (stored) {
      setBriefing(stored);
      remember(id, stored);
      return;
    }

    setFetching(true);
    fetch(`/api/briefing/${encodeURIComponent(id)}`)
      .then(async (r) => {
        if (r.status === 503) return setError('unavailable');
        const data = await r.json();
        if (data.status === 'success') {
          setBriefing(data.briefing);
          remember(id, data.briefing);
        } else {
          setError('missing');
        }
      })
      .catch(() => setError('network'))
      .finally(() => setFetching(false));
  }, [id]);

  if (error) {
    const text = ERROR_TEXT[error];
    return (
      <div role="alert" className="max-w-md mx-auto text-center py-24 px-4">
        <h1 className="text-lg font-bold text-ink mb-3">{text.title}</h1>
        <p className="text-sm text-muted leading-relaxed mb-8">{text.body}</p>
        <div className="flex flex-wrap justify-center gap-3">
          <Link
            href="/"
            className={button('primary')}
          >
            トップへ戻る
          </Link>
          <Link
            href="/sample"
            className={button('secondary')}
          >
            サンプルを見る
          </Link>
        </div>
      </div>
    );
  }

  if (!briefing || fetching) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]" role="status" aria-label="読み込み中">
        <div className="w-10 h-10 border-2 border-ink border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="relative">
      <button
        onClick={() => router.push('/')}
        className={`no-print absolute right-0 top-0 z-20 ${button('onDark', 'sm')}`}
      >
        <Icon name="plus" size={16} />
        新しいプラン
      </button>
      <BriefingReport briefing={briefing} briefingId={id} />
    </div>
  );
}
