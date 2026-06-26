import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '../context/AuthContext';

const Navbar = () => {
  const { user, authFetch } = useAuth();
  const [notifications, setNotifications] = useState([]);
  const [showDropdown, setShowDropdown] = useState(false);
  const dropdownRef = useRef(null);

  const fetchNotifications = async () => {
    try {
      const response = await authFetch('/insights/notifications');
      if (response.ok) {
        const data = await response.json();
        setNotifications(data);
      }
    } catch (err) {
      console.error('Error fetching notifications:', err);
    }
  };

  useEffect(() => {
    if (user) {
      fetchNotifications();
      // Poll notifications every 45 seconds for real-time alerts
      const interval = setInterval(fetchNotifications, 45000);
      return () => clearInterval(interval);
    }
  }, [user]);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setShowDropdown(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  if (!user) return null;

  const unreadCount = notifications.filter(n => n.status === 'unread').length;

  const handleMarkAllRead = async () => {
    try {
      const response = await authFetch('/insights/notifications/read-all', { method: 'POST' });
      if (response.ok) {
        // Optimistically set all to read
        setNotifications(notifications.map(n => ({ ...n, status: 'read' })));
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleMarkSingleRead = async (id) => {
    try {
      const response = await authFetch(`/insights/notifications/${id}/read`, { method: 'POST' });
      if (response.ok) {
        setNotifications(notifications.map(n => n.id === id ? { ...n, status: 'read' } : n));
      }
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <header style={styles.header}>
      <div style={styles.searchBar}>
        {/* Placeholder spacer */}
      </div>

      <div style={styles.actions}>
        {/* Notification Bell */}
        <div style={styles.notifWrapper} ref={dropdownRef}>
          <button 
            style={styles.iconBtn} 
            onClick={() => {
              setShowDropdown(!showDropdown);
              fetchNotifications();
            }}
          >
            🔔
            {unreadCount > 0 && (
              <span style={styles.badgeCount}>{unreadCount}</span>
            )}
          </button>

          {showDropdown && (
            <div style={styles.dropdown}>
              <div style={styles.dropdownHeader}>
                <h3>Notifications ({unreadCount})</h3>
                {unreadCount > 0 && (
                  <button onClick={handleMarkAllRead} style={styles.markReadBtn}>
                    Mark all read
                  </button>
                )}
              </div>
              <div style={styles.dropdownBody}>
                {notifications.length === 0 ? (
                  <div style={styles.emptyState}>No notifications</div>
                ) : (
                  notifications.map(n => (
                    <div 
                      key={n.id} 
                      style={{
                        ...styles.notifItem,
                        ...(n.status === 'unread' ? styles.unreadItem : {})
                      }}
                      onClick={() => n.status === 'unread' && handleMarkSingleRead(n.id)}
                    >
                      <div style={styles.notifTitleRow}>
                        <h4 style={styles.notifTitle}>{n.title}</h4>
                        {n.status === 'unread' && <span style={styles.dot}></span>}
                      </div>
                      <p style={styles.notifMsg}>{n.message}</p>
                      <span style={styles.notifDate}>
                        {new Date(n.created_at).toLocaleDateString()}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        <div style={styles.divider}></div>

        <div style={styles.userInfo}>
          <span style={styles.userIcon}>👷‍♂️</span>
          <div style={styles.textDetails}>
            <span style={styles.name}>{user.username}</span>
            <span style={styles.role}>{user.role}</span>
          </div>
        </div>
      </div>
    </header>
  );
};

const styles = {
  header: {
    height: '70px',
    backgroundColor: 'var(--bg-secondary)',
    borderBottom: '1px solid var(--border-color)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: '0 32px',
    position: 'sticky',
    top: 0,
    zIndex: 90
  },
  searchBar: {
    flex: 1
  },
  actions: {
    display: 'flex',
    alignItems: 'center',
    gap: '24px'
  },
  notifWrapper: {
    position: 'relative'
  },
  iconBtn: {
    background: 'none',
    border: 'none',
    fontSize: '20px',
    cursor: 'pointer',
    position: 'relative',
    display: 'flex',
    alignItems: 'center',
    padding: '4px'
  },
  badgeCount: {
    position: 'absolute',
    top: '-4px',
    right: '-4px',
    backgroundColor: 'var(--danger)',
    color: 'white',
    fontSize: '9px',
    fontWeight: '700',
    width: '16px',
    height: '16px',
    borderRadius: '50%',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    boxShadow: '0 0 5px var(--danger-glow)'
  },
  dropdown: {
    position: 'absolute',
    top: '35px',
    right: '0',
    width: '320px',
    backgroundColor: 'var(--bg-secondary)',
    border: '1px solid var(--border-color)',
    borderRadius: 'var(--radius-md)',
    boxShadow: 'var(--shadow-lg)',
    overflow: 'hidden',
    zIndex: 200
  },
  dropdownHeader: {
    padding: '12px 16px',
    borderBottom: '1px solid var(--border-color)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between'
  },
  markReadBtn: {
    background: 'none',
    border: 'none',
    color: 'var(--secondary)',
    fontSize: '12px',
    fontWeight: '600',
    cursor: 'pointer'
  },
  dropdownBody: {
    maxHeight: '350px',
    overflowY: 'auto'
  },
  emptyState: {
    padding: '24px',
    textAlign: 'center',
    color: 'var(--text-muted)',
    fontSize: '14px'
  },
  notifItem: {
    padding: '14px 16px',
    borderBottom: '1px solid var(--border-color)',
    cursor: 'pointer',
    transition: 'var(--transition-fast)'
  },
  unreadItem: {
    backgroundColor: 'rgba(37, 99, 235, 0.04)'
  },
  notifTitleRow: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: '4px'
  },
  notifTitle: {
    fontSize: '13px',
    fontWeight: '600',
    color: 'var(--text-primary)'
  },
  dot: {
    width: '8px',
    height: '8px',
    backgroundColor: 'var(--secondary)',
    borderRadius: '50%'
  },
  notifMsg: {
    fontSize: '12px',
    color: 'var(--text-secondary)',
    lineHeight: '1.4',
    marginBottom: '6px'
  },
  notifDate: {
    fontSize: '10px',
    color: 'var(--text-muted)'
  },
  divider: {
    width: '1px',
    height: '24px',
    backgroundColor: 'var(--border-color)'
  },
  userInfo: {
    display: 'flex',
    alignItems: 'center',
    gap: '10px'
  },
  userIcon: {
    fontSize: '24px'
  },
  textDetails: {
    display: 'flex',
    flexDirection: 'column'
  },
  name: {
    fontSize: '14px',
    fontWeight: '600',
    color: 'var(--text-primary)'
  },
  role: {
    fontSize: '11px',
    color: 'var(--text-secondary)'
  }
};

export default Navbar;
