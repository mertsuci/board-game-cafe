import React, { useEffect, useState } from 'react';
import { 
  Menu, 
  X, 
  Home,
  LogOut, 
  User, 
  Moon, 
  Sun, 
  Bell,
} from 'lucide-react';
import { useLocation, useNavigate } from 'react-router-dom';
import { applyTheme, getStoredTheme } from '../../lib/theme';

const EmployeeLayout = ({ children }) => {
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [isDarkMode, setIsDarkMode] = useState(getStoredTheme() !== 'light');
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    applyTheme(isDarkMode ? 'dark' : 'light');
  }, [isDarkMode]);

  // Get employee name from localStorage or default
  const employeeName = localStorage.getItem('employeeName') || 'Employee';

  const navigationItems = [
    { id: 'dashboard', label: 'Dashboard', icon: Home, path: '/employee/dashboard' },
    { id: 'notifications', label: 'Notifications', icon: Bell, path: '/employee/notifications' },
    { id: 'profile', label: 'Profile', icon: User, path: '/employee/profile' },
  ];

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    localStorage.removeItem('userName');
    localStorage.removeItem('adminName');
    localStorage.removeItem('employeeName');
    navigate('/login');
  };

  const toggleTheme = () => {
    setIsDarkMode((current) => !current);
  };

  return (
    <div className="app-shell flex flex-col h-screen bg-slate-950 m-0 p-0">
      {/* Top Bar - Full Width */}
      <header className="glass-panel border-b border-slate-800/60 px-6 py-4 flex items-center justify-between flex-shrink-0 m-0 mx-4 mt-4 rounded-2xl">
        {/* Left Side - Hamburger Menu */}
        <div className="flex items-center space-x-4">
          <button
            onClick={() => setSidebarOpen(!sidebarOpen)}
            className="text-slate-400 hover:text-white transition-colors p-2 hover:bg-slate-800 rounded-lg"
          >
            {sidebarOpen ? <X size={24} /> : <Menu size={24} />}
          </button>
        </div>

        {/* Right Side - Welcome, Icons, Profile */}
        <div className="flex items-center space-x-6">
          {/* Welcome Message */}
          <div className="text-right hidden sm:block">
            <p className="text-xs uppercase tracking-[0.24em] text-emerald-300/80">Shift Center</p>
            <p className="text-sm font-semibold text-white">{employeeName}</p>
          </div>

          {/* Notifications Icon */}
          <button 
            onClick={() => navigate('/employee/notifications')}
            className="relative text-slate-400 hover:text-white transition-colors p-2 hover:bg-slate-800 rounded-lg"
          >
            <Bell size={20} />
            <span className="absolute top-0 right-0 h-2 w-2 bg-red-500 rounded-full"></span>
          </button>

          {/* Theme Toggle */}
          <button
            onClick={toggleTheme}
            className="text-slate-400 hover:text-white transition-colors p-2 hover:bg-slate-800 rounded-lg"
          >
            {isDarkMode ? <Sun size={20} /> : <Moon size={20} />}
          </button>

          {/* Profile Icon */}
          <button
            onClick={() => navigate('/employee/profile')}
            className="text-slate-400 hover:text-white transition-colors p-2 hover:bg-slate-800 rounded-lg"
          >
            <User size={20} />
          </button>
        </div>
      </header>

      {/* Main Content Area */}
      <div className="flex flex-1 overflow-hidden m-0 p-0">
        {/* Left Sidebar */}
        <aside
          className={`${
            sidebarOpen ? 'w-64' : 'w-0'
          } transition-all duration-300 ease-in-out glass-panel text-white overflow-hidden flex flex-col border border-slate-800/60 flex-shrink-0 m-4 mr-0 rounded-3xl`}
        >
        {/* Sidebar Header */}
        <div className="p-6 border-b border-slate-800/60">
          <p className="text-xs uppercase tracking-[0.26em] text-emerald-300/80">Board Game Cafe</p>
          <h2 className="text-2xl font-bold mt-2">Crew Hub</h2>
          <p className="text-sm text-slate-400 mt-2">Keep up with shifts, notices, and your branch duties.</p>
        </div>

        {/* Navigation Items */}
        <nav className="flex-1 overflow-y-auto p-4 space-y-2">
          {navigationItems.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                onClick={() => navigate(item.path)}
                className={`w-full flex items-center space-x-3 px-4 py-3 rounded-2xl transition-colors text-left ${
                  location.pathname === item.path
                    ? 'bg-gradient-to-r from-emerald-500/20 to-teal-500/20 text-white border border-emerald-400/30'
                    : 'text-slate-200 hover:bg-slate-800/80 hover:text-white'
                }`}
              >
                <Icon size={20} />
                <span className="font-medium">{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Logout Button */}
        <div className="border-t border-slate-800/60 p-4">
          <button
            onClick={handleLogout}
            className="w-full flex items-center space-x-3 px-4 py-3 rounded-lg hover:bg-slate-800 transition-colors text-red-400 hover:text-red-300"
          >
            <LogOut size={20} />
            <span className="font-medium">Logout</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto p-6 m-0">
        {children}
      </main>
      </div>
    </div>
  );
};

export default EmployeeLayout;
