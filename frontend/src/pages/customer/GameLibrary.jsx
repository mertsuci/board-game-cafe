import React, { useState } from 'react';
import { Search, Filter, Star, Users, Clock, Gamepad2 } from 'lucide-react';

const GameLibrary = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [sortBy, setSortBy] = useState('name');

  const games = [
    {
      id: 1,
      name: 'Catan',
      category: 'Strategy',
      players: '3-4',
      duration: '60-120 min',
      rating: 4.8,
      difficulty: 'Medium',
      description: 'Build settlements, cities, and roads to earn victory points.',
      available: true
    },
    {
      id: 2,
      name: 'Ticket to Ride',
      category: 'Strategy',
      players: '2-5',
      duration: '30-60 min',
      rating: 4.6,
      difficulty: 'Easy',
      description: 'Build train routes across North America to connect cities.',
      available: true
    },
    {
      id: 3,
      name: 'Wingspan',
      category: 'Strategy',
      players: '1-5',
      duration: '40-70 min',
      rating: 4.9,
      difficulty: 'Medium',
      description: 'Attract birds to your wildlife preserve and score points.',
      available: false
    },
    {
      id: 4,
      name: 'Azul',
      category: 'Abstract',
      players: '2-4',
      duration: '30-45 min',
      rating: 4.7,
      difficulty: 'Medium',
      description: 'Beautiful tile-laying game with strategic depth.',
      available: true
    },
    {
      id: 5,
      name: 'Codenames',
      category: 'Word',
      players: '2-8',
      duration: '15-30 min',
      rating: 4.5,
      difficulty: 'Easy',
      description: 'Give clues to help your team guess the correct words.',
      available: true
    },
    {
      id: 6,
      name: 'Pandemic',
      category: 'Cooperative',
      players: '2-4',
      duration: '45-60 min',
      rating: 4.4,
      difficulty: 'Medium',
      description: 'Work together to cure diseases before they spread worldwide.',
      available: true
    }
  ];

  const categories = ['all', 'Strategy', 'Abstract', 'Word', 'Cooperative'];

  const filteredGames = games
    .filter(game =>
      game.name.toLowerCase().includes(searchTerm.toLowerCase()) &&
      (selectedCategory === 'all' || game.category === selectedCategory)
    )
    .sort((a, b) => {
      switch (sortBy) {
        case 'name':
          return a.name.localeCompare(b.name);
        case 'rating':
          return b.rating - a.rating;
        case 'players':
          return parseInt(a.players.split('-')[0]) - parseInt(b.players.split('-')[0]);
        default:
          return 0;
      }
    });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-white mb-2">Game Library</h1>
        <p className="text-slate-400">Explore our collection of {games.length}+ board games</p>
      </div>

      {/* Search and Filters */}
      <div className="flex flex-col sm:flex-row gap-4">
        {/* Search Bar */}
        <div className="flex-1 relative">
          <Search className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search games..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full bg-slate-800 border border-slate-700 rounded-lg pl-10 pr-4 py-2 text-white placeholder-slate-400 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
        </div>

        {/* Category Filter */}
        <select
          value={selectedCategory}
          onChange={(e) => setSelectedCategory(e.target.value)}
          className="bg-slate-800 border border-slate-700 rounded-lg px-4 py-2 text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent"
        >
          {categories.map(category => (
            <option key={category} value={category}>
              {category === 'all' ? 'All Categories' : category}
            </option>
          ))}
        </select>

        {/* Sort By */}
        <select
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value)}
          className="bg-slate-800 border border-slate-700 rounded-lg px-4 py-2 text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent"
        >
          <option value="name">Sort by Name</option>
          <option value="rating">Sort by Rating</option>
          <option value="players">Sort by Players</option>
        </select>
      </div>

      {/* Games Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredGames.map(game => (
          <div
            key={game.id}
            className={`bg-slate-800 rounded-lg p-6 border transition-all hover:scale-105 ${
              game.available
                ? 'border-slate-700 hover:border-slate-600'
                : 'border-red-700 opacity-75'
            }`}
          >
            <div className="flex justify-between items-start mb-3">
              <div>
                <h3 className="text-lg font-semibold text-white mb-1">{game.name}</h3>
                <span className="inline-block bg-slate-700 text-slate-300 text-xs px-2 py-1 rounded-full">
                  {game.category}
                </span>
              </div>
              <div className="flex items-center space-x-1">
                <Star className="h-4 w-4 text-yellow-400 fill-current" />
                <span className="text-sm text-slate-300">{game.rating}</span>
              </div>
            </div>

            <p className="text-slate-400 text-sm mb-4">{game.description}</p>

            <div className="space-y-2 mb-4">
              <div className="flex items-center justify-between text-sm">
                <div className="flex items-center space-x-1">
                  <Users className="h-4 w-4 text-slate-400" />
                  <span className="text-slate-300">{game.players} players</span>
                </div>
                <div className="flex items-center space-x-1">
                  <Clock className="h-4 w-4 text-slate-400" />
                  <span className="text-slate-300">{game.duration}</span>
                </div>
              </div>
              <div className="text-sm">
                <span className="text-slate-400">Difficulty: </span>
                <span className={`font-medium ${
                  game.difficulty === 'Easy' ? 'text-green-400' :
                  game.difficulty === 'Medium' ? 'text-yellow-400' : 'text-red-400'
                }`}>
                  {game.difficulty}
                </span>
              </div>
            </div>

            <button
              disabled={!game.available}
              className={`w-full py-2 rounded-lg font-medium transition-colors ${
                game.available
                  ? 'bg-blue-600 hover:bg-blue-700 text-white'
                  : 'bg-red-600 text-white cursor-not-allowed'
              }`}
            >
              {game.available ? 'Reserve Game' : 'Currently Unavailable'}
            </button>
          </div>
        ))}
      </div>

      {/* Library Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-slate-800 rounded-lg p-4 border border-slate-700 text-center">
          <div className="text-2xl font-bold text-blue-400">{games.length}</div>
          <div className="text-slate-400 text-sm">Total Games</div>
        </div>
        <div className="bg-slate-800 rounded-lg p-4 border border-slate-700 text-center">
          <div className="text-2xl font-bold text-green-400">
            {games.filter(g => g.available).length}
          </div>
          <div className="text-slate-400 text-sm">Available Now</div>
        </div>
        <div className="bg-slate-800 rounded-lg p-4 border border-slate-700 text-center">
          <div className="text-2xl font-bold text-purple-400">
            {new Set(games.map(g => g.category)).size}
          </div>
          <div className="text-slate-400 text-sm">Categories</div>
        </div>
      </div>
    </div>
  );
};

export default GameLibrary;
