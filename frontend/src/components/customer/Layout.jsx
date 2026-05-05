import React, { useEffect, useState } from 'react';
import {
  Menu, 
  X, 
  Calendar, 
  BookOpen, 
  Clock, 
  Trophy, 
  Gift, 
  LogOut, 
  User, 
  Moon, 
  Sun, 
  Bell, 
  CoffeeIcon,
  Home
} from 'lucide-react';
import { useLocation, useNavigate } from 'react-router-dom';
import { applyTheme, getStoredTheme } from '../../lib/theme';

const Layout = ({ children }) => {
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [isDarkMode, setIsDarkMode] = useState(getStoredTheme() !== 'light');
  const navigate = useNavigate();
  const location = useLocation();

  // Get user name from localStorage or default
  const userName = localStorage.getItem('userName') || 'User';

  const navigationItems = [
    { id: 'dashboard', label: 'Dashboard', icon: Home, path: '/user/dashboard' },
    { id: 'reservations', label: 'Table Reservation', icon: Calendar, path: '/user/reservations' },
    { id: 'menu', label: 'Menu', icon: CoffeeIcon, path: '/user/menu' },
    { id: 'library', label: 'Game Library', icon: BookOpen, path: '/user/library' },
    { id: 'my-reservations', label: 'My Reservations', icon: Clock, path: '/user/my-reservations' },
    { id: 'profile', label: 'Profile', icon: User, path: '/user/profile' },
    { id: 'tournaments', label: 'Tournaments', icon: Trophy, path: '/user/tournaments' },
    { id: 'loyalty', label: 'Loyalty Dashboard', icon: Gift, path: '/user/loyalty' },
  ];

  useEffect(() => {
    applyTheme(isDarkMode ? 'dark' : 'light');
  }, [isDarkMode]);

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
            <p className="text-xs uppercase tracking-[0.24em] text-slate-400">Player Lounge</p>
            <p className="text-sm font-semibold text-white">{userName}</p>
          </div>

          {/* Notifications Icon */}
          <button
            onClick={() => navigate('/user/notifications')}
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
            onClick={() => navigate('/user/profile')}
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
          <p className="text-xs uppercase tracking-[0.26em] text-cyan-300/80">Board Game Cafe</p>
          <h2 className="text-2xl font-bold mt-2">Playbook</h2>
          <p className="text-sm text-slate-400 mt-2">Reserve tables, join events, and track orders.</p>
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
                    ? 'bg-gradient-to-r from-cyan-500/20 to-blue-500/20 text-white border border-cyan-400/30'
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

export default Layout;
