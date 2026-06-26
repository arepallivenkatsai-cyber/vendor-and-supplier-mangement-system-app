import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';

const Payments = () => {
  const { authFetch, hasRole } = useAuth();
  const [payments, setPayments] = useState([]);
  const [milestones, setMilestones] = useState([]);
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  
  // Payment edit modal state
  const [showPayModal, setShowPayModal] = useState(false);
  const [activePayment, setActivePayment] = useState(null);
  const [paidDate, setPaidDate] = useState('');
  const [paymentMode, setPaymentMode] = useState('Bank Transfer');
  const [error, setError] = useState('');

  // Milestone modal state
  const [showMilestoneModal, setShowMilestoneModal] = useState(false);
  const [selectedProjectId, setSelectedProjectId] = useState('');
  const [milestoneName, setMilestoneName] = useState('');
  const [milestoneAmount, setMilestoneAmount] = useState(0);
  const [milestoneDueDate, setMilestoneDueDate] = useState('');

  const fetchData = async () => {
    setLoading(true);
    try {
      const payRes = await authFetch('/payments');
      const mileRes = await authFetch('/milestones');
      const projRes = await authFetch('/projects');
      
      if (payRes.ok && mileRes.ok && projRes.ok) {
        const payData = await payRes.json();
        const mileData = await mileRes.json();
        const projData = await projRes.json();
        
        setPayments(payData);
        setMilestones(mileData);
        const activeProjs = projData.filter(p => p.status === 'Active');
        setProjects(activeProjs);
        if (activeProjs.length > 0) {
          setSelectedProjectId(activeProjs[0].id);
        } else {
          setSelectedProjectId('');
        }
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const openPayModal = (pay) => {
    setActivePayment(pay);
    setPaidDate(new Date().toISOString().substring(0, 10));
    setPaymentMode('Bank Transfer');
    setError('');
    setShowPayModal(true);
  };

  const handleProcessPayment = async (e) => {
    e.preventDefault();
    setError('');
    try {
      const response = await authFetch(`/payments/${activePayment.id}`, {
        method: 'PUT',
        body: JSON.stringify({
          status: 'Paid',
          paid_date: paidDate,
          payment_mode: paymentMode
        })
      });
      if (response.ok) {
        setShowPayModal(false);
        fetchData();
      } else {
        const data = await response.json();
        setError(data.message || 'Payment processing failed.');
      }
    } catch (err) {
      setError(err.message || 'Network error.');
    }
  };

  const openMilestoneModal = () => {
    setMilestoneName('');
    setMilestoneAmount(0);
    setMilestoneDueDate(new Date().toISOString().substring(0, 10));
    setError('');
    setShowMilestoneModal(true);
  };

  const handleCreateMilestone = async (e) => {
    e.preventDefault();
    setError('');
    try {
      const response = await authFetch('/milestones', {
        method: 'POST',
        body: JSON.stringify({
          project_id: Number(selectedProjectId),
          milestone_name: milestoneName,
          amount: Number(milestoneAmount),
          due_date: milestoneDueDate,
          status: 'Pending'
        })
      });
      if (response.ok) {
        setShowMilestoneModal(false);
        fetchData();
      } else {
        const data = await response.json();
        setError(data.message || 'Milestone logging failed.');
      }
    } catch (err) {
      setError(err.message || 'Network error.');
    }
  };

  const handleReleaseMilestone = async (id) => {
    if (window.confirm('Are you sure you want to mark this milestone as PAID?')) {
      try {
        const response = await authFetch(`/milestones/${id}`, {
          method: 'PUT',
          body: JSON.stringify({ status: 'Paid' })
        });
        if (response.ok) {
          fetchData();
        }
      } catch (err) {
        alert(err.message);
      }
    }
  };

  const canPay = hasRole(['Construction Admin', 'Accounts Staff']);
  const canSchedule = hasRole(['Construction Admin', 'Project Manager']);

  return (
    <div className="page-wrapper">
      <div className="page-header">
        <div className="page-title-area">
          <h2>Payments & Milestones Schedule</h2>
          <p>Authorize supplier invoice payments, log transactions, and schedule client billing milestones.</p>
        </div>
      </div>

      {loading ? (
        <div style={{ padding: '80px', textAlign: 'center', color: 'var(--text-secondary)' }}>Loading financial ledgers...</div>
      ) : (
        <div className="page-grid-2">
          {/* Section 1: Invoices */}
          <div className="glass-card" style={{ padding: '20px' }}>
            <h3 style={{ marginBottom: '15px' }}>Accounts Payable (Invoices)</h3>
            
            <div className="table-container">
              <table className="custom-table" style={{ fontSize: '13px' }}>
                <thead>
                  <tr>
                    <th>Invoice No</th>
                    <th>Supplier</th>
                    <th>Amount</th>
                    <th>Due Date</th>
                    <th>Status</th>
                    {canPay && <th style={{ textAlign: 'right' }}>Action</th>}
                  </tr>
                </thead>
                <tbody>
                  {payments.map(p => (
                    <tr key={p.id}>
                      <td style={{ fontWeight: '600' }}>{p.invoice_number}</td>
                      <td>{p.supplier_name}</td>
                      <td style={{ fontWeight: '700' }}>₹{p.amount.toLocaleString('en-IN')}</td>
                      <td>{new Date(p.due_date).toLocaleDateString()}</td>
                      <td>
                        <span className={`badge ${
                          p.status === 'Paid' ? 'badge-success' : 
                          p.status === 'Overdue' ? 'badge-danger' : 'badge-warning'
                        }`}>
                          {p.status}
                        </span>
                      </td>
                      {canPay && (
                        <td style={{ textAlign: 'right' }}>
                          {p.status !== 'Paid' ? (
                            <button className="btn btn-primary" style={{ padding: '4px 10px', fontSize: '11px' }} onClick={() => openPayModal(p)}>
                              💵 Pay
                            </button>
                          ) : (
                            <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>{p.payment_mode}</span>
                          )}
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Section 2: Milestone Schedule */}
          <div className="glass-card" style={{ padding: '20px' }}>
            <div className="flex-between" style={{ marginBottom: '15px' }}>
              <h3>Project Billing Milestones</h3>
              {canSchedule && (
                <button className="btn btn-secondary" style={{ padding: '5px 10px', fontSize: '12px' }} onClick={openMilestoneModal}>
                  ➕ New Milestone
                </button>
              )}
            </div>

            <div className="table-container">
              <table className="custom-table" style={{ fontSize: '13px' }}>
                <thead>
                  <tr>
                    <th>Milestone Name</th>
                    <th>Project</th>
                    <th>Amount</th>
                    <th>Due Date</th>
                    <th>Status</th>
                    {canSchedule && <th style={{ textAlign: 'right' }}>Action</th>}
                  </tr>
                </thead>
                <tbody>
                  {milestones.map(m => (
                    <tr key={m.id}>
                      <td style={{ fontWeight: '600' }}>{m.milestone_name}</td>
                      <td>{m.project_name}</td>
                      <td style={{ fontWeight: '700' }}>₹{m.amount.toLocaleString('en-IN')}</td>
                      <td>{new Date(m.due_date).toLocaleDateString()}</td>
                      <td>
                        <span className={`badge ${
                          m.status === 'Paid' ? 'badge-success' : 
                          m.status === 'Overdue' ? 'badge-danger' : 'badge-warning'
                        }`}>
                          {m.status}
                        </span>
                      </td>
                      {canSchedule && (
                        <td style={{ textAlign: 'right' }}>
                          {m.status !== 'Paid' && (
                            <button className="btn btn-secondary" style={{ padding: '4px 10px', fontSize: '11px' }} onClick={() => handleReleaseMilestone(m.id)}>
                              Release
                            </button>
                          )}
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Invoice Process Modal */}
      {showPayModal && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div className="modal-header">
              <h3>Process Invoice Payment</h3>
              <button style={{ background: 'none', border: 'none', fontSize: '20px', cursor: 'pointer', color: 'var(--text-secondary)' }} onClick={() => setShowPayModal(false)}>✕</button>
            </div>
            <form onSubmit={handleProcessPayment}>
              <div className="modal-body">
                {error && <div style={{ color: 'var(--danger)', marginBottom: '15px', fontSize: '13px' }}>{error}</div>}
                
                <div style={styles.invoiceSumCard}>
                  <div><strong>Invoice:</strong> {activePayment.invoice_number}</div>
                  <div><strong>Supplier:</strong> {activePayment.supplier_name}</div>
                  <div style={{ fontSize: '16px', fontWeight: '700', marginTop: '6px' }}>
                    Amount Due: <span style={{ color: 'var(--secondary)' }}>₹{activePayment.amount.toLocaleString('en-IN')}</span>
                  </div>
                </div>

                <div className="form-group">
                  <label className="form-label">Payment Date</label>
                  <input className="form-input" type="date" value={paidDate} onChange={(e) => setPaidDate(e.target.value)} required />
                </div>

                <div className="form-group">
                  <label className="form-label">Payment Mode</label>
                  <select className="form-input" value={paymentMode} onChange={(e) => setPaymentMode(e.target.value)} required>
                    <option value="Bank Transfer">Bank Transfer (NEFT/RTGS)</option>
                    <option value="UPI">UPI Transfer</option>
                    <option value="Cheque">Bank Cheque</option>
                    <option value="Cash">Cash Voucher</option>
                  </select>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowPayModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Submit Transaction</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Milestone Modal */}
      {showMilestoneModal && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div className="modal-header">
              <h3>Add Project Billing Milestone</h3>
              <button style={{ background: 'none', border: 'none', fontSize: '20px', cursor: 'pointer', color: 'var(--text-secondary)' }} onClick={() => setShowMilestoneModal(false)}>✕</button>
            </div>
            <form onSubmit={handleCreateMilestone}>
              <div className="modal-body">
                {error && <div style={{ color: 'var(--danger)', marginBottom: '15px', fontSize: '13px' }}>{error}</div>}
                
                <div className="form-group">
                  <label className="form-label">Project Site</label>
                  <select className="form-input" value={selectedProjectId} onChange={(e) => setSelectedProjectId(e.target.value)} required>
                    {projects.map(p => (
                      <option key={p.id} value={p.id}>{p.name}</option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label">Milestone Name / Stage</label>
                  <input className="form-input" type="text" placeholder="e.g. Slab Casting 3rd Floor" value={milestoneName} onChange={(e) => setMilestoneName(e.target.value)} required />
                </div>

                <div className="form-group">
                  <label className="form-label">Billing Amount (₹)</label>
                  <input className="form-input" type="number" value={milestoneAmount} onChange={(e) => setMilestoneAmount(Number(e.target.value))} required />
                </div>

                <div className="form-group">
                  <label className="form-label">Target Due Date</label>
                  <input className="form-input" type="date" value={milestoneDueDate} onChange={(e) => setMilestoneDueDate(e.target.value)} required />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowMilestoneModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Schedule Milestone</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

const styles = {
  invoiceSumCard: {
    backgroundColor: 'rgba(255, 255, 255, 0.02)',
    padding: '14px',
    borderRadius: '8px',
    border: '1px solid var(--border-color)',
    marginBottom: '20px',
    fontSize: '14px'
  }
};

export default Payments;
