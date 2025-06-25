
import React from 'react';
import { NavLink } from 'react-router-dom';
import { 
  LayoutDashboard, 
  Users, 
  Bus, 
  MapPin, 
  CreditCard, 
  FileText,
  Building2
} from 'lucide-react';
import { useApp } from '../../context/AppContext';

const Sidebar: React.FC = () => {
  const { state } = useApp();
  const { user } = state;

  const navigationItems = [
    {
      name: 'Dashboard',
      href: '/',
      icon: LayoutDashboard,
      roles: ['admin', 'branch_manager', 'parent_student']
    },
    {
      name: 'Students',
      href: '/students',
      icon: Users,
      roles: ['admin', 'branch_manager']
    },
    {
      name: 'Routes',
      href: '/routes',
      icon: MapPin,
      roles: ['admin', 'branch_manager']
    },
    {
      name: 'Buses',
      href: '/buses',
      icon: Bus,
      roles: ['admin', 'branch_manager']
    },
    {
      name: 'Branches',
      href: '/branches',
      icon: Building2,
      roles: ['admin']
    },
    {
      name: 'Payments',
      href: '/payments',
      icon: CreditCard,
      roles: ['admin', 'branch_manager', 'parent_student']
    },
    {
      name: 'Reports',
      href: '/reports',
      icon: FileText,
      roles: ['admin', 'branch_manager']
    },
  ];

  const filteredItems = navigationItems.filter(item => 
    user && item.roles.includes(user.role)
  );

  return (
    <div className="flex flex-col w-64 bg-white border-r border-claude-200 h-full">
      {/* Logo */}
      <div className="flex items-center justify-center h-16 border-b border-claude-200 bg-primary-600">
        <div className="flex items-center space-x-2">
          <Bus className="h-8 w-8 text-white" />
          <span className="text-xl font-bold text-white">SchoolBus Pro</span>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-4 py-6 space-y-2">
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
      <div className="p-4 border-t border-claude-200">
        <div className="flex items-center">
          <div className="flex-shrink-0">
            <div className="w-8 h-8 bg-primary-500 rounded-full flex items-center justify-center">
              <span className="text-sm font-medium text-white">
                {user?.name.charAt(0).toUpperCase()}
              </span>
            </div>
          </div>
          <div className="ml-3">
            <p className="text-sm font-medium text-claude-900">{user?.name}</p>
            <p className="text-xs text-claude-500 capitalize">
              {user?.role === 'branch_manager' ? 'Branch Manager' : 
               user?.role === 'parent_student' ? 'Parent/Student' : 'Admin'}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Sidebar;
