import React, { useEffect, useMemo, useState } from 'react';
import { Search, Filter, Calendar } from 'lucide-react';

import AdminLayout from '../../components/admin/AdminLayout';
import { apiRequest } from '../../lib/api';
import { pushToast } from '../../lib/toast';

const Billing = () => {
  const [bills, setBills] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedPaymentStatus, setSelectedPaymentStatus] = useState('all');
  const [message, setMessage] = useState('');

  const loadBills = async (showErrorToast = false) => {
    try {
      const data = await apiRequest('/checkout/bills/');
      setBills(data.bills || []);
      setMessage('');
    } catch (error) {
      setMessage(error.message);
      if (!showErrorToast) return;
      pushToast(error.message, 'error');
    }
  };

  useEffect(() => {
    loadBills();
    const intervalId = window.setInterval(() => loadBills(), 10000);
    return () => window.clearInterval(intervalId);
  }, []);

  const filteredBills = useMemo(() => {
    return bills.filter((bill) => {
      const matchesSearch =
        (bill.customer_name || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
        String(bill.session_id).includes(searchQuery);
      const matchesStatus =
        selectedPaymentStatus === 'all' ||
        (selectedPaymentStatus === 'pending' ? Number(bill.total_bill) > 0 : Number(bill.total_bill) >= 0);
      return matchesSearch && matchesStatus;
    });
  }, [bills, searchQuery, selectedPaymentStatus]);

  const totals = useMemo(
    () => ({
      revenue: filteredBills.reduce((sum, bill) => sum + Number(bill.total_bill || 0), 0),
      tableFees: filteredBills.reduce((sum, bill) => sum + Number(bill.table_fee || 0), 0),
      foodFees: filteredBills.reduce((sum, bill) => sum + Number(bill.food_beverage_fee || 0), 0),
      damageFees: filteredBills.reduce((sum, bill) => sum + Number(bill.damage_fee || 0), 0),
    }),
    [filteredBills],
  );

  return (
    <AdminLayout>
      <div className="space-y-8">
        <section className="hero-panel glass-panel rounded-[2rem] p-8">
          <p className="text-xs uppercase tracking-[0.28em] text-amber-300/80">Revenue Desk</p>
          <h1 className="mt-3 text-4xl font-bold text-white">Review session charges in a calmer, cleaner finance view.</h1>
          <p className="mt-4 max-w-3xl text-slate-300">Track total revenue, fee composition, and per-session cost data without leaving the admin flow.</p>
        </section>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          <div className="metric-card glass-panel rounded-3xl p-6">
            <p className="text-slate-400 text-sm mb-2">Total Revenue</p>
            <p className="text-3xl font-bold text-green-400">{totals.revenue.toFixed(2)} TL</p>
          </div>
          <div className="metric-card glass-panel rounded-3xl p-6">
            <p className="text-slate-400 text-sm mb-2">Table Fees</p>
            <p className="text-3xl font-bold text-white">{totals.tableFees.toFixed(2)} TL</p>
          </div>
          <div className="metric-card glass-panel rounded-3xl p-6">
            <p className="text-slate-400 text-sm mb-2">Food & Drink</p>
            <p className="text-3xl font-bold text-yellow-400">{totals.foodFees.toFixed(2)} TL</p>
          </div>
          <div className="metric-card glass-panel rounded-3xl p-6">
            <p className="text-slate-400 text-sm mb-2">Damage Fees</p>
            <p className="text-3xl font-bold text-red-400">{totals.damageFees.toFixed(2)} TL</p>
          </div>
        </div>

        <div className="glass-panel rounded-3xl p-6 space-y-4">
          <h2 className="text-lg font-semibold text-white flex items-center">
            <Filter size={20} className="mr-2" />
            Filters
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" size={18} />
              <input
                type="text"
                placeholder="Session ID or customer..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-4 py-2 bg-slate-800 text-white border border-slate-700 rounded-lg"
              />
            </div>

            <select
              value={selectedPaymentStatus}
              onChange={(e) => setSelectedPaymentStatus(e.target.value)}
              className="w-full px-4 py-2 bg-slate-800 text-white border border-slate-700 rounded-lg"
            >
              <option value="all">All Bills</option>
              <option value="pending">Non-zero Bills</option>
              <option value="paid">All Recorded Bills</option>
            </select>
          </div>
        </div>

        {message ? (
          <div className="glass-panel rounded-2xl px-4 py-3 text-sm text-slate-200">
            {message}
          </div>
        ) : null}

        <div className="glass-panel rounded-3xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-slate-800 bg-slate-800">
                  <th className="px-6 py-4 text-left text-sm font-semibold text-slate-200">Session</th>
                  <th className="px-6 py-4 text-left text-sm font-semibold text-slate-200">Customer</th>
                  <th className="px-6 py-4 text-left text-sm font-semibold text-slate-200">Date</th>
                  <th className="px-6 py-4 text-left text-sm font-semibold text-slate-200">Table</th>
                  <th className="px-6 py-4 text-left text-sm font-semibold text-slate-200">Table Fee</th>
                  <th className="px-6 py-4 text-left text-sm font-semibold text-slate-200">Food Fee</th>
                  <th className="px-6 py-4 text-left text-sm font-semibold text-slate-200">Damage Fee</th>
                  <th className="px-6 py-4 text-left text-sm font-semibold text-slate-200">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800">
                {filteredBills.map((bill) => (
                  <tr key={bill.session_id} className="hover:bg-slate-800">
                    <td className="px-6 py-4 text-white font-medium">#{bill.session_id}</td>
                    <td className="px-6 py-4 text-slate-300">{bill.customer_name || 'Unknown'}</td>
                    <td className="px-6 py-4 text-slate-400">
                      <Calendar size={14} className="inline mr-2" />
                      {bill.date || 'N/A'}
                    </td>
                    <td className="px-6 py-4 text-slate-300">
                      {bill.branch_name ? `${bill.branch_name} / Table ${bill.table_id}` : 'Not linked'}
                    </td>
                    <td className="px-6 py-4 text-slate-300">{Number(bill.table_fee || 0).toFixed(2)} TL</td>
                    <td className="px-6 py-4 text-slate-300">{Number(bill.food_beverage_fee || 0).toFixed(2)} TL</td>
                    <td className="px-6 py-4 text-slate-300">{Number(bill.damage_fee || 0).toFixed(2)} TL</td>
                    <td className="px-6 py-4 text-white font-semibold">{Number(bill.total_bill || 0).toFixed(2)} TL</td>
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

export default Billing;
