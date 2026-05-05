import React, { useEffect, useMemo, useState } from 'react';

import AdminLayout from '../../components/admin/AdminLayout';
import { apiRequest } from '../../lib/api';
import { pushToast } from '../../lib/toast';

const CheckinCheckout = () => {
  const [reservations, setReservations] = useState([]);
  const [selectedSession, setSelectedSession] = useState(null);
  const [sessionGames, setSessionGames] = useState([]);
  const [incidents, setIncidents] = useState([]);
  const [fees, setFees] = useState({ table_fee: '', food_beverage_fee: '', damage_fee: '' });
  const [incidentForm, setIncidentForm] = useState({ game_id: '', copy_id: '', condition: 'Minor Wear', description: '', fee: '' });
  const [conditionDrafts, setConditionDrafts] = useState({});
  const [message, setMessage] = useState('');

  const loadReservations = async () => {
    try {
      const data = await apiRequest('/admin/reservations/');
      const activeReservations = (data.reservations || []).filter(
        (row) => row.session_id && row.session_status === 'checked-in',
      );
      setReservations(activeReservations);
      setSelectedSession((current) =>
        current ? activeReservations.find((row) => row.session_id === current.session_id) || null : null,
      );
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
        setIncidents([]);
        return;
      }

      try {
        const [gamesData, billData, incidentsData] = await Promise.all([
          apiRequest(`/session-game-copies/${selectedSession.session_id}/`),
          apiRequest(`/checkout/bill/${selectedSession.session_id}/`),
          apiRequest(`/checkout/incidents/?session_id=${selectedSession.session_id}`),
        ]);
        setSessionGames(gamesData.game_copies || []);
        setConditionDrafts(
          Object.fromEntries((gamesData.game_copies || []).map((game) => [`${game.game_id}-${game.copy_id}`, game.condition || 'Good']))
        );
        setIncidents(incidentsData.incidents || []);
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

  const updateStatus = async (status) => {
    try {
      await apiRequest('/sessions/status/', {
        method: 'PATCH',
        body: JSON.stringify({
          session_id: selectedSession.session_id,
          status,
        }),
      });
      pushToast(`Session marked as ${status}.`, 'success');
      setMessage(`Session marked as ${status}.`);
      await loadReservations();
      if (status === 'completed') {
        setSelectedSession(null);
      } else {
        setSelectedSession((current) => (current ? { ...current, session_status: status } : current));
      }
    } catch (error) {
      setMessage(error.message);
    }
  };

  const attachIncident = async () => {
    if (!incidentForm.game_id || !incidentForm.copy_id || !incidentForm.description.trim()) {
      pushToast('Select a played game and provide an incident description.', 'error');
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
          condition: incidentForm.condition,
        }),
      });
      const [billData, incidentsData] = await Promise.all([
        apiRequest(`/checkout/bill/${selectedSession.session_id}/`),
        apiRequest(`/checkout/incidents/?session_id=${selectedSession.session_id}`),
      ]);
      setFees({
        table_fee: String(Number(billData.bill?.table_fee || 0)),
        food_beverage_fee: String(Number(billData.bill?.food_beverage_fee || 0)),
        damage_fee: String(Number(billData.bill?.damage_fee || 0)),
      });
      setIncidents(incidentsData.incidents || []);
      setSessionGames((current) =>
        current.map((game) =>
          game.game_id === Number(incidentForm.game_id) && game.copy_id === Number(incidentForm.copy_id)
            ? { ...game, condition: incidentForm.condition }
            : game,
        ),
      );
      setIncidentForm({ game_id: '', copy_id: '', condition: 'Minor Wear', description: '', fee: '' });
      pushToast('Incident recorded and damage fee updated.', 'success');
      setMessage('Incident recorded.');
    } catch (error) {
      setMessage(error.message);
    }
  };

  const saveCondition = async (game) => {
    const key = `${game.game_id}-${game.copy_id}`;
    try {
      await apiRequest('/game-copies/state/', {
        method: 'PATCH',
        body: JSON.stringify({
          game_id: game.game_id,
          copy_id: game.copy_id,
          condition: conditionDrafts[key] || game.condition || 'Good',
        }),
      });
      setSessionGames((current) =>
        current.map((row) =>
          row.game_id === game.game_id && row.copy_id === game.copy_id
            ? { ...row, condition: conditionDrafts[key] || row.condition }
            : row,
        ),
      );
      pushToast('Game condition saved.', 'success');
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
          <p className="mt-4 max-w-3xl text-slate-300">Only checked-in sessions appear here, with their played games, live fees, and incident handling in one place.</p>
        </section>

        {message ? (
          <div className="glass-panel rounded-2xl px-4 py-3 text-sm text-slate-200">
            {message}
          </div>
        ) : null}

        <div className="grid grid-cols-1 xl:grid-cols-[360px_1fr] gap-6">
          <aside className="glass-panel rounded-3xl p-4 space-y-3 h-fit">
            <h2 className="text-lg font-semibold text-white">Checked-In Sessions</h2>
            {reservations.map((reservation) => (
              <button
                type="button"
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
                  <div className="space-y-2">
                    {sessionGames.length ? (
                      sessionGames.map((game) => (
                        <div key={`${game.game_id}-${game.copy_id}`} className="rounded-lg bg-slate-800 px-4 py-3 text-slate-200">
                          <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                            <div>
                              {game.game_name} • Copy #{game.copy_id} • {game.condition || 'Unknown condition'} • {game.is_current ? 'Current game' : 'Past game'}
                            </div>
                            <div className="flex gap-3">
                              <select
                                value={conditionDrafts[`${game.game_id}-${game.copy_id}`] || game.condition || 'Good'}
                                onChange={(e) => setConditionDrafts((current) => ({ ...current, [`${game.game_id}-${game.copy_id}`]: e.target.value }))}
                                className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-white"
                              >
                                <option value="Excellent">Excellent</option>
                                <option value="Good">Good</option>
                                <option value="Minor Wear">Minor Wear</option>
                                <option value="Damaged">Damaged</option>
                                <option value="Needs Repair">Needs Repair</option>
                              </select>
                              <button type="button" onClick={() => saveCondition(game)} className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-500">
                                Save Condition
                              </button>
                            </div>
                          </div>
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
                    <div key={key} className="rounded-lg bg-slate-800 p-4">
                      <p className="text-sm text-slate-400">{label}</p>
                      <p className="mt-2 text-2xl font-bold text-white">{Number(fees[key] || 0).toFixed(2)} TL</p>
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
                    <select
                      value={incidentForm.condition}
                      onChange={(e) => setIncidentForm((current) => ({ ...current, condition: e.target.value }))}
                      className="rounded-lg border border-slate-700 bg-slate-800 px-4 py-2 text-white"
                    >
                      <option value="Minor Wear">Minor Wear</option>
                      <option value="Damaged">Damaged</option>
                      <option value="Needs Repair">Needs Repair</option>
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

                <div className="space-y-3">
                  <h3 className="text-lg font-semibold text-white">Incident History</h3>
                  {incidents.length ? (
                    incidents.map((incident) => (
                      <div key={`${incident.session_id}-${incident.game_id}-${incident.copy_id}`} className="rounded-lg bg-slate-800 px-4 py-3 text-slate-200">
                        <p className="font-medium text-white">{incident.game_name} • Copy #{incident.copy_id}</p>
                        <p className="mt-1 text-sm text-slate-400">{incident.description}</p>
                        <p className="mt-2 text-sm text-red-400">{Number(incident.fee || 0).toFixed(2)} TL</p>
                      </div>
                    ))
                  ) : (
                    <div className="rounded-lg bg-slate-800 px-4 py-3 text-slate-400">No incidents recorded for this session yet.</div>
                  )}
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
