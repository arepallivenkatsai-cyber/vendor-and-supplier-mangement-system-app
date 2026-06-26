import React from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const ProtectedRoute = ({ children, allowedRoles }) => {
  const { user, loading, hasRole } = useAuth();

  if (loading) {
    return (
      <div style={{
        display: 'flex', 
        alignItems: 'center', 
        justifyContent: 'center', 
        height: '100vh',
        color: 'var(--text-secondary)'
      }}>
        Loading session...
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles && !hasRole(allowedRoles)) {
    return (
      <div style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '50px 20px',
        textAlign: 'center',
        height: '80vh',
        color: 'var(--text-primary)'
      }}>
        <div style={{ 
          fontSize: '60px', 
          color: 'var(--danger)',
          marginBottom: '20px'
        }}>
          ⚠️
        </div>
        <h2 style={{ marginBottom: '10px' }}>Access Denied</h2>
        <p style={{ color: 'var(--text-secondary)', maxWidth: '500px', marginBottom: '20px' }}>
          Your account role '{user.role}' is not authorized to access this section. 
          Please contact the administrator if you believe this is an error.
        </p>
        <button 
          className="btn btn-secondary"
          onClick={() => window.history.back()}
        >
          Go Back
        </button>
      </div>
    );
  }

  return children;
};

export default ProtectedRoute;
