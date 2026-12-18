import { describe, it, expect } from 'vitest';
import { buildBriefingPrompt, SYSTEM_PROMPT } from './prompts';
import type { BriefingInput } from './types';

const baseInput: BriefingInput = {
  raceName: 'IRONMAN Texas',
  departureCountry: '日本',
  departureCity: '東京',
  sport: 'triathlon',
  passportCountry: '日本',
};

describe('SYSTEM_PROMPT', () => {
  it('mentions athlete-specific information priority', () => {
    expect(SYSTEM_PROMPT).toContain('アスリート');
  });

  it('requires JSON-only output', () => {
    expect(SYSTEM_PROMPT).toMatch(/JSON/);
  });

  it('forbids self-reference as AI', () => {
    expect(SYSTEM_PROMPT).toContain('AI');
  });
});

describe('buildBriefingPrompt', () => {
  it('includes the race name', () => {
    const p = buildBriefingPrompt(baseInput);
    expect(p).toContain('IRONMAN Texas');
  });

  it('includes the passport country', () => {
    const p = buildBriefingPrompt(baseInput);
    expect(p).toContain('日本パスポート');
  });

  it('includes the departure city', () => {
    const p = buildBriefingPrompt(baseInput);
    expect(p).toContain('東京');
  });

  it('requests raceMeta with registration status', () => {
    const p = buildBriefingPrompt(baseInput);
    expect(p).toContain('raceMeta');
    expect(p).toContain('registrationStatus');
  });

  it('includes triathlon-specific equipment guidance', () => {
    const p = buildBriefingPrompt(baseInput);
    expect(p).toContain('バイク');
  });

  it('switches to marathon-specific guidance for marathon sport', () => {
    const p = buildBriefingPrompt({ ...baseInput, sport: 'marathon' });
    expect(p).toMatch(/シューズ/);
  });

  it('never contains the travel date: the plan is shared by everyone with the same conditions', () => {
    const p = buildBriefingPrompt({ ...baseInput, travelDate: '2027-05-01' });
    expect(p).not.toContain('2027-05-01');
    expect(p).not.toContain('出発予定日');
  });

  it('asks for the venue and forbids guessed dates', () => {
    const p = buildBriefingPrompt(baseInput);
    expect(p).toContain('venue');
    expect(p).toContain('推定した日付を書かない');
  });

  it('does not let CO2 cartridges be called safe to pack', () => {
    const p = buildBriefingPrompt(baseInput);
    expect(p).toContain('航空会社の承認');
    expect(p).toContain('断定せず');
  });
});
