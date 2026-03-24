import React, { useState, useMemo } from 'react';
import { AlertTriangle, Filter, Search, Calendar, DollarSign, CheckCircle, AlertCircle } from 'lucide-react';
import AdminLayout from '../../components/admin/AdminLayout';

const Incidents = () => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSeverity, setSelectedSeverity] = useState('all');
  const [selectedStatus, setSelectedStatus] = useState('all');
  const [selectedIncident, setSelectedIncident] = useState(null);

  // Mock incidents data
  const incidents = [
    {
      id: 1,
      game: 'Carcassonne',
      table: 'T-5',
      customer: 'John Doe',
      date: '2026-03-24',
      time: '14:45',
      severity: 'high',
      description: 'Missing 3 tiles and 2 meeples',
      repairCost: 25,
      status: 'pending'
    },
    {
      id: 2,
      game: 'Ticket to Ride',
      table: 'T-2',
      customer: 'Jane Smith',
      date: '2026-03-24',
      time: '13:20',
      severity: 'low',
      description: 'Minor card edge wear and creasing',
      repairCost: 5,
      status: 'resolved'
    },
    {
      id: 3,
      game: 'Puerto Rico',
      table: 'T-8',
      customer: 'Bob Wilson',
      date: '2026-03-23',
      time: '16:30',
      severity: 'medium',
      description: 'Box lid broken, components intact',
      repairCost: 15,
      status: 'in-progress'
    },
    {
      id: 4,
      game: 'Pandemic',
      table: 'T-1',
      customer: 'Alice Brown',
      date: '2026-03-22',
      time: '19:15',
      severity: 'high',
      description: 'Multiple component pieces missing',
      repairCost: 35,
      status: 'pending'
    },
    {
      id: 5,
      game: 'Splendor',
      table: 'T-3',
      customer: 'Mike Johnson',
      date: '2026-03-21',
      time: '18:45',
      severity: 'low',
      description: 'Minor ink fade on cards',
      repairCost: 3,
      status: 'resolved'
    },
    {
      id: 6,
      game: 'Dominion',
      table: 'T-4',
      customer: 'Sarah Lee',
      date: '2026-03-20',
      time: '17:30',
      severity: 'medium',
      description: 'Card corner damage, requires replacement',
      repairCost: 12,
      status: 'in-progress'
    },
  ];

  const filteredIncidents = useMemo(() => {
    return incidents.filter(incident => {
      const matchesSearch = incident.game.toLowerCase().includes(searchQuery.toLowerCase()) ||
                           incident.customer.toLowerCase().includes(searchQuery.toLowerCase()) ||
                           incident.table.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesSeverity = selectedSeverity === 'all' || incident.severity === selectedSeverity;
      const matchesStatus = selectedStatus === 'all' || incident.status === selectedStatus;
      return matchesSearch && matchesSeverity && matchesStatus;
    });
  }, [searchQuery, selectedSeverity, selectedStatus]);

  const getSeverityColor = (severity) => {
    switch (severity) {
      case 'high':
        return 'bg-red-100 text-red-800 border border-red-300';
      case 'medium':
        return 'bg-yellow-100 text-yellow-800 border border-yellow-300';
      case 'low':
        return 'bg-green-100 text-green-800 border border-green-300';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'pending':
        return 'bg-orange-100 text-orange-800';
      case 'in-progress':
        return 'bg-blue-100 text-blue-800';
      case 'resolved':
        return 'bg-green-100 text-green-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case 'resolved':
        return <CheckCircle size={16} />;
      case 'in-progress':
        return <AlertCircle size={16} />;
      case 'pending':
        return <AlertTriangle size={16} />;
      default:
        return null;
    }
  };

  const totalRepairCost = filteredIncidents.reduce((sum, incident) => sum + incident.repairCost, 0);
  const pendingCount = filteredIncidents.filter(i => i.status === 'pending').length;

  return (
    <AdminLayout>
      <div className="space-y-8">
        {/* Header */}
        <div>
          <h1 className="text-4xl font-bold text-white mb-2">Incidents Management</h1>
          <p className="text-slate-400">Track and manage game damage and missing items</p>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-slate-900 border border-slate-800 rounded-lg p-6">
            <p className="text-slate-400 text-sm mb-2">Total Incidents</p>
            <p className="text-3xl font-bold text-white">{filteredIncidents.length}</p>
            <p className="text-xs text-slate-500 mt-2">Shown in current view</p>
          </div>
          <div className="bg-slate-900 border border-slate-800 rounded-lg p-6">
            <p className="text-slate-400 text-sm mb-2">Pending Resolution</p>
            <p className="text-3xl font-bold text-orange-400">{pendingCount}</p>
            <p className="text-xs text-slate-500 mt-2">Requires attention</p>
          </div>
          <div className="bg-slate-900 border border-slate-800 rounded-lg p-6">
            <p className="text-slate-400 text-sm mb-2">Total Repair Costs</p>
            <p className="text-3xl font-bold text-red-400">${totalRepairCost}</p>
            <p className="text-xs text-slate-500 mt-2">In current view</p>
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
                  placeholder="Game, customer, table..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 bg-slate-800 text-white placeholder-slate-500 border border-slate-700 rounded-lg focus:outline-none focus:border-blue-500 transition-colors"
                />
              </div>
            </div>

            {/* Severity Filter */}
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-2">Severity</label>
              <select
                value={selectedSeverity}
                onChange={(e) => setSelectedSeverity(e.target.value)}
                className="w-full px-4 py-2 bg-slate-800 text-white border border-slate-700 rounded-lg focus:outline-none focus:border-blue-500 transition-colors"
              >
                <option value="all" className="bg-slate-900">All Severity Levels</option>
                <option value="low" className="bg-slate-900">Low</option>
                <option value="medium" className="bg-slate-900">Medium</option>
                <option value="high" className="bg-slate-900">High</option>
              </select>
            </div>

            {/* Status Filter */}
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-2">Status</label>
              <select
                value={selectedStatus}
                onChange={(e) => setSelectedStatus(e.target.value)}
                className="w-full px-4 py-2 bg-slate-800 text-white border border-slate-700 rounded-lg focus:outline-none focus:border-blue-500 transition-colors"
              >
                <option value="all" className="bg-slate-900">All Status</option>
                <option value="pending" className="bg-slate-900">Pending</option>
                <option value="in-progress" className="bg-slate-900">In Progress</option>
                <option value="resolved" className="bg-slate-900">Resolved</option>
              </select>
            </div>
          </div>
        </div>

        {/* Incidents List */}
        <div className="space-y-4">
          {filteredIncidents.map((incident) => (
            <div
              key={incident.id}
              className="bg-slate-900 border border-slate-800 rounded-lg p-6 hover:border-slate-700 transition-colors cursor-pointer"
              onClick={() => setSelectedIncident(incident)}
            >
              <div className="flex items-start justify-between mb-4">
                <div className="flex-1">
                  <div className="flex items-center gap-3 mb-2">
                    <h3 className="text-xl font-bold text-white">{incident.game}</h3>
                    <span className={`px-3 py-1 rounded-full text-xs font-medium ${getSeverityColor(incident.severity)}`}>
                      {incident.severity.charAt(0).toUpperCase() + incident.severity.slice(1)}
                    </span>
                    <span className={`px-3 py-1 rounded-full text-xs font-medium flex items-center gap-1 ${getStatusColor(incident.status)}`}>
                      {getStatusIcon(incident.status)}
                      {incident.status.charAt(0).toUpperCase() + incident.status.slice(1)}
                    </span>
                  </div>
                  <p className="text-slate-400 mb-3">{incident.description}</p>
                  <div className="flex gap-6 text-sm">
                    <p className="text-slate-400">
                      <Calendar size={14} className="inline mr-2" />
                      {incident.date} {incident.time}
                    </p>
                    <p className="text-slate-400">Customer: <span className="text-white">{incident.customer}</span></p>
                    <p className="text-slate-400">Table: <span className="text-white">{incident.table}</span></p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-slate-400 text-sm">Repair Cost</p>
                  <p className="text-2xl font-bold text-red-400">${incident.repairCost}</p>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Incident Details Modal */}
        {selectedIncident && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
            <div className="bg-slate-900 border border-slate-800 rounded-lg p-8 max-w-md w-full">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-2xl font-bold text-white">Incident Details</h2>
                <button
                  onClick={() => setSelectedIncident(null)}
                  className="text-slate-400 hover:text-white text-2xl"
                >
                  ✕
                </button>
              </div>

              <div className="space-y-4 mb-6">
                <div className="bg-slate-800 p-4 rounded-lg">
                  <p className="text-slate-400 text-sm">Game</p>
                  <p className="text-white font-bold text-lg">{selectedIncident.game}</p>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="bg-slate-800 p-4 rounded-lg">
                    <p className="text-slate-400 text-sm">Severity</p>
                    <p className={`text-white font-bold inline-block mt-2 px-2 py-1 rounded ${getSeverityColor(selectedIncident.severity)} text-sm`}>
                      {selectedIncident.severity.charAt(0).toUpperCase() + selectedIncident.severity.slice(1)}
                    </p>
                  </div>

                  <div className="bg-slate-800 p-4 rounded-lg">
                    <p className="text-slate-400 text-sm">Status</p>
                    <p className={`text-white font-bold inline-block mt-2 px-2 py-1 rounded ${getStatusColor(selectedIncident.status)} text-sm`}>
                      {selectedIncident.status.charAt(0).toUpperCase() + selectedIncident.status.slice(1)}
                    </p>
                  </div>
                </div>

                <div className="bg-slate-800 p-4 rounded-lg">
                  <p className="text-slate-400 text-sm">Description</p>
                  <p className="text-white mt-2">{selectedIncident.description}</p>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="bg-slate-800 p-4 rounded-lg">
                    <p className="text-slate-400 text-sm">Customer</p>
                    <p className="text-white font-medium">{selectedIncident.customer}</p>
                  </div>

                  <div className="bg-slate-800 p-4 rounded-lg">
                    <p className="text-slate-400 text-sm">Table</p>
                    <p className="text-white font-medium">{selectedIncident.table}</p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="bg-slate-800 p-4 rounded-lg">
                    <p className="text-slate-400 text-sm">Date</p>
                    <p className="text-white">{selectedIncident.date}</p>
                  </div>

                  <div className="bg-slate-800 p-4 rounded-lg">
                    <p className="text-slate-400 text-sm">Repair Cost</p>
                    <p className="text-red-400 font-bold">${selectedIncident.repairCost}</p>
                  </div>
                </div>
              </div>

              {selectedIncident.status !== 'resolved' && (
                <div className="mb-6">
                  <label className="block text-sm font-medium text-slate-300 mb-2">Update Status</label>
                  <select className="w-full px-4 py-2 bg-slate-800 text-white border border-slate-700 rounded-lg focus:outline-none focus:border-blue-500">
                    <option className="bg-slate-900">{selectedIncident.status.charAt(0).toUpperCase() + selectedIncident.status.slice(1)}</option>
                    <option className="bg-slate-900">In Progress</option>
                    <option className="bg-slate-900">Resolved</option>
                  </select>
                </div>
              )}

              <div className="flex gap-3">
                <button className="flex-1 bg-blue-600 hover:bg-blue-700 text-white font-medium py-2 rounded-lg transition-colors">
                  Update
                </button>
                <button
                  onClick={() => setSelectedIncident(null)}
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

export default Incidents;
