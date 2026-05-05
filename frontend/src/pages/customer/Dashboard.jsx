import React from 'react';
import { useNavigate } from 'react-router-dom';

const Dashboard = () => {
  const navigate = useNavigate();

  return (
    <div>
      <h1 className="text-3xl font-bold text-white mb-6">Welcome to Your Dashboard</h1>
      
      <div className="grid gap-6">
        {/* Summary Cards - 3x2 Grid */}
        <div className="grid grid-cols-2 gap-6">
          <button
            onClick={() => navigate('/user/reservations')}
            className="bg-slate-800 rounded-lg p-6 border border-slate-700 text-left hover:bg-slate-700 transition-all"
          >
            <h3 className="text-slate-400 text-sm font-medium mb-2">Table Reservation</h3>
            <p className="text-3xl font-bold text-white">12</p>
            <p className="text-xs text-slate-400 mt-1">Available tables</p>
          </button>

          <button
            onClick={() => navigate('/user/menu')}
            className="bg-slate-800 rounded-lg p-6 border border-slate-700 text-left hover:bg-slate-700 transition-all"
          >
            <h3 className="text-slate-400 text-sm font-medium mb-2">Menu</h3>
            <p className="text-3xl font-bold text-yellow-400">15</p>
            <p className="text-xs text-slate-400 mt-1">Dining options</p>
          </button>

          <button
            onClick={() => navigate('/user/library')}
            className="bg-slate-800 rounded-lg p-6 border border-slate-700 text-left hover:bg-slate-700 transition-all"
          >
            <h3 className="text-slate-400 text-sm font-medium mb-2">Game Library</h3>
            <p className="text-3xl font-bold text-blue-400">500+</p>
            <p className="text-xs text-slate-400 mt-1">Games available</p>
          </button>

          <button
            onClick={() => navigate('/user/dashboard')}
            className="bg-slate-800 rounded-lg p-6 border border-slate-700 text-left hover:bg-slate-700 transition-all"
          >
            <h3 className="text-slate-400 text-sm font-medium mb-2">My Reservations</h3>
            <p className="text-3xl font-bold text-white">3</p>
            <p className="text-xs text-slate-400 mt-1">Upcoming bookings</p>
          </button>

          <button
            onClick={() => navigate('/user/tournaments')}
            className="bg-slate-800 rounded-lg p-6 border border-slate-700 text-left hover:bg-slate-700 transition-all"
          >
            <h3 className="text-slate-400 text-sm font-medium mb-2">Tournaments</h3>
            <p className="text-3xl font-bold text-purple-400">8</p>
            <p className="text-xs text-slate-400 mt-1">Active tournaments</p>
          </button>

          <button
            onClick={() => navigate('/user/loyalty')}
            className="bg-slate-800 rounded-lg p-6 border border-slate-700 text-left hover:bg-slate-700 transition-all"
          >
            <h3 className="text-slate-400 text-sm font-medium mb-2">Loyalty Dashboard</h3>
            <p className="text-3xl font-bold text-emerald-400">850</p>
            <p className="text-xs text-slate-400 mt-1">Points earned</p>
          </button>
        </div>

        {/* Recent Activity
        <div className="bg-slate-800 rounded-lg p-6 border border-slate-700">
          <h2 className="text-xl font-bold text-white mb-4">Recent Reservations</h2>
          <div className="space-y-3">
            <div className="flex justify-between items-center p-3 bg-slate-900 rounded-lg">
              <div>
                <p className="text-white font-medium">Table Reserved - Catan</p>
                <p className="text-slate-400 text-sm">March 24, 2026</p>
              </div>
              <span className="bg-emerald-500/20 text-emerald-400 text-xs px-3 py-1 rounded-full">Confirmed</span>
            </div>
            
            <div className="flex justify-between items-center p-3 bg-slate-900 rounded-lg">
              <div>
                <p className="text-white font-medium">Tournament Registered - Chess</p>
                <p className="text-slate-400 text-sm">March 20, 2026</p>
              </div>
              <span className="bg-blue-500/20 text-blue-400 text-xs px-3 py-1 rounded-full">Registered</span>
            </div>
          </div>
        </div> */}
      </div>
    </div>
  );
};

export default Dashboard;
