import React, { useEffect, useState } from 'react';
import { Search, Filter, Calendar, Users, Clock } from 'lucide-react';

import AdminLayout from '../../components/admin/AdminLayout';
import { apiRequest } from '../../lib/api';

const TableManagement = () => {
  const [branches, setBranches] = useState([]);
  const [reservations, setReservations] = useState([]);
  const [selectedBranch, setSelectedBranch] = useState('');
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
  const [searchQuery, setSearchQuery] = useState('');
  const [message, setMessage] = useState('');

  useEffect(() => {
    const loadBranches = async () => {
      try {
        const data = await apiRequest('/branches/');
        setBranches(data.branches || []);
      } catch (error) {
        setMessage(error.message);
      }
    };

    loadBranches();
  }, []);

  useEffect(() => {
    const loadReservations = async () => {
      try {
        const params = new URLSearchParams();
        if (selectedBranch) params.set('branch_id', selectedBranch);
        if (selectedDate) params.set('date', selectedDate);
        if (searchQuery) params.set('search', searchQuery);
        const data = await apiRequest(`/admin/reservations/?${params.toString()}`);
        setReservations(data.reservations || []);
      } catch (error) {
        setMessage(error.message);
      }
    };

    loadReservations();
  }, [selectedBranch, selectedDate, searchQuery]);

  return (
    <AdminLayout>
      <div className="space-y-8">
        <div>
          <h1 className="text-4xl font-bold text-white mb-2">Table Reservations</h1>
          <p className="text-slate-400">View live customer reservations from the database.</p>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-lg p-6 space-y-4">
          <h2 className="text-lg font-semibold text-white flex items-center">
            <Filter size={20} className="mr-2" />
            Filters
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-2">Search</label>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" size={18} />
                <input
                  type="text"
                  placeholder="Customer or table..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 bg-slate-800 text-white border border-slate-700 rounded-lg"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-300 mb-2">Branch</label>
              <select
                value={selectedBranch}
                onChange={(e) => setSelectedBranch(e.target.value)}
                className="w-full px-4 py-2 bg-slate-800 text-white border border-slate-700 rounded-lg"
              >
                <option value="">All Branches</option>
                {branches.map((branch) => (
                  <option key={branch.branch_id} value={branch.branch_id}>
                    {branch.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-300 mb-2">Date</label>
              <input
                type="date"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                className="w-full px-4 py-2 bg-slate-800 text-white border border-slate-700 rounded-lg"
              />
            </div>
          </div>
        </div>

        {message ? (
          <div className="rounded-lg border border-slate-700 bg-slate-900 px-4 py-3 text-sm text-slate-200">
            {message}
          </div>
        ) : null}

        <div className="bg-slate-900 border border-slate-800 rounded-lg overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-slate-800 bg-slate-800">
                  <th className="px-6 py-4 text-left text-sm font-semibold text-slate-200">Customer</th>
                  <th className="px-6 py-4 text-left text-sm font-semibold text-slate-200">Branch</th>
                  <th className="px-6 py-4 text-left text-sm font-semibold text-slate-200">Table</th>
                  <th className="px-6 py-4 text-left text-sm font-semibold text-slate-200">Time</th>
                  <th className="px-6 py-4 text-left text-sm font-semibold text-slate-200">People</th>
                  <th className="px-6 py-4 text-left text-sm font-semibold text-slate-200">Session</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800">
                {reservations.map((reservation) => (
                  <tr key={`${reservation.session_id}-${reservation.start_hour}-${reservation.table_id}`} className="hover:bg-slate-800">
                    <td className="px-6 py-4 text-white">{reservation.customer_name}</td>
                    <td className="px-6 py-4 text-slate-400">{reservation.branch_name}</td>
                    <td className="px-6 py-4 text-white font-medium">Table {reservation.table_id}</td>
                    <td className="px-6 py-4 text-slate-400">
                      <div className="flex items-center gap-2">
                        <Clock size={16} />
                        {reservation.start_hour?.slice(0, 5)} - {reservation.end_hour?.slice(0, 5)}
                      </div>
                    </td>
                    <td className="px-6 py-4 text-slate-400">
                      <div className="flex items-center gap-2">
                        <Users size={16} />
                        {reservation.number_of_people}
                      </div>
                    </td>
                    <td className="px-6 py-4 text-slate-400">
                      <div className="flex items-center gap-2">
                        <Calendar size={16} />
                        #{reservation.session_id}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </AdminLayout>
  );
};

export default TableManagement;
