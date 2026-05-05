import React, { useEffect, useMemo, useState } from 'react';
import { Search, Star, Users, Clock } from 'lucide-react';

import { apiRequest } from '../../lib/api';

const GameLibrary = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [sortBy, setSortBy] = useState('name');
  const [games, setGames] = useState([]);
  const [genreFilter, setGenreFilter] = useState('');
  const [playerCountFilter, setPlayerCountFilter] = useState('');
  const [availabilityFilter, setAvailabilityFilter] = useState('');
  const [difficultyMax, setDifficultyMax] = useState('');
  const [playTimeMax, setPlayTimeMax] = useState('');
  const [message, setMessage] = useState('');

  useEffect(() => {
    const loadGames = async () => {
      try {
        const params = new URLSearchParams();
        if (searchTerm) params.set('search', searchTerm);
        if (genreFilter) params.set('genre', genreFilter);
        if (playerCountFilter) params.set('player_count_range', playerCountFilter);
        if (availabilityFilter) params.set('availability', availabilityFilter);
        if (difficultyMax) params.set('difficulty_max', difficultyMax);
        if (playTimeMax) params.set('play_time_max', playTimeMax);
        const data = await apiRequest(`/games/?${params.toString()}`);
        setGames(data.games || []);
      } catch (error) {
        setMessage(error.message);
      }
    };

    loadGames();
  }, [searchTerm, genreFilter, playerCountFilter, availabilityFilter, difficultyMax, playTimeMax]);

  const filteredGames = useMemo(() => {
    return [...games]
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

      <div className="glass-panel rounded-3xl p-5 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="relative md:col-span-2">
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

        <select
          value={genreFilter}
          onChange={(e) => setGenreFilter(e.target.value)}
          className="bg-slate-800 border border-slate-700 rounded-lg px-4 py-2 text-white"
        >
          <option value="">All Genres</option>
          {[...new Set(games.map((game) => game.genre).filter(Boolean))].map((genre) => (
            <option key={genre} value={genre}>{genre}</option>
          ))}
        </select>

        <select
          value={playerCountFilter}
          onChange={(e) => setPlayerCountFilter(e.target.value)}
          className="bg-slate-800 border border-slate-700 rounded-lg px-4 py-2 text-white"
        >
          <option value="">All Player Counts</option>
          {[...new Set(games.map((game) => game.player_count_range).filter(Boolean))].map((range) => (
            <option key={range} value={range}>{range}</option>
          ))}
        </select>

        <select
          value={availabilityFilter}
          onChange={(e) => setAvailabilityFilter(e.target.value)}
          className="bg-slate-800 border border-slate-700 rounded-lg px-4 py-2 text-white"
        >
          <option value="">All Availability</option>
          <option value="available">Available Now</option>
          <option value="unavailable">Unavailable</option>
        </select>

        <select
          value={difficultyMax}
          onChange={(e) => setDifficultyMax(e.target.value)}
          className="bg-slate-800 border border-slate-700 rounded-lg px-4 py-2 text-white"
        >
          <option value="">Any Difficulty</option>
          <option value="2">Light to Medium</option>
          <option value="3">Up to Strategic</option>
          <option value="5">Any Complexity</option>
        </select>

        <select
          value={playTimeMax}
          onChange={(e) => setPlayTimeMax(e.target.value)}
          className="bg-slate-800 border border-slate-700 rounded-lg px-4 py-2 text-white"
        >
          <option value="">Any Play Time</option>
          <option value="45">45 min or less</option>
          <option value="60">60 min or less</option>
          <option value="90">90 min or less</option>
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
