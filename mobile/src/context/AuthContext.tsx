import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { api } from '../services/api';

interface User {
  id: string;
  email: string;
  name: string;
  picture?: string;
}

interface Subscription {
  status: string;
  plan?: string;
}

interface AuthContextType {
  user: User | null;
  subscription: Subscription | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  hasActiveSubscription: boolean;
  signIn: (idToken: string) => Promise<void>;
  signOut: () => Promise<void>;
  refreshSubscription: (subscription: Subscription) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [subscription, setSubscription] = useState<Subscription | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadStoredAuth();
  }, []);

  async function loadStoredAuth() {
    try {
      await api.init();
      const stored = await api.getStoredUser();
      if (stored) {
        setUser(stored.user);
        setSubscription(stored.subscription);
      }
    } catch (error) {
      console.error('Failed to load auth:', error);
    } finally {
      setIsLoading(false);
    }
  }

  async function signIn(idToken: string) {
    try {
      const response = await api.googleAuth(idToken);
      setUser(response.user);
      setSubscription(response.subscription);
    } catch (error) {
      console.error('Sign in failed:', error);
      throw error;
    }
  }

  async function signOut() {
    await api.clearToken();
    setUser(null);
    setSubscription(null);
  }

  function refreshSubscription(newSubscription: Subscription) {
    setSubscription(newSubscription);
  }

  const value: AuthContextType = {
    user,
    subscription,
    isLoading,
    isAuthenticated: !!user,
    hasActiveSubscription: subscription?.status === 'active',
    signIn,
    signOut,
    refreshSubscription,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}

