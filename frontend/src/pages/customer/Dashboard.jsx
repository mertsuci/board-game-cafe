import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';

import { apiRequest, getCurrentUser } from '../../lib/api';

const Dashboard = () => {
  const navigate = useNavigate();
  const currentUser = getCurrentUser();
  const [stats, setStats] = useState({
    reservations: 0,
    menuItems: 0,
    games: 0,
    tournaments: 0,
    points: 0,
  });

  useEffect(() => {
    const loadStats = async () => {
      try {
        const [reservations, menu, games, tournaments, loyalty] = await Promise.all([
          currentUser?.id ? apiRequest(`/my-reservations/?customer_id=${currentUser.id}`) : Promise.resolve({ reservations: [] }),
          apiRequest('/nutrition/'),
          apiRequest('/games/'),
          apiRequest('/tournaments/'),
          currentUser?.id ? apiRequest(`/loyalty/${currentUser.id}/`) : Promise.resolve({ profile: null }),
        ]);

        setStats({
          reservations: reservations.reservations?.length || 0,
          menuItems: menu.items?.length || 0,
          games: games.games?.length || 0,
          tournaments: tournaments.tournaments?.length || 0,
          points: loyalty.profile?.loyality_point || 0,
        });
      } catch (error) {
        // Keep dashboard lightweight if one request fails.
      }
    };

    loadStats();
  }, []);

  return (
    <div className="space-y-8">
      <section className="hero-panel glass-panel rounded-[2rem] p-8">
        <p className="text-xs uppercase tracking-[0.28em] text-cyan-300/80">Cafe Companion</p>
        <h1 className="mt-3 max-w-2xl text-4xl font-bold text-white">Plan your next table session, order ahead, and keep every game night organized.</h1>
        <p className="mt-4 max-w-2xl text-slate-300">
          Your customer area now ties reservations, tournaments, loyalty, and orders together in one place.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <button
            onClick={() => navigate('/user/reservations')}
            className="rounded-full bg-cyan-500 px-5 py-3 text-sm font-semibold text-slate-950 hover:bg-cyan-400"
          >
            Reserve a Table
          </button>
          <button
            onClick={() => navigate('/user/profile')}
            className="rounded-full border border-slate-600 px-5 py-3 text-sm font-semibold text-white hover:bg-slate-800/70"
          >
            Open Profile
          </button>
        </div>
      </section>

      <div className="grid gap-6">
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
          <button
            onClick={() => navigate('/user/reservations')}
            className="metric-card glass-panel rounded-3xl p-6 text-left hover:-translate-y-0.5 transition-all"
          >
            <h3 className="text-slate-400 text-sm font-medium mb-2">Table Reservation</h3>
            <p className="text-3xl font-bold text-white">{stats.reservations}</p>
            <p className="text-xs text-slate-400 mt-1">Current reservations</p>
          </button>

          <button
            onClick={() => navigate('/user/menu')}
            className="metric-card glass-panel rounded-3xl p-6 text-left hover:-translate-y-0.5 transition-all"
          >
            <h3 className="text-slate-400 text-sm font-medium mb-2">Menu</h3>
            <p className="text-3xl font-bold text-yellow-400">{stats.menuItems}</p>
            <p className="text-xs text-slate-400 mt-1">Available items</p>
          </button>

          <button
            onClick={() => navigate('/user/library')}
            className="metric-card glass-panel rounded-3xl p-6 text-left hover:-translate-y-0.5 transition-all"
          >
            <h3 className="text-slate-400 text-sm font-medium mb-2">Game Library</h3>
            <p className="text-3xl font-bold text-blue-400">{stats.games}</p>
            <p className="text-xs text-slate-400 mt-1">Games in library</p>
          </button>

          <button
            onClick={() => navigate('/user/my-reservations')}
            className="metric-card glass-panel rounded-3xl p-6 text-left hover:-translate-y-0.5 transition-all"
          >
            <h3 className="text-slate-400 text-sm font-medium mb-2">My Reservations</h3>
            <p className="text-3xl font-bold text-white">{stats.reservations}</p>
            <p className="text-xs text-slate-400 mt-1">Upcoming bookings</p>
          </button>

          <button
            onClick={() => navigate('/user/tournaments')}
            className="metric-card glass-panel rounded-3xl p-6 text-left hover:-translate-y-0.5 transition-all"
          >
            <h3 className="text-slate-400 text-sm font-medium mb-2">Tournaments</h3>
            <p className="text-3xl font-bold text-purple-400">{stats.tournaments}</p>
            <p className="text-xs text-slate-400 mt-1">Upcoming tournaments</p>
          </button>

          <button
            onClick={() => navigate('/user/loyalty')}
            className="metric-card glass-panel rounded-3xl p-6 text-left hover:-translate-y-0.5 transition-all"
          >
            <h3 className="text-slate-400 text-sm font-medium mb-2">Loyalty Dashboard</h3>
            <p className="text-3xl font-bold text-emerald-400">{stats.points}</p>
            <p className="text-xs text-slate-400 mt-1">Points earned</p>
          </button>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
