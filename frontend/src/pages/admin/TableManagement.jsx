import React, { useState, useMemo } from 'react';
import { Search, Filter, Calendar, Users, Clock, CheckCircle, XCircle, AlertCircle } from 'lucide-react';
import AdminLayout from '../../components/admin/AdminLayout';

const TableManagement = () => {
  const [selectedBranch, setSelectedBranch] = useState('all');
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
  const [selectedTimeSlot, setSelectedTimeSlot] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedReservation, setSelectedReservation] = useState(null);

  // Mock data
  const branches = ['all', 'Downtown', 'Airport', 'Mall', 'University'];
  const timeSlots = ['all', '09:00-11:00', '11:00-13:00', '13:00-15:00', '15:00-17:00', '17:00-19:00', '19:00-21:00'];

  const reservations = [
    { id: 1, customer: 'John Doe', branch: 'Downtown', table: 'T-5', capacity: 4, time: '14:00-16:00', date: selectedDate, status: 'confirmed', gamesRequested: 3 },
    { id: 2, customer: 'Jane Smith', branch: 'Downtown', table: 'T-8', capacity: 6, time: '15:30-17:30', date: selectedDate, status: 'checked-in', gamesRequested: 2 },
    { id: 3, customer: 'Bob Wilson', branch: 'Mall', table: 'T-3', capacity: 2, time: '16:00-18:00', date: selectedDate, status: 'pending', gamesRequested: 1 },
    { id: 4, customer: 'Alice Brown', branch: 'Airport', table: 'T-1', capacity: 4, time: '18:00-20:00', date: selectedDate, status: 'confirmed', gamesRequested: 4 },
    { id: 5, customer: 'Mike Johnson', branch: 'Downtown', table: 'T-2', capacity: 2, time: '19:00-21:00', date: selectedDate, status: 'confirmed', gamesRequested: 2 },
    { id: 6, customer: 'Sarah Lee', branch: 'University', table: 'T-4', capacity: 6, time: '15:00-17:00', date: selectedDate, status: 'pending', gamesRequested: 5 },
  ];

  const filteredReservations = useMemo(() => {
    return reservations.filter(res => {
      const matchesBranch = selectedBranch === 'all' || res.branch === selectedBranch;
      const matchesTimeSlot = selectedTimeSlot === 'all' || res.time === selectedTimeSlot;
      const matchesSearch = res.customer.toLowerCase().includes(searchQuery.toLowerCase()) ||
                           res.table.toLowerCase().includes(searchQuery.toLowerCase());
      return matchesBranch && matchesTimeSlot && matchesSearch;
    });
  }, [selectedBranch, selectedTimeSlot, searchQuery]);

  const getStatusColor = (status) => {
    switch (status) {
      case 'checked-in':
        return 'bg-green-100 text-green-800';
      case 'confirmed':
        return 'bg-blue-100 text-blue-800';
      case 'pending':
        return 'bg-yellow-100 text-yellow-800';
      case 'completed':
        return 'bg-gray-100 text-gray-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case 'checked-in':
        return <CheckCircle size={16} />;
      case 'confirmed':
        return <Calendar size={16} />;
      case 'pending':
        return <AlertCircle size={16} />;
      case 'completed':
        return <XCircle size={16} />;
      default:
        return null;
    }
  };

  return (
    <AdminLayout>
      <div className="space-y-8">
        {/* Header */}
        <div>
          <h1 className="text-4xl font-bold text-white mb-2">Table Reservations</h1>
          <p className="text-slate-400">Manage customer table reservations and check-in/check-out</p>
        </div>

        {/* Filters Section */}
        <div className="bg-slate-900 border border-slate-800 rounded-lg p-6 space-y-4">
          <h2 className="text-lg font-semibold text-white flex items-center">
            <Filter size={20} className="mr-2" />
            Filters
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Search */}
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-2">Search</label>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-500" size={18} />
                <input
                  type="text"
                  placeholder="Customer or table..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 bg-slate-800 text-white placeholder-slate-500 border border-slate-700 rounded-lg focus:outline-none focus:border-blue-500 transition-colors"
                />
              </div>
            </div>

            {/* Branch */}
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-2">Branch</label>
              <select
                value={selectedBranch}
                onChange={(e) => setSelectedBranch(e.target.value)}
                className="w-full px-4 py-2 bg-slate-800 text-white border border-slate-700 rounded-lg focus:outline-none focus:border-blue-500 transition-colors"
              >
                {branches.map(branch => (
                  <option key={branch} value={branch} className="bg-slate-900">
                    {branch === 'all' ? 'All Branches' : branch}
                  </option>
                ))}
              </select>
            </div>

            {/* Date */}
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-2">Date</label>
              <input
                type="date"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                className="w-full px-4 py-2 bg-slate-800 text-white border border-slate-700 rounded-lg focus:outline-none focus:border-blue-500 transition-colors"
              />
            </div>

            {/* Time Slot */}
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-2">Time Slot</label>
              <select
                value={selectedTimeSlot}
                onChange={(e) => setSelectedTimeSlot(e.target.value)}
                className="w-full px-4 py-2 bg-slate-800 text-white border border-slate-700 rounded-lg focus:outline-none focus:border-blue-500 transition-colors"
              >
                {timeSlots.map(slot => (
                  <option key={slot} value={slot} className="bg-slate-900">
                    {slot === 'all' ? 'All Time Slots' : slot}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Reservations Table */}
        <div className="bg-slate-900 border border-slate-800 rounded-lg overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-slate-800 bg-slate-800">
                  <th className="px-6 py-4 text-left text-sm font-semibold text-slate-200">Customer</th>
                  <th className="px-6 py-4 text-left text-sm font-semibold text-slate-200">Branch</th>
                  <th className="px-6 py-4 text-left text-sm font-semibold text-slate-200">Table</th>
                  <th className="px-6 py-4 text-left text-sm font-semibold text-slate-200">Capacity</th>
                  <th className="px-6 py-4 text-left text-sm font-semibold text-slate-200">Time</th>
                  <th className="px-6 py-4 text-left text-sm font-semibold text-slate-200">Games</th>
                  <th className="px-6 py-4 text-left text-sm font-semibold text-slate-200">Status</th>
                  <th className="px-6 py-4 text-left text-sm font-semibold text-slate-200">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800">
                {filteredReservations.map((reservation) => (
                  <tr key={reservation.id} className="hover:bg-slate-800 transition-colors">
                    <td className="px-6 py-4 text-white">{reservation.customer}</td>
                    <td className="px-6 py-4 text-slate-400">{reservation.branch}</td>
                    <td className="px-6 py-4 text-white font-medium">{reservation.table}</td>
                    <td className="px-6 py-4 text-slate-400 flex items-center">
                      <Users size={16} className="mr-1" /> {reservation.capacity}
                    </td>
                    <td className="px-6 py-4 text-slate-400 flex items-center">
                      <Clock size={16} className="mr-1" /> {reservation.time}
                    </td>
                    <td className="px-6 py-4 text-slate-400">{reservation.gamesRequested} game(s)</td>
                    <td className="px-6 py-4">
                      <div className={`inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-medium ${getStatusColor(reservation.status)}`}>
                        {getStatusIcon(reservation.status)}
                        {reservation.status}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <button
                        onClick={() => setSelectedReservation(reservation)}
                        className="px-3 py-1 bg-blue-600 hover:bg-blue-700 text-white text-sm rounded-lg transition-colors"
                      >
                        View Details
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Modal - Reservation Details */}
        {selectedReservation && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
            <div className="bg-slate-900 border border-slate-800 rounded-lg p-8 max-w-lg w-full">
              <h2 className="text-2xl font-bold text-white mb-4">Reservation Details</h2>
              <div className="space-y-3 mb-6">
                <p><span className="text-slate-400">Customer:</span> <span className="text-white font-medium">{selectedReservation.customer}</span></p>
                <p><span className="text-slate-400">Branch:</span> <span className="text-white font-medium">{selectedReservation.branch}</span></p>
                <p><span className="text-slate-400">Table:</span> <span className="text-white font-medium">{selectedReservation.table}</span></p>
                <p><span className="text-slate-400">Capacity:</span> <span className="text-white font-medium">{selectedReservation.capacity} persons</span></p>
                <p><span className="text-slate-400">Date:</span> <span className="text-white font-medium">{selectedReservation.date}</span></p>
                <p><span className="text-slate-400">Time:</span> <span className="text-white font-medium">{selectedReservation.time}</span></p>
                <p><span className="text-slate-400">Games Requested:</span> <span className="text-white font-medium">{selectedReservation.gamesRequested}</span></p>
                <p><span className="text-slate-400">Status:</span> <span className={`inline-block px-2 py-1 rounded text-xs font-medium ${getStatusColor(selectedReservation.status)}`}>{selectedReservation.status}</span></p>
              </div>

              <div className="flex gap-3">
                {selectedReservation.status === 'confirmed' && (
                  <button className="flex-1 bg-green-600 hover:bg-green-700 text-white font-medium py-2 rounded-lg transition-colors">
                    Check-In
                  </button>
                )}
                {selectedReservation.status === 'checked-in' && (
                  <button className="flex-1 bg-yellow-600 hover:bg-yellow-700 text-white font-medium py-2 rounded-lg transition-colors">
                    Check-Out
                  </button>
                )}
                <button
                  onClick={() => setSelectedReservation(null)}
                  className="flex-1 bg-slate-700 hover:bg-slate-600 text-white font-medium py-2 rounded-lg transition-colors"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </AdminLayout>
  );
};

export default TableManagement;
