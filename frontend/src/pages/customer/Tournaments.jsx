import React, { useEffect, useMemo, useState } from 'react';
import { CalendarDays, MapPin, Trophy, Filter } from 'lucide-react';

import { apiRequest, getCurrentUser } from '../../lib/api';
import { pushToast } from '../../lib/toast';
import DatePickerInput from '../../components/common/DatePickerInput';

export default function Tournaments() {
  const currentUser = getCurrentUser();
  const [tournaments, setTournaments] = useState([]);
  const [games, setGames] = useState([]);
  const [isSubmittingId, setIsSubmittingId] = useState(null);
  const [filters, setFilters] = useState({
    game_id: '',
    format: '',
    date_from: '',
    date_to: '',
    entry_fee_min: '',
    entry_fee_max: '',
    open_slots: false,
    search: '',
  });
  const refreshTournaments = async () => {
    const params = new URLSearchParams();
    if (currentUser?.id) params.set('user_id', currentUser.id);
    Object.entries(filters).forEach(([key, value]) => {
      if (value === '' || value === false) return;
      params.set(key, value);
    });
    const query = `/tournaments/?${params.toString()}`;
    const data = await apiRequest(query);
    setTournaments((data.tournaments || []).filter((tournament) => tournament.status !== 'completed'));
  };

  useEffect(() => {
    const load = async () => {
      try {
      const [tournamentData, gameData] = await Promise.all([
          refreshTournaments(),
          apiRequest('/games/'),
        ]);
        setGames(gameData.games || []);
      } catch (error) {
        pushToast(error.message, 'error');
      }
    };

    load();
  }, [currentUser?.id, filters]);

  const handleTournamentAction = async (tournament, action) => {
    if (!currentUser?.id) {
      pushToast('Please log in again to manage tournament registration.', 'error');
      return;
    }

    try {
      setIsSubmittingId(tournament.tournament_id);
      await apiRequest(`/tournaments/${action}/`, {
        method: 'POST',
        body: JSON.stringify({
          user_id: currentUser.id,
          tournament_id: tournament.tournament_id,
          payment_recorded: action === 'join',
        }),
      });
      await refreshTournaments();
      pushToast(
        action === 'join'
          ? `You joined "${tournament.title}".`
          : `You left "${tournament.title}".`,
        'success',
      );
    } finally {
      setIsSubmittingId(null);
    }
  };

  const groupedFormats = useMemo(() => ['single_elimination', 'round_robin'], []);

  return (
    <div className="space-y-6">
      <section className="hero-panel glass-panel rounded-[2rem] p-8">
        <p className="text-xs uppercase tracking-[0.28em] text-cyan-300/80">Event Circuit</p>
        <h1 className="mt-3 text-4xl font-bold text-white">Join the tournaments that turn a casual night into a real bracket.</h1>
        <p className="mt-4 max-w-2xl text-slate-300">Browse by game, date, format, fee, or open capacity, then register if your tier and schedule allow it.</p>
      </section>

      <section className="glass-panel rounded-3xl p-6 space-y-4">
        <div className="flex items-center gap-2 text-white">
          <Filter size={18} />
          <h2 className="text-lg font-semibold">Browse Filters</h2>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 xl:grid-cols-4 gap-4">
          <input value={filters.search} onChange={(e) => setFilters((current) => ({ ...current, search: e.target.value }))} placeholder="Search by tournament or game..." className="rounded-lg border border-slate-700 bg-slate-900 px-4 py-2 text-white" />
          <select value={filters.game_id} onChange={(e) => setFilters((current) => ({ ...current, game_id: e.target.value }))} className="rounded-lg border border-slate-700 bg-slate-900 px-4 py-2 text-white">
            <option value="">All games</option>
            {games.map((game) => <option key={game.game_id} value={game.game_id}>{game.name}</option>)}
          </select>
          <select value={filters.format} onChange={(e) => setFilters((current) => ({ ...current, format: e.target.value }))} className="rounded-lg border border-slate-700 bg-slate-900 px-4 py-2 text-white">
            <option value="">All formats</option>
            {groupedFormats.map((format) => <option key={format} value={format}>{format}</option>)}
          </select>
          <label className="flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-900 px-4 py-2 text-sm text-slate-200">
            <input type="checkbox" checked={filters.open_slots} onChange={(e) => setFilters((current) => ({ ...current, open_slots: e.target.checked }))} />
            Only tournaments with open slots
          </label>
          <DatePickerInput value={filters.date_from} onChange={(e) => setFilters((current) => ({ ...current, date_from: e.target.value }))} className="rounded-lg border border-slate-700 bg-slate-900 px-4 py-2 text-white" />
          <DatePickerInput value={filters.date_to} onChange={(e) => setFilters((current) => ({ ...current, date_to: e.target.value }))} className="rounded-lg border border-slate-700 bg-slate-900 px-4 py-2 text-white" />
          <input type="number" min="0" value={filters.entry_fee_min} onChange={(e) => setFilters((current) => ({ ...current, entry_fee_min: e.target.value }))} placeholder="Min fee" className="rounded-lg border border-slate-700 bg-slate-900 px-4 py-2 text-white" />
          <input type="number" min="0" value={filters.entry_fee_max} onChange={(e) => setFilters((current) => ({ ...current, entry_fee_max: e.target.value }))} placeholder="Max fee" className="rounded-lg border border-slate-700 bg-slate-900 px-4 py-2 text-white" />
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {tournaments.map((tournament) => (
          <div key={tournament.tournament_id} className="glass-panel rounded-3xl p-6">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="text-xl font-semibold text-white">{tournament.title}</h2>
                <p className="text-sm text-slate-400 mt-1">{tournament.game_name || 'Game TBD'} • {tournament.format} format</p>
              </div>
              <div className="rounded-full bg-amber-500/15 px-3 py-1 text-xs font-medium text-amber-300">
                <Trophy size={14} className="inline mr-1" />
                {tournament.max_participant} players
              </div>
            </div>

            <div className="mt-4 space-y-2 text-sm text-slate-300">
              <div className="flex items-center gap-2">
                <CalendarDays size={16} className="text-slate-400" />
                {tournament.start_date} {tournament.start_time} to {tournament.end_date} {tournament.end_time}
              </div>
              <div className="flex items-center gap-2">
                <MapPin size={16} className="text-slate-400" />
                {tournament.branch_name}
              </div>
              {tournament.required_tier_name ? (
                <div className="text-xs text-amber-300">Requires at least {tournament.required_tier_name} tier</div>
              ) : null}
              {tournament.prize_summary ? (
                <div className="text-xs text-slate-400">Prizes: {tournament.prize_summary}</div>
              ) : null}
            </div>

            <div className="mt-5 flex items-center justify-between">
              <div>
                <span className="text-white font-medium">{Number(tournament.discounted_entry_fee ?? tournament.entry_fee).toFixed(2)} TL entry fee</span>
                {Number(tournament.discounted_entry_fee ?? tournament.entry_fee) !== Number(tournament.entry_fee) ? (
                  <p className="text-xs text-slate-400 mt-1 line-through">{Number(tournament.entry_fee).toFixed(2)} TL standard fee</p>
                ) : null}
                <p className="text-xs text-slate-400 mt-1">
                  {tournament.registered_count}/{tournament.max_participant} registered • {tournament.spots_left} spots left
                </p>
              </div>
              <div className="flex items-center gap-3">
                <span
                  aria-label={`Registration status: ${tournament.open_to_registration ? 'open' : 'closed'}`}
                  className={`rounded-full px-3 py-1 text-xs font-medium ${
                    tournament.open_to_registration
                      ? 'bg-emerald-500/10 text-emerald-300 ring-1 ring-emerald-400/20'
                      : 'bg-red-500/10 text-red-300 ring-1 ring-red-400/20'
                  }`}
                >
                  {tournament.open_to_registration ? 'Registration Open' : 'Registration Closed'}
                </span>
                {tournament.registration_status === 'cancelled' ? (
                  <span className="rounded-lg bg-slate-700 px-4 py-2 text-sm font-medium text-slate-300">
                    Registration Cancelled
                  </span>
                ) : (
                  <button
                    onClick={() => handleTournamentAction(tournament, tournament.is_joined ? 'leave' : 'join')}
                    disabled={
                      isSubmittingId === tournament.tournament_id ||
                      (!tournament.is_joined && !tournament.can_register)
                    }
                    className={`rounded-lg px-4 py-2 text-sm font-medium transition-colors disabled:opacity-60 ${
                      tournament.is_joined
                        ? 'bg-slate-700 text-white hover:bg-slate-600'
                        : 'bg-amber-500 text-slate-950 hover:bg-amber-400'
                    }`}
                  >
                    {isSubmittingId === tournament.tournament_id
                      ? 'Saving...'
                      : tournament.is_joined
                        ? 'Leave'
                        : 'Join'}
                  </button>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
