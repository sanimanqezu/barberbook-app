import { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import type { Account } from './types';
import * as apiAuth from './api';

interface AuthCtx {
  account: Account | null;
  loading: boolean;
  signIn: (identifier: string, pin: string) => Promise<void>;
  signUp: (b: { fullName: string; phone: string; email?: string; preferredService?: string }) => Promise<void>;
  signOut: () => void;
}

const Ctx = createContext<AuthCtx>(null as unknown as AuthCtx);
export const useAuth = () => useContext(Ctx);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [account, setAccount] = useState<Account | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!apiAuth.getToken()) { setLoading(false); return; }
    apiAuth.me()
      .then(setAccount)
      .catch(() => apiAuth.clearToken())
      .finally(() => setLoading(false));
  }, []);

  const signIn = async (identifier: string, pin: string) => {
    const { token, client } = await apiAuth.login({ identifier, pin });
    apiAuth.setToken(token);
    setAccount(client);
  };
  const signUp = async (b: { fullName: string; phone: string; email?: string; preferredService?: string }) => {
    const { token, client } = await apiAuth.register(b);
    apiAuth.setToken(token);
    setAccount(client);
  };
  const signOut = () => { apiAuth.clearToken(); setAccount(null); };

  return <Ctx.Provider value={{ account, loading, signIn, signUp, signOut }}>{children}</Ctx.Provider>;
}
