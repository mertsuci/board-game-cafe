import React, { useState, useMemo } from 'react';
import { Search, Filter, User, DollarSign, Calendar, AlertCircle, Download } from 'lucide-react';
import AdminLayout from '../../components/admin/AdminLayout';

const CustomerManagement = () => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedStatus, setSelectedStatus] = useState('all');
  const [selectedCustomer, setSelectedCustomer] = useState(null);
  const [showBillModal, setShowBillModal] = useState(false);

  // Mock customer data
  const customers = [
    {
      id: 1,
      name: 'John Doe',
      email: 'john@example.com',
      phone: '555-0101',
      totalReservations: 12,
      totalSpent: 450,
      lastVisit: '2026-03-24',
      status: 'active',
      currentReservation: { table: 'T-5', time: '14:00-16:00' }
    },
    {
      id: 2,
      name: 'Jane Smith',
      email: 'jane@example.com',
      phone: '555-0102',
      totalReservations: 8,
      totalSpent: 320,
      lastVisit: '2026-03-24',
      status: 'checked-in',
      currentReservation: { table: 'T-8', time: '15:30-17:30' }
    },
    {
      id: 3,
      name: 'Bob Wilson',
      email: 'bob@example.com',
      phone: '555-0103',
      totalReservations: 5,
      totalSpent: 180,
      lastVisit: '2026-03-20',
      status: 'active',
      currentReservation: null
    },
    {
      id: 4,
      name: 'Alice Brown',
      email: 'alice@example.com',
      phone: '555-0104',
      totalReservations: 15,
      totalSpent: 620,
      lastVisit: '2026-03-22',
      status: 'active',
      currentReservation: null
    },
    {
      id: 5,
      name: 'Mike Johnson',
      email: 'mike@example.com',
      phone: '555-0105',
      totalReservations: 3,
      totalSpent: 95,
      lastVisit: '2026-03-19',
      status: 'inactive',
      currentReservation: null
    },
    {
      id: 6,
      name: 'Sarah Lee',
      email: 'sarah@example.com',
      phone: '555-0106',
      totalReservations: 20,
      totalSpent: 850,
      lastVisit: '2026-03-24',
      status: 'active',
      currentReservation: null
    },
  ];

  const filteredCustomers = useMemo(() => {
    return customers.filter(customer => {
      const matchesSearch = customer.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                           customer.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
                           customer.phone.includes(searchQuery);
      const matchesStatus = selectedStatus === 'all' || customer.status === selectedStatus;
      return matchesSearch && matchesStatus;
    });
  }, [searchQuery, selectedStatus]);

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

  const generateBill = (customer) => {
    return {
      billId: `BILL-${Date.now()}`,
      customer: customer.name,
      date: new Date().toISOString().split('T')[0],
      items: [
        { description: 'Table Fee (2 hours)', amount: 40 },
        { description: 'Catan Game Rental', amount: 0 },
        { description: 'Ticket to Ride Game Rental', amount: 0 },
      ],
      subtotal: 40,
      tax: 3.20,
      total: 43.20
    };
  };

  return (
    <AdminLayout>
      <div className="space-y-8">
        {/* Header */}
        <div>
          <h1 className="text-4xl font-bold text-white mb-2">Customer Management</h1>
          <p className="text-slate-400">View and manage customer reservations and billing</p>
        </div>

        {/* Filters Section */}
        <div className="bg-slate-900 border border-slate-800 rounded-lg p-6 space-y-4">
          <h2 className="text-lg font-semibold text-white flex items-center">
            <Filter size={20} className="mr-2" />
            Filters
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Search */}
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-2">Search Customer</label>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-500" size={18} />
                <input
                  type="text"
                  placeholder="Name, email, or phone..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 bg-slate-800 text-white placeholder-slate-500 border border-slate-700 rounded-lg focus:outline-none focus:border-blue-500 transition-colors"
                />
              </div>
            </div>

            {/* Status Filter */}
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-2">Status</label>
              <select
                value={selectedStatus}
                onChange={(e) => setSelectedStatus(e.target.value)}
                className="w-full px-4 py-2 bg-slate-800 text-white border border-slate-700 rounded-lg focus:outline-none focus:border-blue-500 transition-colors"
              >
                <option value="all" className="bg-slate-900">All Customers</option>
                <option value="active" className="bg-slate-900">Active</option>
                <option value="checked-in" className="bg-slate-900">Checked-In</option>
                <option value="inactive" className="bg-slate-900">Inactive</option>
              </select>
            </div>
          </div>
        </div>

        {/* Customers Table */}
        <div className="bg-slate-900 border border-slate-800 rounded-lg overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-slate-800 bg-slate-800">
                  <th className="px-6 py-4 text-left text-sm font-semibold text-slate-200">Customer</th>
                  <th className="px-6 py-4 text-left text-sm font-semibold text-slate-200">Contact</th>
                  <th className="px-6 py-4 text-left text-sm font-semibold text-slate-200">Reservations</th>
                  <th className="px-6 py-4 text-left text-sm font-semibold text-slate-200">Total Spent</th>
                  <th className="px-6 py-4 text-left text-sm font-semibold text-slate-200">Last Visit</th>
                  <th className="px-6 py-4 text-left text-sm font-semibold text-slate-200">Status</th>
                  <th className="px-6 py-4 text-left text-sm font-semibold text-slate-200">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800">
                {filteredCustomers.map((customer) => (
                  <tr key={customer.id} className="hover:bg-slate-800 transition-colors">
                    <td className="px-6 py-4">
                      <div className="flex items-center">
                        <div className="w-10 h-10 rounded-full bg-blue-600 flex items-center justify-center text-white font-medium mr-3">
                          {customer.name.charAt(0)}
                        </div>
                        <div>
                          <p className="text-white font-medium">{customer.name}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-sm">
                        <p className="text-slate-400">{customer.email}</p>
                        <p className="text-slate-500">{customer.phone}</p>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-white">{customer.totalReservations}</td>
                    <td className="px-6 py-4">
                      <p className="text-white font-medium">${customer.totalSpent}</p>
                    </td>
                    <td className="px-6 py-4 text-slate-400">{customer.lastVisit}</td>
                    <td className="px-6 py-4">
                      <div className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-medium ${getStatusColor(customer.status)} capitalize`}>
                        {customer.status === 'checked-in' && <AlertCircle size={12} className="mr-1" />}
                        {customer.status}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex gap-2">
                        <button
                          onClick={() => {
                            setSelectedCustomer(customer);
                            setShowBillModal(true);
                          }}
                          className="px-3 py-1 bg-green-600 hover:bg-green-700 text-white text-sm rounded-lg transition-colors flex items-center gap-1"
                        >
                          <DollarSign size={14} />
                          Bill
                        </button>
                        <button
                          onClick={() => setSelectedCustomer(customer)}
                          className="px-3 py-1 bg-blue-600 hover:bg-blue-700 text-white text-sm rounded-lg transition-colors flex items-center gap-1"
                        >
                          <User size={14} />
                          Details
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Bill Modal */}
        {showBillModal && selectedCustomer && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
            <div className="bg-slate-900 border border-slate-800 rounded-lg p-8 max-w-lg w-full">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-2xl font-bold text-white">Generate Bill</h2>
                <button
                  onClick={() => setShowBillModal(false)}
                  className="text-slate-400 hover:text-white text-2xl"
                >
                  ✕
                </button>
              </div>

              {(() => {
                const bill = generateBill(selectedCustomer);
                return (
                  <div className="space-y-6">
                    {/* Bill Header */}
                    <div className="border-b border-slate-700 pb-4">
                      <p className="text-slate-400 text-sm">Bill ID: {bill.billId}</p>
                      <p className="text-white font-semibold mt-2">{bill.customer}</p>
                      <p className="text-slate-400 text-sm">{bill.date}</p>
                    </div>

                    {/* Bill Items */}
                    <div className="space-y-3">
                      {bill.items.map((item, idx) => (
                        <div key={idx} className="flex items-center justify-between">
                          <span className="text-slate-300">{item.description}</span>
                          <span className="text-white font-medium">${item.amount.toFixed(2)}</span>
                        </div>
                      ))}
                    </div>

                    {/* Bill Summary */}
                    <div className="border-t border-slate-700 pt-4 space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-slate-400">Subtotal:</span>
                        <span className="text-white">${bill.subtotal.toFixed(2)}</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-slate-400">Tax (8%):</span>
                        <span className="text-white">${bill.tax.toFixed(2)}</span>
                      </div>
                      <div className="flex items-center justify-between border-t border-slate-700 pt-2 font-semibold">
                        <span className="text-white">Total:</span>
                        <span className="text-green-400 text-lg">${bill.total.toFixed(2)}</span>
                      </div>
                    </div>

                    {/* Payment Method */}
                    <div className="bg-slate-800 p-4 rounded-lg">
                      <p className="text-sm font-medium text-slate-300 mb-2">Payment Method</p>
                      <select className="w-full px-3 py-2 bg-slate-700 text-white border border-slate-600 rounded-lg text-sm">
                        <option className="bg-slate-900">Credit Card</option>
                        <option className="bg-slate-900">Debit Card</option>
                        <option className="bg-slate-900">Cash</option>
                      </select>
                    </div>

                    {/* Actions */}
                    <div className="flex gap-3">
                      <button className="flex-1 bg-blue-600 hover:bg-blue-700 text-white font-medium py-2 rounded-lg transition-colors flex items-center justify-center gap-2">
                        <Download size={16} />
                        Download PDF
                      </button>
                      <button
                        onClick={() => setShowBillModal(false)}
                        className="flex-1 bg-slate-700 hover:bg-slate-600 text-white font-medium py-2 rounded-lg transition-colors"
                      >
                        Close
                      </button>
                    </div>
                  </div>
                );
              })()}
            </div>
          </div>
        )}

        {/* Customer Details Modal */}
        {selectedCustomer && !showBillModal && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
            <div className="bg-slate-900 border border-slate-800 rounded-lg p-8 max-w-lg w-full">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-2xl font-bold text-white">Customer Details</h2>
                <button
                  onClick={() => setSelectedCustomer(null)}
                  className="text-slate-400 hover:text-white text-2xl"
                >
                  ✕
                </button>
              </div>

              <div className="space-y-4">
                <div className="flex items-center mb-6">
                  <div className="w-16 h-16 rounded-full bg-blue-600 flex items-center justify-center text-white font-bold text-2xl mr-4">
                    {selectedCustomer.name.charAt(0)}
                  </div>
                  <div>
                    <h3 className="text-xl font-bold text-white">{selectedCustomer.name}</h3>
                    <p className={`text-xs font-medium inline-block mt-1 px-2 py-1 rounded-full ${getStatusColor(selectedCustomer.status)} capitalize`}>
                      {selectedCustomer.status}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4 p-4 bg-slate-800 rounded-lg">
                  <div>
                    <p className="text-slate-400 text-sm">Email</p>
                    <p className="text-white">{selectedCustomer.email}</p>
                  </div>
                  <div>
                    <p className="text-slate-400 text-sm">Phone</p>
                    <p className="text-white">{selectedCustomer.phone}</p>
                  </div>
                  <div>
                    <p className="text-slate-400 text-sm">Total Reservations</p>
                    <p className="text-white font-bold">{selectedCustomer.totalReservations}</p>
                  </div>
                  <div>
                    <p className="text-slate-400 text-sm">Total Spent</p>
                    <p className="text-white font-bold">${selectedCustomer.totalSpent}</p>
                  </div>
                </div>

                <div className="p-4 bg-slate-800 rounded-lg">
                  <p className="text-slate-400 text-sm mb-2">Last Visit</p>
                  <p className="text-white">{selectedCustomer.lastVisit}</p>
                </div>

                {selectedCustomer.currentReservation && (
                  <div className="p-4 bg-blue-900 bg-opacity-30 border border-blue-700 rounded-lg">
                    <p className="text-blue-400 font-semibold mb-2 flex items-center">
                      <Calendar size={16} className="mr-2" />
                      Current Reservation
                    </p>
                    <p className="text-blue-300">{selectedCustomer.currentReservation.table} • {selectedCustomer.currentReservation.time}</p>
                  </div>
                )}

                <button
                  onClick={() => setSelectedCustomer(null)}
                  className="w-full bg-slate-700 hover:bg-slate-600 text-white font-medium py-2 rounded-lg transition-colors mt-4"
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

export default CustomerManagement;
