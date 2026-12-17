'use client';

import { ReactNode, useEffect, useState } from 'react';
import Link from 'next/link';

const KEY = 'races-query';

/** Keeps the last conditions for this tab, so a race page can link back to the same list. */
export function rememberRaceQuery(queryString: string) {
  try {
    sessionStorage.setItem(KEY, queryString);
  } catch {
    // Storage can be blocked; the link then opens the full list.
  }
}

interface Props {
  className?: string;
  children: ReactNode;
}

export default function RacesLink({ className, children }: Props) {
  const [queryString, setQueryString] = useState('');
  useEffect(() => {
    try {
      setQueryString(sessionStorage.getItem(KEY) ?? '');
    } catch {
      // See above.
    }
  }, []);
  return (
    <Link href={queryString ? `/races?${queryString}` : '/races'} className={className}>
      {children}
    </Link>
  );
}
