import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';

const Projects = () => {
  const { authFetch, hasRole } = useAuth();
  const [projects, setProjects] = useState([]);
  const [users, setUsers] = useState([]); // to select PM
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [modalMode, setModalMode] = useState('create'); // create, edit
  
  // Form State
  const [currentId, setCurrentId] = useState(null);
  const [name, setName] = useState('');
  const [clientName, setClientName] = useState('');
  const [location, setLocation] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [budget, setBudget] = useState(0);
  const [assignedStaffId, setAssignedStaffId] = useState('');
  const [status, setStatus] = useState('Planning');
  const [error, setError] = useState('');

  const fetchProjects = async () => {
    setLoading(true);
    try {
      const response = await authFetch('/projects');
      if (response.ok) {
        const data = await response.json();
        setProjects(data);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const fetchUsers = async () => {
    try {
      const response = await authFetch('/auth/users');
      if (response.ok) {
        const data = await response.json();
        // filter PMs and Admins
        setUsers(data.filter(u => u.role === 'Project Manager' || u.role === 'Construction Admin'));
      }
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchProjects();
    fetchUsers();
  }, []);

  const openCreateModal = () => {
    setModalMode('create');
    setName('');
    setClientName('');
    setLocation('');
    setStartDate('');
    setEndDate('');
    setBudget(0);
    setAssignedStaffId(users.length > 0 ? users[0].id : '');
    setStatus('Planning');
    setError('');
    setShowModal(true);
  };

  const openEditModal = (proj) => {
    setModalMode('edit');
    setCurrentId(proj.id);
    setName(proj.name);
    setClientName(proj.client_name);
    setLocation(proj.location);
    setStartDate(proj.start_date);
    setEndDate(proj.end_date || '');
    setBudget(proj.budget);
    setAssignedStaffId(proj.assigned_staff_id || '');
    setStatus(proj.status);
    setError('');
    setShowModal(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setError('');
    const payload = {
      name,
      client_name: clientName,
      location,
      start_date: startDate,
      end_date: endDate || null,
      budget: Number(budget),
      assigned_staff_id: assignedStaffId ? Number(assignedStaffId) : null,
      status
    };

    try {
      let response;
      if (modalMode === 'create') {
        response = await authFetch('/projects', {
          method: 'POST',
          body: JSON.stringify(payload)
        });
      } else {
        response = await authFetch(`/projects/${currentId}`, {
          method: 'PUT',
          body: JSON.stringify(payload)
        });
      }

      if (response.ok) {
        setShowModal(false);
        fetchProjects();
      } else {
        const data = await response.json();
        setError(data.message || 'Operation failed.');
      }
    } catch (err) {
      setError(err.message || 'Network error.');
    }
  };

  const handleArchive = async (proj) => {
    if (window.confirm(`Are you sure you want to archive project '${proj.name}'?`)) {
      try {
        const response = await authFetch(`/projects/${proj.id}`, {
          method: 'PUT',
          body: JSON.stringify({ ...proj, status: 'Archived' })
        });
        if (response.ok) {
          fetchProjects();
        }
      } catch (err) {
        alert(err.message);
      }
    }
  };

  const canModify = hasRole(['Construction Admin', 'Project Manager']);

  return (
    <div className="page-wrapper">
      <div className="page-header">
        <div className="page-title-area">
          <h2>Construction Sites & Projects</h2>
          <p>Configure, update, and manage construction project scopes and budgets.</p>
        </div>
        {canModify && (
          <button className="btn btn-primary" onClick={openCreateModal}>
            ➕ New Project
          </button>
        )}
      </div>

      {loading ? (
        <div style={{ padding: '80px', textAlign: 'center', color: 'var(--text-secondary)' }}>Loading project profiles...</div>
      ) : (
        <div className="glass-card" style={{ padding: 0 }}>
          <div className="table-container">
            <table className="custom-table">
              <thead>
                <tr>
                  <th>Project Name</th>
                  <th>Client</th>
                  <th>Location</th>
                  <th>Start Date</th>
                  <th>Budget</th>
                  <th>Assigned Manager</th>
                  <th>Status</th>
                  {canModify && <th style={{ textAlign: 'right' }}>Actions</th>}
                </tr>
              </thead>
              <tbody>
                {projects.map((proj) => (
                  <tr key={proj.id} style={{ opacity: proj.status === 'Archived' ? 0.5 : 1 }}>
                    <td style={{ fontWeight: '600' }}>{proj.name}</td>
                    <td>{proj.client_name}</td>
                    <td>{proj.location}</td>
                    <td>{new Date(proj.start_date).toLocaleDateString()}</td>
                    <td>₹{proj.budget.toLocaleString('en-IN')}</td>
                    <td>{proj.manager_name || 'Unassigned'}</td>
                    <td>
                      <span className={`badge ${
                        proj.status === 'Active' ? 'badge-success' : 
                        proj.status === 'Planning' ? 'badge-info' : 
                        proj.status === 'Completed' ? 'badge-success' : 'badge-warning'
                      }`}>
                        {proj.status}
                      </span>
                    </td>
                    {canModify && (
                      <td style={{ textAlign: 'right' }}>
                        <div style={{ display: 'inline-flex', gap: '8px' }}>
                          <button className="btn btn-secondary" style={{ padding: '5px 10px', fontSize: '12px' }} onClick={() => openEditModal(proj)}>
                            ✏️ Edit
                          </button>
                          {proj.status !== 'Archived' && (
                            <button className="btn btn-danger" style={{ padding: '5px 10px', fontSize: '12px' }} onClick={() => handleArchive(proj)}>
                              🗄️ Archive
                            </button>
                          )}
                        </div>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Project Form Modal */}
      {showModal && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div className="modal-header">
              <h3>{modalMode === 'create' ? 'Create Construction Project' : 'Edit Project Details'}</h3>
              <button style={styles.closeBtn} onClick={() => setShowModal(false)}>✕</button>
            </div>
            <form onSubmit={handleSave}>
              <div className="modal-body">
                {error && <div style={{ color: 'var(--danger)', marginBottom: '15px', fontSize: '13px' }}>{error}</div>}
                
                <div className="form-group">
                  <label className="form-label">Project Name</label>
                  <input className="form-input" type="text" value={name} onChange={(e) => setName(e.target.value)} required />
                </div>

                <div className="form-group">
                  <label className="form-label">Client Name</label>
                  <input className="form-input" type="text" value={clientName} onChange={(e) => setClientName(e.target.value)} required />
                </div>

                <div className="form-group">
                  <label className="form-label">Site Location Address</label>
                  <input className="form-input" type="text" value={location} onChange={(e) => setLocation(e.target.value)} required />
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px' }}>
                  <div className="form-group">
                    <label className="form-label">Start Date</label>
                    <input className="form-input" type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} required />
                  </div>
                  <div className="form-group">
                    <label className="form-label">End Date (Target)</label>
                    <input className="form-input" type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} />
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px' }}>
                  <div className="form-group">
                    <label className="form-label">Allocated Budget (₹)</label>
                    <input className="form-input" type="number" value={budget} onChange={(e) => setBudget(Number(e.target.value))} required />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Assigned Staff / PM</label>
                    <select className="form-input" value={assignedStaffId} onChange={(e) => setAssignedStaffId(e.target.value)}>
                      <option value="">Select Staff</option>
                      {users.map(u => (
                        <option key={u.id} value={u.id}>{u.username} ({u.role})</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="form-group">
                  <label className="form-label">Project Status</label>
                  <select className="form-input" value={status} onChange={(e) => setStatus(e.target.value)}>
                    <option value="Planning">Planning</option>
                    <option value="Active">Active</option>
                    <option value="Completed">Completed</option>
                    <option value="Archived">Archived</option>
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

const styles = {
  closeBtn: {
    background: 'none',
    border: 'none',
    fontSize: '20px',
    cursor: 'pointer',
    color: 'var(--text-secondary)'
  }
};

export default Projects;
