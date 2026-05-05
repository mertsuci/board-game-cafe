import React from 'react';
import { Clock, AlertCircle, CheckCircle, Coffee } from 'lucide-react';

const EmployeeDashboard = () => {
  // Mock employee data
  const employeeData = {
    currentShift: {
      startTime: '10:00 AM',
      endTime: '6:00 PM',
      status: 'Active',
    },
    upcomingShifts: [
      { date: 'Tomorrow', time: '2:00 PM - 10:00 PM', status: 'Scheduled' },
      { date: 'May 7', time: '10:00 AM - 6:00 PM', status: 'Scheduled' },
    ],
    tasks: [
      { id: 1, title: 'Restock Game Section A', status: 'In Progress', priority: 'High' },
      { id: 2, title: 'Clean Gaming Tables', status: 'Pending', priority: 'Medium' },
      { id: 3, title: 'Process Payments', status: 'Pending', priority: 'High' },
    ],
    notifications: {
      unread: 3,
      critical: 1,
    },
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-white mb-2">Employee Dashboard</h1>
        <p className="text-slate-400">Monitor your shifts, tasks, and notifications</p>
      </div>

      {/* Current Shift Status */}
      <div className="bg-gradient-to-br from-blue-900 to-blue-800 rounded-lg p-8 border border-blue-700">
        <div className="flex items-start justify-between">
          <div>
            <h2 className="text-2xl font-bold text-white mb-2">Current Shift</h2>
            <p className={`text-lg font-semibold ${employeeData.currentShift.status === 'Active' ? 'text-green-400' : 'text-yellow-400'}`}>
              {employeeData.currentShift.status}
            </p>
            <p className="text-slate-300 mt-4">
              {employeeData.currentShift.startTime} - {employeeData.currentShift.endTime}
            </p>
          </div>
          <Clock size={48} className="text-blue-300" />
        </div>
      </div>

      {/* Quick Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-slate-800 rounded-lg p-6 border border-slate-700">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-slate-400 text-sm font-medium mb-2">Pending Tasks</p>
              <p className="text-3xl font-bold text-white">{employeeData.tasks.filter(t => t.status === 'Pending').length}</p>
            </div>
            <AlertCircle size={32} className="text-yellow-400" />
          </div>
        </div>

        <div className="bg-slate-800 rounded-lg p-6 border border-slate-700">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-slate-400 text-sm font-medium mb-2">Upcoming Shifts</p>
              <p className="text-3xl font-bold text-white">{employeeData.upcomingShifts.length}</p>
            </div>
            <Clock size={32} className="text-blue-400" />
          </div>
        </div>

        <div className="bg-slate-800 rounded-lg p-6 border border-slate-700">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-slate-400 text-sm font-medium mb-2">New Notifications</p>
              <p className="text-3xl font-bold text-white">{employeeData.notifications.unread}</p>
            </div>
            <Coffee size={32} className="text-green-400" />
          </div>
        </div>
      </div>

      {/* Tasks Section */}
      <div className="bg-slate-800 rounded-lg border border-slate-700 overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-700 bg-slate-900">
          <h3 className="text-lg font-bold text-white">Today's Tasks</h3>
        </div>
        <div className="divide-y divide-slate-700">
          {employeeData.tasks.map((task) => (
            <div key={task.id} className="px-6 py-4 flex items-center justify-between hover:bg-slate-700 transition-colors">
              <div className="flex items-center space-x-4 flex-1">
                <div>
                  {task.status === 'In Progress' ? (
                    <div className="w-5 h-5 rounded-full bg-blue-500"></div>
                  ) : (
                    <div className="w-5 h-5 rounded-full border-2 border-slate-500"></div>
                  )}
                </div>
                <div>
                  <p className="text-white font-medium">{task.title}</p>
                  <p className="text-sm text-slate-400">{task.status}</p>
                </div>
              </div>
              <span className={`text-xs font-semibold px-3 py-1 rounded-full ${
                task.priority === 'High' 
                  ? 'bg-red-900 text-red-200' 
                  : 'bg-yellow-900 text-yellow-200'
              }`}>
                {task.priority} Priority
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Upcoming Shifts */}
      <div className="bg-slate-800 rounded-lg border border-slate-700 overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-700 bg-slate-900">
          <h3 className="text-lg font-bold text-white">Upcoming Shifts</h3>
        </div>
        <div className="divide-y divide-slate-700">
          {employeeData.upcomingShifts.map((shift, index) => (
            <div key={index} className="px-6 py-4 flex items-center justify-between hover:bg-slate-700 transition-colors">
              <div>
                <p className="text-white font-medium">{shift.date}</p>
                <p className="text-sm text-slate-400">{shift.time}</p>
              </div>
              <div className="flex items-center space-x-2">
                <CheckCircle size={20} className="text-green-400" />
                <span className="text-sm text-green-400">{shift.status}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default EmployeeDashboard;
