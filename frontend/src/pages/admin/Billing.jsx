import React, { useState, useMemo } from 'react';
import { Search, Filter, Calendar, DollarSign, Download, Eye } from 'lucide-react';
import AdminLayout from '../../components/admin/AdminLayout';

const Billing = () => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedDateRange, setSelectedDateRange] = useState('today');
  const [selectedPaymentStatus, setSelectedPaymentStatus] = useState('all');
  const [selectedBill, setSelectedBill] = useState(null);

  // Mock billing data
  const bills = [
    {
      id: 'INV-001',
      customer: 'John Doe',
      date: '2026-03-24',
      time: '16:00',
      items: [
        { description: 'Table Fee (2 hours)', quantity: 1, unitPrice: 40, total: 40 },
        { description: 'Catan - Game Rental', quantity: 1, unitPrice: 0, total: 0 },
        { description: 'Ticket to Ride - Game Rental', quantity: 1, unitPrice: 0, total: 0 },
      ],
      subtotal: 40,
      tax: 3.20,
      damageFees: 0,
      total: 43.20,
      paymentMethod: 'Credit Card',
      paymentStatus: 'paid'
    },
    {
      id: 'INV-002',
      customer: 'Jane Smith',
      date: '2026-03-24',
      time: '17:30',
      items: [
        { description: 'Table Fee (2 hours)', quantity: 1, unitPrice: 40, total: 40 },
        { description: 'Puerto Rico - Game Rental', quantity: 1, unitPrice: 0, total: 0 },
        { description: 'Agricola - Game Rental', quantity: 1, unitPrice: 0, total: 0 },
      ],
      subtotal: 40,
      tax: 3.20,
      damageFees: 0,
      total: 43.20,
      paymentMethod: 'Cash',
      paymentStatus: 'paid'
    },
    {
      id: 'INV-003',
      customer: 'Bob Wilson',
      date: '2026-03-24',
      time: '18:00',
      items: [
        { description: 'Table Fee (2 hours)', quantity: 1, unitPrice: 30, total: 30 },
        { description: 'Splendor - Game Rental', quantity: 1, unitPrice: 0, total: 0 },
        { description: 'Damage Fee - Missing Pieces', quantity: 1, unitPrice: 10, total: 10 },
      ],
      subtotal: 40,
      tax: 3.20,
      damageFees: 10,
      total: 53.20,
      paymentMethod: 'Credit Card',
      paymentStatus: 'paid'
    },
    {
      id: 'INV-004',
      customer: 'Alice Brown',
      date: '2026-03-24',
      time: '20:00',
      items: [
        { description: 'Table Fee (2 hours)', quantity: 1, unitPrice: 40, total: 40 },
        { description: 'Carcassonne - Game Rental', quantity: 1, unitPrice: 0, total: 0 },
        { description: 'Dominion - Game Rental', quantity: 1, unitPrice: 0, total: 0 },
        { description: 'Pandemic - Game Rental', quantity: 1, unitPrice: 0, total: 0 },
        { description: 'Azul - Game Rental', quantity: 1, unitPrice: 0, total: 0 },
      ],
      subtotal: 40,
      tax: 3.20,
      damageFees: 0,
      total: 43.20,
      paymentMethod: 'Credit Card',
      paymentStatus: 'pending'
    },
    {
      id: 'INV-005',
      customer: 'Mike Johnson',
      date: '2026-03-23',
      time: '19:00',
      items: [
        { description: 'Table Fee (1 hour)', quantity: 1, unitPrice: 15, total: 15 },
        { description: '7 Wonders - Game Rental', quantity: 1, unitPrice: 0, total: 0 },
      ],
      subtotal: 15,
      tax: 1.20,
      damageFees: 0,
      total: 16.20,
      paymentMethod: 'Debit Card',
      paymentStatus: 'paid'
    },
    {
      id: 'INV-006',
      customer: 'Sarah Lee',
      date: '2026-03-23',
      time: '17:00',
      items: [
        { description: 'Table Fee (2 hours)', quantity: 1, unitPrice: 40, total: 40 },
        { description: 'Scythe - Game Rental', quantity: 1, unitPrice: 0, total: 0 },
        { description: 'Spirit Island - Game Rental', quantity: 1, unitPrice: 0, total: 0 },
      ],
      subtotal: 40,
      tax: 3.20,
      damageFees: 0,
      total: 43.20,
      paymentMethod: 'Cash',
      paymentStatus: 'paid'
    },
  ];

  const getDateRange = () => {
    const today = new Date('2026-03-24');
    switch (selectedDateRange) {
      case 'today':
        return (bill) => bill.date === '2026-03-24';
      case 'week':
        const weekAgo = new Date(today.getTime() - 7 * 24 * 60 * 60 * 1000);
        return (bill) => new Date(bill.date) >= weekAgo;
      case 'month':
        const monthAgo = new Date(today.getTime() - 30 * 24 * 60 * 60 * 1000);
        return (bill) => new Date(bill.date) >= monthAgo;
      default:
        return () => true;
    }
  };

  const filteredBills = useMemo(() => {
    return bills.filter(bill => {
      const matchesSearch = bill.customer.toLowerCase().includes(searchQuery.toLowerCase()) ||
                           bill.id.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesDateRange = getDateRange()(bill);
      const matchesPaymentStatus = selectedPaymentStatus === 'all' || bill.paymentStatus === selectedPaymentStatus;
      return matchesSearch && matchesDateRange && matchesPaymentStatus;
    });
  }, [searchQuery, selectedDateRange, selectedPaymentStatus]);

  const getPaymentStatusColor = (status) => {
    switch (status) {
      case 'paid':
        return 'bg-green-100 text-green-800';
      case 'pending':
        return 'bg-yellow-100 text-yellow-800';
      case 'cancelled':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const totalRevenue = filteredBills.reduce((sum, bill) => sum + bill.total, 0);
  const totalDamages = filteredBills.reduce((sum, bill) => sum + bill.damageFees, 0);
  const paidCount = filteredBills.filter(bill => bill.paymentStatus === 'paid').length;
  const pendingCount = filteredBills.filter(bill => bill.paymentStatus === 'pending').length;

  return (
    <AdminLayout>
      <div className="space-y-8">
        {/* Header */}
        <div>
          <h1 className="text-4xl font-bold text-white mb-2">Billing & Invoices</h1>
          <p className="text-slate-400">Manage invoices and track payments</p>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <div className="bg-slate-900 border border-slate-800 rounded-lg p-6">
            <p className="text-slate-400 text-sm mb-2">Total Revenue</p>
            <p className="text-3xl font-bold text-green-400">${totalRevenue.toFixed(2)}</p>
            <p className="text-xs text-slate-500 mt-2">{filteredBills.length} bills</p>
          </div>
          <div className="bg-slate-900 border border-slate-800 rounded-lg p-6">
            <p className="text-slate-400 text-sm mb-2">Paid Invoices</p>
            <p className="text-3xl font-bold text-white">{paidCount}</p>
            <p className="text-xs text-slate-500 mt-2">${filteredBills.filter(b => b.paymentStatus === 'paid').reduce((sum, b) => sum + b.total, 0).toFixed(2)}</p>
          </div>
          <div className="bg-slate-900 border border-slate-800 rounded-lg p-6">
            <p className="text-slate-400 text-sm mb-2">Pending Payments</p>
            <p className="text-3xl font-bold text-yellow-400">{pendingCount}</p>
            <p className="text-xs text-slate-500 mt-2">${filteredBills.filter(b => b.paymentStatus === 'pending').reduce((sum, b) => sum + b.total, 0).toFixed(2)}</p>
          </div>
          <div className="bg-slate-900 border border-slate-800 rounded-lg p-6">
            <p className="text-slate-400 text-sm mb-2">Damage Fees</p>
            <p className="text-3xl font-bold text-red-400">${totalDamages.toFixed(2)}</p>
            <p className="text-xs text-slate-500 mt-2">From incidents</p>
          </div>
        </div>

        {/* Filters Section */}
        <div className="bg-slate-900 border border-slate-800 rounded-lg p-6 space-y-4">
          <h2 className="text-lg font-semibold text-white flex items-center">
            <Filter size={20} className="mr-2" />
            Filters
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Search */}
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-2">Search</label>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-500" size={18} />
                <input
                  type="text"
                  placeholder="Invoice ID or customer..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 bg-slate-800 text-white placeholder-slate-500 border border-slate-700 rounded-lg focus:outline-none focus:border-blue-500 transition-colors"
                />
              </div>
            </div>

            {/* Date Range */}
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-2">Date Range</label>
              <select
                value={selectedDateRange}
                onChange={(e) => setSelectedDateRange(e.target.value)}
                className="w-full px-4 py-2 bg-slate-800 text-white border border-slate-700 rounded-lg focus:outline-none focus:border-blue-500 transition-colors"
              >
                <option value="today" className="bg-slate-900">Today</option>
                <option value="week" className="bg-slate-900">This Week</option>
                <option value="month" className="bg-slate-900">This Month</option>
              </select>
            </div>

            {/* Payment Status */}
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-2">Payment Status</label>
              <select
                value={selectedPaymentStatus}
                onChange={(e) => setSelectedPaymentStatus(e.target.value)}
                className="w-full px-4 py-2 bg-slate-800 text-white border border-slate-700 rounded-lg focus:outline-none focus:border-blue-500 transition-colors"
              >
                <option value="all" className="bg-slate-900">All Status</option>
                <option value="paid" className="bg-slate-900">Paid</option>
                <option value="pending" className="bg-slate-900">Pending</option>
              </select>
            </div>
          </div>
        </div>

        {/* Bills Table */}
        <div className="bg-slate-900 border border-slate-800 rounded-lg overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-slate-800 bg-slate-800">
                  <th className="px-6 py-4 text-left text-sm font-semibold text-slate-200">Invoice ID</th>
                  <th className="px-6 py-4 text-left text-sm font-semibold text-slate-200">Customer</th>
                  <th className="px-6 py-4 text-left text-sm font-semibold text-slate-200">Date</th>
                  <th className="px-6 py-4 text-left text-sm font-semibold text-slate-200">Amount</th>
                  <th className="px-6 py-4 text-left text-sm font-semibold text-slate-200">Payment Method</th>
                  <th className="px-6 py-4 text-left text-sm font-semibold text-slate-200">Status</th>
                  <th className="px-6 py-4 text-left text-sm font-semibold text-slate-200">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800">
                {filteredBills.map((bill) => (
                  <tr key={bill.id} className="hover:bg-slate-800 transition-colors">
                    <td className="px-6 py-4">
                      <p className="text-white font-medium">{bill.id}</p>
                    </td>
                    <td className="px-6 py-4 text-slate-300">{bill.customer}</td>
                    <td className="px-6 py-4 text-slate-400">
                      <Calendar size={14} className="inline mr-2" />
                      {bill.date} {bill.time}
                    </td>
                    <td className="px-6 py-4">
                      <p className="text-white font-bold">${bill.total.toFixed(2)}</p>
                    </td>
                    <td className="px-6 py-4 text-slate-300">{bill.paymentMethod}</td>
                    <td className="px-6 py-4">
                      <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-medium ${getPaymentStatusColor(bill.paymentStatus)} capitalize`}>
                        {bill.paymentStatus}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex gap-2">
                        <button
                          onClick={() => setSelectedBill(bill)}
                          className="px-3 py-1 bg-blue-600 hover:bg-blue-700 text-white text-sm rounded-lg transition-colors flex items-center gap-1"
                        >
                          <Eye size={14} />
                          View
                        </button>
                        <button className="px-3 py-1 bg-slate-700 hover:bg-slate-600 text-white text-sm rounded-lg transition-colors flex items-center gap-1">
                          <Download size={14} />
                          PDF
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Bill Details Modal */}
        {selectedBill && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
            <div className="bg-slate-900 border border-slate-800 rounded-lg p-8 max-w-lg w-full max-h-96 overflow-y-auto">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-2xl font-bold text-white">Invoice {selectedBill.id}</h2>
                <button
                  onClick={() => setSelectedBill(null)}
                  className="text-slate-400 hover:text-white text-2xl"
                >
                  ✕
                </button>
              </div>

              {/* Invoice Header */}
              <div className="border-b border-slate-700 pb-4 mb-4">
                <p className="text-white font-semibold mb-1">{selectedBill.customer}</p>
                <p className="text-slate-400 text-sm">{selectedBill.date} {selectedBill.time}</p>
              </div>

              {/* Invoice Items */}
              <div className="space-y-2 mb-4">
                {selectedBill.items.map((item, idx) => (
                  <div key={idx} className="flex items-center justify-between text-sm">
                    <span className="text-slate-300">{item.description}</span>
                    <span className="text-white">${item.total.toFixed(2)}</span>
                  </div>
                ))}
              </div>

              {/* Invoice Summary */}
              <div className="border-t border-slate-700 pt-4 space-y-2 mb-4">
                <div className="flex items-center justify-between">
                  <span className="text-slate-400">Subtotal:</span>
                  <span className="text-white">${selectedBill.subtotal.toFixed(2)}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-400">Tax:</span>
                  <span className="text-white">${selectedBill.tax.toFixed(2)}</span>
                </div>
                {selectedBill.damageFees > 0 && (
                  <div className="flex items-center justify-between text-red-400">
                    <span>Damage Fees:</span>
                    <span>${selectedBill.damageFees.toFixed(2)}</span>
                  </div>
                )}
                <div className="flex items-center justify-between border-t border-slate-700 pt-2 font-semibold">
                  <span className="text-white">Total:</span>
                  <span className="text-green-400 text-lg">${selectedBill.total.toFixed(2)}</span>
                </div>
              </div>

              {/* Payment Info */}
              <div className="bg-slate-800 p-4 rounded-lg mb-4">
                <p className="text-sm text-slate-400 mb-2">Payment Method: <span className="text-white font-medium">{selectedBill.paymentMethod}</span></p>
                <p className="text-sm text-slate-400">Status: 
                  <span className={`inline-block ml-2 px-2 py-1 rounded text-xs font-medium ${getPaymentStatusColor(selectedBill.paymentStatus)}`}>
                    {selectedBill.paymentStatus.charAt(0).toUpperCase() + selectedBill.paymentStatus.slice(1)}
                  </span>
                </p>
              </div>

              <div className="flex gap-3">
                <button className="flex-1 bg-blue-600 hover:bg-blue-700 text-white font-medium py-2 rounded-lg transition-colors flex items-center justify-center gap-2">
                  <Download size={16} />
                  Download PDF
                </button>
                <button
                  onClick={() => setSelectedBill(null)}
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

export default Billing;
