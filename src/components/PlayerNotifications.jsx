import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell, Check, X } from 'lucide-react';
import { apiFetch } from '../lib/api';

function formatNotificationDate(value) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? String(value || '') : date.toLocaleString();
}

export default function PlayerNotifications({ darkMode = false }) {
  const navigate = useNavigate();
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [isOpen, setIsOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isMarkingRead, setIsMarkingRead] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let isCurrent = true;
    const loadNotifications = async () => {
      try {
        const response = await apiFetch('get_player_notifications');
        const data = await response.json();
        if (!response.ok || data.status !== 'success') {
          throw new Error(data.message || `Request failed (${response.status}).`);
        }
        if (isCurrent) {
          setNotifications(data.notifications);
          setUnreadCount(data.unread_count);
          setError('');
        }
      } catch (loadError) {
        console.error('Could not load player notifications:', loadError);
        if (isCurrent) setError(loadError.message || 'Could not load notifications.');
      } finally {
        if (isCurrent) setIsLoading(false);
      }
    };

    void loadNotifications();
    const intervalId = window.setInterval(loadNotifications, 30_000);
    return () => {
      isCurrent = false;
      window.clearInterval(intervalId);
    };
  }, []);

  const markRead = async (notificationId = null) => {
    if (notificationId) {
      const notification = notifications.find(item => item.notification_id === notificationId);
      if (!notification || notification.read_at) return;
    }

    setIsMarkingRead(true);
    setError('');
    try {
      const response = await apiFetch('mark_player_notifications_read', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(notificationId ? { notification_id: notificationId } : {}),
      });
      const data = await response.json();
      if (!response.ok || data.status !== 'success') {
        throw new Error(data.message || `Request failed (${response.status}).`);
      }

      const readAt = new Date().toISOString();
      if (notificationId) {
        setNotifications(current => current.map(notification =>
          notification.notification_id === notificationId
            ? { ...notification, read_at: readAt }
            : notification
        ));
        setUnreadCount(current => Math.max(0, current - 1));
      } else {
        setNotifications(current => current.map(notification => ({ ...notification, read_at: notification.read_at || readAt })));
        setUnreadCount(0);
      }
    } catch (markError) {
      console.error('Could not mark player notifications as read:', markError);
      setError(markError.message || 'Could not update notification status.');
    } finally {
      setIsMarkingRead(false);
    }
  };

  const openNotification = async notification => {
    setIsOpen(false);
    await markRead(notification.notification_id);
    navigate('/my-bookings');
  };

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setIsOpen(open => !open)}
        aria-label={`Notifications, ${unreadCount} unread`}
        aria-expanded={isOpen}
        className={`relative rounded-full p-2 transition ${darkMode ? 'text-gray-300 hover:bg-gray-800' : 'text-gray-600 hover:bg-gray-100'}`}
      >
        <Bell className="h-5 w-5" />
        {unreadCount > 0 && (
          <span aria-live="polite" className="absolute -right-1 -top-1 flex min-h-5 min-w-5 items-center justify-center rounded-full bg-red-600 px-1 text-[10px] font-black text-white">
            {unreadCount > 99 ? '99+' : unreadCount}
          </span>
        )}
      </button>

      {isOpen && (
        <div className={`absolute right-0 z-[70] mt-2 w-[min(90vw,24rem)] overflow-hidden rounded-2xl border shadow-2xl ${darkMode ? 'border-gray-700 bg-gray-900 text-gray-100' : 'border-gray-200 bg-white text-gray-900'}`}>
          <div className={`flex items-center justify-between gap-3 border-b p-4 ${darkMode ? 'border-gray-700' : 'border-gray-100'}`}>
            <div>
              <h2 className="font-black">Notifications</h2>
              <p className={`mt-0.5 text-xs ${darkMode ? 'text-gray-400' : 'text-gray-500'}`}>
                {unreadCount ? `${unreadCount} unread` : 'You’re all caught up'}
              </p>
            </div>
            <div className="flex items-center gap-1">
              {unreadCount > 0 && (
                <button
                  type="button"
                  disabled={isMarkingRead}
                  onClick={() => markRead()}
                  className={`rounded-lg px-2 py-1 text-xs font-bold transition disabled:opacity-50 ${darkMode ? 'text-blue-300 hover:bg-gray-800' : 'text-blue-700 hover:bg-blue-50'}`}
                >
                  Mark all read
                </button>
              )}
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                aria-label="Close notifications"
                className={`rounded-full p-1.5 transition ${darkMode ? 'text-gray-400 hover:bg-gray-800' : 'text-gray-500 hover:bg-gray-100'}`}
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {error && (
            <p role="alert" className="border-b border-red-200 bg-red-50 px-4 py-2 text-xs font-medium text-red-700">
              {error}
            </p>
          )}

          <div className="max-h-[min(65vh,28rem)] overflow-y-auto">
            {notifications.length > 0 ? notifications.map(notification => (
              <button
                key={notification.notification_id}
                type="button"
                onClick={() => openNotification(notification)}
                className={`block w-full border-b px-4 py-3 text-left transition last:border-b-0 ${darkMode ? 'border-gray-800 hover:bg-gray-800' : 'border-gray-100 hover:bg-gray-50'} ${notification.read_at ? '' : darkMode ? 'bg-blue-950/30' : 'bg-blue-50/70'}`}
              >
                <span className="flex items-start gap-3">
                  <span className={`mt-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-full ${notification.read_at ? (darkMode ? 'bg-gray-800 text-gray-400' : 'bg-gray-100 text-gray-500') : 'bg-blue-600 text-white'}`}>
                    {notification.read_at ? <Check className="h-3.5 w-3.5" /> : <Bell className="h-3.5 w-3.5" />}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-bold">{notification.title}</span>
                    <span className={`mt-1 block whitespace-normal text-xs leading-relaxed ${darkMode ? 'text-gray-300' : 'text-gray-600'}`}>
                      {notification.message}
                    </span>
                    <span className={`mt-2 block text-[10px] ${darkMode ? 'text-gray-500' : 'text-gray-400'}`}>
                      {formatNotificationDate(notification.created_at)}
                    </span>
                  </span>
                </span>
              </button>
            )) : (
              <p className={`p-6 text-center text-sm ${darkMode ? 'text-gray-400' : 'text-gray-500'}`}>
                {isLoading ? 'Loading notifications...' : 'No notifications yet.'}
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
