import React, { useState } from 'react';
import { Calendar, Clock, Users, MapPin } from 'lucide-react';

const TableReservation = () => {
  const [selectedDate, setSelectedDate] = useState('');
  const [selectedTime, setSelectedTime] = useState('');
  const [selectedTable, setSelectedTable] = useState('');
  const [partySize, setPartySize] = useState(2);

  const availableTables = [
    { id: 1, name: 'Table 1', capacity: 4, location: 'Window Side' },
    { id: 2, name: 'Table 2', capacity: 6, location: 'Center Area' },
    { id: 3, name: 'Table 3', capacity: 2, location: 'Corner' },
    { id: 4, name: 'Table 4', capacity: 8, location: 'Private Room' },
    { id: 5, name: 'Table 5', capacity: 4, location: 'Near Bar' },
  ];

  const timeSlots = [
    '10:00 AM', '11:00 AM', '12:00 PM', '1:00 PM', '2:00 PM',
    '3:00 PM', '4:00 PM', '5:00 PM', '6:00 PM', '7:00 PM', '8:00 PM'
  ];

  const handleReservation = () => {
    if (selectedDate && selectedTime && selectedTable) {
      alert(`Reservation confirmed for ${selectedDate} at ${selectedTime} for ${partySize} people at ${selectedTable}`);
    } else {
      alert('Please fill in all required fields');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-white mb-2">Table Reservation</h1>
        <p className="text-slate-400">Reserve your table for the perfect board game experience</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Reservation Form */}
        <div className="bg-slate-800 rounded-lg p-6 border border-slate-700">
          <h2 className="text-xl font-semibold text-white mb-4">Make a Reservation</h2>

          <div className="space-y-4">
            {/* Date Selection */}
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-2">Select Date</label>
              <input
                type="date"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                className="w-full bg-slate-700 border border-slate-600 rounded-lg px-3 py-2 text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                min={new Date().toISOString().split('T')[0]}
              />
            </div>

            {/* Time Selection */}
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-2">Select Time</label>
              <select
                value={selectedTime}
                onChange={(e) => setSelectedTime(e.target.value)}
                className="w-full bg-slate-700 border border-slate-600 rounded-lg px-3 py-2 text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="">Choose a time</option>
                {timeSlots.map(time => (
                  <option key={time} value={time}>{time}</option>
                ))}
              </select>
            </div>

            {/* Party Size */}
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-2">Party Size</label>
              <select
                value={partySize}
                onChange={(e) => setPartySize(parseInt(e.target.value))}
                className="w-full bg-slate-700 border border-slate-600 rounded-lg px-3 py-2 text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                {[1,2,3,4,5,6,7,8].map(size => (
                  <option key={size} value={size}>{size} {size === 1 ? 'person' : 'people'}</option>
                ))}
              </select>
            </div>

            {/* Table Selection */}
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-2">Available Tables</label>
              <div className="grid grid-cols-1 gap-2 max-h-40 overflow-y-auto">
                {availableTables
                  .filter(table => table.capacity >= partySize)
                  .map(table => (
                    <button
                      key={table.id}
                      onClick={() => setSelectedTable(table.name)}
                      className={`p-3 rounded-lg border text-left transition-all ${
                        selectedTable === table.name
                          ? 'bg-blue-600 border-blue-500 text-white'
                          : 'bg-slate-700 border-slate-600 text-slate-300 hover:bg-slate-600'
                      }`}
                    >
                      <div className="flex justify-between items-center">
                        <div>
                          <p className="font-medium">{table.name}</p>
                          <p className="text-sm opacity-75">{table.location}</p>
                        </div>
                        <div className="flex items-center space-x-1 text-sm">
                          <Users size={14} />
                          <span>{table.capacity}</span>
                        </div>
                      </div>
                    </button>
                  ))}
              </div>
            </div>

            <button
              onClick={handleReservation}
              className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3 rounded-lg transition-colors"
            >
              Reserve Table
            </button>
          </div>
        </div>

        {/* Reservation Summary */}
        <div className="bg-slate-800 rounded-lg p-6 border border-slate-700">
          <h2 className="text-xl font-semibold text-white mb-4">Reservation Summary</h2>

          <div className="space-y-3">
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
              <span className="text-white font-medium">{partySize} {partySize === 1 ? 'person' : 'people'}</span>
            </div>

            <div className="flex justify-between items-center p-3 bg-slate-700 rounded-lg">
              <div className="flex items-center space-x-2">
                <MapPin size={16} className="text-slate-400" />
                <span className="text-slate-300">Table</span>
              </div>
              <span className="text-white font-medium">{selectedTable || 'Not selected'}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default TableReservation;
