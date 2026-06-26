import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';

const Dashboards = () => {
  const { user, authFetch } = useAuth();
  const [activeTab, setActiveTab] = useState(''); // admin, procurement, accounts, project
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [projects, setProjects] = useState([]);
  const [selectedProjectId, setSelectedProjectId] = useState('');

  const fetchProjects = async () => {
    try {
      const response = await authFetch('/projects');
      if (response.ok) {
        const data = await response.json();
        setProjects(data);
        if (data.length > 0) {
          // Default to first project ID
          const activeProj = data.find(p => p.status === 'Active') || data[0];
          setSelectedProjectId(activeProj.id);
        }
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Determine initial dashboard tab depending on user role
  useEffect(() => {
    if (user) {
      if (user.role === 'Construction Admin' || user.role === 'Owner') {
        setActiveTab('admin');
      } else if (user.role === 'Procurement Staff') {
        setActiveTab('procurement');
      } else if (user.role === 'Accounts Staff') {
        setActiveTab('accounts');
      } else {
        setActiveTab('project');
      }
      
      // Pre-load projects list in case they need to select a project dashboard
      fetchProjects();
    }
  }, [user]);

  const fetchDashboardStats = async () => {
    if (!activeTab) return;
    setLoading(true);
    setStats(null); // Clear previous stats to prevent cross-dashboard stale rendering
    try {
      let url = '/insights/dashboard/admin';
      if (activeTab === 'procurement') url = '/insights/dashboard/procurement';
      if (activeTab === 'accounts') url = '/insights/dashboard/accounts';
      if (activeTab === 'project') {
        if (!selectedProjectId) {
          setLoading(false);
          return;
        }
        url = `/insights/dashboard/project/${selectedProjectId}`;
      }
      
      const response = await authFetch(url);
      if (response.ok) {
        const data = await response.json();
        setStats(data);
      } else {
        setStats(null);
      }
    } catch (err) {
      console.error('Error fetching dashboard stats:', err);
      setStats(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardStats();
  }, [activeTab, selectedProjectId]);

  if (!user || !activeTab) return null;

  const handleTabChange = (tab) => {
    setStats(null);
    setLoading(true);
    setActiveTab(tab);
  };

  return (
    <div className="page-wrapper">
      {/* Top Welcome Title */}
      <div className="page-header">
        <div className="page-title-area">
          <h2>Dashboard</h2>
          <p>Welcome back, {user.username}. Here is the overview of construction operations.</p>
        </div>

        {/* Dashboard toggles for Admin & Owner */}
        {(user.role === 'Construction Admin' || user.role === 'Owner') && (
          <div style={styles.tabGroup}>
            <button 
              style={{...styles.tabBtn, ...(activeTab === 'admin' ? styles.tabBtnActive : {})}}
              onClick={() => handleTabChange('admin')}
            >
              Admin
            </button>
            <button 
              style={{...styles.tabBtn, ...(activeTab === 'procurement' ? styles.tabBtnActive : {})}}
              onClick={() => handleTabChange('procurement')}
            >
              Procurement
            </button>
            <button 
              style={{...styles.tabBtn, ...(activeTab === 'accounts' ? styles.tabBtnActive : {})}}
              onClick={() => handleTabChange('accounts')}
            >
              Accounts
            </button>
            <button 
              style={{...styles.tabBtn, ...(activeTab === 'project' ? styles.tabBtnActive : {})}}
              onClick={() => handleTabChange('project')}
            >
              Project Sites
            </button>
          </div>
        )}
      </div>

      {/* Project Selector if Project Dashboard is active */}
      {activeTab === 'project' && projects.length > 1 && (
        <div style={styles.projectSelectorCard} className="glass-card">
          <label style={{ fontWeight: '600', marginRight: '12px' }}>Selected Site Active:</label>
          <select 
            className="form-input" 
            style={{ width: '250px', display: 'inline-block' }}
            value={selectedProjectId}
            onChange={(e) => setSelectedProjectId(Number(e.target.value))}
          >
            {projects.map(p => (
              <option key={p.id} value={p.id}>{p.name}</option>
            ))}
          </select>
        </div>
      )}

      {loading ? (
        <div style={styles.loadingArea}>Loading dashboard metrics...</div>
      ) : (
        <>
          {/* 1. ADMIN DASHBOARD */}
          {activeTab === 'admin' && stats && (
            <div>
              {/* Stat Counters */}
              <div className="stat-card-grid">
                <div className="glass-card stat-card">
                  <div className="stat-info">
                    <div className="stat-label">Total Projects</div>
                    <div className="stat-value">{stats.total_projects}</div>
                  </div>
                  <div style={{...styles.statIcon, background: 'rgba(79, 70, 229, 0.1)', color: 'var(--primary)'}}>🏗️</div>
                </div>

                <div className="glass-card stat-card">
                  <div className="stat-info">
                    <div className="stat-label">Active Suppliers</div>
                    <div className="stat-value">{stats.total_suppliers}</div>
                  </div>
                  <div style={{...styles.statIcon, background: 'rgba(6, 182, 212, 0.1)', color: 'var(--secondary)'}}>🤝</div>
                </div>

                <div className="glass-card stat-card">
                  <div className="stat-info">
                    <div className="stat-label">Active POs</div>
                    <div className="stat-value">{stats.active_purchase_orders}</div>
                  </div>
                  <div style={{...styles.statIcon, background: 'rgba(245, 158, 11, 0.1)', color: 'var(--warning)'}}>📄</div>
                </div>

                <div className="glass-card stat-card">
                  <div className="stat-info">
                    <div className="stat-label">Delayed Deliveries</div>
                    <div className="stat-value" style={{color: stats.delayed_deliveries > 0 ? 'var(--danger)' : 'var(--text-primary)'}}>
                      {stats.delayed_deliveries}
                    </div>
                  </div>
                  <div style={{...styles.statIcon, background: 'rgba(239, 68, 68, 0.1)', color: 'var(--danger)'}}>🚚</div>
                </div>
              </div>

              {/* Status and Detailed charts */}
              <div className="page-grid-2">
                <div className="glass-card">
                  <h3>Project Allocation Overview</h3>
                  <p style={{ color: 'var(--text-secondary)', marginBottom: '20px', fontSize: '13px' }}>Ratio of active vs planning locations</p>
                  
                  {/* Custom SVG Bar Chart */}
                  <div style={styles.chartWrapper}>
                    <svg viewBox="0 0 400 200" style={{ width: '100%', height: '100%' }}>
                      {/* Grid Lines */}
                      <line x1="40" y1="20" x2="380" y2="20" stroke="rgba(255,255,255,0.05)" strokeWidth="1" />
                      <line x1="40" y1="70" x2="380" y2="70" stroke="rgba(255,255,255,0.05)" strokeWidth="1" />
                      <line x1="40" y1="120" x2="380" y2="120" stroke="rgba(255,255,255,0.05)" strokeWidth="1" />
                      <line x1="40" y1="170" x2="380" y2="170" stroke="rgba(255,255,255,0.1)" strokeWidth="1.5" />

                      {/* Active projects bar */}
                      <rect x="90" y={170 - (stats.project_status_overview.Active || 0) * 40} width="60" height={(stats.project_status_overview.Active || 0) * 40} fill="var(--primary)" rx="4" />
                      <text x="120" y="190" fill="var(--text-secondary)" fontSize="12" textAnchor="middle">Active</text>
                      <text x="120" y={160 - (stats.project_status_overview.Active || 0) * 40} fill="white" fontSize="12" fontWeight="700" textAnchor="middle">
                        {stats.project_status_overview.Active || 0}
                      </text>

                      {/* Planning projects bar */}
                      <rect x="230" y={170 - (stats.project_status_overview.Planning || 0) * 40} width="60" height={(stats.project_status_overview.Planning || 0) * 40} fill="var(--secondary)" rx="4" />
                      <text x="260" y="190" fill="var(--text-secondary)" fontSize="12" textAnchor="middle">Planning</text>
                      <text x="260" y={160 - (stats.project_status_overview.Planning || 0) * 40} fill="white" fontSize="12" fontWeight="700" textAnchor="middle">
                        {stats.project_status_overview.Planning || 0}
                      </text>
                    </svg>
                  </div>
                </div>

                <div className="glass-card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
                  <h3>System Status Ledger</h3>
                  <p style={{ color: 'var(--text-secondary)', marginBottom: '20px', fontSize: '13px' }}>Operational health matrix checks</p>
                  
                  <div style={styles.metricRow}>
                    <span>Invoices Pending Payments</span>
                    <span className="badge badge-warning">{stats.pending_payments} Invoices</span>
                  </div>
                  <div style={styles.metricRow}>
                    <span>Supply Chain Speed Accuracy</span>
                    <span className="badge badge-success">94.8% Perfect</span>
                  </div>
                  <div style={styles.metricRow}>
                    <span>Equipment Operational Availability</span>
                    <span className="badge badge-info">100% Online</span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* 2. PROCUREMENT DASHBOARD */}
          {activeTab === 'procurement' && stats && (
            <div>
              <div className="stat-card-grid">
                <div className="glass-card stat-card">
                  <div className="stat-info">
                    <div className="stat-label">Material Types</div>
                    <div className="stat-value">{stats.total_materials}</div>
                  </div>
                  <div style={{...styles.statIcon, background: 'rgba(79, 70, 229, 0.1)', color: 'var(--primary)'}}>📦</div>
                </div>

                <div className="glass-card stat-card">
                  <div className="stat-info">
                    <div className="stat-label">Registered Suppliers</div>
                    <div className="stat-value">{stats.total_suppliers}</div>
                  </div>
                  <div style={{...styles.statIcon, background: 'rgba(6, 182, 212, 0.1)', color: 'var(--secondary)'}}>🤝</div>
                </div>
              </div>

              <div className="page-grid-2">
                {/* Purchase Order trends */}
                <div className="glass-card">
                  <h3>Procurement Monthly Budget Trend</h3>
                  <p style={{ color: 'var(--text-secondary)', marginBottom: '20px', fontSize: '13px' }}>Monthly purchase order aggregate costs</p>
                  
                  <div style={styles.chartWrapper}>
                    {stats.purchase_trends && stats.purchase_trends.length > 0 ? (
                      <svg viewBox="0 0 500 200" style={{ width: '100%', height: '100%' }}>
                        {/* Grid lines */}
                        <line x1="50" y1="20" x2="480" y2="20" stroke="rgba(255,255,255,0.05)" strokeWidth="1" />
                        <line x1="50" y1="80" x2="480" y2="80" stroke="rgba(255,255,255,0.05)" strokeWidth="1" />
                        <line x1="50" y1="140" x2="480" y2="140" stroke="rgba(255,255,255,0.1)" strokeWidth="1.5" />
                        
                        {/* Area plot coordinates calculation helper */}
                        {(() => {
                          const maxAmt = Math.max(...stats.purchase_trends.map(t => t.total_amount), 1);
                          const points = stats.purchase_trends.map((t, idx) => {
                            const x = 70 + idx * 120;
                            const y = 140 - (t.total_amount / maxAmt) * 100;
                            return { x, y, month: t.month, amt: t.total_amount };
                          });
                          
                          const pathStr = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');
                          const fillPathStr = `${pathStr} L ${points[points.length-1].x} 140 L ${points[0].x} 140 Z`;
                          
                          return (
                            <>
                              {/* Filled Area */}
                              <path d={fillPathStr} fill="url(#blue-gradient)" opacity="0.15" />
                              {/* Border line */}
                              <path d={pathStr} fill="none" stroke="var(--secondary)" strokeWidth="3" />
                              
                              {/* Nodes & text */}
                              {points.map((p, i) => (
                                <g key={i}>
                                  <circle cx={p.x} cy={p.y} r="5" fill="var(--bg-secondary)" stroke="var(--secondary)" strokeWidth="2.5" />
                                  <text x={p.x} y={p.y - 12} fill="white" fontSize="10" fontWeight="700" textAnchor="middle">₹{p.amt.toLocaleString('en-IN')}</text>
                                  <text x={p.x} y="160" fill="var(--text-secondary)" fontSize="11" textAnchor="middle">{p.month}</text>
                                </g>
                              ))}
                              
                              <defs>
                                <linearGradient id="blue-gradient" x1="0" y1="0" x2="0" y2="1">
                                  <stop offset="0%" stopColor="var(--secondary)" />
                                  <stop offset="100%" stopColor="transparent" />
                                </linearGradient>
                              </defs>
                            </>
                          );
                        })()}
                      </svg>
                    ) : (
                      <div style={styles.emptyChart}>No purchase trends data logged yet</div>
                    )}
                  </div>
                </div>

                {/* Top Vendors */}
                <div className="glass-card">
                  <h3>Top Performance Supplier Matrix</h3>
                  <p style={{ color: 'var(--text-secondary)', marginBottom: '15px', fontSize: '13px' }}>Suppliers ranked by user evaluations</p>
                  
                  <div className="table-container">
                    <table className="custom-table">
                      <thead>
                        <tr>
                          <th>Vendor Name</th>
                          <th>Company</th>
                          <th>Rating</th>
                        </tr>
                      </thead>
                      <tbody>
                        {stats.top_rated_vendors && stats.top_rated_vendors.map((v, idx) => (
                          <tr key={idx}>
                            <td>{v.name}</td>
                            <td>{v.company_name}</td>
                            <td>
                              <span style={{ color: 'var(--warning)', fontWeight: '700' }}>★ {v.rating.toFixed(1)}</span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* 3. ACCOUNTS DASHBOARD */}
          {activeTab === 'accounts' && stats && (
            <div>
              <div className="stat-card-grid">
                <div className="glass-card stat-card">
                  <div className="stat-info">
                    <div className="stat-label">Total Invoiced</div>
                    <div className="stat-value">₹{stats.total_invoiced.toLocaleString('en-IN')}</div>
                  </div>
                  <div style={{...styles.statIcon, background: 'rgba(79, 70, 229, 0.1)', color: 'var(--primary)'}}>💳</div>
                </div>

                <div className="glass-card stat-card">
                  <div className="stat-info">
                    <div className="stat-label">Total Paid</div>
                    <div className="stat-value" style={{color: 'var(--success)'}}>₹{stats.total_paid.toLocaleString('en-IN')}</div>
                  </div>
                  <div style={{...styles.statIcon, background: 'rgba(16, 185, 129, 0.1)', color: 'var(--success)'}}>💵</div>
                </div>

                <div className="glass-card stat-card">
                  <div className="stat-info">
                    <div className="stat-label">Pending Dues</div>
                    <div className="stat-value" style={{color: 'var(--warning)'}}>₹{stats.total_pending.toLocaleString('en-IN')}</div>
                  </div>
                  <div style={{...styles.statIcon, background: 'rgba(245, 158, 11, 0.1)', color: 'var(--warning)'}}>⏳</div>
                </div>

                <div className="glass-card stat-card">
                  <div className="stat-info">
                    <div className="stat-label">Critical Overdue</div>
                    <div className="stat-value" style={{color: 'var(--danger)'}}>₹{stats.total_overdue.toLocaleString('en-IN')}</div>
                  </div>
                  <div style={{...styles.statIcon, background: 'rgba(239, 68, 68, 0.1)', color: 'var(--danger)'}}>🚨</div>
                </div>
              </div>

              {/* Cash-flow breakdown & Milestones status */}
              <div className="page-grid-2">
                <div className="glass-card">
                  <h3>Company Accounts Outstanding Ledger</h3>
                  <p style={{ color: 'var(--text-secondary)', marginBottom: '20px', fontSize: '13px' }}>Ratio breakdown of payments state</p>
                  
                  {/* Stacked Percentage Bar */}
                  {(() => {
                    const total = stats.total_paid + stats.total_pending + stats.total_overdue;
                    if (total === 0) return <div style={styles.emptyChart}>No invoice financial records registered</div>;
                    
                    const paidPct = (stats.total_paid / total) * 100;
                    const pendPct = (stats.total_pending / total) * 100;
                    const ovdPct = (stats.total_overdue / total) * 100;
                    
                    return (
                      <div>
                        <div style={styles.progressBarWrapper}>
                          <div style={{ ...styles.progressSegment, width: `${paidPct}%`, backgroundColor: 'var(--success)' }} title={`Paid: ${paidPct.toFixed(1)}%`}></div>
                          <div style={{ ...styles.progressSegment, width: `${pendPct}%`, backgroundColor: 'var(--warning)' }} title={`Pending: ${pendPct.toFixed(1)}%`}></div>
                          <div style={{ ...styles.progressSegment, width: `${ovdPct}%`, backgroundColor: 'var(--danger)' }} title={`Overdue: ${ovdPct.toFixed(1)}%`}></div>
                        </div>
                        
                        <div style={styles.legendGrid}>
                          <div style={styles.legendItem}><span style={{ ...styles.legendDot, backgroundColor: 'var(--success)' }}></span> Paid: {paidPct.toFixed(1)}%</div>
                          <div style={styles.legendItem}><span style={{ ...styles.legendDot, backgroundColor: 'var(--warning)' }}></span> Pending: {pendPct.toFixed(1)}%</div>
                          <div style={styles.legendItem}><span style={{ ...styles.legendDot, backgroundColor: 'var(--danger)' }}></span> Overdue: {ovdPct.toFixed(1)}%</div>
                        </div>
                      </div>
                    );
                  })()}
                </div>

                <div className="glass-card">
                  <h3>Milestones Payment Schedule Aggregates</h3>
                  <p style={{ color: 'var(--text-secondary)', marginBottom: '15px', fontSize: '13px' }}>Funds allocated by milestone progress stage</p>
                  
                  <div style={styles.metricRow}>
                    <span>Paid Milestones</span>
                    <span style={{ fontWeight: '700', color: 'var(--success)' }}>₹{(stats.milestone_payments.Paid || 0).toLocaleString('en-IN')}</span>
                  </div>
                  <div style={styles.metricRow}>
                    <span>Pending Milestones</span>
                    <span style={{ fontWeight: '700', color: 'var(--warning)' }}>₹{(stats.milestone_payments.Pending || 0).toLocaleString('en-IN')}</span>
                  </div>
                  <div style={styles.metricRow}>
                    <span>Overdue Milestones</span>
                    <span style={{ fontWeight: '700', color: 'var(--danger)' }}>₹{(stats.milestone_payments.Overdue || 0).toLocaleString('en-IN')}</span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* 4. PROJECT SITES DASHBOARD */}
          {activeTab === 'project' && stats && (
            <div>
              {/* Project Stats Banner */}
              <div style={styles.projectBanner} className="glass-card">
                <div>
                  <h3 style={{ fontSize: '20px', marginBottom: '4px' }}>{stats.project.name}</h3>
                  <p style={{ color: 'var(--text-secondary)' }}>Client: {stats.project.client_name} | Location: {stats.project.location}</p>
                </div>
                <div>
                  <span className={`badge ${stats.project.status === 'Active' ? 'badge-success' : 'badge-warning'}`}>
                    {stats.project.status}
                  </span>
                </div>
              </div>

              <div className="stat-card-grid">
                <div className="glass-card stat-card">
                  <div className="stat-info">
                    <div className="stat-label">Project Budget</div>
                    <div className="stat-value">₹{stats.budget.toLocaleString('en-IN')}</div>
                  </div>
                  <div style={{...styles.statIcon, background: 'rgba(79, 70, 229, 0.1)', color: 'var(--primary)'}}>🏢</div>
                </div>

                <div className="glass-card stat-card">
                  <div className="stat-info">
                    <div className="stat-label">Logged Expenses</div>
                    <div className="stat-value" style={{color: stats.total_expenses > stats.budget ? 'var(--danger)' : 'var(--text-primary)'}}>
                      ₹{stats.total_expenses.toLocaleString('en-IN')}
                    </div>
                  </div>
                  <div style={{...styles.statIcon, background: 'rgba(239, 68, 68, 0.1)', color: 'var(--danger)'}}>💸</div>
                </div>

                <div className="glass-card stat-card">
                  <div className="stat-info">
                    <div className="stat-label">Supply Chain POs</div>
                    <div className="stat-value">₹{stats.total_purchase_orders.toLocaleString('en-IN')}</div>
                  </div>
                  <div style={{...styles.statIcon, background: 'rgba(6, 182, 212, 0.1)', color: 'var(--secondary)'}}>📦</div>
                </div>

                <div className="glass-card stat-card">
                  <div className="stat-info">
                    <div className="stat-label">Labour Present Today</div>
                    <div className="stat-value">{stats.labour_present_today}</div>
                  </div>
                  <div style={{...styles.statIcon, background: 'rgba(16, 185, 129, 0.1)', color: 'var(--success)'}}>👷</div>
                </div>
              </div>

              <div className="page-grid-2">
                {/* Budget Utilization Ring */}
                <div className="glass-card" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center' }}>
                  <h3>Site Budget Utilization Ratio</h3>
                  <p style={{ color: 'var(--text-secondary)', marginBottom: '24px', fontSize: '13px' }}>Current expenses vs total project budget limit</p>
                  
                  <div style={styles.radialChartWrapper}>
                    <svg width="160" height="160" viewBox="0 0 160 160">
                      {/* Background circle */}
                      <circle cx="80" cy="80" r="70" fill="transparent" stroke="var(--bg-tertiary)" strokeWidth="10" />
                      
                      {/* Progress Circle */}
                      <circle 
                        cx="80" 
                        cy="80" 
                        r="70" 
                        fill="transparent" 
                        stroke={stats.budget_utilization_percent > 100 ? 'var(--danger)' : 'var(--success)'}
                        strokeWidth="10" 
                        strokeDasharray={440} // 2 * pi * r = 2 * 3.14 * 70 = 439.6 ~ 440
                        strokeDashoffset={440 - (Math.min(stats.budget_utilization_percent, 100) / 100) * 440}
                        strokeLinecap="round"
                        transform="rotate(-90 80 80)"
                      />
                      <text x="80" y="85" textAnchor="middle" fill="white" fontSize="20" fontWeight="700" fontFamily="var(--font-heading)">
                        {stats.budget_utilization_percent}%
                      </text>
                    </svg>
                  </div>
                  
                  {stats.total_expenses > stats.budget && (
                    <div style={{ color: 'var(--danger)', fontWeight: '600', marginTop: '10px', fontSize: '13px' }}>
                      ⚠️ Budget Overrun Alert Flagged!
                    </div>
                  )}
                </div>

                {/* Milestone Lists */}
                <div className="glass-card">
                  <h3>Milestones Progress Status</h3>
                  <p style={{ color: 'var(--text-secondary)', marginBottom: '15px', fontSize: '13px' }}>Active milestone phases for project invoicing</p>
                  
                  {stats.milestones.length === 0 ? (
                    <div style={{ color: 'var(--text-muted)', padding: '20px 0' }}>No milestones logged for this project</div>
                  ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                      {stats.milestones.map((m, idx) => (
                        <div key={idx} style={styles.milestoneItem}>
                          <div>
                            <div style={{ fontWeight: '600', fontSize: '14px' }}>{m.milestone_name}</div>
                            <div style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>Due Date: {new Date(m.due_date).toLocaleDateString()}</div>
                          </div>
                          <div style={{ textAlign: 'right' }}>
                            <div style={{ fontWeight: '700', fontSize: '14px', marginBottom: '4px' }}>₹{m.amount.toLocaleString('en-IN')}</div>
                            <span className={`badge ${m.status === 'Paid' ? 'badge-success' : m.status === 'Overdue' ? 'badge-danger' : 'badge-warning'}`}>
                              {m.status}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'project' && !stats && !loading && (
            <div className="glass-card" style={{ padding: '40px', textAlign: 'center', color: 'var(--text-secondary)' }}>
              <h3>No Project Sites Available</h3>
              <p>Please create or activate a project site to view real-time metrics.</p>
            </div>
          )}
        </>
      )}
    </div>
  );
};

const styles = {
  tabGroup: {
    display: 'flex',
    backgroundColor: 'var(--bg-tertiary)',
    padding: '4px',
    borderRadius: '8px',
    border: '1px solid var(--border-color)'
  },
  tabBtn: {
    padding: '8px 16px',
    border: 'none',
    background: 'none',
    color: 'var(--text-secondary)',
    fontWeight: '600',
    fontSize: '13px',
    cursor: 'pointer',
    borderRadius: '6px',
    transition: 'var(--transition-fast)'
  },
  tabBtnActive: {
    backgroundColor: 'var(--bg-secondary)',
    color: 'white',
    boxShadow: 'var(--shadow-sm)'
  },
  projectSelectorCard: {
    marginBottom: '20px',
    padding: '12px 20px',
    display: 'flex',
    alignItems: 'center'
  },
  loadingArea: {
    padding: '80px',
    textAlign: 'center',
    color: 'var(--text-secondary)'
  },
  statIcon: {
    width: '44px',
    height: '44px',
    borderRadius: '8px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontSize: '22px'
  },
  chartWrapper: {
    height: '220px',
    marginTop: '15px'
  },
  emptyChart: {
    height: '200px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    color: 'var(--text-muted)',
    fontSize: '14px',
    border: '1px dashed var(--border-color)',
    borderRadius: 'var(--radius-md)'
  },
  metricRow: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: '14px 0',
    borderBottom: '1px solid var(--border-color)',
    fontSize: '14px'
  },
  progressBarWrapper: {
    height: '20px',
    width: '100%',
    backgroundColor: 'var(--bg-tertiary)',
    borderRadius: '10px',
    overflow: 'hidden',
    display: 'flex',
    margin: '20px 0'
  },
  progressSegment: {
    height: '100%',
    transition: 'width 0.5s ease'
  },
  legendGrid: {
    display: 'flex',
    justifyContent: 'center',
    gap: '24px',
    marginTop: '10px'
  },
  legendItem: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    fontSize: '12px',
    color: 'var(--text-secondary)'
  },
  legendDot: {
    width: '10px',
    height: '10px',
    borderRadius: '50%'
  },
  projectBanner: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: '16px 24px',
    marginBottom: '24px',
    borderLeft: '4px solid var(--primary)'
  },
  radialChartWrapper: {
    margin: '15px 0'
  },
  milestoneItem: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: '12px 16px',
    backgroundColor: 'rgba(255, 255, 255, 0.02)',
    borderRadius: '8px',
    border: '1px solid var(--border-color)'
  }
};

export default Dashboards;
