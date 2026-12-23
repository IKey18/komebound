import { describe, expect, it } from 'vitest';
import { findRaceContext, RaceContext } from './context';
import { raceRecordPrompt } from './prompt';

const now = new Date('2026-12-21T03:00:00Z');

async function record(name: string): Promise<RaceContext> {
  const race = await findRaceContext(name, now);
  if (!race) throw new Error(`${name} is not in the directory`);
  return race;
}

const lineOf = (text: string, label: string) => text.split('\n').find((l) => l.startsWith(`- ${label}【`));

describe('raceRecordPrompt', () => {
  it('states a confirmed fact with the day it was read and the page', async () => {
    const text = raceRecordPrompt(await record('IRONMAN Malaysia'));
    expect(lineOf(text, '開催日')).toBe(
      '- 開催日【確認済み・2026-12-18確認】2027-11-20。当初の11月21日から、潮の状況により20日へ変更（出典：https://www.ironman.com/races/im-malaysia）',
    );
    expect(text).toContain('- 次の開催：2027年「IRONMAN Malaysia」（開催予定）');
    expect(text).toContain('- 種目：フルディスタンス（226km）');
    expect(text).toContain('利用者の入力ではありません');
  });

  it('keeps the logistics shown on the page, and last year’s, out of the prompt', async () => {
    const vietnam = await record('Vietnam Highlands Trail by UTMB');
    expect(vietnam.items.map((i) => i.key)).toEqual(expect.arrayContaining(['startFinish', 'bags', 'access', 'stay', 'kit']));
    const text = raceRecordPrompt(vietnam);
    expect(lineOf(text, '必携装備')).toBeDefined();
    expect(text).not.toContain('Clay Tunnel');

    const roth = await record('Challenge Roth');
    expect(roth.edition?.year).toBe(2027);
    expect(roth.reference?.year).toBe(2026);
    expect(roth.reference?.items.map((i) => i.key)).toEqual(expect.arrayContaining(['transition', 'bags', 'checkIn']));
    // Never as something that holds for the coming edition.
    expect(roth.items.some((i) => i.key === 'transition' && i.trust === 'confirmed')).toBe(false);
    expect(raceRecordPrompt(roth)).not.toContain('Triathlon Park');
  });

  it('marks what nobody has checked as unknown, with no value that could pass for "not needed"', async () => {
    const text = raceRecordPrompt(await record('IRONMAN Malaysia'));
    expect(lineOf(text, '健康診断書')).toBe('- 健康診断書【未確認】');
    expect(text).toContain('「不要」「なし」とは書かない');
  });

  it('gives the rules a plan needs: qualification for Kona, the licence for Italy, Running Stones for UTMB', async () => {
    expect(lineOf(raceRecordPrompt(await record('IRONMAN World Championship')), '出場資格')).toContain('出場枠を獲得した選手だけ');
    expect(lineOf(raceRecordPrompt(await record('IRONMAN Italy Emilia-Romagna')), '競技ライセンス')).toContain('FITRI');
    expect(lineOf(raceRecordPrompt(await record('UTMB Mont-Blanc')), '出場資格')).toContain('Running Stone');
  });

  // The Phase 7E evaluation: Kona and UTMB were handed their qualification and left it out of the
  // plan, and some plans told readers what "the record" said. Since Phase 7E.1 the page shows the
  // conditions from the record itself (lib/race-facts.ts), so the text no longer has to carry them.
  it('asks, condition by condition, for preparation on the confirmed ones', async () => {
    const text = raceRecordPrompt(await record('UTMB Mont-Blanc'));
    const section = text.slice(text.indexOf('## 本文に書く大会の参加条件'));
    expect(section).toContain('visa の最後に「**大会の参加条件**」という見出しだけの行を置き');
    expect(section).toContain('ビザ・入国の行とは混ぜない');
    expect(section).toContain('- 出場資格【確認済み】：内容は書き写さず、それに合わせた準備を1行書く（何を、いつまでに）');
    expect(section).toContain('- 必携装備【確認済み】：equipment に、それに合わせた準備');
    // Only the conditions: the date and the course are not asked for again.
    expect(section).not.toMatch(/開催日|コース/);
    expect(text).toContain('「記録」「データベース」「KomeBound」と呼ばない');
  });

  // The 7E.1 paid checks: asked to search the unchecked conditions, UTMB's plans took the medical
  // rules of another race in Chamonix, then quoted a sentence the cited page does not have.
  it('does not send the model searching for the conditions nobody has confirmed', async () => {
    const text = raceRecordPrompt(await record('UTMB Mont-Blanc'));
    const section = text.slice(text.indexOf('## 本文に書く大会の参加条件'));
    expect(section).toContain('確認済みでない条件（未確認・要再確認・食い違い）は、検索せず、本文にも書かない');
    expect(section).not.toContain('健康診断書');
    expect(text).not.toContain('検索で調べ');
    expect(text).toContain('検索は【要再確認】【未確認】の項目（大会に出るための条件を除く）');
  });

  it('leaves the heading out when no condition is confirmed', async () => {
    const text = raceRecordPrompt(await record('IRONMAN Australia'));
    const section = text.slice(text.indexOf('## 本文に書く大会の参加条件'));
    expect(section).toContain('visa に「**大会の参加条件**」の見出しは置かない');
    expect(section).not.toContain('見出しだけの行を置き');
    expect(section).not.toMatch(/^- /m);
  });

  it('asks nothing about conditions for an ended race', async () => {
    const text = raceRecordPrompt(await record('IRONMAN Arizona'));
    expect(text).not.toContain('## 本文に書く大会の参加条件');
  });

  it('says a date is not announced, and forbids guessing one', async () => {
    const text = raceRecordPrompt(await record('Singapore International Marathon'));
    expect(lineOf(text, '開催日')).toMatch(/^- 開催日【なし・2026-12-18確認】公式に未発表/);
    expect(text).toContain('（開催日未発表）');
    expect(text).toContain('未発表の日付を推定して書かない');
  });

  it('tells the plan that an ended race is over, and how to fill raceMeta', async () => {
    const text = raceRecordPrompt(await record('IRONMAN Arizona'));
    expect(text).toContain('## この大会は開催を終了している');
    expect(text).toContain('2025年11月16日の大会が最後の開催でした');
    expect(text).toContain('"completed"');
    expect(text).not.toContain('次の開催：');
    expect(text).not.toContain('## 記録している項目');
  });

  it('shows both sides of a conflict and says why a value needs another look', async () => {
    const base = await record('IRONMAN Vietnam');
    const text = raceRecordPrompt({
      ...base,
      items: [
        { key: 'dates', label: '開催日', trust: 'verify', text: '2027-05-09', reason: '確認から日が経っている', source: 'https://a.example/', checkedOn: '2026-01-01' },
        {
          key: 'place',
          label: '開催地',
          trust: 'conflict',
          text: '',
          claims: [
            { text: 'Da Nang', source: 'https://a.example/', checkedOn: '2026-12-01' },
            { text: 'Hoi An', source: 'https://b.example/', checkedOn: '2026-12-02' },
          ],
        },
      ],
    });
    expect(lineOf(text, '開催日')).toBe('- 開催日【要再確認・2026-01-01確認】2027-05-09（理由：確認から日が経っている）（出典：https://a.example/）');
    expect(lineOf(text, '開催地')).toBe(
      '- 開催地【食い違い】「Da Nang」（出典：https://a.example/、2026-12-01確認） と 「Hoi An」（出典：https://b.example/、2026-12-02確認）',
    );
    expect(text).toContain('どちらかに決めない');
  });

  it('says so when the next edition is not in the directory yet', async () => {
    const text = raceRecordPrompt({ ...(await record('Berlin Marathon')), edition: undefined });
    expect(text).toContain('- 次の開催：記録なし。公式の発表を検索で確かめる');
  });

  it('names the race in every way a page may call it', async () => {
    const text = raceRecordPrompt(await record('Berlin Marathon'));
    expect(text).toContain('- 別名・以前の名称：BMW Berlin Marathon');
    expect(text).toContain('- 公式ページ：https://www.generali-berlin-marathon.com/en/');
  });
});
