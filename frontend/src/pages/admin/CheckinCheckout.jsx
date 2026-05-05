import React, { useEffect, useMemo, useState } from 'react';

import AdminLayout from '../../components/admin/AdminLayout';
import { apiRequest } from '../../lib/api';

const CheckinCheckout = () => {
  const [reservations, setReservations] = useState([]);
  const [selectedSession, setSelectedSession] = useState(null);
  const [sessionGames, setSessionGames] = useState([]);
  const [availableCopies, setAvailableCopies] = useState([]);
  const [selectedAttachCopy, setSelectedAttachCopy] = useState('');
  const [fees, setFees] = useState({ table_fee: '', food_beverage_fee: '', damage_fee: '' });
  const [incidentForm, setIncidentForm] = useState({ game_id: '', copy_id: '', description: '', fee: '' });
  const [message, setMessage] = useState('');

  const loadReservations = async () => {
    try {
      const data = await apiRequest('/admin/reservations/');
      setReservations((data.reservations || []).filter((row) => row.session_id));
    } catch (error) {
      setMessage(error.message);
    }
  };

  useEffect(() => {
    loadReservations();
  }, []);

  useEffect(() => {
    const loadSessionDetails = async () => {
      if (!selectedSession?.session_id) {
        setSessionGames([]);
        return;
      }

      try {
        const [gamesData, billData] = await Promise.all([
          apiRequest(`/session-game-copies/${selectedSession.session_id}/`),
          apiRequest(`/checkout/bill/${selectedSession.session_id}/`),
        ]);
        setSessionGames(gamesData.game_copies || []);
        const branchCopies = await apiRequest(`/game-copies/?branch_id=${selectedSession.branch_id}`);
        setAvailableCopies(branchCopies.game_copies || []);
        setSelectedAttachCopy('');
        setFees({
          table_fee: String(Number(billData.bill?.table_fee || 0)),
          food_beverage_fee: String(Number(billData.bill?.food_beverage_fee || 0)),
          damage_fee: String(Number(billData.bill?.damage_fee || 0)),
        });
      } catch (error) {
        setMessage(error.message);
      }
    };

    loadSessionDetails();
  }, [selectedSession]);

  const summary = useMemo(() => {
    return Number(fees.table_fee || 0) + Number(fees.food_beverage_fee || 0) + Number(fees.damage_fee || 0);
  }, [fees]);

  const saveFees = async () => {
    try {
      await apiRequest('/checkout/fees/', {
        method: 'PATCH',
        body: JSON.stringify({
          session_id: selectedSession.session_id,
          table_fee: Number(fees.table_fee || 0),
          food_beverage_fee: Number(fees.food_beverage_fee || 0),
          damage_fee: Number(fees.damage_fee || 0),
        }),
      });
      setMessage('Fees updated successfully.');
      await loadReservations();
    } catch (error) {
      setMessage(error.message);
    }
  };

  const updateStatus = async (status) => {
    try {
      await apiRequest('/sessions/status/', {
        method: 'PATCH',
        body: JSON.stringify({
          session_id: selectedSession.session_id,
          status,
        }),
      });
      setMessage(`Session marked as ${status}.`);
      await loadReservations();
      setSelectedSession((current) => (current ? { ...current, session_status: status } : current));
    } catch (error) {
      setMessage(error.message);
    }
  };

  const attachIncident = async () => {
    if (!incidentForm.game_id || !incidentForm.copy_id || !incidentForm.description.trim()) {
      setMessage('Select an attached copy and provide an incident description.');
      return;
    }

    try {
      await apiRequest('/checkout/incident/', {
        method: 'POST',
        body: JSON.stringify({
          session_id: selectedSession.session_id,
          game_id: Number(incidentForm.game_id),
          copy_id: Number(incidentForm.copy_id),
          description: incidentForm.description,
          fee: Number(incidentForm.fee || 0),
        }),
      });
      setFees((current) => ({
        ...current,
        damage_fee: String(Number(current.damage_fee || 0) + Number(incidentForm.fee || 0)),
      }));
      setIncidentForm({ game_id: '', copy_id: '', description: '', fee: '' });
      setMessage('Incident recorded.');
    } catch (error) {
      setMessage(error.message);
    }
  };

  const attachGameCopy = async () => {
    if (!selectedAttachCopy || !selectedSession?.session_id) {
      setMessage('Select an available game copy first.');
      return;
    }

    const [gameId, copyId] = selectedAttachCopy.split(':');

    try {
      await apiRequest('/session-game-copies/', {
        method: 'POST',
        body: JSON.stringify({
          session_id: selectedSession.session_id,
          game_id: Number(gameId),
          copy_id: Number(copyId),
        }),
      });

      const [gamesData, branchCopies] = await Promise.all([
        apiRequest(`/session-game-copies/${selectedSession.session_id}/`),
        apiRequest(`/game-copies/?branch_id=${selectedSession.branch_id}`),
      ]);
      setSessionGames(gamesData.game_copies || []);
      setAvailableCopies(branchCopies.game_copies || []);
      setSelectedAttachCopy('');
      setMessage('Game copy attached to session.');
    } catch (error) {
      setMessage(error.message);
    }
  };

  return (
    <AdminLayout>
      <div className="space-y-8">
        <section className="hero-panel glass-panel rounded-[2rem] p-8">
          <p className="text-xs uppercase tracking-[0.28em] text-amber-300/80">Session Control</p>
          <h1 className="mt-3 text-4xl font-bold text-white">Manage live tables with a clearer session operations panel.</h1>
          <p className="mt-4 max-w-3xl text-slate-300">Attach copies, record incidents, adjust fees, and move reservations through their live status flow.</p>
        </section>

        {message ? (
          <div className="glass-panel rounded-2xl px-4 py-3 text-sm text-slate-200">
            {message}
          </div>
        ) : null}

        <div className="grid grid-cols-1 xl:grid-cols-[360px_1fr] gap-6">
          <aside className="glass-panel rounded-3xl p-4 space-y-3 h-fit">
            <h2 className="text-lg font-semibold text-white">Active Sessions</h2>
            {reservations.map((reservation) => (
              <button
                key={`${reservation.session_id}-${reservation.start_hour}`}
                onClick={() => setSelectedSession(reservation)}
                className={`w-full rounded-lg border px-4 py-3 text-left transition-colors ${
                  selectedSession?.session_id === reservation.session_id
                    ? 'border-blue-500 bg-blue-500/10'
                    : 'border-slate-700 bg-slate-800 hover:bg-slate-700'
                }`}
              >
                <p className="font-medium text-white">Session #{reservation.session_id}</p>
                <p className="text-sm text-slate-400">{reservation.customer_name}</p>
                <p className="text-xs text-slate-500 mt-1">
                  {reservation.branch_name} • Table {reservation.table_id} • {reservation.date}
                </p>
                <p className="text-xs mt-2 text-blue-300 capitalize">{reservation.session_status || 'booked'}</p>
              </button>
            ))}
          </aside>

          <section className="glass-panel rounded-3xl p-6">
            {selectedSession ? (
              <div className="space-y-6">
                <div>
                  <h2 className="text-2xl font-bold text-white">Session #{selectedSession.session_id}</h2>
                  <p className="text-slate-400">
                    {selectedSession.customer_name} • {selectedSession.branch_name} • Table {selectedSession.table_id}
                  </p>
                  <p className="text-sm text-blue-300 mt-1 capitalize">Status: {selectedSession.session_status || 'booked'}</p>
                </div>

                <div>
                  <h3 className="text-lg font-semibold text-white mb-3">Attached Games</h3>
                  <div className="mb-4 flex flex-col gap-3 rounded-lg border border-slate-700 bg-slate-800/70 p-4 lg:flex-row">
                    <select
                      value={selectedAttachCopy}
                      onChange={(e) => setSelectedAttachCopy(e.target.value)}
                      className="flex-1 rounded-lg border border-slate-700 bg-slate-900 px-4 py-2 text-white"
                    >
                      <option value="">Select available game copy</option>
                      {availableCopies.map((copy) => (
                        <option key={`${copy.game_id}-${copy.copy_id}`} value={`${copy.game_id}:${copy.copy_id}`}>
                          {copy.game_name} / Copy #{copy.copy_id}
                        </option>
                      ))}
                    </select>
                    <button
                      onClick={attachGameCopy}
                      className="rounded-lg bg-violet-600 px-4 py-2 font-medium text-white hover:bg-violet-500"
                    >
                      Attach Copy
                    </button>
                  </div>
                  <div className="space-y-2">
                    {sessionGames.length ? (
                      sessionGames.map((game) => (
                        <div key={`${game.game_id}-${game.copy_id}`} className="rounded-lg bg-slate-800 px-4 py-3 text-slate-200">
                          {game.game_name} • Copy #{game.copy_id} • {game.condition || 'Unknown condition'}
                        </div>
                      ))
                    ) : (
                      <div className="rounded-lg bg-slate-800 px-4 py-3 text-slate-400">No game copies attached yet.</div>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {[
                    ['table_fee', 'Table Fee'],
                    ['food_beverage_fee', 'Food Fee'],
                    ['damage_fee', 'Damage Fee'],
                  ].map(([key, label]) => (
                    <div key={key}>
                      <label className="block text-sm font-medium text-slate-300 mb-2">{label}</label>
                      <input
                        type="number"
                        step="0.01"
                        min="0"
                        value={fees[key]}
                        onChange={(e) => setFees((current) => ({ ...current, [key]: e.target.value }))}
                        className="w-full rounded-lg border border-slate-700 bg-slate-800 px-4 py-2 text-white"
                      />
                    </div>
                  ))}
                </div>

                <div className="rounded-lg bg-slate-800 p-4">
                  <p className="text-slate-400 text-sm">Current Total</p>
                  <p className="text-3xl font-bold text-green-400">{summary.toFixed(2)} TL</p>
                </div>

                <div className="space-y-4">
                  <h3 className="text-lg font-semibold text-white">Add Incident</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <select
                      value={incidentForm.copy_id ? `${incidentForm.game_id}:${incidentForm.copy_id}` : ''}
                      onChange={(e) => {
                        const [gameId, copyId] = e.target.value.split(':');
                        setIncidentForm((current) => ({ ...current, game_id: gameId || '', copy_id: copyId || '' }));
                      }}
                      className="rounded-lg border border-slate-700 bg-slate-800 px-4 py-2 text-white"
                    >
                      <option value="">Select attached game copy</option>
                      {sessionGames.map((game) => (
                        <option key={`${game.game_id}-${game.copy_id}`} value={`${game.game_id}:${game.copy_id}`}>
                          {game.game_name} / Copy #{game.copy_id}
                        </option>
                      ))}
                    </select>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      placeholder="Incident fee"
                      value={incidentForm.fee}
                      onChange={(e) => setIncidentForm((current) => ({ ...current, fee: e.target.value }))}
                      className="rounded-lg border border-slate-700 bg-slate-800 px-4 py-2 text-white"
                    />
                  </div>
                  <textarea
                    rows="3"
                    placeholder="Incident description"
                    value={incidentForm.description}
                    onChange={(e) => setIncidentForm((current) => ({ ...current, description: e.target.value }))}
                    className="w-full rounded-lg border border-slate-700 bg-slate-800 px-4 py-3 text-white"
                  />
                  <div className="flex gap-3">
                    <button onClick={attachIncident} className="rounded-lg bg-red-600 px-4 py-2 font-medium text-white hover:bg-red-500">
                      Save Incident
                    </button>
                    <button onClick={saveFees} className="rounded-lg bg-emerald-600 px-4 py-2 font-medium text-white hover:bg-emerald-500">
                      Save Fees
                    </button>
                    {selectedSession.session_status !== 'checked-in' ? (
                      <button onClick={() => updateStatus('checked-in')} className="rounded-lg bg-blue-600 px-4 py-2 font-medium text-white hover:bg-blue-500">
                        Check In
                      </button>
                    ) : null}
                    {selectedSession.session_status !== 'completed' ? (
                      <button onClick={() => updateStatus('completed')} className="rounded-lg bg-yellow-600 px-4 py-2 font-medium text-white hover:bg-yellow-500">
                        Complete
                      </button>
                    ) : null}
                  </div>
                </div>
              </div>
            ) : (
              <div className="rounded-lg bg-slate-800 px-4 py-6 text-slate-400">Select a session to manage check-out details.</div>
            )}
          </section>
        </div>
      </div>
    </AdminLayout>
  );
};

export default CheckinCheckout;
