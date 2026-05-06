import React, { useEffect, useMemo, useState } from 'react';
import { Search, Star, Users, Clock, MessageSquare } from 'lucide-react';

import { apiRequest } from '../../lib/api';
import { pushToast } from '../../lib/toast';

const GameLibrary = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [sortBy, setSortBy] = useState('name');
  const [games, setGames] = useState([]);
  const [genreFilter, setGenreFilter] = useState('');
  const [playerCountFilter, setPlayerCountFilter] = useState('');
  const [availabilityFilter, setAvailabilityFilter] = useState('');
  const [difficultyMax, setDifficultyMax] = useState('');
  const [playTimeMax, setPlayTimeMax] = useState('');
  const [selectedGame, setSelectedGame] = useState(null);
  const [ratings, setRatings] = useState([]);
  const [loadingRatingsFor, setLoadingRatingsFor] = useState(null);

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
        pushToast(error.message, 'error');
      }
    };

    loadGames();
  }, [searchTerm, genreFilter, playerCountFilter, availabilityFilter, difficultyMax, playTimeMax]);

  const filteredGames = useMemo(() => {
    return [...games].sort((a, b) => {
      if (sortBy === 'rating') return Number(b.avg_rating) - Number(a.avg_rating);
      if (sortBy === 'copies') return Number(b.available_copies) - Number(a.available_copies);
      return a.name.localeCompare(b.name);
    });
  }, [games, sortBy]);

  const openRatings = async (game) => {
    try {
      setLoadingRatingsFor(game.game_id);
      const data = await apiRequest(`/games/${game.game_id}/ratings/`);
      setRatings(data.ratings || []);
      setSelectedGame(game);
    } catch (error) {
      pushToast(error.message, 'error');
    } finally {
      setLoadingRatingsFor(null);
    }
  };

  const renderStars = (ratingValue) => {
    const rounded = Math.round(Number(ratingValue || 0));
    return (
      <div className="flex items-center gap-1">
        {[1, 2, 3, 4, 5].map((star) => (
          <Star
            key={star}
            className={`h-4 w-4 ${star <= rounded ? 'fill-yellow-400 text-yellow-400' : 'text-slate-600'}`}
          />
        ))}
      </div>
    );
  };

  return (
    <div className="space-y-6">
      <section className="hero-panel glass-panel rounded-[2rem] p-8">
        <p className="text-xs uppercase tracking-[0.28em] text-cyan-300/80">Game Catalog</p>
        <h1 className="mt-3 text-4xl font-bold text-white">Browse the shelf like a curated collection, not a spreadsheet.</h1>
        <p className="mt-4 max-w-2xl text-slate-300">Sort by rating, inspect available copies, and open each score to read what other players actually said.</p>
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

        <select value={sortBy} onChange={(e) => setSortBy(e.target.value)} className="bg-slate-800 border border-slate-700 rounded-lg px-4 py-2 text-white">
          <option value="name">Sort by Name</option>
          <option value="rating">Sort by Rating</option>
          <option value="copies">Sort by Available Copies</option>
        </select>

        <select value={genreFilter} onChange={(e) => setGenreFilter(e.target.value)} className="bg-slate-800 border border-slate-700 rounded-lg px-4 py-2 text-white">
          <option value="">All Genres</option>
          {[...new Set(games.map((game) => game.genre).filter(Boolean))].map((genre) => (
            <option key={genre} value={genre}>{genre}</option>
          ))}
        </select>

        <select value={playerCountFilter} onChange={(e) => setPlayerCountFilter(e.target.value)} className="bg-slate-800 border border-slate-700 rounded-lg px-4 py-2 text-white">
          <option value="">All Player Counts</option>
          {[...new Set(games.map((game) => game.player_count_range).filter(Boolean))].map((range) => (
            <option key={range} value={range}>{range}</option>
          ))}
        </select>

        <select value={availabilityFilter} onChange={(e) => setAvailabilityFilter(e.target.value)} className="bg-slate-800 border border-slate-700 rounded-lg px-4 py-2 text-white">
          <option value="">All Availability</option>
          <option value="available">Available Now</option>
          <option value="unavailable">Unavailable</option>
        </select>

        <select value={difficultyMax} onChange={(e) => setDifficultyMax(e.target.value)} className="bg-slate-800 border border-slate-700 rounded-lg px-4 py-2 text-white">
          <option value="">Any Difficulty</option>
          <option value="2">Light to Medium</option>
          <option value="3">Up to Strategic</option>
          <option value="5">Any Complexity</option>
        </select>

        <select value={playTimeMax} onChange={(e) => setPlayTimeMax(e.target.value)} className="bg-slate-800 border border-slate-700 rounded-lg px-4 py-2 text-white">
          <option value="">Any Play Time</option>
          <option value="45">45 min or less</option>
          <option value="60">60 min or less</option>
          <option value="90">90 min or less</option>
        </select>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredGames.map((game) => (
          <div key={game.game_id} className="glass-panel rounded-3xl p-6 transition-all hover:-translate-y-0.5">
            <div className="flex justify-between items-start mb-3">
              <div>
                <h3 className="text-lg font-semibold text-white mb-1">{game.name}</h3>
                <span className="inline-block bg-slate-700 text-slate-300 text-xs px-2 py-1 rounded-full">
                  {game.genre || 'General'}
                </span>
              </div>
              <button
                type="button"
                onClick={() => openRatings(game)}
                className="rounded-full bg-slate-800 px-3 py-2 text-left transition-colors hover:bg-slate-700"
              >
                <div className="flex items-center space-x-1">
                  <Star className="h-4 w-4 text-yellow-400 fill-current" />
                  <span className="text-sm text-slate-200">{Number(game.avg_rating).toFixed(1)}</span>
                </div>
                <p className="mt-1 text-[11px] text-slate-400">
                  {loadingRatingsFor === game.game_id ? 'Loading...' : 'Open comments'}
                </p>
              </button>
            </div>

            <p className="text-slate-300 text-sm leading-6 mb-4">{game.description}</p>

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

      {selectedGame ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 px-4">
          <div className="w-full max-w-2xl rounded-3xl border border-slate-700 bg-slate-900 p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs uppercase tracking-[0.22em] text-cyan-300/80">Player Reviews</p>
                <h2 className="mt-2 text-2xl font-bold text-white">{selectedGame.name}</h2>
                <p className="mt-2 text-sm text-slate-400">All saved comments for this rating score are listed below.</p>
              </div>
              <button onClick={() => setSelectedGame(null)} className="rounded-lg bg-slate-800 px-3 py-2 text-sm text-white hover:bg-slate-700">
                Close
              </button>
            </div>

            <div className="mt-6 space-y-3 max-h-[28rem] overflow-y-auto pr-2">
              {ratings.length ? (
                ratings.map((rating) => (
                  <div key={`${rating.user_id}-${rating.rated_at}`} className="rounded-2xl border border-slate-800 bg-slate-950/70 p-4">
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <p className="font-medium text-white">{rating.full_name}</p>
                        <p className="mt-1 text-xs text-slate-500">{rating.rated_at}</p>
                      </div>
                      {renderStars(rating.rating)}
                    </div>
                    <div className="mt-3 rounded-xl bg-slate-900 px-4 py-3">
                      <div className="mb-2 flex items-center gap-2 text-slate-400">
                        <MessageSquare size={14} />
                        <span className="text-xs uppercase tracking-wide">Comment</span>
                      </div>
                      <p className="whitespace-pre-wrap text-sm leading-6 text-slate-200">
                        {rating.comment?.trim() ? rating.comment : 'No written comment provided.'}
                      </p>
                    </div>
                  </div>
                ))
              ) : (
                <div className="rounded-2xl border border-slate-800 bg-slate-950/70 px-4 py-6 text-sm text-slate-400">
                  No comments have been saved for this game yet.
                </div>
              )}
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
};

export default GameLibrary;
