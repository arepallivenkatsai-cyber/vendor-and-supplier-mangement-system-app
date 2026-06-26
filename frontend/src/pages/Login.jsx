import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const Login = () => {
  const { login } = useAuth();
  const navigate = useNavigate();
  
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!username || !password) {
      setError('Please fill in all fields.');
      return;
    }
    
    setError('');
    setSubmitting(true);
    
    try {
      await login(username, password);
      // Success -> navigate to dashboard
      navigate('/');
    } catch (err) {
      setError(err.message || 'Incorrect username or password. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div style={styles.loginContainer}>
      <div style={styles.leftPane}>
        <div style={styles.overlay}></div>
        <div style={styles.leftContent}>
          <div style={styles.logoBadge}>🏗️ BuildFlow Enterprise</div>
          <div style={styles.taglineArea}>
            <h1 style={styles.leftHeading}>Smart Procurement & Supplier Operations</h1>
            <p style={styles.leftPara}>
              Eliminate coordination over WhatsApp, spreadsheets, and manual call follow-ups. 
              Centralize vendor rates, materials, expenses, daily site attendance, and equipment schedules on one robust ledger.
            </p>
          </div>
          <div style={styles.leftFooter}>
            <span>Active Site Network: 14 Active Locations</span>
          </div>
        </div>
      </div>

      <div style={styles.rightPane}>
        <div style={styles.formCard}>
          <div style={styles.formHeader}>
            <h2 style={styles.formTitle}>Welcome back</h2>
            <p style={styles.formSub}>Log in to access your modules</p>
          </div>

          {error && (
            <div style={styles.errorAlert}>
              <span style={{ marginRight: '8px' }}>⚠️</span>
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label className="form-label" htmlFor="username">Username</label>
              <input
                id="username"
                className="form-input"
                type="text"
                placeholder="e.g. admin, procurement, supervisor"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                disabled={submitting}
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="password">Password</label>
              <input
                id="password"
                className="form-input"
                type="password"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                disabled={submitting}
                required
              />
            </div>

            <button 
              type="submit" 
              className="btn btn-primary" 
              style={{ width: '100%', marginTop: '10px', height: '45px' }}
              disabled={submitting}
            >
              {submitting ? 'Authenticating User...' : 'Sign In'}
            </button>
          </form>

          <div style={styles.demoCredits}>
            <h4>Default Test Credentials:</h4>
            <div style={styles.creditsGrid}>
              <div>Admin: <code>admin / admin123</code></div>
              <div>PM: <code>manager / manager123</code></div>
              <div>Site Eng: <code>engineer / engineer123</code></div>
              <div>Procurement: <code>procurement / procure123</code></div>
              <div>Accounts: <code>accounts / account123</code></div>
              <div>Supervisor: <code>supervisor / super123</code></div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

const styles = {
  loginContainer: {
    display: 'flex',
    minHeight: '100vh',
    width: '100vw',
    backgroundColor: 'var(--bg-primary)',
    color: 'var(--text-primary)'
  },
  leftPane: {
    flex: '1.2',
    position: 'relative',
    background: 'linear-gradient(135deg, #101827, #312e81)',
    display: 'flex',
    flexDirection: 'column',
    justifyContent: 'space-between',
    padding: '60px',
    boxSizing: 'border-box',
    overflow: 'hidden'
  },
  overlay: {
    position: 'absolute',
    top: 0, left: 0, right: 0, bottom: 0,
    background: 'radial-gradient(circle at 10% 10%, rgba(6, 182, 212, 0.15) 0%, transparent 50%)',
    zIndex: 1
  },
  leftContent: {
    position: 'relative',
    zIndex: 2,
    display: 'flex',
    flexDirection: 'column',
    justifyContent: 'space-between',
    height: '100%'
  },
  logoBadge: {
    fontSize: '20px',
    fontFamily: 'var(--font-heading)',
    fontWeight: '700',
    color: 'white'
  },
  taglineArea: {
    marginTop: '60px',
    marginBottom: '60px',
    maxWidth: '550px'
  },
  leftHeading: {
    fontSize: '44px',
    lineHeight: '1.15',
    color: 'white',
    fontFamily: 'var(--font-heading)',
    fontWeight: '800',
    marginBottom: '24px',
    letterSpacing: '-0.03em'
  },
  leftPara: {
    fontSize: '16px',
    lineHeight: '1.6',
    color: 'rgba(255, 255, 255, 0.7)'
  },
  leftFooter: {
    fontSize: '13px',
    color: 'var(--secondary)',
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: '0.08em'
  },
  rightPane: {
    flex: '1',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '40px',
    boxSizing: 'border-box',
    borderLeft: '1px solid var(--border-color)',
    background: 'radial-gradient(circle at 50% 50%, #0c1221 0%, #080b11 100%)'
  },
  formCard: {
    width: '100%',
    maxWidth: '420px',
    display: 'flex',
    flexDirection: 'column'
  },
  formHeader: {
    marginBottom: '32px'
  },
  formTitle: {
    fontSize: '32px',
    fontFamily: 'var(--font-heading)',
    fontWeight: '700',
    marginBottom: '8px'
  },
  formSub: {
    fontSize: '14px',
    color: 'var(--text-secondary)'
  },
  errorAlert: {
    padding: '12px 16px',
    backgroundColor: 'rgba(239, 68, 68, 0.1)',
    color: 'var(--danger)',
    border: '1px solid rgba(239, 68, 68, 0.2)',
    borderRadius: 'var(--radius-sm)',
    fontSize: '13px',
    fontWeight: '500',
    lineHeight: '1.4',
    marginBottom: '20px'
  },
  demoCredits: {
    marginTop: '35px',
    padding: '16px',
    backgroundColor: 'rgba(255,255,255,0.02)',
    borderRadius: 'var(--radius-md)',
    border: '1px solid var(--border-color)'
  },
  demoCreditsTitle: {
    fontSize: '12px',
    fontWeight: '700',
    marginBottom: '8px',
    color: 'var(--text-secondary)'
  },
  creditsGrid: {
    display: 'grid',
    gridTemplateColumns: '1fr',
    gap: '6px',
    fontSize: '12px',
    color: 'var(--text-secondary)'
  }
};

export default Login;
