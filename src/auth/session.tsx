import { createContext, useContext, type ReactNode } from 'react';
import { ClerkProvider, useAuth } from '@clerk/react';
import { useNavigate } from 'react-router';
import { cloudConfigured, env } from '../config/env';

export interface Session {
  isLoaded: boolean;
  userId: string | null;
  getToken: () => Promise<string | null>;
}

const guest: Session = { isLoaded: true, userId: null, getToken: async () => null };
const SessionContext = createContext<Session>(guest);

export const useSession = () => useContext(SessionContext);

function ClerkSession({ children }: { children: ReactNode }) {
  const { isLoaded, userId, getToken } = useAuth();
  return (
    <SessionContext.Provider value={{ isLoaded, userId: userId ?? null, getToken: () => getToken() }}>
      {children}
    </SessionContext.Provider>
  );
}

export function SessionProvider({ children }: { children: ReactNode }) {
  const navigate = useNavigate();
  if (!cloudConfigured) return <SessionContext.Provider value={guest}>{children}</SessionContext.Provider>;
  return (
    <ClerkProvider
      publishableKey={env.clerkKey!}
      routerPush={(to) => navigate(to)}
      routerReplace={(to) => navigate(to, { replace: true })}
      afterSignOutUrl="/"
    >
      <ClerkSession>{children}</ClerkSession>
    </ClerkProvider>
  );
}
