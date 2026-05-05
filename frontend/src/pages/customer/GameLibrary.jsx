import React, { useEffect, useMemo, useState } from 'react';
import { Search, Star, Users, Clock } from 'lucide-react';

import { apiRequest } from '../../lib/api';

const GameLibrary = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [sortBy, setSortBy] = useState('name');
  const [games, setGames] = useState([]);
  const [message, setMessage] = useState('');

  useEffect(() => {
    const loadGames = async () => {
      try {
        const data = await apiRequest('/games/');
        setGames(data.games || []);
      } catch (error) {
        setMessage(error.message);
      }
    };

    loadGames();
  }, []);

  const filteredGames = useMemo(() => {
    return [...games]
      .filter((game) => game.name.toLowerCase().includes(searchTerm.toLowerCase()))
      .sort((a, b) => {
        if (sortBy === 'rating') {
          return Number(b.avg_rating) - Number(a.avg_rating);
        }
        if (sortBy === 'copies') {
          return Number(b.available_copies) - Number(a.available_copies);
        }
        return a.name.localeCompare(b.name);
      });
  }, [games, searchTerm, sortBy]);

  return (
    <div className="space-y-6">
      <section className="hero-panel glass-panel rounded-[2rem] p-8">
        <p className="text-xs uppercase tracking-[0.28em] text-cyan-300/80">Game Catalog</p>
        <h1 className="mt-3 text-4xl font-bold text-white">Browse the shelf like a curated collection, not a spreadsheet.</h1>
        <p className="mt-4 max-w-2xl text-slate-300">Sort by rating, inspect available copies, and quickly spot what fits your table.</p>
      </section>

      <div className="glass-panel rounded-3xl p-5 flex flex-col sm:flex-row gap-4">
        <div className="flex-1 relative">
          <Search className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search games..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full bg-slate-800 border border-slate-700 rounded-lg pl-10 pr-4 py-2 text-white"
          />
        </div>

        <select
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value)}
          className="bg-slate-800 border border-slate-700 rounded-lg px-4 py-2 text-white"
        >
          <option value="name">Sort by Name</option>
          <option value="rating">Sort by Rating</option>
          <option value="copies">Sort by Available Copies</option>
        </select>
      </div>

      {message ? (
        <div className="glass-panel rounded-2xl px-4 py-3 text-sm text-slate-200">
          {message}
        </div>
      ) : null}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredGames.map((game) => (
          <div
            key={game.game_id}
            className="glass-panel rounded-3xl p-6 transition-all hover:-translate-y-0.5"
          >
            <div className="flex justify-between items-start mb-3">
              <div>
                <h3 className="text-lg font-semibold text-white mb-1">{game.name}</h3>
                <span className="inline-block bg-slate-700 text-slate-300 text-xs px-2 py-1 rounded-full">
                  {game.genre || 'General'}
                </span>
              </div>
              <div className="flex items-center space-x-1">
                <Star className="h-4 w-4 text-yellow-400 fill-current" />
                <span className="text-sm text-slate-300">{Number(game.avg_rating).toFixed(1)}</span>
              </div>
            </div>

            <p className="text-slate-400 text-sm mb-4">{game.description}</p>

            <div className="space-y-2 mb-4">
              <div className="flex items-center justify-between text-sm">
                <div className="flex items-center space-x-1 text-slate-300">
                  <Users className="h-4 w-4 text-slate-400" />
                  <span>{game.player_count_range || 'N/A'} players</span>
                </div>
                <div className="flex items-center space-x-1 text-slate-300">
                  <Clock className="h-4 w-4 text-slate-400" />
                  <span>{game.avg_play_time || 'N/A'} min</span>
                </div>
              </div>
              <div className="text-sm text-slate-300">
                Available copies: <span className="font-semibold">{game.available_copies}</span> / {game.total_copies}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default GameLibrary;
