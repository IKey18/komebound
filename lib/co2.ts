import type { CriticalLink } from './plan-view';

/**
 * CO2 cartridges for tyre inflators. There is no single answer to "may I pack them", so this
 * never says they are fine; it names the rules that differ and what to use instead.
 *
 * Read on 2026-12-18:
 * - Japan (MLIT notice, table 18, applies from 2026-04-24): up to 4 per person, 50 mL or less
 *   each, hand or checked baggage.
 * - IATA DGR 68th edition (2027), table 2.3.A "requiring operator approval": the same limits,
 *   with the airline's approval.
 * - USA (TSA): neither hand nor checked baggage unless visibly empty.
 */
export const CO2_LINKS: CriticalLink[] = [
  { label: '日本の基準（国土交通省）', url: 'https://www.mlit.go.jp/koku/koku_fr2_000007.html' },
  {
    label: '国際基準（IATA）',
    url: 'https://www.iata.org/contentassets/6fea26dd84d24b26a7a1fd5788561d6e/dgr-68-en-2.3.a.pdf',
  },
  {
    label: '米国の規則（TSA）',
    url: 'https://www.tsa.gov/travel/security-screening/whatcanibring/items/co2-cartridge',
  },
];

export const CO2_AS_OF = '2026年12月18日';

const ALTERNATIVE = '現地で買うか、携帯ポンプを使ってください';

export function co2Advice(country: string | undefined): string {
  if (country === 'USA') {
    return `米国の空港では、中身の入ったカートリッジは機内持ち込みも預け入れもできません。帰りの便も同じです。日本からは持って行かず、${ALTERNATIVE}。`;
  }
  return `持ち込みや預け入れの可否は、国・航空会社・便によって違います。国際基準では50mL以下を1人4個までで、航空会社の承認が必要です。米国の空港では、乗り継ぎも含めて、どちらもできません。往路・復路・乗り継ぎのすべてで確認し、確認できなければ持って行かず、${ALTERNATIVE}。`;
}

/** A generated line about cartridges is never shown as settled, whatever it claims. */
export const MENTIONS_CO2 = /CO[2₂２]|ＣＯ[2₂２]|炭酸ガス|ガスカートリッジ/i;
