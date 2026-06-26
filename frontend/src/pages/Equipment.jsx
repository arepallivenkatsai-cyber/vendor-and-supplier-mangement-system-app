import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';

const Equipment = () => {
  const { authFetch, hasRole } = useAuth();
  const [equipmentList, setEquipmentList] = useState([]);
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [modalMode, setModalMode] = useState('create');
  const [error, setError] = useState('');

  // Form State
  const [currentId, setCurrentId] = useState(null);
  const [name, setName] = useState('');
  const [model, setModel] = useState('');
  const [serialNumber, setSerialNumber] = useState('');
  const [projectId, setProjectId] = useState('');
  const [serviceDate, setServiceDate] = useState('');
  const [repairStatus, setRepairStatus] = useState('Available');
  const [usageHours, setUsageHours] = useState(0);

  const fetchData = async () => {
    setLoading(true);
    try {
      const eqRes = await authFetch('/equipment');
      const projRes = await authFetch('/projects');
      
      if (eqRes.ok && projRes.ok) {
        const eqData = await eqRes.json();
        const projData = await projRes.json();
        
        setEquipmentList(eqData);
        setProjects(projData.filter(p => p.status === 'Active'));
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

  const openCreateModal = () => {
    setModalMode('create');
    setName('');
    setModel('');
    setSerialNumber('');
    setProjectId(projects.length > 0 ? projects[0].id : '');
    setServiceDate(new Date().toISOString().substring(0, 10));
    setRepairStatus('Available');
    setUsageHours(0);
    setError('');
    setShowModal(true);
  };

  const openEditModal = (eq) => {
    setModalMode('edit');
    setCurrentId(eq.id);
    setName(eq.name);
    setModel(eq.model || '');
    setSerialNumber(eq.serial_number || '');
    setProjectId(eq.project_id || '');
    setServiceDate(eq.service_date || '');
    setRepairStatus(eq.repair_status);
    setUsageHours(eq.usage_hours);
    setError('');
    setShowModal(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setError('');
    const payload = {
      name,
      model,
      serial_number: serialNumber,
      project_id: projectId ? Number(projectId) : null,
      service_date: serviceDate || null,
      repair_status: repairStatus,
      usage_hours: Number(usageHours)
    };

    try {
      let response;
      if (modalMode === 'create') {
        response = await authFetch('/equipment', {
          method: 'POST',
          body: JSON.stringify(payload)
        });
      } else {
        response = await authFetch(`/equipment/${currentId}`, {
          method: 'PUT',
          body: JSON.stringify(payload)
        });
      }

      if (response.ok) {
        setShowModal(false);
        fetchData();
      } else {
        const data = await response.json();
        setError(data.message || 'Operation failed.');
      }
    } catch (err) {
      setError(err.message || 'Connection error.');
    }
  };

  const canModify = hasRole(['Construction Admin', 'Project Manager', 'Site Engineer']);

  // Check if service date is within 7 days
  const isServiceDueSoon = (dateStr) => {
    if (!dateStr) return false;
    const diffTime = new Date(dateStr) - new Date();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays >= 0 && diffDays <= 7;
  };

  return (
    <div className="page-wrapper">
      <div className="page-header">
        <div className="page-title-area">
          <h2>Equipment & Machinery Tracker</h2>
          <p>Monitor heavy equipment locations, check service log dates, and log active usage operating hours.</p>
        </div>
        {canModify && (
          <button className="btn btn-primary" onClick={openCreateModal}>
            ➕ Add Machinery
          </button>
        )}
      </div>

      {loading ? (
        <div style={{ padding: '80px', textAlign: 'center', color: 'var(--text-secondary)' }}>Loading equipment list...</div>
      ) : (
        <div className="glass-card" style={{ padding: 0 }}>
          <div className="table-container">
            <table className="custom-table">
              <thead>
                <tr>
                  <th>Equipment Name</th>
                  <th>Model Specs</th>
                  <th>Serial Number</th>
                  <th>Site Allocation</th>
                  <th>Next Service Date</th>
                  <th>Usage Hours</th>
                  <th>Repair Status</th>
                  {canModify && <th style={{ textAlign: 'right' }}>Actions</th>}
                </tr>
              </thead>
              <tbody>
                {equipmentList.map(eq => {
                  const dueSoon = isServiceDueSoon(eq.service_date);
                  return (
                    <tr key={eq.id}>
                      <td style={{ fontWeight: '600' }}>{eq.name}</td>
                      <td>{eq.model || 'N/A'}</td>
                      <td>{eq.serial_number || 'N/A'}</td>
                      <td>
                        <span className="badge badge-info" style={{ fontSize: '11px' }}>
                          {eq.project_name || 'Idle / Yard'}
                        </span>
                      </td>
                      <td style={{ color: dueSoon ? 'var(--warning)' : 'inherit', fontWeight: dueSoon ? '700' : 'normal' }}>
                        {eq.service_date ? (
                          <span>
                            {new Date(eq.service_date).toLocaleDateString()}{' '}
                            {dueSoon && <span title="Service due in under 7 days!">⚠️</span>}
                          </span>
                        ) : (
                          <span style={{ color: 'var(--text-muted)' }}>Not scheduled</span>
                        )}
                      </td>
                      <td>{eq.usage_hours.toLocaleString()} hrs</td>
                      <td>
                        <span className={`badge ${
                          eq.repair_status === 'Available' ? 'badge-success' : 
                          eq.repair_status === 'Under Maintenance' ? 'badge-warning' : 
                          eq.repair_status === 'Broken' ? 'badge-danger' : 'badge-info'
                        }`}>
                          {eq.repair_status}
                        </span>
                      </td>
                      {canModify && (
                        <td style={{ textAlign: 'right' }}>
                          <button className="btn btn-secondary" style={{ padding: '4px 10px', fontSize: '11px' }} onClick={() => openEditModal(eq)}>
                            ✏️ Update log
                          </button>
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Equipment Modal */}
      {showModal && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div className="modal-header">
              <h3>{modalMode === 'create' ? 'Register Heavy Machinery' : 'Update Equipment Log'}</h3>
              <button style={{ background: 'none', border: 'none', fontSize: '20px', cursor: 'pointer', color: 'var(--text-secondary)' }} onClick={() => setShowModal(false)}>✕</button>
            </div>
            <form onSubmit={handleSave}>
              <div className="modal-body">
                {error && <div style={{ color: 'var(--danger)', marginBottom: '15px', fontSize: '13px' }}>{error}</div>}
                
                <div className="form-group">
                  <label className="form-label">Equipment Name</label>
                  <input className="form-input" type="text" placeholder="e.g. Caterpillar Excavator 320D" value={name} onChange={(e) => setName(e.target.value)} required />
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px' }}>
                  <div className="form-group">
                    <label className="form-label">Model Specs</label>
                    <input className="form-input" type="text" placeholder="e.g. MC85B" value={model} onChange={(e) => setModel(e.target.value)} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Serial Number</label>
                    <input className="form-input" type="text" placeholder="e.g. CAT0320D" value={serialNumber} onChange={(e) => setSerialNumber(e.target.value)} required />
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px' }}>
                  <div className="form-group">
                    <label className="form-label">Site Allocation</label>
                    <select className="form-input" value={projectId} onChange={(e) => setProjectId(e.target.value)}>
                      <option value="">Idle / Warehouse Yard</option>
                      {projects.map(p => (
                        <option key={p.id} value={p.id}>{p.name}</option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Next Service Date</label>
                    <input className="form-input" type="date" value={serviceDate} onChange={(e) => setServiceDate(e.target.value)} />
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px' }}>
                  <div className="form-group">
                    <label className="form-label">Cumulative Usage Hours</label>
                    <input className="form-input" type="number" step="0.1" value={usageHours} onChange={(e) => setUsageHours(Number(e.target.value))} required />
                  </div>
                  
                  <div className="form-group">
                    <label className="form-label">Machinery Status</label>
                    <select className="form-input" value={repairStatus} onChange={(e) => setRepairStatus(e.target.value)} required>
                      <option value="Available">Available (Online)</option>
                      <option value="Under Maintenance">Under Maintenance (Offline)</option>
                      <option value="Broken">Broken (Requires Parts)</option>
                    </select>
                  </div>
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

export default Equipment;
