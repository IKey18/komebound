import { describe, expect, it } from 'vitest';
import { plainTitle } from './text';
import { SECTION_TITLES } from './types';

describe('plainTitle', () => {
  it('drops the emoji from every section title, including ones with a variation selector', () => {
    expect(Object.values(SECTION_TITLES).map(plainTitle)).toEqual([
      'ビザ・入国',
      'フライト・空港移動',
      '宿泊エリア',
      'レース前後の食事',
      '気候・天候',
      '機材輸送',
      '通貨・決済',
      '注意事項',
      '必須現地アプリ',
    ]);
  });

  it('keeps titles that have no emoji, and leading digits', () => {
    expect(plainTitle('宿泊エリア')).toBe('宿泊エリア');
    expect(plainTitle('3日前の準備')).toBe('3日前の準備');
  });

  it('never returns an empty title', () => {
    expect(plainTitle('🛂')).toBe('🛂');
  });
});
