import React, { memo, useMemo } from 'react';
import { NavLink } from 'react-router-dom';
import { 
  LayoutDashboard, 
  Users, 
  Bus, 
  MapPin, 
  CreditCard, 
  FileText,
  Building2,
  UserCog,
  Building
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { useAuthContext } from '../Auth/AuthContext';

const Sidebar: React.FC = memo(() => {
  const { state } = useApp();
  const { user, branches } = state;
  const { loading: authLoading } = useAuthContext();

  const navigationItems = useMemo(() => [
    {
      name: 'Dashboard',
      href: '/',
      icon: LayoutDashboard,
      roles: ['super_admin', 'admin', 'branch_manager', 'parent_student'],
    },
    // {
    //   name: 'Organizations',
    //   href: '/organizations',
    //   icon: Building,
    //   roles: ['super_admin'],
    // },
    {
      name: 'Students',
      href: '/students',
      icon: Users,
      roles: ['super_admin', 'admin', 'branch_manager'],
    },
    {
      name: 'Routes',
      href: '/routes',
      icon: MapPin,
      roles: ['super_admin', 'admin', 'branch_manager'],
    },
    {
      name: 'Buses',
      href: '/buses',
      icon: Bus,
      roles: ['super_admin', 'admin', 'branch_manager'],
    },
    {
      name: 'Branches',
      href: '/branches',
      icon: Building2,
      roles: ['super_admin', 'admin'],
    },
    {
      name: 'Payments',
      href: '/payments',
      icon: CreditCard,
      roles: ['super_admin', 'admin', 'branch_manager', 'parent_student'],
    },
    {
      name: 'Fee Slabs',
      href: '/admin/fee-slabs',
      icon: LayoutDashboard,
      roles: ['super_admin', 'admin'],
    },
    {
      name: 'Reports',
      href: '/reports',
      icon: FileText,
      roles: ['super_admin', 'admin', 'branch_manager'],
    },
  ], []);

  const filteredItems = useMemo(() => 
    navigationItems.filter(item => 
      user && item.roles.includes(user.role)
    ), [navigationItems, user]
  );

  const userBranchName = useMemo(() => {
    if (user?.role === 'branch_manager' && user?.branchId) {
      return branches.find(b => b.id === user.branchId)?.name || 'No Branch';
    }
    return null;
  }, [user?.role, user?.branchId, branches]);

  // Show loading state if auth is still loading
  if (authLoading || !user) {
    return (
      <div className="flex flex-col w-64 bg-white border-r border-gray-200 h-full overflow-hidden">
        {/* Logo */}
        <div className="flex items-center justify-center h-16 border-b border-gray-200 bg-primary-600 flex-shrink-0">
          <div className="flex items-center space-x-2">
            <Bus className="h-8 w-8 text-white" />
            <span className="text-xl font-bold text-white">SchoolBus Pro</span>
          </div>
        </div>

        {/* Loading Navigation */}
        <nav className="flex-1 px-4 py-6 space-y-2 overflow-y-auto">
          {navigationItems.slice(0, 3).map((item, index) => (
            <div key={index} className="flex items-center px-4 py-3 text-gray-400">
              <div className="h-5 w-5 mr-3 bg-gray-200 rounded animate-pulse"></div>
              <div className="h-4 bg-gray-200 rounded animate-pulse flex-1"></div>
            </div>
          ))}
        </nav>

        {/* Loading User Info */}
        <div className="p-4 border-t border-gray-200 flex-shrink-0">
          <div className="flex items-center">
            <div className="flex-shrink-0">
              <div className="w-8 h-8 bg-gray-200 rounded-full animate-pulse"></div>
            </div>
            <div className="ml-3 flex-1">
              <div className="h-4 bg-gray-200 rounded animate-pulse mb-1"></div>
              <div className="h-3 bg-gray-200 rounded animate-pulse w-16"></div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col w-64 bg-white border-r border-gray-200 h-full overflow-hidden">
      {/* Logo */}
      <div className="flex items-center justify-center h-16 border-b border-gray-200 bg-primary-600 flex-shrink-0">
        <div className="flex items-center space-x-2">
          <Bus className="h-8 w-8 text-white" />
          <span className="text-xl font-bold text-white">SchoolBus Pro</span>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-4 py-6 space-y-2 overflow-y-auto">
        {filteredItems.map((item) => (
          <NavLink
            key={item.name}
            to={item.href}
            className={({ isActive }) =>
              `nav-link ${isActive ? 'active' : ''}`
            }
          >
            <item.icon className="h-5 w-5 mr-3" />
            {item.name}
          </NavLink>
        ))}
      </nav>

      {/* User Info */}
      <div className="p-4 border-t border-gray-200 flex-shrink-0">
        <div className="flex items-center">
          <div className="flex-shrink-0">
            <div className="w-8 h-8 bg-primary-500 rounded-full flex items-center justify-center">
              <span className="text-sm font-medium text-white">
                {user?.fullName?.charAt(0)?.toUpperCase() || 'U'}
              </span>
            </div>
          </div>
          <div className="ml-3">
            <p className="text-sm font-medium text-gray-900">{user?.fullName || 'Loading...'}</p>
            <p className="text-xs text-gray-500 capitalize">{user?.role || 'loading'}</p>
            {userBranchName && (
              <p className="text-xs text-gray-500 mt-0.5">
                {userBranchName}
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
});

Sidebar.displayName = 'Sidebar';

export default Sidebar;
