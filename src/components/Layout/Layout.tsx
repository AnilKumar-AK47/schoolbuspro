import React, { memo } from 'react';
import { Outlet } from 'react-router-dom';
import Sidebar from './Sidebar';
import Header from './Header';

const Layout: React.FC = memo(() => {
  return (
    <div className="flex h-screen bg-gray-50 layout-container overflow-hidden">
      <div className="flex-shrink-0 sidebar h-full">
        <Sidebar />
      </div>
      <div className="flex-1 flex flex-col min-h-0 overflow-hidden">
        <Header />
        <main className="flex-1 overflow-y-auto bg-claude-50 p-6 content-container">
          <div className="max-w-7xl mx-auto">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
});

Layout.displayName = 'Layout';

export default Layout;
