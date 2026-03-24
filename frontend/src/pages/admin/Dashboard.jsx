import React, { useState } from 'react';
import { BarChart3, Users, Calendar, AlertCircle, TrendingUp, Clock } from 'lucide-react';
import AdminLayout from '../../components/admin/AdminLayout';

const Dashboard = () => {
  // Mock data
  const stats = [
    { label: 'Active Reservations', value: '12', icon: Calendar, color: 'bg-blue-500' },
    { label: 'Checked-In Customers', value: '8', icon: Users, color: 'bg-green-500' },
    { label: 'Pending Check-Outs', value: '5', icon: Clock, color: 'bg-yellow-500' },
    { label: 'Incidents Reported', value: '2', icon: AlertCircle, color: 'bg-red-500' },
  ];

  const recentReservations = [
    { id: 1, customer: 'John Doe', table: 'T-5', time: '14:00 - 16:00', status: 'checked-in', date: '2026-03-24' },
    { id: 2, customer: 'Jane Smith', table: 'T-8', time: '15:30 - 17:30', status: 'confirmed', date: '2026-03-24' },
    { id: 3, customer: 'Bob Wilson', table: 'T-3', time: '16:00 - 18:00', status: 'pending', date: '2026-03-24' },
    { id: 4, customer: 'Alice Brown', table: 'T-1', time: '18:00 - 20:00', status: 'confirmed', date: '2026-03-24' },
  ];

  const recentIncidents = [
    { id: 1, game: 'Catan', table: 'T-5', issue: 'Missing 2 resource cards', severity: 'high', date: '2026-03-24 14:45' },
    { id: 2, game: 'Ticket to Ride', table: 'T-2', issue: 'Minor wear on cards', severity: 'low', date: '2026-03-24 13:20' },
  ];

  const getStatusColor = (status) => {
    switch (status) {
      case 'checked-in':
        return 'bg-green-100 text-green-800';
      case 'confirmed':
        return 'bg-blue-100 text-blue-800';
      case 'pending':
        return 'bg-yellow-100 text-yellow-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const getSeverityColor = (severity) => {
    switch (severity) {
      case 'high':
        return 'text-red-600';
      case 'medium':
        return 'text-yellow-600';
      case 'low':
        return 'text-green-600';
      default:
        return 'text-gray-600';
    }
  };

  return (
    <AdminLayout>
      <div className="space-y-8">
        {/* Header */}
        <div>
          <h1 className="text-4xl font-bold text-white mb-2">Admin Dashboard</h1>
          <p className="text-slate-400">Overview of your board game café operations</p>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {stats.map((stat, index) => {
            const Icon = stat.icon;
            return (
              <div key={index} className="bg-slate-900 border border-slate-800 rounded-lg p-6 hover:border-slate-700 transition-colors">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-slate-400 text-sm font-medium">{stat.label}</h3>
                  <div className={`${stat.color} p-3 rounded-lg`}>
                    <Icon size={20} className="text-white" />
                  </div>
                </div>
                <p className="text-3xl font-bold text-white">{stat.value}</p>
              </div>
            );
          })}
        </div>

        {/* Recent Reservations */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-slate-900 border border-slate-800 rounded-lg p-6">
            <h2 className="text-xl font-bold text-white mb-4 flex items-center">
              <Calendar size={20} className="mr-2" />
              Recent Reservations
            </h2>
            <div className="space-y-3">
              {recentReservations.map((reservation) => (
                <div key={reservation.id} className="flex items-center justify-between p-3 bg-slate-800 rounded-lg">
                  <div className="flex-1">
                    <p className="text-white font-medium">{reservation.customer}</p>
                    <p className="text-sm text-slate-400">{reservation.table} • {reservation.time}</p>
                  </div>
                  <span className={`px-3 py-1 rounded-full text-xs font-medium ${getStatusColor(reservation.status)} capitalize`}>
                    {reservation.status}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Recent Incidents */}
          <div className="bg-slate-900 border border-slate-800 rounded-lg p-6">
            <h2 className="text-xl font-bold text-white mb-4 flex items-center">
              <AlertCircle size={20} className="mr-2" />
              Recent Incidents
            </h2>
            <div className="space-y-3">
              {recentIncidents.map((incident) => (
                <div key={incident.id} className="p-3 bg-slate-800 rounded-lg border-l-4 border-red-500">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <p className="text-white font-medium">{incident.game}</p>
                      <p className="text-sm text-slate-400">{incident.issue}</p>
                      <p className="text-xs text-slate-500 mt-1">{incident.table} • {incident.date}</p>
                    </div>
                    <span className={`text-xs font-semibold capitalize ${getSeverityColor(incident.severity)}`}>
                      {incident.severity}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </AdminLayout>
  );
};

export default Dashboard;
