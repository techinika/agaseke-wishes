import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { auth, signInWithGooglePopup, signOutFirebase } from '../lib/firebase';
import { checkUserIsAdmin, ensureUserProfile, tryFetchJson } from '../lib/cardsApi';

interface AuthContextValue {
  user: User | null;
  authReady: boolean;
  isAdmin: boolean;
  signInWithGoogle: () => Promise<User | null>;
  signOut: () => Promise<void>;
  getIdToken: () => Promise<string | null>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      if (firebaseUser) {
        try {
          await ensureUserProfile(firebaseUser);
          const token = await firebaseUser.getIdToken();
          const apiRes = await tryFetchJson<{ isAdmin?: boolean }>('/api/auth/me', {
            headers: { Authorization: `Bearer ${token}` },
          });
          if (apiRes.available) {
            setIsAdmin(apiRes.ok ? Boolean(apiRes.data.isAdmin) : false);
          } else {
            setIsAdmin(await checkUserIsAdmin(firebaseUser.uid));
          }
        } catch {
          setIsAdmin(false);
        }
      } else {
        setIsAdmin(false);
      }
      setAuthReady(true);
    });
    return unsubscribe;
  }, []);

  const signInWithGoogle = async (): Promise<User | null> => {
    const cred = await signInWithGooglePopup();
    return cred.user;
  };

  const signOut = async (): Promise<void> => {
    await signOutFirebase();
    setIsAdmin(false);
  };

  const getIdToken = async (): Promise<string | null> => {
    if (!auth.currentUser) return null;
    return auth.currentUser.getIdToken();
  };

  return (
    <AuthContext.Provider value={{ user, authReady, isAdmin, signInWithGoogle, signOut, getIdToken }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
