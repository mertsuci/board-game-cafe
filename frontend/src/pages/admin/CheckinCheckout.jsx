import React, { useState } from 'react';
import { CheckCircle, LogOut, AlertTriangle, Gamepad2, Clock, User, DollarSign } from 'lucide-react';
import AdminLayout from '../../components/admin/AdminLayout';

const CheckinCheckout = () => {
  const [activeTab, setActiveTab] = useState('checkin'); // 'checkin' or 'checkout'
  const [selectedReservation, setSelectedReservation] = useState(null);
  const [checkoutDetails, setCheckoutDetails] = useState({
    gameConditions: {},
    incidents: [],
    notes: ''
  });

  // Mock pending check-ins (confirmed reservations)
  const pendingCheckIns = [
    { id: 1, customer: 'John Doe', table: 'T-5', time: '14:00-16:00', games: ['Catan', 'Ticket to Ride'], capacity: 4 },
    { id: 2, customer: 'Bob Wilson', table: 'T-3', time: '16:00-18:00', games: ['Splendor'], capacity: 2 },
    { id: 3, customer: 'Alice Brown', table: 'T-1', time: '18:00-20:00', games: ['Carcassonne', 'Dominion', 'Pandemic', 'Azul'], capacity: 4 },
  ];

  // Mock checked-in sessions (ready for checkout)
  const pendingCheckOuts = [
    { id: 1, customer: 'Jane Smith', table: 'T-8', checkInTime: '15:30', duration: '1.5 hrs', games: ['Puerto Rico', 'Agricola'], tableCharge: 25 },
    { id: 2, customer: 'Mike Johnson', table: 'T-2', checkInTime: '19:00', duration: '1 hr', games: ['7 Wonders'], tableCharge: 15 },
    { id: 3, customer: 'Sarah Lee', table: 'T-4', checkInTime: '15:00', duration: '2 hrs', games: ['Scythe', 'Spirit Island', 'Twilight Struggle', 'Food Chain Magnate', 'Through the Ages'], tableCharge: 40 },
  ];

  // Condition options
  const conditionOptions = ['Good', 'Minor Wear', 'Damaged', 'Missing Pieces'];

  const handleCheckIn = (reservation) => {
    console.log('Checking in:', reservation);
    // Here you would call an API to process the check-in
    setSelectedReservation(null);
    alert(`${reservation.customer} checked in to ${reservation.table}`);
  };

  const handleCheckOut = (session) => {
    if (!selectedReservation) {
      setSelectedReservation(session);
      setCheckoutDetails({
        gameConditions: session.games.reduce((acc, game) => ({ ...acc, [game]: 'Good' }), {}),
        incidents: [],
        notes: ''
      });
      return;
    }

    console.log('Processing checkout:', selectedReservation, checkoutDetails);
    alert(`${selectedReservation.customer} checked out from ${selectedReservation.table}`);
    setSelectedReservation(null);
    setCheckoutDetails({ gameConditions: {}, incidents: [], notes: '' });
  };

  const handleGameConditionChange = (game, condition) => {
    setCheckoutDetails({
      ...checkoutDetails,
      gameConditions: {
        ...checkoutDetails.gameConditions,
        [game]: condition
      }
    });

    // Track incidents
    if (condition !== 'Good' && !checkoutDetails.incidents.includes(game)) {
      setCheckoutDetails({
        ...checkoutDetails,
        gameConditions: {
          ...checkoutDetails.gameConditions,
          [game]: condition
        },
        incidents: [...checkoutDetails.incidents, game]
      });
    }
  };

  return (
    <AdminLayout>
      <div className="space-y-8">
        {/* Header */}
        <div>
          <h1 className="text-4xl font-bold text-white mb-2">Check-In / Check-Out</h1>
          <p className="text-slate-400">Manage customer sessions and process check-ins/check-outs</p>
        </div>

        {/* Tabs */}
        <div className="flex gap-4 border-b border-slate-800">
          <button
            onClick={() => { setActiveTab('checkin'); setSelectedReservation(null); }}
            className={`px-6 py-3 font-medium transition-colors ${
              activeTab === 'checkin'
                ? 'text-blue-400 border-b-2 border-blue-400'
                : 'text-slate-400 hover:text-slate-300'
            }`}
          >
            <CheckCircle size={18} className="inline mr-2" />
            Check-In Customers
          </button>
          <button
            onClick={() => { setActiveTab('checkout'); setSelectedReservation(null); }}
            className={`px-6 py-3 font-medium transition-colors ${
              activeTab === 'checkout'
                ? 'text-blue-400 border-b-2 border-blue-400'
                : 'text-slate-400 hover:text-slate-300'
            }`}
          >
            <LogOut size={18} className="inline mr-2" />
            Process Check-Outs
          </button>
        </div>

        {/* Check-In Section */}
        {activeTab === 'checkin' && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {pendingCheckIns.map((reservation) => (
                <div key={reservation.id} className="bg-slate-900 border border-slate-800 rounded-lg p-6 hover:border-slate-700 transition-colors">
                  <div className="flex items-start justify-between mb-4">
                    <div>
                      <h3 className="text-xl font-bold text-white">{reservation.customer}</h3>
                      <p className="text-sm text-slate-400">{reservation.table}</p>
                    </div>
                    <span className="px-3 py-1 bg-blue-600 text-white text-xs font-medium rounded-full">Ready</span>
                  </div>

                  <div className="space-y-3 mb-4">
                    <p className="text-sm text-slate-400">
                      <Clock size={16} className="inline mr-2" />
                      {reservation.time}
                    </p>
                    <p className="text-sm text-slate-400">
                      <User size={16} className="inline mr-2" />
                      {reservation.capacity} persons
                    </p>
                    <div>
                      <p className="text-sm text-slate-400 mb-2">
                        <Gamepad2 size={16} className="inline mr-2" />
                        Games:
                      </p>
                      <div className="pl-6 space-y-1">
                        {reservation.games.map((game, idx) => (
                          <p key={idx} className="text-sm text-slate-300">{game}</p>
                        ))}
                      </div>
                    </div>
                  </div>

                  <button
                    onClick={() => handleCheckIn(reservation)}
                    className="w-full bg-green-600 hover:bg-green-700 text-white font-medium py-2 rounded-lg transition-colors"
                  >
                    Check In
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Check-Out Section */}
        {activeTab === 'checkout' && (
          <div className="space-y-6">
            {!selectedReservation ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {pendingCheckOuts.map((session) => (
                  <div key={session.id} className="bg-slate-900 border border-slate-800 rounded-lg p-6 hover:border-slate-700 transition-colors">
                    <div className="flex items-start justify-between mb-4">
                      <div>
                        <h3 className="text-xl font-bold text-white">{session.customer}</h3>
                        <p className="text-sm text-slate-400">{session.table}</p>
                      </div>
                      <span className="px-3 py-1 bg-yellow-600 text-white text-xs font-medium rounded-full">Checked-In</span>
                    </div>

                    <div className="space-y-3 mb-4">
                      <p className="text-sm text-slate-400">
                        <Clock size={16} className="inline mr-2" />
                        {session.checkInTime} ({session.duration})
                      </p>
                      <p className="text-sm text-slate-400">
                        <DollarSign size={16} className="inline mr-2" />
                        Table: ${session.tableCharge}
                      </p>
                      <div>
                        <p className="text-sm text-slate-400 mb-2">
                          <Gamepad2 size={16} className="inline mr-2" />
                          Games:
                        </p>
                        <div className="pl-6 space-y-1">
                          {session.games.map((game, idx) => (
                            <p key={idx} className="text-sm text-slate-300">{game}</p>
                          ))}
                        </div>
                      </div>
                    </div>

                    <button
                      onClick={() => handleCheckOut(session)}
                      className="w-full bg-orange-600 hover:bg-orange-700 text-white font-medium py-2 rounded-lg transition-colors"
                    >
                      Process Check-Out
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              // Check-Out Form
              <div className="bg-slate-900 border border-slate-800 rounded-lg p-8 max-w-2xl">
                <div className="flex items-center justify-between mb-6">
                  <h2 className="text-2xl font-bold text-white">Process Check-Out</h2>
                  <button
                    onClick={() => setSelectedReservation(null)}
                    className="text-slate-400 hover:text-white"
                  >
                    ✕
                  </button>
                </div>

                <div className="bg-slate-800 p-4 rounded-lg mb-6">
                  <p className="text-white font-semibold">{selectedReservation.customer}</p>
                  <p className="text-slate-400">{selectedReservation.table} • Checked-in: {selectedReservation.checkInTime}</p>
                </div>

                {/* Game Conditions */}
                <h3 className="text-lg font-semibold text-white mb-4">Game Condition Report</h3>
                <div className="space-y-4 mb-6">
                  {selectedReservation.games.map((game) => (
                    <div key={game} className="flex items-center justify-between p-4 bg-slate-800 rounded-lg">
                      <div>
                        <p className="text-white font-medium">{game}</p>
                        <p className="text-xs text-slate-400">Select condition</p>
                      </div>
                      <select
                        value={checkoutDetails.gameConditions[game] || 'Good'}
                        onChange={(e) => handleGameConditionChange(game, e.target.value)}
                        className={`px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                          checkoutDetails.gameConditions[game] !== 'Good'
                            ? 'bg-red-900 text-red-200 border border-red-700'
                            : 'bg-green-900 text-green-200 border border-green-700'
                        }`}
                      >
                        {conditionOptions.map(option => (
                          <option key={option} value={option} className="bg-slate-900">
                            {option}
                          </option>
                        ))}
                      </select>
                    </div>
                  ))}
                </div>

                {/* Incidents */}
                {checkoutDetails.incidents.length > 0 && (
                  <div className="mb-6 p-4 bg-red-900 bg-opacity-20 border border-red-700 rounded-lg">
                    <p className="text-red-400 font-semibold flex items-center mb-3">
                      <AlertTriangle size={18} className="mr-2" />
                      Incidents Reported ({checkoutDetails.incidents.length})
                    </p>
                    <div className="space-y-2">
                      {checkoutDetails.incidents.map((game) => (
                        <div key={game} className="text-sm text-red-300">
                          {game}: {checkoutDetails.gameConditions[game]}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Notes */}
                <div className="mb-6">
                  <label className="block text-sm font-medium text-slate-300 mb-2">Additional Notes</label>
                  <textarea
                    value={checkoutDetails.notes}
                    onChange={(e) => setCheckoutDetails({ ...checkoutDetails, notes: e.target.value })}
                    placeholder="Add any additional notes about the session..."
                    className="w-full px-4 py-3 bg-slate-800 text-white placeholder-slate-500 border border-slate-700 rounded-lg focus:outline-none focus:border-blue-500 resize-none"
                    rows="4"
                  />
                </div>

                {/* Bill Summary */}
                <div className="bg-slate-800 p-4 rounded-lg mb-6">
                  <h4 className="text-white font-semibold mb-3">Bill Summary</h4>
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-slate-400">Table Fee:</span>
                      <span className="text-white">${selectedReservation.tableCharge}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Food/Drink Orders:</span>
                      <span className="text-white">$0.00</span>
                    </div>
                    {checkoutDetails.incidents.length > 0 && (
                      <div className="flex justify-between text-red-400">
                        <span>Damage Fees:</span>
                        <span>${checkoutDetails.incidents.length * 10}</span>
                      </div>
                    )}
                    <div className="border-t border-slate-700 pt-2 flex justify-between font-semibold">
                      <span className="text-white">Total:</span>
                      <span className="text-green-400">${selectedReservation.tableCharge + (checkoutDetails.incidents.length * 10)}</span>
                    </div>
                  </div>
                </div>

                {/* Actions */}
                <div className="flex gap-3">
                  <button
                    onClick={() => handleCheckOut(selectedReservation)}
                    className="flex-1 bg-green-600 hover:bg-green-700 text-white font-medium py-3 rounded-lg transition-colors"
                  >
                    Complete Check-Out
                  </button>
                  <button
                    onClick={() => setSelectedReservation(null)}
                    className="flex-1 bg-slate-700 hover:bg-slate-600 text-white font-medium py-3 rounded-lg transition-colors"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </AdminLayout>
  );
};

export default CheckinCheckout;
