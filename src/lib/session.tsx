import type { Session } from '@supabase/supabase-js';
import { createContext, type ReactNode, useContext, useEffect, useState } from 'react';

import { disablePush, enablePush } from './push';
import { clearReports } from './reports';
import { supabase } from './supabase';

type Value = { session: Session | null; ready: boolean; signOut: () => Promise<void> };

const SessionContext = createContext<Value>({
  session: null,
  ready: false,
  signOut: async () => {},
});

export const useSession = () => useContext(SessionContext);

export function SessionProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setReady(true);
    });
    const { data } = supabase.auth.onAuthStateChange((_event, next) => setSession(next));
    return () => data.subscription.unsubscribe();
  }, []);

  const userId = session?.user.id;
  useEffect(() => {
    if (!ready) return;
    // Reports belong to whoever searched for them.
    clearReports();
    // Links this phone to the account if notifications are already allowed.
    if (userId) enablePush({ ask: false });
  }, [ready, userId]);

  const signOut = async () => {
    // First, while the account can still be used to do it.
    await disablePush();
    await supabase.auth.signOut({ scope: 'local' });
  };

  return <SessionContext.Provider value={{ session, ready, signOut }}>{children}</SessionContext.Provider>;
}
