
import React, { createContext, useContext, ReactNode, useEffect, useState } from 'react';
import { useAuthContext } from '@/components/Auth/AuthContext';

interface User {
  id: string;
  name: string;
  email: string;
  role: 'admin' | 'branch_manager' | 'parent_student';
  branchId?: string;
}

interface AppState {
  user: User | null;
  currentBranch: string | null;
}

interface AppContextType {
  state: AppState;
  setCurrentBranch: (branchId: string | null) => void;
}

const AppContext = createContext<AppContextType | null>(null);

export const AppProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const { profile, loading } = useAuthContext();
  const [state, setState] = useState<AppState>({
    user: null,
    currentBranch: null,
  });

  useEffect(() => {
    if (profile && !loading) {
      setState(prev => ({
        ...prev,
        user: {
          id: profile.id,
          name: profile.full_name,
          email: profile.email,
          role: profile.role,
          branchId: profile.branch_id || undefined,
        },
        currentBranch: profile.branch_id || null,
      }));
    } else if (!loading) {
      setState(prev => ({
        ...prev,
        user: null,
        currentBranch: null,
      }));
    }
  }, [profile, loading]);

  const setCurrentBranch = (branchId: string | null) => {
    setState(prev => ({
      ...prev,
      currentBranch: branchId,
    }));
  };

  return (
    <AppContext.Provider value={{ state, setCurrentBranch }}>
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
};
