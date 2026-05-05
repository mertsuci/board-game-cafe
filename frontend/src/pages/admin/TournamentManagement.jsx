import React, { useEffect, useMemo, useState } from 'react';

import AdminLayout from '../../components/admin/AdminLayout';
import DatePickerInput from '../../components/common/DatePickerInput';
import { apiRequest, getCurrentUser } from '../../lib/api';
import { pushToast } from '../../lib/toast';

const emptyForm = {
  title: '',
  game_id: '',
  format: 'single_elimination',
  max_participant: 8,
  entry_fee: 0,
  start_date: '',
  end_date: '',
  start_time: '18:00',
  end_time: '21:00',
  branch_id: '',
  prize_summary: '',
  required_tier_name: '',
};

const TournamentManagement = () => {
  const currentUser = getCurrentUser();
  const [games, setGames] = useState([]);
  const [branches, setBranches] = useState([]);
  const [tournaments, setTournaments] = useState([]);
  const [selectedTournament, setSelectedTournament] = useState(null);
  const [matches, setMatches] = useState([]);
  const [standings, setStandings] = useState([]);
  const [reports, setReports] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [search, setSearch] = useState('');
  const [savingId, setSavingId] = useState(null);

  const adminUserId = currentUser?.id;

  const loadBaseData = async () => {
    try {
      const [gameData, branchData] = await Promise.all([
        apiRequest('/games/'),
        apiRequest('/branches/'),
      ]);
      setGames(gameData.games || []);
      setBranches(branchData.branches || []);
      if (!form.branch_id && branchData.branches?.length) {
        setForm((current) => ({ ...current, branch_id: String(branchData.branches[0].branch_id) }));
      }
    } catch (error) {
      pushToast(error.message, 'error');
    }
  };

  const loadTournaments = async () => {
    if (!adminUserId) return;
    try {
      const params = new URLSearchParams({ admin_user_id: String(adminUserId) });
      if (search) params.set('search', search);
      const data = await apiRequest(`/admin/tournaments/?${params.toString()}`);
      setTournaments(data.tournaments || []);
    } catch (error) {
      pushToast(error.message, 'error');
    }
  };

  const loadReports = async () => {
    if (!adminUserId) return;
    try {
      const data = await apiRequest(`/admin/tournaments/reports/?admin_user_id=${adminUserId}`);
      setReports(data);
    } catch (error) {
      pushToast(error.message, 'error');
    }
  };

  useEffect(() => {
    loadBaseData();
  }, []);

  useEffect(() => {
    loadTournaments();
    loadReports();
  }, [adminUserId, search]);

  const loadTournamentDetail = async (tournament) => {
    setSelectedTournament(tournament);
    try {
      const data = await apiRequest(`/admin/tournaments/${tournament.tournament_id}/matches/`);
      setMatches(data.matches || []);
      setStandings(data.standings || []);
    } catch (error) {
      pushToast(error.message, 'error');
    }
  };

  const groupedMatches = useMemo(() => {
    return matches.reduce((acc, match) => {
      const key = selectedTournament?.format === 'single_elimination'
        ? getSingleEliminationRoundLabel(match.round_number, matches)
        : `Round ${match.round_number || 1}`;
      acc[key] = acc[key] || [];
      acc[key].push(match);
      return acc;
    }, {});
  }, [matches, selectedTournament?.format]);

  const championMatch = useMemo(() => {
    if (selectedTournament?.format !== 'single_elimination' || !matches.length) {
      return null;
    }
    return [...matches]
      .sort((a, b) => (b.round_number || 0) - (a.round_number || 0) || (b.match_id || 0) - (a.match_id || 0))[0];
  }, [matches, selectedTournament?.format]);

  const handleCreate = async () => {
    if (!adminUserId || currentUser?.role !== 'admin') {
      pushToast('You must be logged in as a real admin user to create tournaments.', 'error');
      return;
    }
    try {
      await apiRequest('/admin/tournaments/create/', {
        method: 'POST',
        body: JSON.stringify({
          ...form,
          admin_user_id: adminUserId,
          game_id: Number(form.game_id),
          branch_id: Number(form.branch_id),
          max_participant: Number(form.max_participant),
          entry_fee: Number(form.entry_fee),
        }),
      });
      pushToast('Tournament created successfully.', 'success');
      setForm(emptyForm);
      await loadTournaments();
      await loadReports();
    } catch (error) {
      pushToast(error.message, 'error');
    }
  };

  function getSingleEliminationRoundLabel(roundNumber, allMatches) {
    const maxRound = Math.max(...allMatches.map((item) => Number(item.round_number || 1)));
    const remainingRounds = maxRound - Number(roundNumber || 1);
    if (remainingRounds === 0) return 'Final';
    if (remainingRounds === 1) return 'Semi Final';
    if (remainingRounds === 2) return 'Quarter Final';
    return `Round of ${2 ** (remainingRounds + 1)}`;
  }

  const closeRegistration = async (tournamentId) => {
    try {
      setSavingId(`close-${tournamentId}`);
      await apiRequest(`/admin/tournaments/${tournamentId}/close/`, {
        method: 'POST',
        body: JSON.stringify({ admin_user_id: adminUserId, seeding_mode: 'random' }),
      });
      pushToast('Registration closed and bracket generated.', 'success');
      await loadTournaments();
      const target = tournaments.find((item) => item.tournament_id === tournamentId);
      if (target) {
        await loadTournamentDetail({ ...target, status: 'registration_closed' });
      }
      await loadReports();
    } catch (error) {
      pushToast(error.message, 'error');
    } finally {
      setSavingId(null);
    }
  };

  const saveResult = async (match) => {
    try {
      setSavingId(`match-${match.match_id}`);
      await apiRequest(`/admin/tournaments/${selectedTournament.tournament_id}/matches/${match.match_id}/result/`, {
        method: 'POST',
        body: JSON.stringify({
          admin_user_id: adminUserId,
          winner_user_id: Number(match.winner_user_id),
          score: match.score || '1-0',
          status: 'completed',
        }),
      });
      pushToast('Match result saved.', 'success');
      await loadTournamentDetail(selectedTournament);
    } catch (error) {
      pushToast(error.message, 'error');
    } finally {
      setSavingId(null);
    }
  };

  const completeTournament = async (tournamentId) => {
    try {
      setSavingId(`complete-${tournamentId}`);
      await apiRequest(`/admin/tournaments/${tournamentId}/complete/`, {
        method: 'POST',
        body: JSON.stringify({ admin_user_id: adminUserId }),
      });
      pushToast('Tournament completed and rewards granted.', 'success');
      await loadTournaments();
      await loadTournamentDetail(selectedTournament);
      await loadReports();
    } catch (error) {
      pushToast(error.message, 'error');
    } finally {
      setSavingId(null);
    }
  };

  return (
    <AdminLayout>
      <div className="space-y-8">
        <section className="hero-panel glass-panel rounded-[2rem] p-8">
          <p className="text-xs uppercase tracking-[0.28em] text-amber-300/80">Tournament Ops</p>
          <h1 className="mt-3 text-4xl font-bold text-white">Create events, close brackets, record winners, and read tournament performance.</h1>
          <p className="mt-4 max-w-3xl text-slate-300">This page covers tournament setup, registration closing, match result entry, standings, and summary reporting in one admin flow.</p>
        </section>

        <div className="grid grid-cols-1 xl:grid-cols-[380px_1fr] gap-6">
          <div className="space-y-6">
            <section className="glass-panel rounded-3xl p-6 space-y-4">
              <h2 className="text-xl font-semibold text-white">Create Tournament</h2>
              <input value={form.title} onChange={(e) => setForm((current) => ({ ...current, title: e.target.value }))} placeholder="Tournament title" className="w-full rounded-lg border border-slate-700 bg-slate-900 px-4 py-2 text-white" />
              <select value={form.game_id} onChange={(e) => setForm((current) => ({ ...current, game_id: e.target.value }))} className="w-full rounded-lg border border-slate-700 bg-slate-900 px-4 py-2 text-white">
                <option value="">Select game</option>
                {games.map((game) => <option key={game.game_id} value={game.game_id}>{game.name}</option>)}
              </select>
              <div className="grid grid-cols-2 gap-3">
                <select value={form.format} onChange={(e) => setForm((current) => ({ ...current, format: e.target.value }))} className="rounded-lg border border-slate-700 bg-slate-900 px-4 py-2 text-white">
                  <option value="single_elimination">Single elimination</option>
                  <option value="round_robin">Round robin</option>
                </select>
                <input type="number" min="2" value={form.max_participant} onChange={(e) => setForm((current) => ({ ...current, max_participant: e.target.value }))} placeholder="Max participants" className="rounded-lg border border-slate-700 bg-slate-900 px-4 py-2 text-white" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <input type="number" min="0" step="0.01" value={form.entry_fee} onChange={(e) => setForm((current) => ({ ...current, entry_fee: e.target.value }))} placeholder="Entry fee" className="rounded-lg border border-slate-700 bg-slate-900 px-4 py-2 text-white" />
                <select value={form.branch_id} onChange={(e) => setForm((current) => ({ ...current, branch_id: e.target.value }))} className="rounded-lg border border-slate-700 bg-slate-900 px-4 py-2 text-white">
                  <option value="">Branch</option>
                  {branches.map((branch) => <option key={branch.branch_id} value={branch.branch_id}>{branch.name}</option>)}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <DatePickerInput value={form.start_date} onChange={(e) => setForm((current) => ({ ...current, start_date: e.target.value }))} className="rounded-lg border border-slate-700 bg-slate-900 px-4 py-2 text-white" />
                <DatePickerInput value={form.end_date} onChange={(e) => setForm((current) => ({ ...current, end_date: e.target.value }))} className="rounded-lg border border-slate-700 bg-slate-900 px-4 py-2 text-white" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <input type="time" value={form.start_time} onChange={(e) => setForm((current) => ({ ...current, start_time: e.target.value }))} className="rounded-lg border border-slate-700 bg-slate-900 px-4 py-2 text-white" />
                <input type="time" value={form.end_time} onChange={(e) => setForm((current) => ({ ...current, end_time: e.target.value }))} className="rounded-lg border border-slate-700 bg-slate-900 px-4 py-2 text-white" />
              </div>
              <input value={form.prize_summary} onChange={(e) => setForm((current) => ({ ...current, prize_summary: e.target.value }))} placeholder="Prizes" className="w-full rounded-lg border border-slate-700 bg-slate-900 px-4 py-2 text-white" />
              <select value={form.required_tier_name} onChange={(e) => setForm((current) => ({ ...current, required_tier_name: e.target.value }))} className="w-full rounded-lg border border-slate-700 bg-slate-900 px-4 py-2 text-white">
                <option value="">No tier requirement</option>
                <option value="Bronze">Bronze</option>
                <option value="Silver">Silver</option>
                <option value="Gold">Gold</option>
              </select>
              <button onClick={handleCreate} className="w-full rounded-lg bg-amber-500 px-4 py-3 font-medium text-slate-950 hover:bg-amber-400">Create Tournament</button>
            </section>

            <section className="glass-panel rounded-3xl p-6 space-y-4">
              <div className="flex items-center justify-between gap-3">
                <h2 className="text-xl font-semibold text-white">Reports</h2>
                <button onClick={loadReports} className="rounded-lg bg-slate-800 px-3 py-2 text-sm text-white">Refresh</button>
              </div>
              <div className="rounded-2xl bg-slate-800 p-4">
                <p className="text-sm text-slate-400">Average Participation</p>
                <p className="mt-2 text-2xl font-bold text-white">{reports?.average_participation?.[0]?.average_participation || 0}</p>
              </div>
              <div className="rounded-2xl bg-slate-800 p-4">
                <p className="text-sm text-slate-400">Tournament Revenue</p>
                <p className="mt-2 text-2xl font-bold text-emerald-300">{Number(reports?.revenue?.[0]?.total_revenue || 0).toFixed(2)} TL</p>
              </div>
              <div className="space-y-2">
                <p className="text-sm font-semibold text-white">Most Popular Games</p>
                {(reports?.popular_games || []).map((item) => (
                  <div key={item.game_name} className="rounded-xl bg-slate-800 px-4 py-3 text-slate-200">{item.game_name} • {item.tournament_count} tournaments</div>
                ))}
              </div>
              <div className="space-y-2">
                <p className="text-sm font-semibold text-white">Top Players</p>
                {(reports?.top_players || []).map((item) => (
                  <div key={item.user_id} className="rounded-xl bg-slate-800 px-4 py-3 text-slate-200">{item.full_name} • {item.total_points} pts • {item.total_wins} wins</div>
                ))}
              </div>
            </section>
          </div>

          <div className="space-y-6">
            <section className="glass-panel rounded-3xl p-6 space-y-4">
              <div className="flex items-center justify-between gap-3">
                <h2 className="text-xl font-semibold text-white">Tournaments</h2>
                <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search tournaments..." className="w-64 rounded-lg border border-slate-700 bg-slate-900 px-4 py-2 text-white" />
              </div>
              <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
                {tournaments.map((tournament) => (
                  <div key={tournament.tournament_id} onClick={() => loadTournamentDetail(tournament)} className={`cursor-pointer rounded-2xl border p-5 text-left ${selectedTournament?.tournament_id === tournament.tournament_id ? 'border-amber-400/40 bg-amber-500/10' : 'border-slate-700 bg-slate-800'}`}>
                    <p className="text-lg font-semibold text-white">{tournament.title}</p>
                    <p className="mt-1 text-sm text-slate-400">{tournament.game_name || 'Game TBD'} • {tournament.format}</p>
                    <p className="mt-3 text-sm text-slate-300">{tournament.registered_count}/{tournament.max_participant} registered • {tournament.spots_left} slots left</p>
                    <p className="mt-1 text-sm text-slate-300">{tournament.start_date} {tournament.start_time} • {tournament.branch_name}</p>
                    <p className="mt-1 text-xs uppercase tracking-wide text-amber-300">{tournament.status}</p>
                    <div className="mt-4 flex flex-wrap gap-2">
                      {tournament.status === 'open' ? (
                        <button type="button" onClick={(e) => { e.stopPropagation(); closeRegistration(tournament.tournament_id); }} className="rounded-lg bg-blue-600 px-3 py-2 text-xs font-medium text-white">
                          {savingId === `close-${tournament.tournament_id}` ? 'Closing...' : 'Close Registration'}
                        </button>
                      ) : null}
                      {tournament.status === 'registration_closed' || tournament.status === 'in_progress' ? (
                        <button type="button" onClick={(e) => { e.stopPropagation(); completeTournament(tournament.tournament_id); }} className="rounded-lg bg-emerald-600 px-3 py-2 text-xs font-medium text-white">
                          {savingId === `complete-${tournament.tournament_id}` ? 'Completing...' : 'Complete Tournament'}
                        </button>
                      ) : null}
                    </div>
                  </div>
                ))}
              </div>
            </section>

            {selectedTournament ? (
              <section className="glass-panel rounded-3xl p-6 space-y-6">
                <div>
                  <h2 className="text-2xl font-bold text-white">{selectedTournament.title}</h2>
                  <p className="mt-1 text-slate-400">{selectedTournament.game_name || 'Game TBD'} • {selectedTournament.branch_name} • {selectedTournament.status}</p>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-[1.6fr_1fr] gap-6">
                  <div className="space-y-4">
                    {Object.entries(groupedMatches).map(([roundLabel, roundMatches]) => (
                      <div key={roundLabel} className="rounded-2xl bg-slate-800 p-4">
                        <h3 className="text-lg font-semibold text-white">{roundLabel}</h3>
                        <div className="mt-4 space-y-3">
                          {roundMatches.map((match) => (
                            <div key={match.match_id} className="rounded-xl border border-slate-700 bg-slate-900 p-4">
                              <p className="text-sm text-slate-400">Match #{match.match_id} • Table {match.table_id || 'TBD'} • {match.scheduled_date || selectedTournament.start_date}</p>
                              <p className="mt-2 text-white">{match.participant_one_name || 'TBD'} vs {match.participant_two_name || 'TBD'}</p>
                              {(!match.participant_one_id || !match.player_two_id) && match.status !== 'completed' ? (
                                <p className="mt-2 text-xs text-amber-300">Waiting for the previous round to finish before this match becomes playable.</p>
                              ) : null}
                              <div className="mt-3 grid grid-cols-1 md:grid-cols-[1fr_160px_auto] gap-3">
                                <select
                                  value={match.winner_user_id || ''}
                                  onChange={(e) => setMatches((current) => current.map((item) => item.match_id === match.match_id ? { ...item, winner_user_id: e.target.value } : item))}
                                  disabled={!match.participant_one_id || !match.player_two_id || match.status === 'completed'}
                                  className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-white"
                                >
                                  <option value="">Select winner</option>
                                  {match.participant_one_id ? <option value={match.participant_one_id}>{match.participant_one_name}</option> : null}
                                  {match.player_two_id ? <option value={match.player_two_id}>{match.participant_two_name}</option> : null}
                                </select>
                                <input
                                  value={match.score || ''}
                                  onChange={(e) => setMatches((current) => current.map((item) => item.match_id === match.match_id ? { ...item, score: e.target.value } : item))}
                                  placeholder="Score"
                                  disabled={!match.participant_one_id || !match.player_two_id || match.status === 'completed'}
                                  className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-white"
                                />
                                <button
                                  onClick={() => saveResult(match)}
                                  disabled={!match.participant_one_id || !match.player_two_id || match.status === 'completed' || savingId === `match-${match.match_id}`}
                                  className="rounded-lg bg-violet-600 px-4 py-2 text-sm font-medium text-white hover:bg-violet-500 disabled:cursor-not-allowed disabled:opacity-60"
                                >
                                  {savingId === `match-${match.match_id}` ? 'Saving...' : match.status === 'completed' ? 'Saved' : 'Save Result'}
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>

                  {selectedTournament.format === 'single_elimination' ? (
                    <div className="rounded-2xl bg-slate-800 p-4">
                      <h3 className="text-lg font-semibold text-white">Tournament Tree</h3>
                      <div className="mt-4 rounded-xl bg-slate-900 px-4 py-4 text-slate-200">
                        <p className="text-sm text-slate-400">Single elimination removes the loser from the bracket each round.</p>
                        <p className="mt-3 text-white">
                          {championMatch?.winner_name
                            ? `Champion: ${championMatch.winner_name}`
                            : 'Champion will be decided after the final match.'}
                        </p>
                        {championMatch?.score ? (
                          <p className="mt-2 text-sm text-amber-300">Final score: {championMatch.score}</p>
                        ) : null}
                      </div>
                    </div>
                  ) : (
                    <div className="rounded-2xl bg-slate-800 p-4">
                      <h3 className="text-lg font-semibold text-white">Standings</h3>
                      <div className="mt-4 space-y-3">
                        {standings.map((standing) => (
                          <div key={standing.user_id} className="rounded-xl bg-slate-900 px-4 py-3 text-slate-200">
                            <p className="font-medium text-white">#{standing.rank_position || '-'} {standing.full_name}</p>
                            <p className="mt-1 text-sm text-slate-400">{standing.points} pts • {standing.wins}W / {standing.losses}L</p>
                            {standing.prize_awarded ? <p className="mt-1 text-xs text-amber-300">{standing.prize_awarded}</p> : null}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </section>
            ) : null}
          </div>
        </div>
      </div>
    </AdminLayout>
  );
};

export default TournamentManagement;
