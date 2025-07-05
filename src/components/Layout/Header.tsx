import React, { useState, useCallback, memo } from 'react';
import { Search, Bell, Settings, LogOut, UserPlus } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { useAuthContext } from '../Auth/AuthContext';
import SignUpModal from '../Forms/SignUpModal';

const Header: React.FC = memo(() => {
  const { state } = useApp();
  const { user } = state;
  const { signOut } = useAuthContext();
  const [isSignUpModalOpen, setIsSignUpModalOpen] = useState(false);

  const handleLogout = useCallback(async () => {
    try {
      await signOut();
    } catch (error) {
      console.error('Logout error:', error);
    }
  }, [signOut]);

  const handleOpenSignUpModal = useCallback(() => {
    setIsSignUpModalOpen(true);
  }, []);

  const handleCloseSignUpModal = useCallback(() => {
    setIsSignUpModalOpen(false);
  }, []);

  return (
    <header className="bg-white border-b border-claude-200 px-6 py-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-claude-400" />
            <input
              type="text"
              placeholder="Search..."
              className="pl-10 pr-4 py-2 border border-claude-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent w-80"
            />
          </div>
        </div>

        <div className="flex items-center space-x-2">
          {(user?.role === 'admin' || user?.role === 'super_admin') && (
            <button 
              onClick={handleOpenSignUpModal}
              className="p-2 text-claude-400 hover:text-claude-600 hover:bg-claude-100 rounded-lg transition-colors"
              title="Create Account"
            >
              <UserPlus className="h-5 w-5" />
            </button>
          )}
          <button className="p-2 text-claude-400 hover:text-claude-600 hover:bg-claude-100 rounded-lg transition-colors">
            <Bell className="h-5 w-5" />
          </button>
          <button className="p-2 text-claude-400 hover:text-claude-600 hover:bg-claude-100 rounded-lg transition-colors">
            <Settings className="h-5 w-5" />
          </button>
          <button
            onClick={handleLogout}
            className="p-2 text-claude-400 hover:text-claude-600 hover:bg-claude-100 rounded-lg transition-colors"
            title="Logout"
          >
            <LogOut className="h-5 w-5" />
          </button>
          <div className="flex items-center space-x-3 border-l border-claude-200 pl-4">
            <div className="text-right">
              <p className="text-sm font-medium text-claude-900">{user?.fullName}</p>
              <p className="text-xs text-claude-500">{user?.email}</p>
            </div>
            <div className="w-8 h-8 bg-primary-500 rounded-full flex items-center justify-center">
              <span className="text-sm font-medium text-white">
                {user?.fullName ? user.fullName.charAt(0).toUpperCase() : 'G'}
              </span>
            </div>
          </div>
        </div>
      </div>
      
      <SignUpModal 
        isOpen={isSignUpModalOpen} 
        onClose={handleCloseSignUpModal} 
      />
    </header>
  );
});

Header.displayName = 'Header';

export default Header;
