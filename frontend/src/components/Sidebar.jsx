import React from 'react';
import { NavLink } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const Sidebar = () => {
  const { user, logout, hasRole } = useAuth();

  if (!user) return null;

  // Configuration mapping for navigation paths, titles, icons, and allowed roles
  const menuItems = [
    { path: '/', title: 'Dashboard', roles: '*' },
    { path: '/projects', title: 'Projects', roles: ['Construction Admin', 'Project Manager', 'Site Engineer', 'Owner'] },
    { path: '/suppliers', title: 'Suppliers', roles: ['Construction Admin', 'Project Manager', 'Procurement Staff', 'Owner'] },
    { path: '/rates', title: 'Material Rates', roles: ['Construction Admin', 'Project Manager', 'Procurement Staff', 'Owner'] },
    { path: '/purchase-orders', title: 'Purchase Orders', roles: ['Construction Admin', 'Project Manager', 'Procurement Staff', 'Supplier', 'Owner'] },
    { path: '/payments', title: 'Payments & Milestones', roles: ['Construction Admin', 'Project Manager', 'Accounts Staff', 'Owner'] },
    { path: '/deliveries', title: 'Deliveries', roles: ['Construction Admin', 'Project Manager', 'Site Engineer', 'Procurement Staff', 'Supplier', 'Owner'] },
    { path: '/labour', title: 'Labour & Attendance', roles: ['Construction Admin', 'Project Manager', 'Site Engineer', 'Labour Supervisor', 'Owner'] },
    { path: '/expenses', title: 'Expenses Tracker', roles: ['Construction Admin', 'Project Manager', 'Accounts Staff', 'Owner'] },
    { path: '/crm', title: 'CRM CRM', roles: ['Construction Admin', 'Project Manager', 'Owner'] },
    { path: '/equipment', title: 'Equipment', roles: ['Construction Admin', 'Project Manager', 'Site Engineer', 'Owner'] },
    { path: '/reports', title: 'Reports System', roles: ['Construction Admin', 'Project Manager', 'Accounts Staff', 'Procurement Staff', 'Owner'] }
  ];

  // Filter routes based on user role
  const visibleItems = menuItems.filter(item => {
    if (item.roles === '*') return true;
    return hasRole(item.roles);
  });

  return (
    <aside style={styles.sidebar}>
      <div style={styles.brandArea}>
        <div style={styles.brandDetails}>
          <h1 style={styles.brandName}>BuildFlow</h1>
          <span style={styles.brandSub}>Vendor Portal</span>
        </div>
      </div>

      <div style={styles.userProfile}>
        <div style={styles.avatar}>
          {user.username.substring(0, 2).toUpperCase()}
        </div>
        <div style={styles.userInfo}>
          <div style={styles.username}>{user.username}</div>
          <div style={styles.userRole}>{user.role}</div>
        </div>
      </div>

      <nav style={styles.nav}>
        {visibleItems.map((item, index) => (
          <NavLink
            key={index}
            to={item.path}
            style={({ isActive }) => ({
              ...styles.navLink,
              ...(isActive ? styles.navLinkActive : {})
            })}
          >
            <span>{item.title}</span>
          </NavLink>
        ))}
      </nav>

      <div style={styles.footer}>
        <button onClick={logout} style={styles.logoutBtn}>
          Logout
        </button>
      </div>
    </aside>
  );
};

const styles = {
  sidebar: {
    width: '260px',
    backgroundColor: 'var(--bg-secondary)',
    borderRight: '1px solid var(--border-color)',
    display: 'flex',
    flexDirection: 'column',
    height: '100vh',
    position: 'sticky',
    top: 0,
    zIndex: 100
  },
  brandArea: {
    padding: '24px',
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
    borderBottom: '1px solid var(--border-color)'
  },
  brandIcon: {
    fontSize: '28px'
  },
  brandDetails: {
    display: 'flex',
    flexDirection: 'column'
  },
  brandName: {
    fontSize: '20px',
    fontFamily: 'var(--font-heading)',
    fontWeight: '700',
    color: 'var(--text-primary)',
    lineHeight: '1.2'
  },
  brandSub: {
    fontSize: '11px',
    color: 'var(--secondary)',
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: '0.05em'
  },
  userProfile: {
    padding: '20px 24px',
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
    background: 'var(--bg-tertiary)',
    borderBottom: '1px solid var(--border-color)'
  },
  avatar: {
    width: '40px',
    height: '40px',
    borderRadius: '50%',
    background: 'linear-gradient(135deg, var(--primary), var(--secondary))',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontWeight: '700',
    fontSize: '14px',
    color: 'white'
  },
  userInfo: {
    display: 'flex',
    flexDirection: 'column',
    minWidth: 0
  },
  username: {
    fontSize: '14px',
    fontWeight: '600',
    color: 'var(--text-primary)',
    whiteSpace: 'nowrap',
    overflow: 'hidden',
    textOverflow: 'ellipsis'
  },
  userRole: {
    fontSize: '11px',
    color: 'var(--text-secondary)'
  },
  nav: {
    padding: '20px 16px',
    flex: 1,
    overflowY: 'auto',
    display: 'flex',
    flexDirection: 'column',
    gap: '4px'
  },
  navLink: {
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
    padding: '12px 16px',
    borderRadius: '8px',
    fontSize: '14px',
    fontWeight: '500',
    color: 'var(--text-secondary)',
    transition: 'var(--transition-fast)'
  },
  navLinkActive: {
    color: 'var(--primary)',
    backgroundColor: 'rgba(37, 99, 235, 0.08)',
    borderLeft: '4px solid var(--primary)',
    fontWeight: '600'
  },
  navIcon: {
    fontSize: '16px'
  },
  footer: {
    padding: '20px 16px',
    borderTop: '1px solid var(--border-color)'
  },
  logoutBtn: {
    width: '100%',
    background: 'transparent',
    border: '1px solid rgba(239, 68, 68, 0.2)',
    color: 'var(--danger)',
    padding: '10px',
    borderRadius: '8px',
    cursor: 'pointer',
    fontSize: '14px',
    fontWeight: '600',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    transition: 'var(--transition-fast)'
  },
  toHover: {
    ':hover': {
      backgroundColor: 'rgba(239, 68, 68, 0.1)'
    }
  }
};

export default Sidebar;
