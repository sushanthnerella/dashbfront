import { useState } from 'react';
import { Bell, Plus, Trash2, Check, Clock, AlertCircle, Info, CheckCircle } from 'lucide-react';

interface Notification {
  id: string;
  title: string;
  message: string;
  type: 'info' | 'warning' | 'success' | 'alert';
  timestamp: string;
  read: boolean;
  priority: 'low' | 'medium' | 'high';
}

export function NotificationsView() {
  const [showAddForm, setShowAddForm] = useState(false);
  const [newNotification, setNewNotification] = useState({
    title: '',
    message: '',
    type: 'info' as const,
    priority: 'medium' as const
  });

  const [notifications, setNotifications] = useState<Notification[]>([
    {
      id: '1',
      title: 'Appointment Reminder',
      message: 'Patient John Doe has an appointment at 2:00 PM today',
      type: 'info',
      timestamp: '2024-01-18 09:30 AM',
      read: false,
      priority: 'high'
    },
    {
      id: '2',
      title: 'Lab Results Ready',
      message: 'Lab results for Patient Sarah Smith are now available',
      type: 'success',
      timestamp: '2024-01-18 08:15 AM',
      read: false,
      priority: 'medium'
    },
    {
      id: '3',
      title: 'Medication Alert',
      message: 'Patient requires medication refill - Contact pharmacy',
      type: 'warning',
      timestamp: '2024-01-17 04:45 PM',
      read: true,
      priority: 'high'
    },
    {
      id: '4',
      title: 'System Maintenance',
      message: 'Scheduled system maintenance on Sunday 2:00 AM - 4:00 AM',
      type: 'alert',
      timestamp: '2024-01-17 02:30 PM',
      read: true,
      priority: 'low'
    },
    {
      id: '5',
      title: 'New Patient Registration',
      message: 'New patient Michael Johnson registered for ophthalmology consultation',
      type: 'info',
      timestamp: '2024-01-17 11:20 AM',
      read: true,
      priority: 'medium'
    }
  ]);

  const getNotificationIcon = (type: string) => {
    switch (type) {
      case 'info':
        return <Info className="w-5 h-5 text-blue-400" />;
      case 'warning':
        return <AlertCircle className="w-5 h-5 text-yellow-400" />;
      case 'success':
        return <CheckCircle className="w-5 h-5 text-green-400" />;
      case 'alert':
        return <AlertCircle className="w-5 h-5 text-red-400" />;
      default:
        return <Bell className="w-5 h-5 text-[#8B8B8B]" />;
    }
  };

  const getNotificationBorderColor = (type: string) => {
    switch (type) {
      case 'info':
        return 'border-l-blue-400';
      case 'warning':
        return 'border-l-yellow-400';
      case 'success':
        return 'border-l-green-400';
      case 'alert':
        return 'border-l-red-400';
      default:
        return 'border-l-[#2a2a2a]';
    }
  };

  const markAsRead = (id: string) => {
    setNotifications(notifications.map(notif =>
      notif.id === id ? { ...notif, read: true } : notif
    ));
  };

  const deleteNotification = (id: string) => {
    setNotifications(notifications.filter(notif => notif.id !== id));
  };

  const handleAddNotification = (e: React.FormEvent) => {
    e.preventDefault();
    const notification: Notification = {
      id: Date.now().toString(),
      title: newNotification.title,
      message: newNotification.message,
      type: newNotification.type,
      priority: newNotification.priority,
      timestamp: new Date().toLocaleString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
        hour12: true
      }),
      read: false
    };
    setNotifications([notification, ...notifications]);
    setNewNotification({
      title: '',
      message: '',
      type: 'info',
      priority: 'medium'
    });
    setShowAddForm(false);
  };

  const unreadCount = notifications.filter(n => !n.read).length;

  return (
    <div className="min-h-screen p-6">
      {/* Header */}
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-white text-3xl mb-2">Notifications</h1>
          <p className="text-[#B8B8B8]">Manage and create system notifications</p>
        </div>
        <button
          onClick={() => setShowAddForm(!showAddForm)}
          className="px-4 py-2 bg-[#D4A574] text-[#0a0a0a] rounded-lg hover:bg-[#C9955E] transition-colors font-semibold flex items-center gap-2"
        >
          <Plus className="w-5 h-5" />
          Add Notification
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
        <div className="bg-[#121212] border border-[#2a2a2a] rounded-lg p-4 shadow-lg shadow-[#D4A574]/10">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-[#8B8B8B] text-xs mb-1">Total</p>
              <p className="text-white text-2xl">{notifications.length}</p>
            </div>
            <div className="w-12 h-12 rounded-lg bg-[#D4A574] bg-opacity-20 flex items-center justify-center">
              <Bell className="w-6 h-6 text-[#D4A574]" />
            </div>
          </div>
        </div>

        <div className="bg-[#121212] border border-[#2a2a2a] rounded-lg p-4 shadow-lg shadow-blue-500/10">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-[#8B8B8B] text-xs mb-1">Unread</p>
              <p className="text-white text-2xl">{unreadCount}</p>
            </div>
            <div className="w-12 h-12 rounded-lg bg-blue-400 bg-opacity-20 flex items-center justify-center">
              <Clock className="w-6 h-6 text-blue-400" />
            </div>
          </div>
        </div>

        <div className="bg-[#121212] border border-[#2a2a2a] rounded-lg p-4 shadow-lg shadow-green-500/10">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-[#8B8B8B] text-xs mb-1">Read</p>
              <p className="text-white text-2xl">{notifications.length - unreadCount}</p>
            </div>
            <div className="w-12 h-12 rounded-lg bg-green-400 bg-opacity-20 flex items-center justify-center">
              <CheckCircle className="w-6 h-6 text-green-400" />
            </div>
          </div>
        </div>

        <div className="bg-[#121212] border border-[#2a2a2a] rounded-lg p-4 shadow-lg shadow-red-500/10">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-[#8B8B8B] text-xs mb-1">High Priority</p>
              <p className="text-white text-2xl">{notifications.filter(n => n.priority === 'high').length}</p>
            </div>
            <div className="w-12 h-12 rounded-lg bg-red-400 bg-opacity-20 flex items-center justify-center">
              <AlertCircle className="w-6 h-6 text-red-400" />
            </div>
          </div>
        </div>
      </div>

      {/* Add Notification Form */}
      {showAddForm && (
        <div className="bg-[#121212] border border-[#2a2a2a] rounded-lg p-6 mb-6 shadow-lg shadow-[#D4A574]/10">
          <h3 className="text-white mb-4">Create New Notification</h3>
          <form onSubmit={handleAddNotification} className="space-y-4">
            <div>
              <label className="text-[#B8B8B8] block mb-2 text-xs">Title</label>
              <input
                type="text"
                value={newNotification.title}
                onChange={(e) => setNewNotification({ ...newNotification, title: e.target.value })}
                className="w-full px-4 py-2 bg-[#1a1a1a] border border-[#2a2a2a] rounded-lg text-white text-xs focus:border-[#D4A574] focus:ring-1 focus:ring-[#D4A574] transition-all"
                placeholder="Notification title"
                style={{ fontSize: '11px' }}
                required
              />
            </div>

            <div>
              <label className="text-[#B8B8B8] block mb-2 text-xs">Message</label>
              <textarea
                value={newNotification.message}
                onChange={(e) => setNewNotification({ ...newNotification, message: e.target.value })}
                className="w-full px-4 py-2 bg-[#1a1a1a] border border-[#2a2a2a] rounded-lg text-white text-xs focus:border-[#D4A574] focus:ring-1 focus:ring-[#D4A574] transition-all resize-none"
                placeholder="Notification message"
                rows={3}
                style={{ fontSize: '11px' }}
                required
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-[#B8B8B8] block mb-2 text-xs">Type</label>
                <select
                  value={newNotification.type}
                  onChange={(e) => setNewNotification({ ...newNotification, type: e.target.value as any })}
                  className="w-full px-4 py-2 bg-[#1a1a1a] border border-[#2a2a2a] rounded-lg text-white text-xs focus:border-[#D4A574] focus:ring-1 focus:ring-[#D4A574] transition-all"
                  style={{ fontSize: '11px' }}
                >
                  <option value="info">Info</option>
                  <option value="warning">Warning</option>
                  <option value="success">Success</option>
                  <option value="alert">Alert</option>
                </select>
              </div>

              <div>
                <label className="text-[#B8B8B8] block mb-2 text-xs">Priority</label>
                <select
                  value={newNotification.priority}
                  onChange={(e) => setNewNotification({ ...newNotification, priority: e.target.value as any })}
                  className="w-full px-4 py-2 bg-[#1a1a1a] border border-[#2a2a2a] rounded-lg text-white text-xs focus:border-[#D4A574] focus:ring-1 focus:ring-[#D4A574] transition-all"
                  style={{ fontSize: '11px' }}
                >
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                </select>
              </div>
            </div>

            <div className="flex gap-3">
              <button
                type="submit"
                className="px-6 py-2 bg-[#D4A574] text-[#0a0a0a] rounded-lg hover:bg-[#C9955E] transition-colors font-semibold"
              >
                Create Notification
              </button>
              <button
                type="button"
                onClick={() => setShowAddForm(false)}
                className="px-6 py-2 bg-[#1a1a1a] text-white border border-[#2a2a2a] rounded-lg hover:bg-[#2a2a2a] transition-colors"
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Notifications List */}
      <div className="space-y-3">
        {notifications.map((notification) => (
          <div
            key={notification.id}
            className={`bg-[#121212] border border-[#2a2a2a] border-l-4 ${getNotificationBorderColor(notification.type)} rounded-lg p-4 shadow-lg shadow-[#D4A574]/10 ${
              !notification.read ? 'bg-opacity-100' : 'bg-opacity-50'
            }`}
          >
            <div className="flex items-start gap-4">
              {/* Icon */}
              <div className="flex-shrink-0 mt-1">
                {getNotificationIcon(notification.type)}
              </div>

              {/* Content */}
              <div className="flex-1">
                <div className="flex items-start justify-between mb-2">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <h4 className={`${!notification.read ? 'text-white' : 'text-[#B8B8B8]'}`}>
                        {notification.title}
                      </h4>
                      {!notification.read && (
                        <span className="w-2 h-2 rounded-full bg-[#D4A574] animate-pulse"></span>
                      )}
                      <span className={`text-xs px-2 py-0.5 rounded ${
                        notification.priority === 'high' 
                          ? 'bg-red-400 bg-opacity-20 text-red-400'
                          : notification.priority === 'medium'
                          ? 'bg-yellow-400 bg-opacity-20 text-yellow-400'
                          : 'bg-[#8B8B8B] bg-opacity-20 text-[#8B8B8B]'
                      }`}>
                        {notification.priority}
                      </span>
                    </div>
                    <p className="text-[#B8B8B8] text-xs mb-2">{notification.message}</p>
                    <div className="flex items-center gap-2 text-[#8B8B8B] text-xs">
                      <Clock className="w-3 h-3" />
                      <span>{notification.timestamp}</span>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center gap-2">
                    {!notification.read && (
                      <button
                        onClick={() => markAsRead(notification.id)}
                        className="p-2 rounded hover:bg-green-500 hover:bg-opacity-20 transition-colors group"
                        title="Mark as read"
                      >
                        <Check className="w-4 h-4 text-[#8B8B8B] group-hover:text-green-400" />
                      </button>
                    )}
                    <button
                      onClick={() => deleteNotification(notification.id)}
                      className="p-2 rounded hover:bg-red-500 hover:bg-opacity-20 transition-colors group"
                      title="Delete"
                    >
                      <Trash2 className="w-4 h-4 text-[#8B8B8B] group-hover:text-red-400" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {notifications.length === 0 && (
        <div className="bg-[#121212] border border-[#2a2a2a] rounded-lg p-12 text-center shadow-lg shadow-[#D4A574]/10">
          <Bell className="w-16 h-16 text-[#8B8B8B] mx-auto mb-4" />
          <h3 className="text-white mb-2">No Notifications</h3>
          <p className="text-[#8B8B8B]">You're all caught up!</p>
        </div>
      )}
    </div>
  );
}
