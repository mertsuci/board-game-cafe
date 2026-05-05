import React, { useEffect, useMemo, useState } from 'react';
import { Search } from 'lucide-react';

import AdminLayout from '../../components/admin/AdminLayout';
import { apiRequest } from '../../lib/api';

const GameManagement = () => {
  const [copies, setCopies] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [message, setMessage] = useState('');

  useEffect(() => {
    const loadCopies = async () => {
      try {
        const data = await apiRequest('/admin/game-copies/');
        setCopies(data.game_copies || []);
      } catch (error) {
        setMessage(error.message);
      }
    };

    loadCopies();
  }, []);

  const filteredCopies = useMemo(
    () =>
      copies.filter((copy) =>
        `${copy.game_name} ${copy.branch_name} ${copy.genre || ''}`
          .toLowerCase()
          .includes(searchQuery.toLowerCase()),
      ),
    [copies, searchQuery],
  );

  const updateCopy = async (copy, updates) => {
    try {
      await apiRequest('/game-copies/state/', {
        method: 'PATCH',
        body: JSON.stringify({
          game_id: copy.game_id,
          copy_id: copy.copy_id,
          ...updates,
        }),
      });

      setCopies((current) =>
        current.map((row) =>
          row.game_id === copy.game_id && row.copy_id === copy.copy_id
            ? { ...row, ...updates }
            : row,
        ),
      );
    } catch (error) {
      setMessage(error.message);
    }
  };

  return (
    <AdminLayout>
      <div className="space-y-8">
        <section className="hero-panel glass-panel rounded-[2rem] p-8">
          <p className="text-xs uppercase tracking-[0.28em] text-amber-300/80">Inventory Control</p>
          <h1 className="mt-3 text-4xl font-bold text-white">Keep the physical library healthy, visible, and session-ready.</h1>
          <p className="mt-4 max-w-3xl text-slate-300">Update copy condition, switch availability, and inspect branch inventory in a cleaner catalog view.</p>
        </section>

        <div className="glass-panel rounded-3xl p-5 relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" size={18} />
          <input
            type="text"
            placeholder="Search by game or branch..."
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

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {filteredCopies.map((copy) => (
            <div key={`${copy.game_id}-${copy.copy_id}`} className="glass-panel rounded-3xl p-6">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h3 className="text-xl font-bold text-white">{copy.game_name}</h3>
                  <p className="text-slate-400 mt-1">{copy.branch_name} • Copy #{copy.copy_id}</p>
                  <p className="text-sm text-slate-500 mt-2">{copy.genre || 'General'} • {copy.player_count_range || 'N/A'} players</p>
                </div>
                <span className={`rounded-full px-3 py-1 text-xs font-medium ${copy.is_available ? 'bg-green-500/15 text-green-300' : 'bg-red-500/15 text-red-300'}`}>
                  {copy.is_available ? 'Available' : 'Unavailable'}
                </span>
              </div>

              <div className="mt-5 grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-2">Condition</label>
                  <select
                    value={copy.condition || 'Good'}
                    onChange={(e) => updateCopy(copy, { condition: e.target.value })}
                    className="w-full rounded-lg border border-slate-700 bg-slate-800 px-4 py-2 text-white"
                  >
                    <option value="Excellent">Excellent</option>
                    <option value="Good">Good</option>
                    <option value="Minor Wear">Minor Wear</option>
                    <option value="Damaged">Damaged</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-2">Availability</label>
                  <select
                    value={copy.is_available ? 'true' : 'false'}
                    onChange={(e) => updateCopy(copy, { is_available: e.target.value === 'true' })}
                    className="w-full rounded-lg border border-slate-700 bg-slate-800 px-4 py-2 text-white"
                  >
                    <option value="true">Available</option>
                    <option value="false">Unavailable</option>
                  </select>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </AdminLayout>
  );
};

export default GameManagement;
