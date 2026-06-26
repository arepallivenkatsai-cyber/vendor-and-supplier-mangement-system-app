import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';

const CRM = () => {
  const { authFetch, hasRole } = useAuth();
  const [enquiries, setEnquiries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [modalMode, setModalMode] = useState('create');
  const [error, setError] = useState('');

  // Form State
  const [currentId, setCurrentId] = useState(null);
  const [clientName, setClientName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [enquiryType, setEnquiryType] = useState('Commercial');
  const [message, setMessage] = useState('');
  const [followUpDate, setFollowUpDate] = useState('');
  const [status, setStatus] = useState('New');

  const fetchEnquiries = async () => {
    setLoading(true);
    try {
      const response = await authFetch('/crm');
      if (response.ok) {
        const data = await response.json();
        setEnquiries(data);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEnquiries();
  }, []);

  const openCreateModal = () => {
    setModalMode('create');
    setClientName('');
    setPhone('');
    setEmail('');
    setEnquiryType('Commercial');
    setMessage('');
    setFollowUpDate('');
    setStatus('New');
    setError('');
    setShowModal(true);
  };

  const openEditModal = (enq) => {
    setModalMode('edit');
    setCurrentId(enq.id);
    setClientName(enq.client_name);
    setPhone(enq.phone);
    setEmail(enq.email || '');
    setEnquiryType(enq.enquiry_type);
    setMessage(enq.message || '');
    setFollowUpDate(enq.follow_up_date || '');
    setStatus(enq.status);
    setError('');
    setShowModal(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setError('');
    const payload = {
      client_name: clientName,
      phone,
      email,
      enquiry_type: enquiryType,
      message,
      status,
      follow_up_date: followUpDate || null
    };

    try {
      let response;
      if (modalMode === 'create') {
        response = await authFetch('/crm', {
          method: 'POST',
          body: JSON.stringify(payload)
        });
      } else {
        response = await authFetch(`/crm/${currentId}`, {
          method: 'PUT',
          body: JSON.stringify(payload)
        });
      }

      if (response.ok) {
        setShowModal(false);
        fetchEnquiries();
      } else {
        const data = await response.json();
        setError(data.message || 'Operation failed.');
      }
    } catch (err) {
      setError(err.message || 'Connection error.');
    }
  };

  const canModify = hasRole(['Construction Admin', 'Project Manager']);

  return (
    <div className="page-wrapper">
      <div className="page-header">
        <div className="page-title-area">
          <h2>Client CRM CRM</h2>
          <p>Track prospective contracts, manage construction project inquiries, and schedule follow-ups.</p>
        </div>
        {canModify && (
          <button className="btn btn-primary" onClick={openCreateModal}>
            ➕ Add Inquiry
          </button>
        )}
      </div>

      {loading ? (
        <div style={{ padding: '80px', textAlign: 'center', color: 'var(--text-secondary)' }}>Loading client inquiries...</div>
      ) : (
        <div className="glass-card" style={{ padding: 0 }}>
          <div className="table-container">
            <table className="custom-table">
              <thead>
                <tr>
                  <th>Client Name</th>
                  <th>Phone Number</th>
                  <th>Email</th>
                  <th>Enquiry Class</th>
                  <th>Follow-Up Date</th>
                  <th>Message Summary</th>
                  <th>Status</th>
                  {canModify && <th style={{ textAlign: 'right' }}>Actions</th>}
                </tr>
              </thead>
              <tbody>
                {enquiries.map(enq => (
                  <tr key={enq.id}>
                    <td style={{ fontWeight: '600' }}>{enq.client_name}</td>
                    <td>{enq.phone}</td>
                    <td>{enq.email || 'N/A'}</td>
                    <td>
                      <span className="badge badge-info" style={{ fontSize: '11px' }}>{enq.enquiry_type}</span>
                    </td>
                    <td>
                      {enq.follow_up_date ? (
                        <span style={{ fontWeight: '500', color: new Date(enq.follow_up_date).toDateString() === new Date().toDateString() ? 'var(--warning)' : 'inherit' }}>
                          📅 {new Date(enq.follow_up_date).toLocaleDateString()}
                        </span>
                      ) : (
                        <span style={{ color: 'var(--text-muted)' }}>None</span>
                      )}
                    </td>
                    <td style={{ maxWidth: '200px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }} title={enq.message}>
                      {enq.message || 'No description'}
                    </td>
                    <td>
                      <span className={`badge ${
                        enq.status === 'Converted' ? 'badge-success' : 
                        enq.status === 'Lost' ? 'badge-danger' : 
                        enq.status === 'Contacted' ? 'badge-info' : 'badge-warning'
                      }`}>
                        {enq.status}
                      </span>
                    </td>
                    {canModify && (
                      <td style={{ textAlign: 'right' }}>
                        <button className="btn btn-secondary" style={{ padding: '4px 10px', fontSize: '11px' }} onClick={() => openEditModal(enq)}>
                          ✏️ Update status
                        </button>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* CRM Modal */}
      {showModal && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div className="modal-header">
              <h3>{modalMode === 'create' ? 'Add Client Inquiry' : 'Update Inquiry Status'}</h3>
              <button style={{ background: 'none', border: 'none', fontSize: '20px', cursor: 'pointer', color: 'var(--text-secondary)' }} onClick={() => setShowModal(false)}>✕</button>
            </div>
            <form onSubmit={handleSave}>
              <div className="modal-body">
                {error && <div style={{ color: 'var(--danger)', marginBottom: '15px', fontSize: '13px' }}>{error}</div>}
                
                <div className="form-group">
                  <label className="form-label">Client Name</label>
                  <input className="form-input" type="text" value={clientName} onChange={(e) => setClientName(e.target.value)} required />
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px' }}>
                  <div className="form-group">
                    <label className="form-label">Phone Number</label>
                    <input className="form-input" type="text" value={phone} onChange={(e) => setPhone(e.target.value)} required />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Email (Optional)</label>
                    <input className="form-input" type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px' }}>
                  <div className="form-group">
                    <label className="form-label">Enquiry Type</label>
                    <select className="form-input" value={enquiryType} onChange={(e) => setEnquiryType(e.target.value)} required>
                      <option value="Commercial">Commercial Project</option>
                      <option value="Residential">Residential Villa/Apts</option>
                      <option value="Renovation">Renovation & Repairs</option>
                      <option value="Consultation">Consultation / Survey</option>
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Follow-Up Date</label>
                    <input className="form-input" type="date" value={followUpDate} onChange={(e) => setFollowUpDate(e.target.value)} />
                  </div>
                </div>

                <div className="form-group">
                  <label className="form-label">Enquiry Message Details</label>
                  <textarea className="form-input" rows="3" value={message} onChange={(e) => setMessage(e.target.value)} placeholder="Type client structural details or specs..."></textarea>
                </div>

                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select className="form-input" value={status} onChange={(e) => setStatus(e.target.value)} required>
                    <option value="New">New Lead</option>
                    <option value="Contacted">Contacted / Quoted</option>
                    <option value="Converted">Converted (Closed Won)</option>
                    <option value="Lost">Lost (Closed Lost)</option>
                  </select>
                </div>
              </div>
              
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">{modalMode === 'create' ? 'Create' : 'Save Changes'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default CRM;
