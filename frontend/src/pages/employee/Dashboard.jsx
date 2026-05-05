import React, { useEffect, useMemo, useState } from 'react';
import { Clock, AlertCircle, CheckCircle, Bell } from 'lucide-react';

import { apiRequest, getCurrentUser } from '../../lib/api';

const EmployeeDashboard = () => {
  const currentUser = getCurrentUser();
  const [profile, setProfile] = useState(null);
  const [notifications, setNotifications] = useState([]);
  const [error, setError] = useState('');

  useEffect(() => {
    const loadDashboard = async () => {
      if (!currentUser?.id) {
        setError('User not found');
        return;
      }

      try {
        const [profileData, notificationsData] = await Promise.all([
          apiRequest(`/employees/${currentUser.id}/`),
          apiRequest(`/employees/notifications/?user_id=${currentUser.id}`),
        ]);
        setProfile(profileData.profile);
        setNotifications(notificationsData.notifications || []);
      } catch (err) {
        setError(err.message);
      }
    };

    loadDashboard();
  }, [currentUser?.id]);

  const upcomingShifts = useMemo(() => profile?.shifts || [], [profile]);
  const unreadCount = useMemo(() => notifications.filter((item) => !item.is_read).length, [notifications]);

  if (error) {
    return <div className="bg-slate-800 rounded-lg p-6 border border-slate-700 text-slate-300">{error}</div>;
  }

  if (!profile) {
    return <div className="bg-slate-800 rounded-lg p-6 border border-slate-700 text-slate-300">Loading dashboard...</div>;
  }

  const currentShift = upcomingShifts[0] || null;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-white mb-2">Employee Dashboard</h1>
        <p className="text-slate-400">Monitor your shifts and notifications.</p>
      </div>

      <div className="bg-gradient-to-br from-blue-900 to-blue-800 rounded-lg p-8 border border-blue-700">
        <div className="flex items-start justify-between">
          <div>
            <h2 className="text-2xl font-bold text-white mb-2">Current Shift Overview</h2>
            <p className="text-lg font-semibold text-green-400">{profile.position || 'Employee'}</p>
            <p className="text-slate-300 mt-4">
              {currentShift
                ? `${currentShift.day_of_week} • ${currentShift.start_time} - ${currentShift.end_time}`
                : 'No shift assigned yet'}
            </p>
          </div>
          <Clock size={48} className="text-blue-300" />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-slate-800 rounded-lg p-6 border border-slate-700">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-slate-400 text-sm font-medium mb-2">Assigned Shifts</p>
              <p className="text-3xl font-bold text-white">{upcomingShifts.length}</p>
            </div>
            <Clock size={32} className="text-blue-400" />
          </div>
        </div>

        <div className="bg-slate-800 rounded-lg p-6 border border-slate-700">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-slate-400 text-sm font-medium mb-2">Unread Notifications</p>
              <p className="text-3xl font-bold text-white">{unreadCount}</p>
            </div>
            <Bell size={32} className="text-yellow-400" />
          </div>
        </div>

        <div className="bg-slate-800 rounded-lg p-6 border border-slate-700">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-slate-400 text-sm font-medium mb-2">Branch</p>
              <p className="text-3xl font-bold text-white">{profile.branch_id ?? '---'}</p>
            </div>
            <CheckCircle size={32} className="text-green-400" />
          </div>
        </div>
      </div>

      <div className="bg-slate-800 rounded-lg border border-slate-700 overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-700 bg-slate-900">
          <h3 className="text-lg font-bold text-white">Assigned Shifts</h3>
        </div>
        <div className="divide-y divide-slate-700">
          {upcomingShifts.length ? (
            upcomingShifts.map((shift) => (
              <div key={shift.shift_id} className="px-6 py-4 flex items-center justify-between hover:bg-slate-700 transition-colors">
                <div>
                  <p className="text-white font-medium">{shift.day_of_week}</p>
                  <p className="text-sm text-slate-400">{shift.start_time} - {shift.end_time}</p>
                </div>
                <div className="flex items-center space-x-2">
                  <CheckCircle size={20} className="text-green-400" />
                  <span className="text-sm text-green-400">Scheduled</span>
                </div>
              </div>
            ))
          ) : (
            <div className="px-6 py-4 text-slate-400">No shifts assigned.</div>
          )}
        </div>
      </div>

      <div className="bg-slate-800 rounded-lg border border-slate-700 overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-700 bg-slate-900">
          <h3 className="text-lg font-bold text-white">Recent Notifications</h3>
        </div>
        <div className="divide-y divide-slate-700">
          {notifications.length ? (
            notifications.slice(0, 5).map((notification) => (
              <div key={notification.notification_id} className="px-6 py-4 flex items-center justify-between hover:bg-slate-700 transition-colors">
                <div className="flex-1">
                  <p className="text-white font-medium">{notification.title}</p>
                  <p className="text-sm text-slate-400">{notification.message}</p>
                </div>
                <span className={`text-xs font-semibold px-3 py-1 rounded-full ${notification.is_read ? 'bg-slate-700 text-slate-200' : 'bg-yellow-900 text-yellow-200'}`}>
                  {notification.is_read ? 'Read' : 'Unread'}
                </span>
              </div>
            ))
          ) : (
            <div className="px-6 py-4 text-slate-400 flex items-center gap-2">
              <AlertCircle size={16} />
              No notifications.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default EmployeeDashboard;
