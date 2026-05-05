import React, { useEffect, useState } from 'react';
import { X, CheckCircle, AlertCircle, Info, Clock, Trash2 } from 'lucide-react';

const EmployeeNotifications = () => {
  const [notifications, setNotifications] = useState([]);

  const user = JSON.parse(localStorage.getItem('user') || '{}');
  const userId = user.id;

  const formatTimestamp = (timestamp) => {
    if (!timestamp) return '';
    const date = new Date(timestamp);
    return date.toLocaleString();
  };

  const normalizeNotification = (notification) => ({
    id: notification.notification_id,
    type: notification.notification_type,
    title: notification.title,
    message: notification.message,
    timestamp: formatTimestamp(notification.created_at),
    read: Boolean(notification.is_read),
    priority: notification.priority,
  });

  const loadNotifications = async () => {
    if (!userId) return;
    try {
      const response = await fetch(`http://localhost:8000/api/employees/notifications/?user_id=${userId}`);
      const data = await response.json();
      if (response.ok) {
        setNotifications(data.notifications.map(normalizeNotification));
      } else {
        setNotifications([]);
      }
    } catch (error) {
      setNotifications([]);
    }
  };

  useEffect(() => {
    loadNotifications();
  }, [userId]);

  const markAsRead = async (id) => {
    try {
      const response = await fetch('http://localhost:8000/api/employees/notifications/read/', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ notification_id: id }),
      });

      if (response.ok) {
        setNotifications(notifications.map(notif =>
          notif.id === id ? { ...notif, read: true } : notif
        ));
      }
    } catch (error) {
      return;
    }
  };

  const deleteNotification = async (id) => {
    try {
      const response = await fetch('http://localhost:8000/api/employees/notifications/delete/', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ notification_id: id }),
      });

      if (response.ok) {
        setNotifications(notifications.filter(notif => notif.id !== id));
      }
    } catch (error) {
      return;
    }
  };

  const clearAll = async () => {
    if (!userId) {
      setNotifications([]);
      return;
    }

    try {
      const response = await fetch('http://localhost:8000/api/employees/notifications/delete/', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ user_id: userId }),
      });

      if (response.ok) {
        setNotifications([]);
      }
    } catch (error) {
      return;
    }
  };

  const getNotificationIcon = (type) => {
    switch (type) {
      case 'shift_change':
        return <Clock size={20} className="text-blue-400" />;
      case 'hiring':
        return <AlertCircle size={20} className="text-purple-400" />;
      case 'task_assignment':
        return <CheckCircle size={20} className="text-green-400" />;
      default:
        return <Info size={20} className="text-cyan-400" />;
    }
  };

  const getPriorityColor = (priority) => {
    switch (priority) {
      case 'High':
        return 'bg-red-900 text-red-200';
      case 'Medium':
        return 'bg-yellow-900 text-yellow-200';
      case 'Low':
        return 'bg-green-900 text-green-200';
      default:
        return 'bg-slate-700 text-slate-200';
    }
  };

  const unreadCount = notifications.filter(n => !n.read).length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-white mb-2">Notifications</h1>
          <p className="text-slate-400">You have {unreadCount} unread notification{unreadCount !== 1 ? 's' : ''}</p>
        </div>
        {notifications.length > 0 && (
          <button
            onClick={clearAll}
            className="px-4 py-2 bg-slate-700 hover:bg-slate-600 text-white rounded-lg transition-colors text-sm font-medium"
          >
            Clear All
          </button>
        )}
      </div>

      {/* Notifications List */}
      <div className="space-y-4">
        {notifications.length > 0 ? (
          notifications.map((notification) => (
            <div
              key={notification.id}
              className={`rounded-lg border p-4 transition-colors ${
                notification.read
                  ? 'bg-slate-800 border-slate-700'
                  : 'bg-slate-750 border-blue-600 shadow-lg shadow-blue-900/20'
              }`}
            >
              <div className="flex items-start justify-between">
                <div className="flex items-start space-x-4 flex-1">
                  {/* Icon */}
                  <div className="pt-1">
                    {getNotificationIcon(notification.type)}
                  </div>

                  {/* Content */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between mb-1">
                      <h3 className={`font-semibold ${notification.read ? 'text-slate-300' : 'text-white'}`}>
                        {notification.title}
                      </h3>
                      <span className={`ml-2 text-xs font-semibold px-2 py-1 rounded-full whitespace-nowrap ${getPriorityColor(notification.priority)}`}>
                        {notification.priority}
                      </span>
                    </div>
                    <p className={`text-sm mb-2 ${notification.read ? 'text-slate-400' : 'text-slate-300'}`}>
                      {notification.message}
                    </p>
                    <p className="text-xs text-slate-500">{notification.timestamp}</p>
                  </div>
                </div>

                {/* Actions */}
                <div className="flex items-center space-x-2 ml-4">
                  {!notification.read && (
                    <button
                      onClick={() => markAsRead(notification.id)}
                      className="p-1 hover:bg-slate-700 rounded-lg transition-colors text-slate-400 hover:text-white"
                      title="Mark as read"
                    >
                      <CheckCircle size={18} />
                    </button>
                  )}
                  <button
                    onClick={() => deleteNotification(notification.id)}
                    className="p-1 hover:bg-red-900 rounded-lg transition-colors text-slate-400 hover:text-red-400"
                    title="Delete notification"
                  >
                    <Trash2 size={18} />
                  </button>
                </div>
              </div>
            </div>
          ))
        ) : (
          <div className="text-center py-12 bg-slate-800 rounded-lg border border-slate-700">
            <CheckCircle size={48} className="mx-auto text-slate-500 mb-4" />
            <p className="text-slate-400 text-lg">No notifications</p>
            <p className="text-slate-500 text-sm">You're all caught up!</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default EmployeeNotifications;
