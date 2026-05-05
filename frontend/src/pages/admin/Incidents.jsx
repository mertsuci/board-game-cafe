import React, { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, Search } from 'lucide-react';

import AdminLayout from '../../components/admin/AdminLayout';
import { apiRequest } from '../../lib/api';

const Incidents = () => {
  const [incidents, setIncidents] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [message, setMessage] = useState('');

  useEffect(() => {
    const loadIncidents = async () => {
      try {
        const data = await apiRequest('/checkout/incidents/');
        setIncidents(data.incidents || []);
      } catch (error) {
        setMessage(error.message);
      }
    };

    loadIncidents();
  }, []);

  const filteredIncidents = useMemo(
    () =>
      incidents.filter((incident) =>
        `${incident.game_name} ${incident.customer_name || ''} ${incident.branch_name || ''}`
          .toLowerCase()
          .includes(searchQuery.toLowerCase()),
      ),
    [incidents, searchQuery],
  );

  const totalRepairCost = filteredIncidents.reduce((sum, incident) => sum + Number(incident.fee || 0), 0);

  const removeIncident = async (incident) => {
    try {
      await apiRequest('/checkout/incident/delete/', {
        method: 'DELETE',
        body: JSON.stringify({
          session_id: incident.session_id,
          game_id: incident.game_id,
          copy_id: incident.copy_id,
        }),
      });
      setIncidents((current) =>
        current.filter(
          (row) =>
            !(
              row.session_id === incident.session_id &&
              row.game_id === incident.game_id &&
              row.copy_id === incident.copy_id
            ),
        ),
      );
      setMessage('Incident removed and totals updated.');
    } catch (error) {
      setMessage(error.message);
    }
  };

  return (
    <AdminLayout>
      <div className="space-y-8">
        <section className="hero-panel glass-panel rounded-[2rem] p-8">
          <p className="text-xs uppercase tracking-[0.28em] text-amber-300/80">Incident Log</p>
          <h1 className="mt-3 text-4xl font-bold text-white">Surface broken copies and repair costs before they become chaos.</h1>
          <p className="mt-4 max-w-3xl text-slate-300">This view now reads like an operations log instead of a raw dump of damage records.</p>
        </section>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="metric-card glass-panel rounded-3xl p-6">
            <p className="text-slate-400 text-sm mb-2">Incident Count</p>
            <p className="text-3xl font-bold text-white">{filteredIncidents.length}</p>
          </div>
          <div className="metric-card glass-panel rounded-3xl p-6">
            <p className="text-slate-400 text-sm mb-2">Total Repair Fees</p>
            <p className="text-3xl font-bold text-red-400">{totalRepairCost.toFixed(2)} TL</p>
          </div>
        </div>

        <div className="glass-panel rounded-3xl p-5 relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" size={18} />
          <input
            type="text"
            placeholder="Search by game, customer, or branch..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-3 bg-slate-800 text-white border border-slate-700 rounded-lg"
          />
        </div>

        {message ? (
          <div className="glass-panel rounded-2xl px-4 py-3 text-sm text-slate-200">
            {message}
          </div>
        ) : null}

        <div className="space-y-4">
          {filteredIncidents.map((incident) => (
            <div key={`${incident.session_id}-${incident.game_id}-${incident.copy_id}`} className="glass-panel rounded-3xl p-6">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h3 className="text-xl font-bold text-white flex items-center gap-2">
                    <AlertTriangle className="text-red-400" size={18} />
                    {incident.game_name}
                  </h3>
                  <p className="text-slate-400 mt-2">{incident.description}</p>
                  <div className="mt-3 grid grid-cols-1 md:grid-cols-2 gap-2 text-sm text-slate-300">
                    <p>Session: #{incident.session_id}</p>
                    <p>Copy: #{incident.copy_id}</p>
                    <p>Customer: {incident.customer_name || 'Unknown'}</p>
                    <p>Branch: {incident.branch_name || 'Unknown'}</p>
                    <p>Date: {incident.date || 'N/A'}</p>
                    <p>Table: {incident.table_id ? `Table ${incident.table_id}` : 'N/A'}</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-slate-400 text-sm">Fee</p>
                  <p className="text-2xl font-bold text-red-400">{Number(incident.fee || 0).toFixed(2)} TL</p>
                  <button
                    onClick={() => removeIncident(incident)}
                    className="mt-4 rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-700"
                  >
                    Remove
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </AdminLayout>
  );
};

export default Incidents;
