import React, { useState } from 'react';
import { Calendar, Clock, MapPin, Users, Edit, X, CheckCircle, AlertCircle } from 'lucide-react';

const MyReservations = () => {
  const [activeTab, setActiveTab] = useState('upcoming');

  const reservations = [
    {
      id: 1,
      type: 'table',
      title: 'Table Reservation - Catan Night',
      date: '2026-03-25',
      time: '7:00 PM',
      duration: '2 hours',
      table: 'Table 4',
      players: 4,
      status: 'confirmed',
      notes: 'Birthday celebration'
    },
    {
      id: 2,
      type: 'table',
      title: 'Table Reservation - Game Night',
      date: '2026-03-28',
      time: '6:30 PM',
      duration: '3 hours',
      table: 'Table 2',
      players: 6,
      status: 'confirmed',
      notes: 'Weekly game night'
    },
    {
      id: 3,
      type: 'tournament',
      title: 'Chess Tournament Registration',
      date: '2026-04-02',
      time: '2:00 PM',
      duration: '4 hours',
      table: 'Tournament Area',
      players: 1,
      status: 'registered',
      notes: 'Round-robin format'
    },
    {
      id: 4,
      type: 'table',
      title: 'Table Reservation - Strategy Games',
      date: '2026-03-20',
      time: '5:00 PM',
      duration: '2.5 hours',
      table: 'Table 1',
      players: 3,
      status: 'completed',
      notes: 'Great session!'
    }
  ];

  const upcomingReservations = reservations.filter(r => r.status !== 'completed');
  const pastReservations = reservations.filter(r => r.status === 'completed');

  const getStatusColor = (status) => {
    switch (status) {
      case 'confirmed':
        return 'text-green-400 bg-green-500/20';
      case 'registered':
        return 'text-blue-400 bg-blue-500/20';
      case 'pending':
        return 'text-yellow-400 bg-yellow-500/20';
      case 'cancelled':
        return 'text-red-400 bg-red-500/20';
      default:
        return 'text-slate-400 bg-slate-500/20';
    }
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case 'confirmed':
        return <CheckCircle size={16} />;
      case 'registered':
        return <CheckCircle size={16} />;
      case 'pending':
        return <AlertCircle size={16} />;
      case 'cancelled':
        return <X size={16} />;
      default:
        return <AlertCircle size={16} />;
    }
  };

  const ReservationCard = ({ reservation }) => (
    <div className="bg-slate-800 rounded-lg p-6 border border-slate-700 hover:border-slate-600 transition-all">
      <div className="flex justify-between items-start mb-4">
        <div>
          <h3 className="text-lg font-semibold text-white mb-1">{reservation.title}</h3>
          <div className={`inline-flex items-center space-x-1 px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(reservation.status)}`}>
            {getStatusIcon(reservation.status)}
            <span className="capitalize">{reservation.status}</span>
          </div>
        </div>
        <div className="flex space-x-2">
          {reservation.status !== 'completed' && (
            <>
              <button className="p-2 text-slate-400 hover:text-blue-400 transition-colors">
                <Edit size={16} />
              </button>
              <button className="p-2 text-slate-400 hover:text-red-400 transition-colors">
                <X size={16} />
              </button>
            </>
          )}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4 mb-4">
        <div className="flex items-center space-x-2">
          <Calendar size={16} className="text-slate-400" />
          <span className="text-slate-300 text-sm">{reservation.date}</span>
        </div>
        <div className="flex items-center space-x-2">
          <Clock size={16} className="text-slate-400" />
          <span className="text-slate-300 text-sm">{reservation.time} ({reservation.duration})</span>
        </div>
        <div className="flex items-center space-x-2">
          <MapPin size={16} className="text-slate-400" />
          <span className="text-slate-300 text-sm">{reservation.table}</span>
        </div>
        <div className="flex items-center space-x-2">
          <Users size={16} className="text-slate-400" />
          <span className="text-slate-300 text-sm">{reservation.players} {reservation.players === 1 ? 'player' : 'players'}</span>
        </div>
      </div>

      {reservation.notes && (
        <div className="pt-4 border-t border-slate-700">
          <p className="text-slate-400 text-sm">
            <span className="font-medium">Notes:</span> {reservation.notes}
          </p>
        </div>
      )}
    </div>
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-white mb-2">My Reservations</h1>
        <p className="text-slate-400">Manage your table reservations and tournament registrations</p>
      </div>

      {/* Tabs */}
      <div className="flex space-x-1 bg-slate-800 p-1 rounded-lg">
        <button
          onClick={() => setActiveTab('upcoming')}
          className={`flex-1 py-2 px-4 rounded-md text-sm font-medium transition-all ${
            activeTab === 'upcoming'
              ? 'bg-blue-600 text-white'
              : 'text-slate-300 hover:text-white hover:bg-slate-700'
          }`}
        >
          Upcoming ({upcomingReservations.length})
        </button>
        <button
          onClick={() => setActiveTab('past')}
          className={`flex-1 py-2 px-4 rounded-md text-sm font-medium transition-all ${
            activeTab === 'past'
              ? 'bg-blue-600 text-white'
              : 'text-slate-300 hover:text-white hover:bg-slate-700'
          }`}
        >
          Past ({pastReservations.length})
        </button>
      </div>

      {/* Reservations List */}
      <div className="space-y-4">
        {activeTab === 'upcoming' ? (
          upcomingReservations.length > 0 ? (
            upcomingReservations.map(reservation => (
              <ReservationCard key={reservation.id} reservation={reservation} />
            ))
          ) : (
            <div className="text-center py-12">
              <Calendar className="mx-auto h-12 w-12 text-slate-600 mb-4" />
              <h3 className="text-lg font-medium text-slate-300 mb-2">No upcoming reservations</h3>
              <p className="text-slate-500">Your upcoming reservations will appear here</p>
            </div>
          )
        ) : (
          pastReservations.length > 0 ? (
            pastReservations.map(reservation => (
              <ReservationCard key={reservation.id} reservation={reservation} />
            ))
          ) : (
            <div className="text-center py-12">
              <Clock className="mx-auto h-12 w-12 text-slate-600 mb-4" />
              <h3 className="text-lg font-medium text-slate-300 mb-2">No past reservations</h3>
              <p className="text-slate-500">Your completed reservations will appear here</p>
            </div>
          )
        )}
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <button className="bg-slate-800 hover:bg-slate-700 text-white p-4 rounded-lg border border-slate-700 transition-all text-left">
          <div className="flex items-center space-x-3">
            <Calendar className="h-8 w-8 text-blue-400" />
            <div>
              <h3 className="font-semibold">New Table Reservation</h3>
              <p className="text-sm text-slate-400">Reserve a table for your next game session</p>
            </div>
          </div>
        </button>

        <button className="bg-slate-800 hover:bg-slate-700 text-white p-4 rounded-lg border border-slate-700 transition-all text-left">
          <div className="flex items-center space-x-3">
            <Users className="h-8 w-8 text-green-400" />
            <div>
              <h3 className="font-semibold">Join Tournament</h3>
              <p className="text-sm text-slate-400">Register for upcoming tournaments</p>
            </div>
          </div>
        </button>
      </div>
    </div>
  );
};

export default MyReservations;
