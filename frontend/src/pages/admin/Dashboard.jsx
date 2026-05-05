import React, { useEffect, useMemo, useState } from 'react';
import { Users, Calendar, AlertCircle, Clock } from 'lucide-react';

import AdminLayout from '../../components/admin/AdminLayout';
import { apiRequest } from '../../lib/api';

const Dashboard = () => {
  const [customers, setCustomers] = useState([]);
  const [reservations, setReservations] = useState([]);
  const [incidents, setIncidents] = useState([]);
  const [bills, setBills] = useState([]);
  const [message, setMessage] = useState('');

  useEffect(() => {
    const loadDashboard = async () => {
      try {
        const [customerData, reservationData, incidentData, billData] = await Promise.all([
          apiRequest('/admin/customers/'),
          apiRequest('/admin/reservations/'),
          apiRequest('/checkout/incidents/'),
          apiRequest('/checkout/bills/'),
        ]);

        setCustomers(customerData.customers || []);
        setReservations(reservationData.reservations || []);
        setIncidents(incidentData.incidents || []);
        setBills(billData.bills || []);
      } catch (error) {
        setMessage(error.message);
      }
    };

    loadDashboard();
  }, []);

  const stats = useMemo(
    () => [
      {
        label: 'Active Reservations',
        value: reservations.length,
        icon: Calendar,
        color: 'bg-blue-500',
      },
      {
        label: 'Customers',
        value: customers.length,
        icon: Users,
        color: 'bg-green-500',
      },
      {
        label: 'Billable Sessions',
        value: reservations.filter((item) => item.session_status === 'checked-in').length,
        icon: Clock,
        color: 'bg-yellow-500',
      },
      {
        label: 'Incidents Reported',
        value: incidents.length,
        icon: AlertCircle,
        color: 'bg-red-500',
      },
    ],
    [customers, reservations, incidents, bills],
  );

  const recentReservations = reservations.slice(0, 5);
  const recentIncidents = incidents.slice(0, 5);

  return (
    <AdminLayout>
      <div className="space-y-8">
        <section className="hero-panel glass-panel rounded-[2rem] p-8">
          <p className="text-xs uppercase tracking-[0.28em] text-amber-300/80">Operations Overview</p>
          <h1 className="mt-3 text-4xl font-bold text-white">Run the cafe from one command surface.</h1>
          <p className="mt-4 max-w-3xl text-slate-300">
            Keep reservations moving, catch incidents early, and watch the branch pipeline without hopping between scattered mock pages.
          </p>
        </section>

        {message ? (
          <div className="glass-panel rounded-2xl px-4 py-3 text-sm text-slate-200">
            {message}
          </div>
        ) : null}

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {stats.map((stat) => {
            const Icon = stat.icon;
            return (
              <div key={stat.label} className="metric-card glass-panel rounded-3xl p-6">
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

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="glass-panel rounded-3xl p-6">
            <h2 className="text-xl font-bold text-white mb-4">Recent Reservations</h2>
            <div className="space-y-3">
              {recentReservations.length ? (
                recentReservations.map((reservation) => (
                  <div key={`${reservation.session_id}-${reservation.start_hour}-${reservation.table_id}`} className="flex items-center justify-between p-3 bg-slate-800 rounded-lg">
                    <div className="flex-1">
                      <p className="text-white font-medium">{reservation.customer_name}</p>
                      <p className="text-sm text-slate-400">
                        {reservation.branch_name} • Table {reservation.table_id} • {reservation.start_hour?.slice(0, 5)} - {reservation.end_hour?.slice(0, 5)}
                      </p>
                    </div>
                    <span className="px-3 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800 capitalize">
                      {reservation.session_status || 'booked'}
                    </span>
                  </div>
                ))
              ) : (
                <div className="rounded-lg bg-slate-800 px-4 py-6 text-slate-400">No reservations found.</div>
              )}
            </div>
          </div>

          <div className="glass-panel rounded-3xl p-6">
            <h2 className="text-xl font-bold text-white mb-4">Recent Incidents</h2>
            <div className="space-y-3">
              {recentIncidents.length ? (
                recentIncidents.map((incident) => (
                  <div key={`${incident.session_id}-${incident.game_id}-${incident.copy_id}`} className="p-3 bg-slate-800 rounded-lg border-l-4 border-red-500">
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <p className="text-white font-medium">{incident.game_name}</p>
                        <p className="text-sm text-slate-400">{incident.description}</p>
                        <p className="text-xs text-slate-500 mt-1">
                          {incident.customer_name || 'Unknown'} • {incident.date || 'N/A'}
                        </p>
                      </div>
                      <span className="text-xs font-semibold text-red-400">
                        {Number(incident.fee || 0).toFixed(2)} TL
                      </span>
                    </div>
                  </div>
                ))
              ) : (
                <div className="rounded-lg bg-slate-800 px-4 py-6 text-slate-400">No incidents reported.</div>
              )}
            </div>
          </div>
        </div>
      </div>
    </AdminLayout>
  );
};

export default Dashboard;
