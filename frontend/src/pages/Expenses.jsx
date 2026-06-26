import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';

const Expenses = () => {
  const { authFetch, hasRole } = useAuth();
  const [expenses, setExpenses] = useState([]);
  const [projects, setProjects] = useState([]);
  const [selectedProjectId, setSelectedProjectId] = useState('');
  const [analysis, setAnalysis] = useState(null);
  const [loading, setLoading] = useState(true);
  const [analysisLoading, setAnalysisLoading] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [error, setError] = useState('');

  // Form State
  const [projectId, setProjectId] = useState('');
  const [category, setCategory] = useState('Materials');
  const [amount, setAmount] = useState(0);
  const [date, setDate] = useState('');
  const [description, setDescription] = useState('');

  const fetchData = async () => {
    setLoading(true);
    try {
      const expRes = await authFetch('/expenses');
      const projRes = await authFetch('/projects');
      
      if (expRes.ok && projRes.ok) {
        const expData = await expRes.json();
        const projData = await projRes.json();
        
        setExpenses(expData);
        const activeProjs = projData.filter(p => p.status === 'Active');
        setProjects(activeProjs);
        
        if (activeProjs.length > 0) {
          setSelectedProjectId(activeProjs[0].id);
          setProjectId(activeProjs[0].id);
        }
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const fetchAnalysis = async () => {
    if (!selectedProjectId) return;
    setAnalysisLoading(true);
    try {
      const response = await authFetch(`/expenses/analysis/${selectedProjectId}`);
      if (response.ok) {
        const data = await response.json();
        setAnalysis(data);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setAnalysisLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  useEffect(() => {
    fetchAnalysis();
  }, [selectedProjectId]);

  const openLogModal = () => {
    setAmount(0);
    setDate(new Date().toISOString().substring(0, 10));
    setDescription('');
    setError('');
    setShowModal(true);
  };

  const handleCreateExpense = async (e) => {
    e.preventDefault();
    setError('');
    const payload = {
      project_id: Number(projectId),
      category,
      amount: Number(amount),
      date,
      description
    };

    try {
      const response = await authFetch('/expenses', {
        method: 'POST',
        body: JSON.stringify(payload)
      });
      const data = await response.json();
      
      if (response.ok) {
        if (data.budget_warning) {
          alert(`Warning: Expense recorded successfully, but has triggered a Project BUDGET OVERRUN warning!`);
        }
        setShowModal(false);
        fetchData();
        fetchAnalysis();
      } else {
        setError(data.message || 'Error recording expense.');
      }
    } catch (err) {
      setError(err.message || 'Connection error.');
    }
  };

  const canModify = hasRole(['Construction Admin', 'Project Manager', 'Accounts Staff']);

  // Pre-defined category colors for donut chart segments
  const categoryColors = {
    'Materials': 'var(--primary)',
    'Labour': 'var(--success)',
    'Fuel': 'var(--secondary)',
    'Permits': 'var(--warning)',
    'Utilities': '#e0f2fe',
    'Miscellaneous': '#6b7280'
  };

  return (
    <div className="page-wrapper">
      <div className="page-header">
        <div className="page-title-area">
          <h2>Construction Expense Tracker</h2>
          <p>Record site expenditures, classify cost categories, and review live budget utilization metrics.</p>
        </div>
        {canModify && (
          <button className="btn btn-primary" onClick={openLogModal}>
            💸 Record Expense
          </button>
        )}
      </div>

      {loading ? (
        <div style={{ padding: '80px', textAlign: 'center', color: 'var(--text-secondary)' }}>Loading expenses...</div>
      ) : (
        <div className="page-grid-3">
          {/* Donut Chart Analytics */}
          <div className="glass-card" style={{ gridColumn: 'span 2' }}>
            <div className="flex-between" style={{ marginBottom: '15px' }}>
              <h3>Budget Utilization & Analysis</h3>
              <select 
                className="form-input" 
                style={{ width: '220px', display: 'inline-block' }}
                value={selectedProjectId}
                onChange={(e) => setSelectedProjectId(e.target.value)}
              >
                {projects.map(p => (
                  <option key={p.id} value={p.id}>{p.name}</option>
                ))}
              </select>
            </div>

            {analysisLoading ? (
              <div style={{ padding: '40px', textAlign: 'center' }}>Analyzing budget data...</div>
            ) : !analysis || analysis.breakdown.length === 0 ? (
              <div style={styles.emptyChart}>No expenses registered for this project site.</div>
            ) : (
              <div style={styles.analysisBody}>
                {/* Custom SVG Donut Chart */}
                <div style={styles.donutWrapper}>
                  <svg width="180" height="180" viewBox="0 0 180 180">
                    <circle cx="90" cy="90" r="70" fill="transparent" stroke="var(--bg-tertiary)" strokeWidth="16" />
                    {(() => {
                      let currentOffset = 0;
                      return analysis.breakdown.map((item, idx) => {
                        const pct = item.percentage;
                        const strokeLength = (pct / 100) * 440; // 2 * pi * r = 2 * 3.14 * 70 = 439.6
                        const color = categoryColors[item.category] || '#6b7280';
                        const offset = 440 - currentOffset;
                        currentOffset += strokeLength;
                        
                        return (
                          <circle 
                            key={idx}
                            cx="90" 
                            cy="90" 
                            r="70" 
                            fill="transparent" 
                            stroke={color} 
                            strokeWidth="16" 
                            strokeDasharray={440}
                            strokeDashoffset={offset}
                            transform="rotate(-90 90 90)"
                          />
                        );
                      });
                    })()}
                    <text x="90" y="95" textAnchor="middle" fill="white" fontSize="18" fontWeight="700" fontFamily="var(--font-heading)">
                      {analysis.utilization_percentage}%
                    </text>
                  </svg>
                  
                  <div style={{ marginTop: '10px', fontSize: '12px' }}>
                    Spent: <span style={{ color: analysis.total_spent > analysis.budget ? 'var(--danger)' : 'var(--success)', fontWeight: '700' }}>₹{analysis.total_spent.toLocaleString('en-IN')}</span> of ₹{analysis.budget.toLocaleString('en-IN')}
                  </div>
                </div>

                {/* Categories Breakdown List */}
                <div style={styles.breakdownList}>
                  {analysis.breakdown.map((item, idx) => {
                    const color = categoryColors[item.category] || '#6b7280';
                    return (
                      <div key={idx} style={styles.breakdownItem}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <span style={{ display: 'inline-block', width: '12px', height: '12px', borderRadius: '4px', backgroundColor: color }}></span>
                          <strong>{item.category}</strong>
                        </div>
                        <div style={{ textAlign: 'right' }}>
                          <div>₹{item.amount.toLocaleString('en-IN')}</div>
                          <span style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>{item.percentage}%</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Direct expenses list */}
          <div className="glass-card" style={{ padding: 0 }}>
            <div style={{ padding: '20px', borderBottom: '1px solid var(--border-color)' }}>
              <h3>Expenses History Ledger</h3>
            </div>
            <div style={{ maxHeight: '350px', overflowY: 'auto' }}>
              <table className="custom-table" style={{ fontSize: '13px' }}>
                <thead>
                  <tr>
                    <th>Category</th>
                    <th>Site</th>
                    <th>Amount</th>
                    <th>Date</th>
                  </tr>
                </thead>
                <tbody>
                  {expenses.map(e => (
                    <tr key={e.id}>
                      <td style={{ fontWeight: '600' }}>{e.category}</td>
                      <td>{e.project_name.split(' ')[0]}</td>
                      <td style={{ fontWeight: '700', color: 'var(--danger)' }}>-₹{e.amount.toLocaleString('en-IN')}</td>
                      <td>{new Date(e.date).toLocaleDateString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Expense Logging Modal */}
      {showModal && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div className="modal-header">
              <h3>Record Project Expense</h3>
              <button style={{ background: 'none', border: 'none', fontSize: '20px', cursor: 'pointer', color: 'var(--text-secondary)' }} onClick={() => setShowModal(false)}>✕</button>
            </div>
            <form onSubmit={handleCreateExpense}>
              <div className="modal-body">
                {error && <div style={{ color: 'var(--danger)', marginBottom: '15px', fontSize: '13px' }}>{error}</div>}
                
                <div className="form-group">
                  <label className="form-label">Project Site Location</label>
                  <select className="form-input" value={projectId} onChange={(e) => setProjectId(e.target.value)} required>
                    {projects.map(p => (
                      <option key={p.id} value={p.id}>{p.name}</option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label">Expense Category</label>
                  <select className="form-input" value={category} onChange={(e) => setCategory(e.target.value)} required>
                    <option value="Materials">Materials Procurement</option>
                    <option value="Labour">Labour Wages</option>
                    <option value="Fuel">Fuel & Transport</option>
                    <option value="Permits">Permits & Licenses</option>
                    <option value="Utilities">Utilities & Power</option>
                    <option value="Miscellaneous">Miscellaneous / Contingency</option>
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label">Expense Amount (₹)</label>
                  <input className="form-input" type="number" step="0.01" value={amount} onChange={(e) => setAmount(Number(e.target.value))} required />
                </div>

                <div className="form-group">
                  <label className="form-label">Transaction Date</label>
                  <input className="form-input" type="date" value={date} onChange={(e) => setDate(e.target.value)} required />
                </div>

                <div className="form-group">
                  <label className="form-label">Expense Details Description</label>
                  <textarea className="form-input" rows="2" value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Provide invoice specs or voucher details..."></textarea>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Log Expense</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

const styles = {
  emptyChart: {
    height: '240px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    color: 'var(--text-muted)',
    fontSize: '14px',
    border: '1px dashed var(--border-color)',
    borderRadius: 'var(--radius-md)'
  },
  analysisBody: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-around',
    flexWrap: 'wrap',
    gap: '20px',
    marginTop: '20px'
  },
  donutWrapper: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center'
  },
  breakdownList: {
    flex: 1,
    minWidth: '220px',
    display: 'flex',
    flexDirection: 'column',
    gap: '8px'
  },
  breakdownItem: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: '8px 12px',
    backgroundColor: 'rgba(255, 255, 255, 0.01)',
    border: '1px solid var(--border-color)',
    borderRadius: '6px',
    fontSize: '13px'
  }
};

export default Expenses;
