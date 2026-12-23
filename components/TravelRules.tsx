import type { ReactNode } from 'react';
import { safeHttpUrl } from '@/lib/safe-url';
import { advisoryView, travelRecordOn } from '@/lib/travel-facts';
import type { TravelItem, TravelRecord } from '@/lib/travel-data/context';
import RecordFact, { StateBadge } from './RecordFact';
import Icon from './ui/Icon';
import { badge, link } from './ui/styles';

/**
 * Entry rules, customs, airport checks and danger information from the travel data, each with
 * its state, date and source. Customs and airport checks are kept apart: one is about what may
 * enter the country, the other about what may go on board, and they differ by direction.
 */

function External({ href, children }: { href: string; children: string }) {
  const safe = safeHttpUrl(href);
  if (!safe) return null;
  return (
    <a href={safe} target="_blank" rel="noopener noreferrer" className={`${link} inline-flex min-h-[32px] items-center gap-1 text-sm`}>
      {children}
      <Icon name="external" size={12} />
    </a>
  );
}

function Rule({ item }: { item: TravelItem }) {
  const extra = [item.limits && `対象：${item.limits}`, item.window && `手続きの時期：${item.window}`, item.fee && `費用：${item.fee}`].filter(Boolean);
  return (
    <div className="break-inside-avoid border-t border-line py-4 md:grid md:grid-cols-[13rem_minmax(0,1fr)] md:gap-x-6">
      <dt className="flex flex-wrap items-center gap-2 text-sm font-bold text-ink md:flex-col md:items-start">
        {item.label}
        <StateBadge item={item} />
      </dt>
      <dd className="mt-1 md:mt-0">
        {item.short && <p className="text-base font-bold leading-relaxed text-ink">{item.short}</p>}
        <RecordFact item={item} small />
        {extra.length > 0 && <p className="text-sm leading-relaxed text-muted">{extra.join('　')}</p>}
        {item.athletes && (
          <p className="mt-1 text-sm leading-relaxed text-ink">
            <span className="font-bold">選手向けの補足：</span>
            {item.athletes}
          </p>
        )}
        {item.apply && <External href={item.apply}>公式の手続きページ</External>}
      </dd>
    </div>
  );
}

function Group({ title, note, children }: { title: string; note?: ReactNode; children: ReactNode }) {
  return (
    <div>
      <h4 className="text-base font-bold text-ink">{title}</h4>
      {note && <p className="mt-1 text-sm leading-relaxed text-muted">{note}</p>}
      <div className="mt-3 border-b border-line">{children}</div>
    </div>
  );
}

const Rules = ({ items }: { items: TravelItem[] }) => (
  <dl>
    {items.map((item) => (
      <Rule key={item.key} item={item} />
    ))}
  </dl>
);

const Nothing = ({ children }: { children: string }) => (
  <p className="border-t border-line py-4 text-sm leading-relaxed text-ink">{children}</p>
);

interface Props {
  record: TravelRecord;
  today: string;
  /** The day the rules have to hold on: the traveller's date or the race day. */
  tripDay?: string;
}

export default function TravelRules({ record, today, tripDay }: Props) {
  const { nameJa, passport, ownCountry, entry, customs, security, transit, advisory } = travelRecordOn(record, today, tripDay);
  const danger = advisory && advisoryView(advisory, today);
  return (
    <div className="space-y-8">
      {!ownCountry && (
        <Group
          title={`入国の条件（${passport === 'その他' ? '国籍を問わないもの' : `${passport}の普通旅券`}）`}
          note="観光などの短期滞在の条件です。賞金や報酬を受け取る場合は、別のビザが要ることがあります。"
        >
          <Rules items={entry} />
        </Group>
      )}
      {security.length > 0 && (
        <Group title="食品・薬・用具の持ち込み（税関と検疫）" note={`${nameJa}に持ち込めるかどうかの決まりです。機内に持ち込めるかどうかとは別です。`}>
          {customs.length > 0 ? (
            <Rules items={customs} />
          ) : (
            <Nothing>まだ確認していません。「持ち込める」という意味ではないため、補給食や薬は税関のサイトで確かめてください。</Nothing>
          )}
        </Group>
      )}
      {security.map(({ leg, from, items }) => (
        <Group key={leg} title={`空港の保安検査：${leg === 'outbound' ? '行き' : '帰り'}（${from}の空港）`}>
          {items.length > 0 ? (
            <Rules items={items} />
          ) : (
            <Nothing>まだ確認していません。行きの空港で認められた物が、帰りの空港で止められることがあります。</Nothing>
          )}
        </Group>
      ))}
      {security.length > 0 && (
        <p className="text-sm leading-relaxed text-muted">
          バイクやCO2カートリッジなどを載せられるかは、このほかに航空会社ごとの条件があります。乗り継ぎ便も含めて、予約した会社に確かめてください。
        </p>
      )}
      {transit.length > 0 && (
        <Group title="乗り継ぎに手続きが要る国" note="その国の空港で乗り継ぐときだけ関係します。ここに無い国で手続きが不要という意味ではありません。">
          <dl>
            {transit.flatMap(({ via, items }) => items.map((item) => <Rule key={`${via}${item.key}`} item={{ ...item, label: via }} />))}
          </dl>
        </Group>
      )}
      {danger && (
        <Group title="外務省の危険情報">
          <div className="border-t border-line py-4">
            <p className="flex flex-wrap items-center gap-2 text-base font-bold text-ink">
              {danger.title}
              {danger.caution && (
                <span className={badge('caution')}>
                  <Icon name="alert" size={12} />
                  要確認
                </span>
              )}
            </p>
            <p className="mt-1 text-sm leading-relaxed text-ink">{danger.text}</p>
            <p className="flex flex-wrap items-center gap-x-3 text-sm text-muted">
              {danger.basis}
              <External href={danger.source}>外務省 海外安全ホームページ</External>
            </p>
          </div>
        </Group>
      )}
      <p className="text-xs leading-relaxed text-muted">
        危険情報は、外務省の海外安全情報を加工して作成しています。どの内容も変わることがあるため、手続きの前と出発の直前に公式のページで確かめてください。
      </p>
    </div>
  );
}
