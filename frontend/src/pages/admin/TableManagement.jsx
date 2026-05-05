import React, { useEffect, useState } from 'react';
import { Search, Filter, Calendar, Users, Clock } from 'lucide-react';

import AdminLayout from '../../components/admin/AdminLayout';
import { apiRequest } from '../../lib/api';

const TableManagement = () => {
  const [branches, setBranches] = useState([]);
  const [reservations, setReservations] = useState([]);
  const [selectedReservation, setSelectedReservation] = useState(null);
  const [sessionGames, setSessionGames] = useState([]);
  const [incidents, setIncidents] = useState([]);
  const [fees, setFees] = useState({ table_fee: 0, food_beverage_fee: 0, damage_fee: 0, total_bill: 0 });
  const [incidentForm, setIncidentForm] = useState({ game_id: '', copy_id: '', condition: 'Damaged', description: '', fee: '' });
  const [selectedBranch, setSelectedBranch] = useState('');
  const [selectedDate, setSelectedDate] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [message, setMessage] = useState('');

  useEffect(() => {
    const loadBranches = async () => {
      try {
        const data = await apiRequest('/branches/');
        setBranches(data.branches || []);
      } catch (error) {
        setMessage(error.message);
      }
    };

    loadBranches();
  }, []);

  useEffect(() => {
    const loadReservations = async () => {
      try {
        const params = new URLSearchParams();
        if (selectedBranch) params.set('branch_id', selectedBranch);
        if (selectedDate) params.set('date', selectedDate);
        if (searchQuery) params.set('search', searchQuery);
        const data = await apiRequest(`/admin/reservations/?${params.toString()}`);
        setReservations(data.reservations || []);
      } catch (error) {
        setMessage(error.message);
      }
    };

    loadReservations();
  }, [selectedBranch, selectedDate, searchQuery]);

  useEffect(() => {
    const loadDetails = async () => {
      if (!selectedReservation?.session_id) {
        setSessionGames([]);
        setIncidents([]);
        return;
      }

      try {
        const [gamesData, incidentsData, billData] = await Promise.all([
          apiRequest(`/session-game-copies/${selectedReservation.session_id}/`),
          apiRequest(`/checkout/incidents/?session_id=${selectedReservation.session_id}`),
          apiRequest(`/checkout/bill/${selectedReservation.session_id}/`),
        ]);
        setSessionGames(gamesData.game_copies || []);
        setIncidents(incidentsData.incidents || []);
        setFees(billData.bill || { table_fee: 0, food_beverage_fee: 0, damage_fee: 0, total_bill: 0 });
      } catch (error) {
        setMessage(error.message);
      }
    };

    loadDetails();
  }, [selectedReservation]);

  const saveCondition = async (game) => {
    try {
      await apiRequest('/game-copies/state/', {
        method: 'PATCH',
        body: JSON.stringify({
          game_id: game.game_id,
          copy_id: game.copy_id,
          condition: game.condition,
        }),
      });
      setMessage('Game condition saved.');
    } catch (error) {
      setMessage(error.message);
    }
  };

  const addIncident = async () => {
    if (!incidentForm.game_id || !incidentForm.copy_id || !incidentForm.description || incidentForm.fee === '') {
      setMessage('Choose a game copy, condition, description, and fee.');
      return;
    }

    try {
      await apiRequest('/checkout/incident/', {
        method: 'POST',
        body: JSON.stringify({
          session_id: selectedReservation.session_id,
          game_id: Number(incidentForm.game_id),
          copy_id: Number(incidentForm.copy_id),
          condition: incidentForm.condition,
          description: incidentForm.description,
          fee: Number(incidentForm.fee),
        }),
      });
      const [incidentsData, billData] = await Promise.all([
        apiRequest(`/checkout/incidents/?session_id=${selectedReservation.session_id}`),
        apiRequest(`/checkout/bill/${selectedReservation.session_id}/`),
      ]);
      setIncidents(incidentsData.incidents || []);
      setFees(billData.bill || fees);
      setSessionGames((current) =>
        current.map((game) =>
          game.game_id === Number(incidentForm.game_id) && game.copy_id === Number(incidentForm.copy_id)
            ? { ...game, condition: incidentForm.condition }
            : game,
        ),
      );
      setIncidentForm({ game_id: '', copy_id: '', condition: 'Damaged', description: '', fee: '' });
      setMessage('Incident added and fees updated.');
    } catch (error) {
      setMessage(error.message);
    }
  };

  const deleteIncident = async (incident) => {
    try {
      await apiRequest('/checkout/incident/delete/', {
        method: 'DELETE',
        body: JSON.stringify({
          session_id: incident.session_id,
          game_id: incident.game_id,
          copy_id: incident.copy_id,
        }),
      });
      const [incidentsData, billData] = await Promise.all([
        apiRequest(`/checkout/incidents/?session_id=${selectedReservation.session_id}`),
        apiRequest(`/checkout/bill/${selectedReservation.session_id}/`),
      ]);
      setIncidents(incidentsData.incidents || []);
      setFees(billData.bill || fees);
      setMessage('Incident deleted and fees updated.');
    } catch (error) {
      setMessage(error.message);
    }
  };

  return (
    <AdminLayout>
      <div className="space-y-8">
        <div>
          <h1 className="text-4xl font-bold text-white mb-2">Table Reservations</h1>
          <p className="text-slate-400">View live customer reservations from the database.</p>
        </div>

        <div className="glass-panel rounded-3xl p-6 space-y-4">
          <h2 className="text-lg font-semibold text-white flex items-center">
            <Filter size={20} className="mr-2" />
            Filters
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-2">Search</label>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" size={18} />
                <input
                  type="text"
                  placeholder="Customer or table..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 bg-slate-800 text-white border border-slate-700 rounded-lg"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-300 mb-2">Branch</label>
              <select
                value={selectedBranch}
                onChange={(e) => setSelectedBranch(e.target.value)}
                className="w-full px-4 py-2 bg-slate-800 text-white border border-slate-700 rounded-lg"
              >
                <option value="">All Branches</option>
                {branches.map((branch) => (
                  <option key={branch.branch_id} value={branch.branch_id}>
                    {branch.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-300 mb-2">Date</label>
              <input
                type="date"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                className="w-full px-4 py-2 bg-slate-800 text-white border border-slate-700 rounded-lg"
              />
            </div>
          </div>
        </div>

        {message ? (
          <div className="rounded-lg border border-slate-700 bg-slate-900 px-4 py-3 text-sm text-slate-200">
            {message}
          </div>
        ) : null}

        <div className="glass-panel rounded-3xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-slate-800 bg-slate-800">
                  <th className="px-6 py-4 text-left text-sm font-semibold text-slate-200">Customer</th>
                  <th className="px-6 py-4 text-left text-sm font-semibold text-slate-200">Branch</th>
                  <th className="px-6 py-4 text-left text-sm font-semibold text-slate-200">Table</th>
                  <th className="px-6 py-4 text-left text-sm font-semibold text-slate-200">Time</th>
                  <th className="px-6 py-4 text-left text-sm font-semibold text-slate-200">People</th>
                  <th className="px-6 py-4 text-left text-sm font-semibold text-slate-200">Session</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800">
                {reservations.map((reservation) => (
                  <tr
                    key={`${reservation.session_id}-${reservation.start_hour}-${reservation.table_id}`}
                    className="hover:bg-slate-800 cursor-pointer"
                    onClick={() => setSelectedReservation(reservation)}
                  >
                    <td className="px-6 py-4 text-white">{reservation.customer_name}</td>
                    <td className="px-6 py-4 text-slate-400">{reservation.branch_name}</td>
                    <td className="px-6 py-4 text-white font-medium">Table {reservation.table_id}</td>
                    <td className="px-6 py-4 text-slate-400">
                      <div className="flex items-center gap-2">
                        <Clock size={16} />
                        {reservation.start_hour?.slice(0, 5)} - {reservation.end_hour?.slice(0, 5)}
                      </div>
                    </td>
                    <td className="px-6 py-4 text-slate-400">
                      <div className="flex items-center gap-2">
                        <Users size={16} />
                        {reservation.number_of_people}
                      </div>
                    </td>
                    <td className="px-6 py-4 text-slate-400">
                      <div className="flex items-center gap-2">
                        <Calendar size={16} />
                        #{reservation.session_id}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {selectedReservation ? (
          <div className="glass-panel rounded-3xl p-6 space-y-6">
            <div>
              <h2 className="text-2xl font-bold text-white">Reservation Detail</h2>
              <p className="text-slate-400 mt-1">
                Session #{selectedReservation.session_id} • {selectedReservation.customer_name} • {selectedReservation.branch_name} • Table {selectedReservation.table_id}
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div className="metric-card rounded-2xl bg-slate-800 p-4">
                <p className="text-slate-400 text-sm">Table Fee</p>
                <p className="text-2xl font-bold text-white">{Number(fees.table_fee || 0).toFixed(2)} TL</p>
              </div>
              <div className="metric-card rounded-2xl bg-slate-800 p-4">
                <p className="text-slate-400 text-sm">Food Fee</p>
                <p className="text-2xl font-bold text-white">{Number(fees.food_beverage_fee || 0).toFixed(2)} TL</p>
              </div>
              <div className="metric-card rounded-2xl bg-slate-800 p-4">
                <p className="text-slate-400 text-sm">Incident Fee</p>
                <p className="text-2xl font-bold text-red-400">{Number(fees.damage_fee || 0).toFixed(2)} TL</p>
              </div>
              <div className="metric-card rounded-2xl bg-slate-800 p-4">
                <p className="text-slate-400 text-sm">Total</p>
                <p className="text-2xl font-bold text-emerald-400">{Number(fees.total_bill || 0).toFixed(2)} TL</p>
              </div>
            </div>

            <div className="space-y-3">
              <h3 className="text-lg font-semibold text-white">Reserved Games</h3>
              {sessionGames.length ? (
                sessionGames.map((game) => (
                  <div key={`${game.game_id}-${game.copy_id}`} className="rounded-2xl bg-slate-800 p-4">
                    <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                      <div>
                        <p className="font-medium text-white">{game.game_name} • Copy #{game.copy_id}</p>
                        <p className="text-sm text-slate-400 mt-1">Current condition: {game.condition || 'Unknown'}</p>
                      </div>
                      <div className="flex gap-3">
                        <select
                          value={game.condition || 'Good'}
                          onChange={(e) => setSessionGames((current) =>
                            current.map((row) =>
                              row.game_id === game.game_id && row.copy_id === game.copy_id
                                ? { ...row, condition: e.target.value }
                                : row,
                            ),
                          )}
                          className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-white"
                        >
                          <option value="Excellent">Excellent</option>
                          <option value="Good">Good</option>
                          <option value="Minor Wear">Minor Wear</option>
                          <option value="Damaged">Damaged</option>
                        </select>
                        <button
                          onClick={() => saveCondition(game)}
                          className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-500"
                        >
                          Save Condition
                        </button>
                      </div>
                    </div>
                  </div>
                ))
              ) : (
                <div className="rounded-lg bg-slate-800 px-4 py-4 text-slate-300">No game linked to this reservation.</div>
              )}
            </div>

            <div className="rounded-2xl bg-slate-800 p-4 space-y-4">
              <h3 className="text-lg font-semibold text-white">Add Incident</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <select
                  value={incidentForm.copy_id ? `${incidentForm.game_id}:${incidentForm.copy_id}` : ''}
                  onChange={(e) => {
                    const [gameId, copyId] = e.target.value.split(':');
                    setIncidentForm((current) => ({ ...current, game_id: gameId || '', copy_id: copyId || '' }));
                  }}
                  className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-white"
                >
                  <option value="">Select reserved game copy</option>
                  {sessionGames.map((game) => (
                    <option key={`${game.game_id}-${game.copy_id}`} value={`${game.game_id}:${game.copy_id}`}>
                      {game.game_name} / Copy #{game.copy_id}
                    </option>
                  ))}
                </select>
                <select
                  value={incidentForm.condition}
                  onChange={(e) => setIncidentForm((current) => ({ ...current, condition: e.target.value }))}
                  className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-white"
                >
                  <option value="Minor Wear">Minor Wear</option>
                  <option value="Damaged">Damaged</option>
                  <option value="Needs Repair">Needs Repair</option>
                </select>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={incidentForm.fee}
                  onChange={(e) => setIncidentForm((current) => ({ ...current, fee: e.target.value }))}
                  placeholder="Incident fee"
                  className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-white"
                />
                <input
                  type="text"
                  value={incidentForm.description}
                  onChange={(e) => setIncidentForm((current) => ({ ...current, description: e.target.value }))}
                  placeholder="Incident description"
                  className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-white"
                />
              </div>
              <button
                onClick={addIncident}
                className="rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-500"
              >
                Add Incident
              </button>
            </div>

            <div className="space-y-3">
              <h3 className="text-lg font-semibold text-white">Incidents</h3>
              {incidents.length ? (
                incidents.map((incident) => (
                  <div key={`${incident.session_id}-${incident.game_id}-${incident.copy_id}`} className="rounded-2xl bg-slate-800 p-4 flex items-start justify-between gap-4">
                    <div>
                      <p className="font-medium text-white">{incident.game_name} • Copy #{incident.copy_id}</p>
                      <p className="text-sm text-slate-400 mt-1">{incident.description}</p>
                      <p className="text-sm text-red-400 mt-2">{Number(incident.fee || 0).toFixed(2)} TL</p>
                    </div>
                    <button
                      onClick={() => deleteIncident(incident)}
                      className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-700"
                    >
                      Delete
                    </button>
                  </div>
                ))
              ) : (
                <div className="rounded-lg bg-slate-800 px-4 py-4 text-slate-300">No incidents for this reservation.</div>
              )}
            </div>
          </div>
        ) : null}
      </div>
    </AdminLayout>
  );
};

export default TableManagement;
