import React, { useState, useMemo } from 'react';
import { Search } from 'lucide-react';


const Menu = () => {
  const [selectedFilter, setSelectedFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Mock menu data
  const menuItems = [
    // Beverages
    { id: 1, name: 'Cappuccino', type: 'beverage', price: '$4.50', image: '☕' },
    { id: 2, name: 'Espresso', type: 'beverage', price: '$3.00', image: '☕' },
    { id: 3, name: 'Iced Coffee', type: 'beverage', price: '$5.00', image: '🧊' },
    { id: 4, name: 'Latte', type: 'beverage', price: '$5.50', image: '☕' },
    { id: 5, name: 'Matcha Latte', type: 'beverage', price: '$6.00', image: '🍵' },
    { id: 6, name: 'Smoothie Bowl', type: 'beverage', price: '$8.00', image: '🥤' },
    { id: 7, name: 'Hot Chocolate', type: 'beverage', price: '$4.50', image: '🍫' },
    { id: 8, name: 'Fresh Orange Juice', type: 'beverage', price: '$5.50', image: '🧡' },
   
    // Foods
    { id: 9, name: 'Croissant', type: 'food', price: '$4.00', image: '🥐' },
    { id: 10, name: 'Grilled Cheese', type: 'food', price: '$8.50', image: '🧀' },
    { id: 11, name: 'Caesar Salad', type: 'food', price: '$10.00', image: '🥗' },
    { id: 12, name: 'Pizza Slice', type: 'food', price: '$6.50', image: '🍕' },
    { id: 13, name: 'Sandwich', type: 'food', price: '$9.00', image: '🥪' },
    { id: 14, name: 'Burger', type: 'food', price: '$11.00', image: '🍔' },
    { id: 15, name: 'Chocolate Brownie', type: 'food', price: '$5.50', image: '🍫' },
    { id: 16, name: 'Pasta Carbonara', type: 'food', price: '$12.00', image: '🍝' },
  ];


  // Filter and search items
  const filteredItems = useMemo(() => {
    return menuItems.filter(item => {
      const matchesFilter = selectedFilter === 'all' || item.type === selectedFilter;
      const matchesSearch = item.name.toLowerCase().includes(searchQuery.toLowerCase());
      return matchesFilter && matchesSearch;
    });
  }, [selectedFilter, searchQuery]);


  return (
      <div className="flex-1 bg-slate-950 overflow-y-auto p-6">
        {/* Header Section */}
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-white mb-2">Menu</h1>
          <p className="text-slate-400">Browse and order your favorite beverages and foods</p>
        </div>


        {/* Search and Filter Section */}
        <div className="mb-8 space-y-4">
          {/* Search Bar */}
          <div className="relative">
            <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 text-slate-400" size={20} />
            <input
              type="text"
              placeholder="Search menu items..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-12 pr-4 py-3 bg-slate-900 text-white placeholder-slate-500 border border-slate-800 rounded-lg focus:outline-none focus:border-blue-500 transition-colors"
            />
          </div>


          {/* Filter Buttons */}
          <div className="flex gap-3 flex-wrap">
            <button
              onClick={() => setSelectedFilter('all')}
              className={`px-6 py-2 rounded-lg font-medium transition-colors ${
                selectedFilter === 'all'
                  ? 'bg-blue-600 text-white'
                  : 'bg-slate-900 text-slate-300 border border-slate-800 hover:border-slate-700 hover:text-white'
              }`}
            >
              All Items
            </button>
            <button
              onClick={() => setSelectedFilter('beverage')}
              className={`px-6 py-2 rounded-lg font-medium transition-colors ${
                selectedFilter === 'beverage'
                  ? 'bg-blue-600 text-white'
                  : 'bg-slate-900 text-slate-300 border border-slate-800 hover:border-slate-700 hover:text-white'
              }`}
            >
              🥤 Beverages
            </button>
            <button
              onClick={() => setSelectedFilter('food')}
              className={`px-6 py-2 rounded-lg font-medium transition-colors ${
                selectedFilter === 'food'
                  ? 'bg-blue-600 text-white'
                  : 'bg-slate-900 text-slate-300 border border-slate-800 hover:border-slate-700 hover:text-white'
              }`}
            >
              🍽️ Foods
            </button>
          </div>
        </div>


        {/* Menu Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-6">
          {filteredItems.map((item) => (
            <div
              key={item.id}
              className="bg-slate-900 border border-slate-800 rounded-lg overflow-hidden hover:border-blue-500 hover:shadow-lg hover:shadow-blue-500/20 transition-all duration-300 cursor-pointer transform hover:scale-105"
            >
              {/* Item Image/Icon Section */}
              <div className="h-40 bg-gradient-to-br from-slate-800 to-slate-900 flex items-center justify-center border-b border-slate-800">
                <span className="text-6xl">{item.image}</span>
              </div>


              {/* Item Info Section */}
              <div className="p-4">
                <h3 className="text-white font-semibold text-lg mb-2 truncate">
                  {item.name}
                </h3>
                <div className="flex items-center justify-between">
                  <span className="text-blue-400 font-bold text-lg">{item.price}</span>
                  <span className="text-xs text-slate-500 capitalize">
                    {item.type}
                  </span>
                </div>
              </div>


              {/* Add to Order Button */}
              <button className="w-full bg-blue-600 hover:bg-blue-700 text-white font-medium py-2 transition-colors">
                Add to Order
              </button>
            </div>
          ))}
        </div>


        {/* Empty State */}
        {filteredItems.length === 0 && (
          <div className="flex flex-col items-center justify-center py-16">
            <Search className="text-slate-600 mb-4" size={48} />
            <p className="text-slate-400 text-lg">No items found matching your search</p>
            <p className="text-slate-500 text-sm mt-2">Try adjusting your filters or search query</p>
          </div>
        )}
      </div>
  );
};


export default Menu;
