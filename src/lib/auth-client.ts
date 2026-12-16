import {useCallback, useEffect, useState} from 'react';
import {createAuthClient} from 'better-auth/react';
import type {PosUser} from '@shared/pos';
import {getPosMe} from './pos-api';

function resolveAuthBaseUrl(): string {
  const apiUrl = import.meta.env.VITE_API_URL;
  if (apiUrl && /^https?:\/\//i.test(apiUrl)) {
    return new URL(apiUrl).origin;
  }
  if (typeof window !== 'undefined') {
    return window.location.origin;
  }
  return 'http://localhost:3000';
}

export const authClient = createAuthClient({
  baseURL: resolveAuthBaseUrl(),
  fetchOptions: {
    credentials: 'include',
  },
});

export function usePosAuth() {
  const session = authClient.useSession();
  const sessionUserId = session.data?.user?.id ?? null;
  const [resolved, setResolved] = useState<{id: string; user: PosUser | null}>({id: '', user: null});

  const loadMe = useCallback(async (expectedId: string) => {
    try {
      const {user} = await getPosMe();
      setResolved({id: expectedId, user});
    } catch {
      setResolved({id: expectedId, user: null});
    }
  }, []);

  useEffect(() => {
    if (!sessionUserId) return;
    let active = true;
    getPosMe()
      .then(({user}) => { if (active) setResolved({id: sessionUserId, user}); })
      .catch(() => { if (active) setResolved({id: sessionUserId, user: null}); });
    return () => { active = false; };
  }, [sessionUserId]);

  const user = sessionUserId && resolved.id === sessionUserId ? resolved.user : null;
  const loading = session.isPending || (Boolean(sessionUserId) && resolved.id !== sessionUserId);

  const refresh = useCallback(async () => {
    await session.refetch();
    if (sessionUserId) await loadMe(sessionUserId);
  }, [session, sessionUserId, loadMe]);

  const signOut = useCallback(async () => {
    await authClient.signOut();
    setResolved({id: '', user: null});
  }, []);

  return {user, loading, refresh, signOut};
}
