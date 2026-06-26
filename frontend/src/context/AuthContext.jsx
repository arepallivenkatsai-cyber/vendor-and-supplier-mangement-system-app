import React, { createContext, useState, useEffect, useContext } from 'react';

const AuthContext = createContext(null);

const API_BASE_URL = 'http://localhost:5000/api';

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Reload credentials on mount
    const savedToken = localStorage.getItem('vm_token');
    const savedUser = localStorage.getItem('vm_user');
    
    if (savedToken && savedUser) {
      setToken(savedToken);
      setUser(JSON.parse(savedUser));
    }
    setLoading(false);
  }, []);

  const login = async (username, password) => {
    const response = await fetch(`${API_BASE_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password })
    });
    
    const resData = await response.json();
    
    if (!response.ok) {
      throw new Error(resData.message || 'Login failed. Please check credentials.');
    }
    
    setToken(resData.token);
    setUser(resData.user);
    localStorage.setItem('vm_token', resData.token);
    localStorage.setItem('vm_user', JSON.stringify(resData.user));
    return resData.user;
  };

  const logout = () => {
    setToken(null);
    setUser(null);
    localStorage.removeItem('vm_token');
    localStorage.removeItem('vm_user');
  };

  // Helper function to query the API with automated header injection
  const authFetch = async (endpoint, options = {}) => {
    const activeToken = token || localStorage.getItem('vm_token');
    
    const headers = {
      'Content-Type': 'application/json',
      ...options.headers,
    };
    
    if (activeToken) {
      headers['Authorization'] = `Bearer ${activeToken}`;
    }
    
    const url = endpoint.startsWith('http') ? endpoint : `${API_BASE_URL}${endpoint}`;
    
    const response = await fetch(url, {
      ...options,
      headers
    });
    
    if (response.status === 401) {
      // Token expired / Invalid token -> force logout
      logout();
      throw new Error('Session expired. Please log in again.');
    }
    
    return response;
  };

  const hasRole = (allowedRoles) => {
    if (!user) return false;
    if (typeof allowedRoles === 'string') {
      return user.role === allowedRoles;
    }
    return allowedRoles.includes(user.role);
  };

  return (
    <AuthContext.Provider value={{ user, token, login, logout, authFetch, hasRole, loading }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used inside an AuthProvider');
  }
  return context;
};
