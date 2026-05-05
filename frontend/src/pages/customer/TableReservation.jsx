import React, { useEffect, useMemo, useState } from 'react';
import { Calendar, Clock, Users, MapPin, CheckCircle2, Search, Sparkles } from 'lucide-react';

import { apiRequest, getCurrentUser } from '../../lib/api';
import DatePickerInput from '../../components/common/DatePickerInput';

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
  const [profile, setProfile] = useState(null);
  const [selectedBranch, setSelectedBranch] = useState('');
  const [selectedDate, setSelectedDate] = useState('');
  const [selectedTime, setSelectedTime] = useState('');
  const [selectedTable, setSelectedTable] = useState('');
  const [games, setGames] = useState([]);
  const [gameSearch, setGameSearch] = useState('');
  const [selectedGame, setSelectedGame] = useState('');
  const [gameSuggestions, setGameSuggestions] = useState([]);
  const [partySize, setPartySize] = useState(2);
  const [isLoading, setIsLoading] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    const loadBranches = async () => {
      try {
        const requests = [apiRequest('/branches/')];
        if (currentUser?.id) {
          requests.push(apiRequest(`/loyalty/${currentUser.id}/`));
        }
        const [data, loyaltyData] = await Promise.all(requests);
        setBranches(data.branches || []);
        setProfile(loyaltyData?.profile || null);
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
    if (!selectedBranch || !selectedDate || !selectedTimeSlot) {
      setTables([]);
      setSelectedTable('');
      return;
    }

    const loadTables = async () => {
      try {
        const params = new URLSearchParams({
          branch_id: selectedBranch,
          date: selectedDate,
          start_hour: selectedTimeSlot.start,
          end_hour: selectedTimeSlot.end,
          party_size: String(partySize),
        });
        const data = await apiRequest(`/tables/?${params.toString()}`);
        setTables(data.tables || []);
        setSelectedTable('');
      } catch (error) {
        setMessage(error.message);
      }
    };

    loadTables();
  }, [selectedBranch, selectedDate, selectedTime, partySize]);

  useEffect(() => {
    if (!selectedBranch) {
      setGames([]);
      return;
    }

    const loadGames = async () => {
      try {
        const data = await apiRequest(`/games/?branch_id=${selectedBranch}`);
        setGames(data.games || []);
      } catch (error) {
        setMessage(error.message);
      }
    };

    loadGames();
  }, [selectedBranch]);

  const selectedBranchDetails = useMemo(
    () => branches.find((branch) => String(branch.branch_id) === selectedBranch),
    [branches, selectedBranch],
  );

  const selectedTimeSlot = TIME_SLOTS.find((slot) => slot.label === selectedTime);
  const reservationWindowDays = useMemo(() => {
    const tierName = profile?.tier_name || 'Bronze';
    if (tierName === 'Gold') return 21;
    if (tierName === 'Silver') return 14;
    return 7;
  }, [profile]);
  const maxReservationDate = useMemo(() => {
    const value = new Date();
    value.setDate(value.getDate() + reservationWindowDays);
    return value.toISOString().split('T')[0];
  }, [reservationWindowDays]);
  const filteredGames = useMemo(
    () =>
      games.filter((game) => game.name.toLowerCase().includes(gameSearch.toLowerCase())),
    [games, gameSearch],
  );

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
          preferred_game_id: selectedGame ? Number(selectedGame) : null,
        }),
      });

      setMessage('Reservation created successfully.');
      setSelectedTable('');
      setSelectedTime('');
      setSelectedGame('');
      setGameSuggestions([]);
    } catch (error) {
      if (error.message.includes('Preferred game')) {
        try {
          const suggestionData = await apiRequest(`/games/suggestions/?game_id=${selectedGame}&branch_id=${selectedBranch}`);
          setGameSuggestions(suggestionData.suggestions || []);
        } catch (suggestionError) {
          setGameSuggestions([]);
        }
      }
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
        <p className="mt-4 max-w-2xl text-slate-300">
          Pick a branch, choose a timeslot, and set your party size. Session fees are calculated directly from your booking.
          {` ${profile?.tier_name || 'Bronze'} members can currently book up to ${reservationWindowDays} days ahead.`}
        </p>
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
              <DatePickerInput
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                min={new Date().toISOString().split('T')[0]}
                max={maxReservationDate}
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
                {tables.length ? (
                  tables.map((table) => (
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
                          <p className="text-sm opacity-75">Capacity {table.capacity}</p>
                        </div>
                        {selectedTable === String(table.table_id) ? <CheckCircle2 size={18} /> : <Users size={18} />}
                      </div>
                    </button>
                  ))
                ) : (
                  <div className="rounded-lg border border-slate-600 bg-slate-700 px-4 py-4 text-sm text-slate-300">
                    No suitable tables available for this branch, slot, and party size.
                  </div>
                )}
              </div>
            </div>

            <div className="space-y-3">
              <label className="block text-sm font-medium text-slate-300">Reserve a Game for This Session</label>
              <div className="relative">
                <Search className="absolute left-3 top-3 text-slate-400" size={16} />
                <input
                  type="text"
                  value={gameSearch}
                  onChange={(e) => setGameSearch(e.target.value)}
                  placeholder="Search game by name..."
                  className="w-full rounded-lg border border-slate-600 bg-slate-700 pl-10 pr-4 py-2 text-white"
                />
              </div>
              <select
                value={selectedGame}
                onChange={(e) => {
                  setSelectedGame(e.target.value);
                  setGameSuggestions([]);
                }}
                className="w-full rounded-lg border border-slate-600 bg-slate-700 px-3 py-2 text-white"
              >
                <option value="">No game reserved</option>
                {filteredGames.map((game) => (
                  <option key={game.game_id} value={game.game_id}>
                    {game.name} • {game.genre || 'General'} • {Number(game.available_copies || 0) > 0 ? 'Available' : 'Unavailable'}
                  </option>
                ))}
              </select>
              {gameSuggestions.length ? (
                <div className="rounded-lg border border-amber-400/30 bg-amber-500/10 p-4">
                  <p className="inline-flex items-center gap-2 text-sm font-medium text-amber-300">
                    <Sparkles size={16} />
                    Similar available games
                  </p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {gameSuggestions.map((game) => (
                      <button
                        key={game.game_id}
                        onClick={() => setSelectedGame(String(game.game_id))}
                        className="rounded-full border border-amber-300/20 px-3 py-2 text-sm text-white hover:bg-slate-700"
                      >
                        {game.name}
                      </button>
                    ))}
                  </div>
                </div>
              ) : null}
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
