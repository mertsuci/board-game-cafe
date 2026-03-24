import React, { useState, useMemo } from 'react';
import { Search, Filter, Gamepad2, AlertTriangle, CheckCircle, Wrench } from 'lucide-react';
import AdminLayout from '../../components/admin/AdminLayout';

const GameManagement = () => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCondition, setSelectedCondition] = useState('all');
  const [selectedAvailability, setSelectedAvailability] = useState('all');
  const [selectedGame, setSelectedGame] = useState(null);
  const [showIncidentForm, setShowIncidentForm] = useState(false);
  const [newIncident, setNewIncident] = useState({ description: '', severity: 'low', repairCost: '' });

  // Mock game inventory data
  const games = [
    { id: 1, name: 'Catan', copies: 5, available: 4, condition: 'good', genre: 'Strategy', players: '2-4', difficulty: 3, avgRating: 4.5, issues: [] },
    { id: 2, name: 'Ticket to Ride', copies: 4, available: 2, condition: 'good', genre: 'Strategy', players: '2-5', difficulty: 2, avgRating: 4.3, issues: [] },
    { id: 3, name: 'Puerto Rico', copies: 3, available: 1, condition: 'minor-wear', genre: 'Strategy', players: '2-5', difficulty: 3, avgRating: 4.6, issues: ['Some card wear', 'Box slightly damaged'] },
    { id: 4, name: 'Splendor', copies: 6, available: 3, condition: 'good', genre: 'Card Game', players: '2-4', difficulty: 2, avgRating: 4.4, issues: [] },
    { id: 5, name: 'Carcassonne', copies: 3, available: 0, condition: 'damaged', genre: 'Tile Placement', players: '2-5', difficulty: 2, avgRating: 4.2, issues: ['Missing 3 tiles', 'Broken meeples'] },
    { id: 6, name: 'Pandemic', copies: 4, available: 2, condition: 'good', genre: 'Cooperative', players: '2-4', difficulty: 2, avgRating: 4.5, issues: [] },
    { id: 7, name: 'Dominion', copies: 2, available: 1, condition: 'minor-wear', genre: 'Card Game', players: '2-4', difficulty: 2, avgRating: 4.3, issues: ['Card creasing', 'Worn sleeve'] },
    { id: 8, name: 'Azul', copies: 5, available: 5, condition: 'good', genre: 'Tile Placement', players: '2-4', difficulty: 1, avgRating: 4.6, issues: [] },
  ];

  const filteredGames = useMemo(() => {
    return games.filter(game => {
      const matchesSearch = game.name.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesCondition = selectedCondition === 'all' || game.condition === selectedCondition;
      const matchesAvailability = selectedAvailability === 'all' ||
        (selectedAvailability === 'available' && game.available > 0) ||
        (selectedAvailability === 'unavailable' && game.available === 0);
      return matchesSearch && matchesCondition && matchesAvailability;
    });
  }, [searchQuery, selectedCondition, selectedAvailability]);

  const getConditionColor = (condition) => {
    switch (condition) {
      case 'good':
        return 'bg-green-100 text-green-800 border border-green-300';
      case 'minor-wear':
        return 'bg-yellow-100 text-yellow-800 border border-yellow-300';
      case 'damaged':
        return 'bg-red-100 text-red-800 border border-red-300';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const getConditionIcon = (condition) => {
    switch (condition) {
      case 'good':
        return <CheckCircle size={16} />;
      case 'minor-wear':
        return <AlertTriangle size={16} />;
      case 'damaged':
        return <AlertTriangle size={16} />;
      default:
        return null;
    }
  };

  const handleAddIncident = () => {
    if (selectedGame && newIncident.description && newIncident.repairCost) {
      console.log('Incident added:', selectedGame, newIncident);
      alert(`Incident recorded for ${selectedGame.name}`);
      setShowIncidentForm(false);
      setNewIncident({ description: '', severity: 'low', repairCost: '' });
    }
  };

  return (
    <AdminLayout>
      <div className="space-y-8">
        {/* Header */}
        <div>
          <h1 className="text-4xl font-bold text-white mb-2">Game Management</h1>
          <p className="text-slate-400">Manage game inventory, conditions, and incidents</p>
        </div>

        {/* Filters Section */}
        <div className="bg-slate-900 border border-slate-800 rounded-lg p-6 space-y-4">
          <h2 className="text-lg font-semibold text-white flex items-center">
            <Filter size={20} className="mr-2" />
            Filters
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Search */}
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-2">Search Game</label>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-500" size={18} />
                <input
                  type="text"
                  placeholder="Search games..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 bg-slate-800 text-white placeholder-slate-500 border border-slate-700 rounded-lg focus:outline-none focus:border-blue-500 transition-colors"
                />
              </div>
            </div>

            {/* Condition Filter */}
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-2">Condition</label>
              <select
                value={selectedCondition}
                onChange={(e) => setSelectedCondition(e.target.value)}
                className="w-full px-4 py-2 bg-slate-800 text-white border border-slate-700 rounded-lg focus:outline-none focus:border-blue-500 transition-colors"
              >
                <option value="all" className="bg-slate-900">All Conditions</option>
                <option value="good" className="bg-slate-900">Good</option>
                <option value="minor-wear" className="bg-slate-900">Minor Wear</option>
                <option value="damaged" className="bg-slate-900">Damaged</option>
              </select>
            </div>

            {/* Availability Filter */}
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-2">Availability</label>
              <select
                value={selectedAvailability}
                onChange={(e) => setSelectedAvailability(e.target.value)}
                className="w-full px-4 py-2 bg-slate-800 text-white border border-slate-700 rounded-lg focus:outline-none focus:border-blue-500 transition-colors"
              >
                <option value="all" className="bg-slate-900">All</option>
                <option value="available" className="bg-slate-900">Available</option>
                <option value="unavailable" className="bg-slate-900">Unavailable</option>
              </select>
            </div>
          </div>
        </div>

        {/* Games Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredGames.map((game) => (
            <div
              key={game.id}
              className="bg-slate-900 border border-slate-800 rounded-lg overflow-hidden hover:border-slate-700 transition-colors"
            >
              {/* Header */}
              <div className="p-6 border-b border-slate-800">
                <div className="flex items-start justify-between mb-3">
                  <div className="flex-1">
                    <h3 className="text-xl font-bold text-white">{game.name}</h3>
                    <p className="text-sm text-slate-400">{game.genre}</p>
                  </div>
                  <div className={`px-3 py-1 rounded-full text-xs font-medium flex items-center gap-1 ${getConditionColor(game.condition)}`}>
                    {getConditionIcon(game.condition)}
                    {game.condition === 'good' ? 'Good' : game.condition === 'minor-wear' ? 'Minor Wear' : 'Damaged'}
                  </div>
                </div>
              </div>

              {/* Details */}
              <div className="p-6 space-y-3">
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <p className="text-slate-400">Players</p>
                    <p className="text-white font-medium">{game.players}</p>
                  </div>
                  <div>
                    <p className="text-slate-400">Difficulty</p>
                    <p className="text-white font-medium">{'★'.repeat(game.difficulty)}</p>
                  </div>
                  <div>
                    <p className="text-slate-400">Total Copies</p>
                    <p className="text-white font-medium">{game.copies}</p>
                  </div>
                  <div>
                    <p className="text-slate-400">Available</p>
                    <p className={`font-medium ${game.available > 0 ? 'text-green-400' : 'text-red-400'}`}>
                      {game.available}/{game.copies}
                    </p>
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-800">
                  <p className="text-slate-400 text-sm mb-1">Rating</p>
                  <p className="text-white font-medium">{game.avgRating} ⭐</p>
                </div>

                {/* Issues */}
                {game.issues.length > 0 && (
                  <div className="bg-red-900 bg-opacity-20 border border-red-700 rounded-lg p-3">
                    <p className="text-red-400 text-sm font-semibold flex items-center mb-2">
                      <AlertTriangle size={14} className="mr-1" />
                      Issues:
                    </p>
                    <ul className="space-y-1">
                      {game.issues.map((issue, idx) => (
                        <li key={idx} className="text-red-300 text-xs">• {issue}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>

              {/* Actions */}
              <div className="px-6 pb-6 space-y-2">
                <button
                  onClick={() => {
                    setSelectedGame(game);
                    setShowIncidentForm(true);
                  }}
                  className="w-full bg-yellow-600 hover:bg-yellow-700 text-white font-medium py-2 rounded-lg transition-colors flex items-center justify-center gap-2"
                >
                  <Wrench size={16} />
                  Report Issue
                </button>
                <button
                  onClick={() => setSelectedGame(game)}
                  className="w-full bg-slate-800 hover:bg-slate-700 text-white font-medium py-2 rounded-lg transition-colors"
                >
                  View Details
                </button>
              </div>
            </div>
          ))}
        </div>

        {/* Incident Form Modal */}
        {showIncidentForm && selectedGame && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
            <div className="bg-slate-900 border border-slate-800 rounded-lg p-8 max-w-md w-full">
              <h2 className="text-2xl font-bold text-white mb-4">Report Issue</h2>
              <p className="text-slate-400 mb-4">{selectedGame.name}</p>

              <div className="space-y-4 mb-6">
                {/* Description */}
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-2">Issue Description</label>
                  <textarea
                    value={newIncident.description}
                    onChange={(e) => setNewIncident({ ...newIncident, description: e.target.value })}
                    placeholder="Describe the issue..."
                    className="w-full px-4 py-2 bg-slate-800 text-white placeholder-slate-500 border border-slate-700 rounded-lg focus:outline-none focus:border-blue-500 resize-none"
                    rows="3"
                  />
                </div>

                {/* Severity */}
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-2">Severity</label>
                  <select
                    value={newIncident.severity}
                    onChange={(e) => setNewIncident({ ...newIncident, severity: e.target.value })}
                    className="w-full px-4 py-2 bg-slate-800 text-white border border-slate-700 rounded-lg focus:outline-none focus:border-blue-500"
                  >
                    <option value="low" className="bg-slate-900">Low</option>
                    <option value="medium" className="bg-slate-900">Medium</option>
                    <option value="high" className="bg-slate-900">High</option>
                  </select>
                </div>

                {/* Repair Cost */}
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-2">Repair Cost ($)</label>
                  <input
                    type="number"
                    value={newIncident.repairCost}
                    onChange={(e) => setNewIncident({ ...newIncident, repairCost: e.target.value })}
                    placeholder="0.00"
                    className="w-full px-4 py-2 bg-slate-800 text-white placeholder-slate-500 border border-slate-700 rounded-lg focus:outline-none focus:border-blue-500"
                    step="0.01"
                    min="0"
                  />
                </div>
              </div>

              <div className="flex gap-3">
                <button
                  onClick={handleAddIncident}
                  className="flex-1 bg-red-600 hover:bg-red-700 text-white font-medium py-2 rounded-lg transition-colors"
                >
                  Submit Report
                </button>
                <button
                  onClick={() => {
                    setShowIncidentForm(false);
                    setNewIncident({ description: '', severity: 'low', repairCost: '' });
                  }}
                  className="flex-1 bg-slate-700 hover:bg-slate-600 text-white font-medium py-2 rounded-lg transition-colors"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </AdminLayout>
  );
};

export default GameManagement;
