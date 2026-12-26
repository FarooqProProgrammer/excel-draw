import { useMemo, useRef } from 'react';
import { env } from '../config/env';
import { createLocalStore, namespaced } from '../storage/localStore';
import { createSupabaseStore } from '../storage/supabaseStore';
import type { DrawingStore } from '../storage/types';
import { useSession } from './session';

export interface Stores {
  /** Where the current person's drawings live. */
  store: DrawingStore;
  /** Signed in only: browser copies of edits that have not reached the account. */
  backup?: DrawingStore;
  /** Drawings made without an account. */
  guest: DrawingStore;
}

export function useStores(): Stores {
  const { userId, getToken } = useSession();
  const token = useRef(getToken);
  token.current = getToken;

  return useMemo(() => {
    const guest = createLocalStore(window.localStorage);
    if (!userId) return { store: guest, guest };
    return {
      guest,
      store: createSupabaseStore(env.supabaseUrl!, env.supabaseKey!, () => token.current()),
      backup: createLocalStore(namespaced(window.localStorage, `backup:${userId}:`)),
    };
  }, [userId]);
}
