import React, { useEffect, useMemo, useState } from 'react';
import { Calendar, Clock, Users, MapPin, CheckCircle2 } from 'lucide-react';

import { apiRequest, getCurrentUser } from '../../lib/api';

const TIME_SLOTS = [
  { label: '10:00 - 12:00', start: '10:00:00', end: '12:00:00' },
  { label: '12:00 - 14:00', start: '12:00:00', end: '14:00:00' },
  { label: '14:00 - 16:00', start: '14:00:00', end: '16:00:00' },
  { label: '16:00 - 18:00', start: '16:00:00', end: '18:00:00' },
  { label: '18:00 - 20:00', start: '18:00:00', end: '20:00:00' },
  { label: '20:00 - 22:00', start: '20:00:00', end: '22:00:00' },
];

const TableReservation = () => {
  const currentUser = getCurrentUser();
  const [branches, setBranches] = useState([]);
  const [tables, setTables] = useState([]);
  const [selectedBranch, setSelectedBranch] = useState('');
  const [selectedDate, setSelectedDate] = useState('');
  const [selectedTime, setSelectedTime] = useState('');
  const [selectedTable, setSelectedTable] = useState('');
  const [partySize, setPartySize] = useState(2);
  const [isLoading, setIsLoading] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    const loadBranches = async () => {
      try {
        const data = await apiRequest('/branches/');
        setBranches(data.branches || []);
        if (data.branches?.length) {
          setSelectedBranch(String(data.branches[0].branch_id));
        }
      } catch (error) {
        setMessage(error.message);
      }
    };

    loadBranches();
  }, []);

  useEffect(() => {
    if (!selectedBranch) {
      setTables([]);
      return;
    }

    const loadTables = async () => {
      try {
        const data = await apiRequest(`/tables/?branch_id=${selectedBranch}`);
        setTables(data.tables || []);
      } catch (error) {
        setMessage(error.message);
      }
    };

    loadTables();
  }, [selectedBranch]);

  const selectedBranchDetails = useMemo(
    () => branches.find((branch) => String(branch.branch_id) === selectedBranch),
    [branches, selectedBranch],
  );

  const selectedTimeSlot = TIME_SLOTS.find((slot) => slot.label === selectedTime);

  const handleReservation = async () => {
    if (!currentUser?.id) {
      setMessage('Please log in again to create a reservation.');
      return;
    }

    if (!selectedBranch || !selectedDate || !selectedTimeSlot || !selectedTable) {
      setMessage('Please complete all required fields.');
      return;
    }

    setIsLoading(true);
    setMessage('');

    try {
      await apiRequest('/sessions/', {
        method: 'POST',
        body: JSON.stringify({
          customer_id: currentUser.id,
          branch_id: Number(selectedBranch),
          table_id: Number(selectedTable),
          date: selectedDate,
          start_hour: selectedTimeSlot.start,
          end_hour: selectedTimeSlot.end,
          number_of_people: partySize,
          table_fee: partySize * 75,
        }),
      });

      setMessage('Reservation created successfully.');
      setSelectedTable('');
      setSelectedTime('');
    } catch (error) {
      setMessage(error.message);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <section className="hero-panel glass-panel rounded-[2rem] p-8">
        <p className="text-xs uppercase tracking-[0.28em] text-cyan-300/80">Book A Session</p>
        <h1 className="mt-3 text-4xl font-bold text-white">Reserve your table before the good boards disappear.</h1>
        <p className="mt-4 max-w-2xl text-slate-300">Pick a branch, choose a timeslot, and set your party size. Session fees are calculated directly from your booking.</p>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="glass-panel rounded-3xl p-6">
          <h2 className="text-xl font-semibold text-white mb-4">Create Reservation</h2>

          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-2">Branch</label>
              <select
                value={selectedBranch}
                onChange={(e) => {
                  setSelectedBranch(e.target.value);
                  setSelectedTable('');
                }}
                className="w-full bg-slate-700 border border-slate-600 rounded-lg px-3 py-2 text-white"
              >
                <option value="">Choose a branch</option>
                {branches.map((branch) => (
                  <option key={branch.branch_id} value={branch.branch_id}>
                    {branch.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-300 mb-2">Select Date</label>
              <input
                type="date"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                min={new Date().toISOString().split('T')[0]}
                className="w-full bg-slate-700 border border-slate-600 rounded-lg px-3 py-2 text-white"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-300 mb-2">Time Slot</label>
              <select
                value={selectedTime}
                onChange={(e) => setSelectedTime(e.target.value)}
                className="w-full bg-slate-700 border border-slate-600 rounded-lg px-3 py-2 text-white"
              >
                <option value="">Choose a time slot</option>
                {TIME_SLOTS.map((slot) => (
                  <option key={slot.label} value={slot.label}>
                    {slot.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-300 mb-2">Party Size</label>
              <select
                value={partySize}
                onChange={(e) => setPartySize(Number(e.target.value))}
                className="w-full bg-slate-700 border border-slate-600 rounded-lg px-3 py-2 text-white"
              >
                {[1, 2, 3, 4, 5, 6, 7, 8].map((size) => (
                  <option key={size} value={size}>
                    {size} {size === 1 ? 'person' : 'people'}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-300 mb-2">Available Tables</label>
              <div className="grid grid-cols-1 gap-2 max-h-48 overflow-y-auto">
                {tables.map((table) => (
                  <button
                    key={`${table.branch_id}-${table.table_id}`}
                    onClick={() => setSelectedTable(String(table.table_id))}
                    className={`p-3 rounded-lg border text-left transition-all ${
                      selectedTable === String(table.table_id)
                        ? 'bg-blue-600 border-blue-500 text-white'
                        : 'bg-slate-700 border-slate-600 text-slate-300 hover:bg-slate-600'
                    }`}
                  >
                    <div className="flex justify-between items-center">
                      <div>
                        <p className="font-medium">Table {table.table_id}</p>
                        <p className="text-sm opacity-75">Branch #{table.branch_id}</p>
                      </div>
                      {selectedTable === String(table.table_id) ? <CheckCircle2 size={18} /> : <Users size={18} />}
                    </div>
                  </button>
                ))}
              </div>
            </div>

            <button
              onClick={handleReservation}
              disabled={isLoading}
              className="w-full bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white font-semibold py-3 rounded-lg transition-colors"
            >
              {isLoading ? 'Creating Reservation...' : 'Reserve Table'}
            </button>

            {message ? (
              <div className="rounded-lg border border-slate-600 bg-slate-900 px-4 py-3 text-sm text-slate-200">
                {message}
              </div>
            ) : null}
          </div>
        </div>

        <div className="glass-panel rounded-3xl p-6">
          <h2 className="text-xl font-semibold text-white mb-4">Reservation Summary</h2>

          <div className="space-y-3">
            <div className="flex justify-between items-center p-3 bg-slate-700 rounded-lg">
              <div className="flex items-center space-x-2">
                <MapPin size={16} className="text-slate-400" />
                <span className="text-slate-300">Branch</span>
              </div>
              <span className="text-white font-medium">{selectedBranchDetails?.name || 'Not selected'}</span>
            </div>

            <div className="flex justify-between items-center p-3 bg-slate-700 rounded-lg">
              <div className="flex items-center space-x-2">
                <Calendar size={16} className="text-slate-400" />
                <span className="text-slate-300">Date</span>
              </div>
              <span className="text-white font-medium">{selectedDate || 'Not selected'}</span>
            </div>

            <div className="flex justify-between items-center p-3 bg-slate-700 rounded-lg">
              <div className="flex items-center space-x-2">
                <Clock size={16} className="text-slate-400" />
                <span className="text-slate-300">Time</span>
              </div>
              <span className="text-white font-medium">{selectedTime || 'Not selected'}</span>
            </div>

            <div className="flex justify-between items-center p-3 bg-slate-700 rounded-lg">
              <div className="flex items-center space-x-2">
                <Users size={16} className="text-slate-400" />
                <span className="text-slate-300">Party Size</span>
              </div>
              <span className="text-white font-medium">{partySize} people</span>
            </div>

            <div className="flex justify-between items-center p-3 bg-slate-700 rounded-lg">
              <div className="flex items-center space-x-2">
                <MapPin size={16} className="text-slate-400" />
                <span className="text-slate-300">Table</span>
              </div>
              <span className="text-white font-medium">{selectedTable ? `Table ${selectedTable}` : 'Not selected'}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default TableReservation;
