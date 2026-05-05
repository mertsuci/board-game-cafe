import React, { useEffect, useMemo, useState } from 'react';
import { Search, User, DollarSign, AlertCircle } from 'lucide-react';

import AdminLayout from '../../components/admin/AdminLayout';
import { apiRequest } from '../../lib/api';
import { pushToast } from '../../lib/toast';

const CustomerManagement = () => {
  const [customers, setCustomers] = useState([]);
  const [tierDistribution, setTierDistribution] = useState([]);
  const [topCustomers, setTopCustomers] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedStatus, setSelectedStatus] = useState('all');
  const [selectedCustomer, setSelectedCustomer] = useState(null);

  const loadCustomers = async () => {
    try {
      const data = await apiRequest('/admin/customers/');
      setCustomers(data.customers || []);
      setTierDistribution(data.tier_distribution || []);
      setTopCustomers(data.top_customers || []);
    } catch (error) {
      pushToast(error.message, 'error');
    }
  };

  useEffect(() => {
    loadCustomers();
  }, []);

  const clearBalance = async (customer) => {
    try {
      await apiRequest('/admin/customers/clear-balance/', {
        method: 'PATCH',
        body: JSON.stringify({ user_id: customer.user_id }),
      });
      pushToast(`${customer.full_name}'s balance was cleared.`, 'success');
      await loadCustomers();
      setSelectedCustomer(null);
    } catch (error) {
      pushToast(error.message, 'error');
    }
  };

  const filteredCustomers = useMemo(() => {
    return customers.filter((customer) => {
      const searchable = `${customer.full_name} ${customer.email} ${customer.phone || ''}`.toLowerCase();
      const matchesSearch = searchable.includes(searchQuery.toLowerCase());
      const matchesStatus = selectedStatus === 'all' || customer.status === selectedStatus;
      return matchesSearch && matchesStatus;
    });
  }, [customers, searchQuery, selectedStatus]);

  const getStatusColor = (status) => {
    switch (status) {
      case 'active':
        return 'bg-green-100 text-green-800';
      case 'checked-in':
        return 'bg-blue-100 text-blue-800';
      case 'inactive':
        return 'bg-gray-100 text-gray-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  return (
    <AdminLayout>
      <div className="space-y-8">
        <section className="hero-panel glass-panel rounded-[2rem] p-8">
          <p className="text-xs uppercase tracking-[0.28em] text-amber-300/80">Customer Intelligence</p>
          <h1 className="mt-3 text-4xl font-bold text-white">Understand your regulars without digging through raw tables.</h1>
          <p className="mt-4 max-w-3xl text-slate-300">Browse customer status, loyalty strength, reservation history, and current session context from a single surface.</p>
        </section>

        <div className="glass-panel rounded-3xl p-5 grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" size={18} />
            <input
              type="text"
              placeholder="Name, email, phone..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-3 bg-slate-800 text-white border border-slate-700 rounded-lg"
            />
          </div>
          <select
            value={selectedStatus}
            onChange={(e) => setSelectedStatus(e.target.value)}
            className="w-full px-4 py-3 bg-slate-800 text-white border border-slate-700 rounded-lg"
          >
            <option value="all">All Customers</option>
            <option value="active">Active</option>
            <option value="checked-in">Checked-In</option>
            <option value="inactive">Inactive</option>
          </select>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="glass-panel rounded-3xl p-6">
            <h2 className="text-xl font-semibold text-white mb-4">Tier Distribution</h2>
            <div className="space-y-3">
              {tierDistribution.map((row) => (
                <div key={row.tier_name} className="rounded-2xl bg-slate-800 p-4 flex items-center justify-between">
                  <p className="text-white font-medium">{row.tier_name}</p>
                  <p className="text-slate-300">{row.customer_count} customers</p>
                </div>
              ))}
            </div>
          </div>

          <div className="glass-panel rounded-3xl p-6">
            <h2 className="text-xl font-semibold text-white mb-4">Top 3 Loyalty Customers</h2>
            <div className="space-y-3">
              {topCustomers.map((customer, index) => (
                <div key={customer.user_id} className="rounded-2xl bg-slate-800 p-4 flex items-center justify-between gap-4">
                  <div>
                    <p className="text-white font-medium">{index + 1}. {customer.full_name}</p>
                    <p className="text-sm text-slate-400">{customer.tier_name || 'Bronze'}</p>
                  </div>
                  <p className="text-emerald-400 font-semibold">{customer.loyality_point} pts</p>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="glass-panel rounded-3xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-slate-800 bg-slate-800">
                  <th className="px-6 py-4 text-left text-sm font-semibold text-slate-200">Customer</th>
                  <th className="px-6 py-4 text-left text-sm font-semibold text-slate-200">Contact</th>
                  <th className="px-6 py-4 text-left text-sm font-semibold text-slate-200">Reservations</th>
                  <th className="px-6 py-4 text-left text-sm font-semibold text-slate-200">Total Spent</th>
                  <th className="px-6 py-4 text-left text-sm font-semibold text-slate-200">Loyalty</th>
                  <th className="px-6 py-4 text-left text-sm font-semibold text-slate-200">Status</th>
                  <th className="px-6 py-4 text-left text-sm font-semibold text-slate-200">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800">
                {filteredCustomers.map((customer) => (
                  <tr key={customer.user_id} className="hover:bg-slate-800">
                    <td className="px-6 py-4">
                      <div className="flex items-center">
                        <div className="w-10 h-10 rounded-full bg-blue-600 flex items-center justify-center text-white font-medium mr-3">
                          {customer.full_name?.charAt(0) || '?'}
                        </div>
                        <div>
                          <p className="text-white font-medium">{customer.full_name}</p>
                          <p className="text-xs text-slate-500">User #{customer.user_id}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-sm">
                        <p className="text-slate-300">{customer.email}</p>
                        <p className="text-slate-500">{customer.phone || '---'}</p>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-white">{customer.total_reservations}</td>
                    <td className="px-6 py-4 text-white font-medium">{Number(customer.total_spent || 0).toFixed(2)} TL</td>
                    <td className="px-6 py-4 text-slate-300">
                      {customer.tier_name || 'Bronze'} • {customer.loyality_point} pts
                    </td>
                    <td className="px-6 py-4">
                      <div className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-medium ${getStatusColor(customer.status)} capitalize`}>
                        {customer.status === 'checked-in' ? <AlertCircle size={12} className="mr-1" /> : null}
                        {customer.status}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <button
                        onClick={() => setSelectedCustomer(customer)}
                        className="px-3 py-1 bg-blue-600 hover:bg-blue-700 text-white text-sm rounded-lg transition-colors inline-flex items-center gap-1"
                      >
                        <User size={14} />
                        Details
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {selectedCustomer ? (
          <div className="glass-panel rounded-3xl p-6">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="text-2xl font-bold text-white">{selectedCustomer.full_name}</h2>
                <p className="text-slate-400 mt-1">{selectedCustomer.email}</p>
              </div>
              <button
                onClick={() => setSelectedCustomer(null)}
                className="rounded-lg bg-slate-800 px-3 py-2 text-sm text-white hover:bg-slate-700"
              >
                Close
              </button>
            </div>

            <div className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="metric-card rounded-2xl bg-slate-800 p-4">
                <p className="text-slate-400 text-sm">Reservations</p>
                <p className="text-2xl font-bold text-white">{selectedCustomer.total_reservations}</p>
              </div>
              <div className="metric-card rounded-2xl bg-slate-800 p-4">
                <p className="text-slate-400 text-sm">Total Spent</p>
                <p className="text-2xl font-bold text-green-400">{Number(selectedCustomer.total_spent || 0).toFixed(2)} TL</p>
              </div>
              <div className="metric-card rounded-2xl bg-slate-800 p-4">
                <p className="text-slate-400 text-sm">Tier</p>
                <p className="text-2xl font-bold text-white">{selectedCustomer.tier_name || 'Bronze'}</p>
              </div>
              <div className="metric-card rounded-2xl bg-slate-800 p-4">
                <p className="text-slate-400 text-sm">Last Charged Total</p>
                <p className="text-2xl font-bold text-white">{Number(selectedCustomer.latest_bill_total || 0).toFixed(2)} TL</p>
              </div>
            </div>

            <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="rounded-lg bg-slate-800 p-4">
                <p className="text-slate-400 text-sm">Last Visit</p>
                <p className="text-white font-medium">{selectedCustomer.last_visit || 'N/A'}</p>
              </div>
              <div className="rounded-lg bg-slate-800 p-4">
                <p className="text-slate-400 text-sm">Current Reservation</p>
                <p className="text-white font-medium">
                  {selectedCustomer.current_session_id
                    ? `Session #${selectedCustomer.current_session_id} • Table ${selectedCustomer.current_table_id} • ${selectedCustomer.current_reservation_date} • ${selectedCustomer.status}`
                    : 'No active linked session'}
                </p>
              </div>
            </div>

            <div className="mt-6 rounded-lg bg-slate-800 p-4">
              <p className="text-slate-400 text-sm mb-2">Loyalty Summary</p>
              <p className="text-white inline-flex items-center gap-2">
                <DollarSign size={16} className="text-emerald-400" />
                {selectedCustomer.loyality_point} points
              </p>
              <button
                onClick={() => clearBalance(selectedCustomer)}
                className="mt-4 rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-500"
              >
                Clear Customer Debt
              </button>
            </div>
          </div>
        ) : null}
      </div>
    </AdminLayout>
  );
};

export default CustomerManagement;
