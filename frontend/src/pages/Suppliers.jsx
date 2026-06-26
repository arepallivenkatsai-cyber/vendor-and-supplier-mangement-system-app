import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';

const Suppliers = () => {
  const { authFetch, hasRole } = useAuth();
  const [activeSubTab, setActiveSubTab] = useState('directory'); // directory, compare
  const [suppliers, setSuppliers] = useState([]);
  const [materials, setMaterials] = useState([]);
  const [selectedMaterialId, setSelectedMaterialId] = useState('');
  const [comparisonList, setComparisonList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [compareLoading, setCompareLoading] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [modalMode, setModalMode] = useState('create');
  
  // Form fields
  const [currentId, setCurrentId] = useState(null);
  const [name, setName] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [contactPerson, setContactPerson] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [address, setAddress] = useState('');
  const [gstNumber, setGstNumber] = useState('');
  const [categories, setCategories] = useState('');
  const [rating, setRating] = useState(5.0);
  const [status, setStatus] = useState('Active');
  const [error, setError] = useState('');

  const fetchSuppliers = async () => {
    setLoading(true);
    try {
      const response = await authFetch('/suppliers');
      if (response.ok) {
        const data = await response.json();
        setSuppliers(data);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const fetchMaterials = async () => {
    try {
      const response = await authFetch('/rates/materials');
      if (response.ok) {
        const data = await response.json();
        setMaterials(data);
        if (data.length > 0) {
          setSelectedMaterialId(data[0].id);
        }
      }
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchSuppliers();
    fetchMaterials();
  }, []);

  const fetchComparison = async () => {
    if (!selectedMaterialId) return;
    setCompareLoading(true);
    try {
      const response = await authFetch(`/suppliers/compare?material_id=${selectedMaterialId}`);
      if (response.ok) {
        const data = await response.json();
        setComparisonList(data);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setCompareLoading(false);
    }
  };

  useEffect(() => {
    if (activeSubTab === 'compare') {
      fetchComparison();
    }
  }, [activeSubTab, selectedMaterialId]);

  const openCreateModal = () => {
    setModalMode('create');
    setName('');
    setCompanyName('');
    setContactPerson('');
    setPhone('');
    setEmail('');
    setAddress('');
    setGstNumber('');
    setCategories('');
    setRating(5.0);
    setStatus('Active');
    setError('');
    setShowModal(true);
  };

  const openEditModal = (sup) => {
    setModalMode('edit');
    setCurrentId(sup.id);
    setName(sup.name);
    setCompanyName(sup.company_name);
    setContactPerson(sup.contact_person || '');
    setPhone(sup.phone);
    setEmail(sup.email);
    setAddress(sup.address || '');
    setGstNumber(sup.gst_number || '');
    setCategories(sup.material_categories ? sup.material_categories.join(', ') : '');
    setRating(sup.rating);
    setStatus(sup.status);
    setError('');
    setShowModal(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setError('');
    const payload = {
      name,
      company_name: companyName,
      contact_person: contactPerson,
      phone,
      email,
      address,
      gst_number: gstNumber,
      material_categories: categories.split(',').map(c => c.trim()).filter(Boolean),
      rating: Number(rating),
      status
    };

    try {
      let response;
      if (modalMode === 'create') {
        response = await authFetch('/suppliers', {
          method: 'POST',
          body: JSON.stringify(payload)
        });
      } else {
        response = await authFetch(`/suppliers/${currentId}`, {
          method: 'PUT',
          body: JSON.stringify(payload)
        });
      }

      if (response.ok) {
        setShowModal(false);
        fetchSuppliers();
      } else {
        const data = await response.json();
        setError(data.message || 'Operation failed.');
      }
    } catch (err) {
      setError(err.message || 'Network error.');
    }
  };

  const canModify = hasRole(['Construction Admin', 'Procurement Staff']);

  return (
    <div className="page-wrapper">
      <div className="page-header">
        <div className="page-title-area">
          <h2>Vendor & Supplier Management</h2>
          <p>Maintain vendor profiles, compare material rates, and track delivery performance.</p>
        </div>
        
        <div style={styles.subTabGroup}>
          <button 
            style={{...styles.subTabBtn, ...(activeSubTab === 'directory' ? styles.subTabBtnActive : {})}}
            onClick={() => setActiveSubTab('directory')}
          >
            📋 Directory
          </button>
          <button 
            style={{...styles.subTabBtn, ...(activeSubTab === 'compare' ? styles.subTabBtnActive : {})}}
            onClick={() => setActiveSubTab('compare')}
          >
            ⚡ Comparison Matrix
          </button>
        </div>
      </div>

      {activeSubTab === 'directory' ? (
        <>
          <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '20px' }}>
            {canModify && (
              <button className="btn btn-primary" onClick={openCreateModal}>
                ➕ Add Supplier
              </button>
            )}
          </div>

          {loading ? (
            <div style={{ padding: '80px', textAlign: 'center', color: 'var(--text-secondary)' }}>Loading suppliers list...</div>
          ) : (
            <div className="stat-card-grid" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))' }}>
              {suppliers.map(sup => (
                <div className="glass-card" key={sup.id} style={styles.supCard}>
                  <div style={styles.supHeader}>
                    <div>
                      <h3 style={{ fontSize: '18px' }}>{sup.name}</h3>
                      <span style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>{sup.company_name}</span>
                    </div>
                    <span style={{ color: 'var(--warning)', fontWeight: '700', fontSize: '15px' }}>
                      ★ {sup.rating.toFixed(1)}
                    </span>
                  </div>
                  
                  <div style={styles.supBody}>
                    <div>📞 <strong>Phone:</strong> {sup.phone}</div>
                    <div>✉️ <strong>Email:</strong> {sup.email}</div>
                    <div>🏢 <strong>GST:</strong> {sup.gst_number || 'N/A'}</div>
                    <div style={{ marginTop: '10px' }}>
                      <strong>Materials:</strong>{' '}
                      {sup.material_categories.map((c, i) => (
                        <span key={i} className="badge badge-info" style={{ marginRight: '4px', fontSize: '10px' }}>{c}</span>
                      ))}
                    </div>
                  </div>

                  <div style={styles.supFooter}>
                    <span className={`badge ${sup.status === 'Active' ? 'badge-success' : 'badge-danger'}`}>{sup.status}</span>
                    {canModify && (
                      <button className="btn btn-secondary" style={{ padding: '4px 10px', fontSize: '12px' }} onClick={() => openEditModal(sup)}>
                        ✏️ Edit Profile
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      ) : (
        /* COMPARISON TAB */
        <div>
          <div className="glass-card" style={{ marginBottom: '20px', padding: '16px 20px' }}>
            <label style={{ fontWeight: '600', marginRight: '12px' }}>Compare Prices for Material Category:</label>
            <select 
              className="form-input" 
              style={{ width: '300px', display: 'inline-block' }}
              value={selectedMaterialId}
              onChange={(e) => setSelectedMaterialId(e.target.value)}
            >
              {materials.map(m => (
                <option key={m.id} value={m.id}>{m.name} ({m.unit})</option>
              ))}
            </select>
          </div>

          {compareLoading ? (
            <div style={{ padding: '60px', textAlign: 'center', color: 'var(--text-secondary)' }}>Computing rate comparison...</div>
          ) : comparisonList.length === 0 ? (
            <div className="glass-card" style={{ textAlign: 'center', padding: '40px', color: 'var(--text-secondary)' }}>
              No rates mapped for this material yet. Link rates in "Material Rates" page.
            </div>
          ) : (
            <div className="glass-card" style={{ padding: 0 }}>
              <div className="table-container">
                <table className="custom-table">
                  <thead>
                    <tr>
                      <th>Rank</th>
                      <th>Supplier Name</th>
                      <th>Company</th>
                      <th>Rating</th>
                      <th>GST Number</th>
                      <th>Current Rate</th>
                      <th>Delivery Accuracy</th>
                      <th>Total Orders Hist</th>
                      <th>Action recommendation</th>
                    </tr>
                  </thead>
                  <tbody>
                    {comparisonList.map((item, idx) => (
                      <tr key={item.supplier_id} style={{ borderLeft: idx === 0 ? '4px solid var(--success)' : 'none' }}>
                        <td style={{ fontWeight: '700' }}>#{idx + 1}</td>
                        <td style={{ fontWeight: '600' }}>{item.supplier_name}</td>
                        <td>{item.company_name}</td>
                        <td>
                          <span style={{ color: 'var(--warning)', fontWeight: '700' }}>★ {item.rating.toFixed(1)}</span>
                        </td>
                        <td>{item.gst_number}</td>
                        <td style={{ fontWeight: '700', color: idx === 0 ? 'var(--success)' : 'inherit' }}>
                          ₹{item.rate.toFixed(2)} <span style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>/ {item.unit}</span>
                        </td>
                        <td>
                          <div style={styles.accuracyWrap}>
                            <div style={{...styles.accuracyPct, width: `${item.delivery_accuracy_percent}%`, backgroundColor: item.delivery_accuracy_percent > 85 ? 'var(--success)' : 'var(--warning)' }}></div>
                            <span style={{ fontSize: '11px', marginLeft: '6px' }}>{item.delivery_accuracy_percent}%</span>
                          </div>
                        </td>
                        <td>{item.total_orders} POs</td>
                        <td>
                          {idx === 0 ? (
                            <span className="badge badge-success">✨ Best Price Option</span>
                          ) : item.delivery_accuracy_percent > 90 ? (
                            <span className="badge badge-info">⚡ High Reliability Option</span>
                          ) : (
                            <span style={{ color: 'var(--text-muted)' }}>Standard</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Form Modal */}
      {showModal && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div className="modal-header">
              <h3>{modalMode === 'create' ? 'Register Supplier' : 'Update Supplier profile'}</h3>
              <button style={{ background: 'none', border: 'none', fontSize: '20px', cursor: 'pointer', color: 'var(--text-secondary)' }} onClick={() => setShowModal(false)}>✕</button>
            </div>
            <form onSubmit={handleSave}>
              <div className="modal-body">
                {error && <div style={{ color: 'var(--danger)', marginBottom: '15px', fontSize: '13px' }}>{error}</div>}
                
                <div className="form-group">
                  <label className="form-label">Supplier Name</label>
                  <input className="form-input" type="text" value={name} onChange={(e) => setName(e.target.value)} required />
                </div>

                <div className="form-group">
                  <label className="form-label">Company Name</label>
                  <input className="form-input" type="text" value={companyName} onChange={(e) => setCompanyName(e.target.value)} required />
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px' }}>
                  <div className="form-group">
                    <label className="form-label">Contact Person</label>
                    <input className="form-input" type="text" value={contactPerson} onChange={(e) => setContactPerson(e.target.value)} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Phone Number</label>
                    <input className="form-input" type="text" value={phone} onChange={(e) => setPhone(e.target.value)} required />
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px' }}>
                  <div className="form-group">
                    <label className="form-label">Email Address</label>
                    <input className="form-input" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
                  </div>
                  <div className="form-group">
                    <label className="form-label">GST Registration Number</label>
                    <input className="form-input" type="text" value={gstNumber} onChange={(e) => setGstNumber(e.target.value)} />
                  </div>
                </div>

                <div className="form-group">
                  <label className="form-label">Material Categories Offered (Comma-separated)</label>
                  <input className="form-input" type="text" placeholder="Cement, Steel, Aggregates" value={categories} onChange={(e) => setCategories(e.target.value)} />
                </div>

                <div className="form-group">
                  <label className="form-label">Office Location Address</label>
                  <textarea className="form-input" rows="2" value={address} onChange={(e) => setAddress(e.target.value)}></textarea>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px' }}>
                  <div className="form-group">
                    <label className="form-label">Performance Rating (1.0 - 5.0)</label>
                    <input className="form-input" type="number" step="0.1" min="1.0" max="5.0" value={rating} onChange={(e) => setRating(Number(e.target.value))} required />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Status</label>
                    <select className="form-input" value={status} onChange={(e) => setStatus(e.target.value)}>
                      <option value="Active">Active</option>
                      <option value="Inactive">Inactive</option>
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

const styles = {
  subTabGroup: {
    display: 'flex',
    gap: '10px'
  },
  subTabBtn: {
    padding: '8px 16px',
    border: '1px solid var(--border-color)',
    background: 'none',
    color: 'var(--text-secondary)',
    fontWeight: '600',
    fontSize: '13px',
    cursor: 'pointer',
    borderRadius: '6px',
    transition: 'var(--transition-fast)'
  },
  subTabBtnActive: {
    backgroundColor: 'var(--primary)',
    color: 'white',
    borderColor: 'var(--primary)',
    boxShadow: '0 4px 6px -1px var(--primary-glow)'
  },
  supCard: {
    display: 'flex',
    flexDirection: 'column',
    justifyContent: 'space-between'
  },
  supHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    borderBottom: '1px solid var(--border-color)',
    paddingBottom: '12px',
    marginBottom: '12px'
  },
  supBody: {
    fontSize: '13px',
    color: 'var(--text-secondary)',
    display: 'flex',
    flexDirection: 'column',
    gap: '6px',
    flex: 1
  },
  supFooter: {
    marginTop: '16px',
    paddingTop: '12px',
    borderTop: '1px solid var(--border-color)',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center'
  },
  accuracyWrap: {
    display: 'flex',
    alignItems: 'center',
    width: '120px'
  },
  accuracyPct: {
    height: '6px',
    borderRadius: '3px',
    transition: 'width 0.3s ease'
  }
};

export default Suppliers;
