
import React from 'react';
import { Search, Bell, Settings, LogOut } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { useAuthContext } from '../Auth/AuthContext';

const Header: React.FC = () => {
  const { state } = useApp();
  const { user } = state;
  const { signOut } = useAuthContext();

  const handleLogout = async () => {
    try {
      await signOut();
    } catch (error) {
      console.error('Logout error:', error);
    }
  };

  return (
    <header className="bg-white border-b border-claude-200 px-6 py-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center flex-1">
          <div className="relative max-w-md">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-claude-400" />
            <input
              type="text"
              placeholder="Search students, routes, or payments..."
              className="pl-10 pr-4 py-2 border border-claude-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent w-96"
            />
          </div>
        </div>

        <div className="flex items-center space-x-4">
          <button className="p-2 text-claude-400 hover:text-claude-600 hover:bg-claude-100 rounded-lg transition-colors">
            <Bell className="h-5 w-5" />
          </button>
          <button className="p-2 text-claude-400 hover:text-claude-600 hover:bg-claude-100 rounded-lg transition-colors">
            <Settings className="h-5 w-5" />
          </button>
          <button 
            onClick={handleLogout}
            className="p-2 text-claude-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
            title="Logout"
          >
            <LogOut className="h-5 w-5" />
          </button>
          
          <div className="flex items-center space-x-3 border-l border-claude-200 pl-4">
            <div className="text-right">
              <p className="text-sm font-medium text-claude-900">{user?.name}</p>
              <p className="text-xs text-claude-500">{user?.email}</p>
            </div>
            <div className="w-8 h-8 bg-primary-500 rounded-full flex items-center justify-center">
              <span className="text-sm font-medium text-white">
                {user?.name.charAt(0).toUpperCase()}
              </span>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
};

export default Header;
