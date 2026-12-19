'use client';

import { useParams } from 'next/navigation';
import BriefingClient from '@/components/BriefingClient';

/**
 * Answers with status 404 when the store has no such plan. Its reader may still have a copy:
 * browsers keep the last few plans they opened, also after the store has deleted them.
 */
export default function PlanNotFound() {
  const { id } = useParams<{ id: string }>();
  return <BriefingClient id={id} deleted />;
}
