import { Briefing } from './types';
import sample from '@/data/sample-briefing.json';

/**
 * A real plan (IRONMAN Vietnam, from Tokyo) kept as-is so visitors can see the output before
 * spending a generation. It comes from eval/baselines/2026-12-22-phase7e1-final. The sample page
 * adds the race and travel records as they are now; those are never part of the generated text.
 */
export const SAMPLE_BRIEFING = sample as Briefing;
export const SAMPLE_ID = 'sample';
