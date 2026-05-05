import React, { useState } from 'react';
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
  UserCheck
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';

const AdminLayout = ({ children }) => {
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [isDarkMode, setIsDarkMode] = useState(true);
  const navigate = useNavigate();

  const adminName = localStorage.getItem('adminName') || 'Admin';

  const navigationItems = [
    { id: 'dashboard', label: 'Dashboard', icon: Home, path: '/admin/dashboard' },
    { id: 'reservations', label: 'Reservations', icon: Calendar, path: '/admin/reservations' },
    { id: 'checkin-checkout', label: 'Check-In/Out', icon: BarChart3, path: '/admin/checkin-checkout' },
    { id: 'games', label: 'Game Management', icon: Gamepad2, path: '/admin/games' },
    { id: 'customers', label: 'Customers', icon: Users, path: '/admin/customers' },
    { id: 'employees', label: 'Employees', icon: UserCheck, path: '/admin/employees' },
    { id: 'billing', label: 'Billing', icon: DollarSign, path: '/admin/billing' },
    { id: 'incidents', label: 'Incidents', icon: AlertCircle, path: '/admin/incidents' },
  ];

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('adminName');
    navigate('/login');
  };

  const toggleTheme = () => {
    setIsDarkMode(!isDarkMode);
    document.documentElement.classList.toggle('dark');
  };

  return (
    <div className="flex flex-col h-screen bg-slate-950 m-0 p-0">
      {/* Top Bar */}
      <header className="bg-slate-900 border-b border-slate-800 px-6 py-4 flex items-center justify-between flex-shrink-0 m-0">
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
            <p className="text-sm text-slate-400">Admin Panel</p>
            <p className="text-sm font-semibold text-white">{adminName}</p>
          </div>

          <button className="relative text-slate-400 hover:text-white transition-colors p-2 hover:bg-slate-800 rounded-lg">
            <Bell size={20} />
            <span className="absolute top-0 right-0 h-2 w-2 bg-red-500 rounded-full"></span>
          </button>

          <button
            onClick={toggleTheme}
            className="text-slate-400 hover:text-white transition-colors p-2 hover:bg-slate-800 rounded-lg"
          >
            {isDarkMode ? <Sun size={20} /> : <Moon size={20} />}
          </button>

          <button className="text-slate-400 hover:text-white transition-colors p-2 hover:bg-slate-800 rounded-lg">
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
          } transition-all duration-300 ease-in-out bg-slate-900 text-white overflow-hidden flex flex-col border-r border-slate-800 flex-shrink-0 m-0`}
        >
          <div className="p-6 border-b border-slate-800">
            <h2 className="text-xl font-bold">Board Game Cafe</h2>
            <p className="text-xs text-slate-400 mt-1">Admin Control</p>
          </div>

          <nav className="flex-1 overflow-y-auto p-4 space-y-2">
            {navigationItems.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  onClick={() => navigate(item.path)}
                  className="w-full flex items-center space-x-3 px-4 py-3 rounded-lg hover:bg-slate-800 transition-colors text-left text-slate-200 hover:text-white"
                >
                  <Icon size={20} />
                  <span className="font-medium">{item.label}</span>
                </button>
              );
            })}
          </nav>

          <div className="border-t border-slate-800 p-4">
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
