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
  BarChart3,
  Calendar,
  Gamepad2,
  Users,
  DollarSign,
  AlertCircle,
  UserCheck,
  Trophy
} from 'lucide-react';
import { useLocation, useNavigate } from 'react-router-dom';
import { applyTheme, getStoredTheme } from '../../lib/theme';

const AdminLayout = ({ children }) => {
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [isDarkMode, setIsDarkMode] = useState(getStoredTheme() !== 'light');
  const navigate = useNavigate();
  const location = useLocation();

  const adminName = localStorage.getItem('adminName') || 'Admin';

  const navigationItems = [
    { id: 'dashboard', label: 'Dashboard', icon: Home, path: '/admin/dashboard' },
    { id: 'reservations', label: 'Reservations', icon: Calendar, path: '/admin/reservations' },
    { id: 'checkin-checkout', label: 'Check-In/Out', icon: BarChart3, path: '/admin/checkin-checkout' },
    { id: 'games', label: 'Game Management', icon: Gamepad2, path: '/admin/games' },
    { id: 'tournaments', label: 'Tournaments', icon: Trophy, path: '/admin/tournaments' },
    { id: 'customers', label: 'Customers', icon: Users, path: '/admin/customers' },
    { id: 'employees', label: 'Employees', icon: UserCheck, path: '/admin/employees' },
    { id: 'billing', label: 'Billing', icon: DollarSign, path: '/admin/billing' },
    { id: 'incidents', label: 'Incidents', icon: AlertCircle, path: '/admin/incidents' },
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
      {/* Top Bar */}
      <header className="glass-panel border-b border-slate-800/60 px-6 py-4 flex items-center justify-between flex-shrink-0 m-0 mx-4 mt-4 rounded-2xl">
        <div className="flex items-center space-x-4">
          <button
            onClick={() => setSidebarOpen(!sidebarOpen)}
            className="text-slate-400 hover:text-white transition-colors p-2 hover:bg-slate-800 rounded-lg"
          >
            {sidebarOpen ? <X size={24} /> : <Menu size={24} />}
          </button>
        </div>

        <div className="flex items-center space-x-6">
          <div className="text-right hidden sm:block">
            <p className="text-xs uppercase tracking-[0.24em] text-amber-300/80">Command Deck</p>
            <p className="text-sm font-semibold text-white">{adminName}</p>
          </div>

          <button
            onClick={() => navigate('/admin/incidents')}
            className="relative text-slate-400 hover:text-white transition-colors p-2 hover:bg-slate-800 rounded-lg"
          >
            <Bell size={20} />
            <span className="absolute top-0 right-0 h-2 w-2 bg-red-500 rounded-full"></span>
          </button>

          <button
            onClick={toggleTheme}
            className="text-slate-400 hover:text-white transition-colors p-2 hover:bg-slate-800 rounded-lg"
          >
            {isDarkMode ? <Sun size={20} /> : <Moon size={20} />}
          </button>

          <button
            onClick={() => navigate('/admin/dashboard')}
            className="text-slate-400 hover:text-white transition-colors p-2 hover:bg-slate-800 rounded-lg"
          >
            <User size={20} />
          </button>
        </div>
      </header>

      {/* Main Content Area */}
      <div className="flex flex-1 overflow-hidden m-0 p-0">
        {/* Sidebar */}
        <aside
          className={`${
            sidebarOpen ? 'w-64' : 'w-0'
          } transition-all duration-300 ease-in-out glass-panel text-white overflow-hidden flex flex-col border border-slate-800/60 flex-shrink-0 m-4 mr-0 rounded-3xl`}
        >
          <div className="p-6 border-b border-slate-800/60">
            <p className="text-xs uppercase tracking-[0.26em] text-amber-300/80">Board Game Cafe</p>
            <h2 className="text-2xl font-bold mt-2">Ops Studio</h2>
            <p className="text-sm text-slate-400 mt-2">Monitor sessions, people, inventory, and issues in one place.</p>
          </div>

          <nav className="flex-1 overflow-y-auto p-4 space-y-2">
            {navigationItems.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  onClick={() => navigate(item.path)}
                  className={`w-full flex items-center space-x-3 px-4 py-3 rounded-2xl transition-colors text-left ${
                    location.pathname === item.path
                      ? 'bg-gradient-to-r from-amber-500/20 to-orange-500/20 text-white border border-amber-400/30'
                      : 'text-slate-200 hover:bg-slate-800/80 hover:text-white'
                  }`}
                >
                  <Icon size={20} />
                  <span className="font-medium">{item.label}</span>
                </button>
              );
            })}
          </nav>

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
        <main className="flex-1 overflow-y-auto p-6 m-0 bg-slate-950">
          {children}
        </main>
      </div>
    </div>
  );
};

export default AdminLayout;
