import React, { memo } from 'react';
import { Outlet } from 'react-router-dom';
import Sidebar from './Sidebar';
import Header from './Header';

const Layout: React.FC = memo(() => {
  return (
    <div className="flex h-screen bg-claude-50 layout-container">
      <div className="flex-shrink-0 sidebar">
        <Sidebar />
      </div>
      <div className="flex-1 flex flex-col overflow-hidden">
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
