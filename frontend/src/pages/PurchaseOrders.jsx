import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';

const PurchaseOrders = () => {
  const { authFetch, hasRole, user } = useAuth();
  const [purchaseOrders, setPurchaseOrders] = useState([]);
  const [projects, setProjects] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [materials, setMaterials] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [error, setError] = useState('');
  const [budgetWarning, setBudgetWarning] = useState('');

  // PO Creation Form State
  const [projectId, setProjectId] = useState('');
  const [supplierId, setSupplierId] = useState('');
  const [deliveryDate, setDeliveryDate] = useState('');
  const [poItems, setPoItems] = useState([{ material_id: '', quantity: 1, unit_price: 0 }]);

  const fetchData = async () => {
    setLoading(true);
    try {
      const poRes = await authFetch('/purchase-orders');
      const projRes = await authFetch('/projects');
      const supRes = await authFetch('/suppliers');
      const matRes = await authFetch('/rates/materials');
      
      if (poRes.ok && projRes.ok && supRes.ok && matRes.ok) {
        const poData = await poRes.json();
        const projData = await projRes.json();
        const supData = await supRes.json();
        const matData = await matRes.json();
        
        setPurchaseOrders(poData);
        setProjects(projData.filter(p => p.status === 'Active'));
        setSuppliers(supData.filter(s => s.status === 'Active'));
        setMaterials(matData);
        
        if (projData.length > 0) setProjectId(projData[0].id);
        if (supData.length > 0) setSupplierId(supData[0].id);
        if (matData.length > 0) {
          // Initialize first item
          setPoItems([{ material_id: matData[0].id, quantity: 1, unit_price: 0 }]);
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

  const openCreateModal = () => {
    setDeliveryDate(new Date().toISOString().substring(0, 10));
    setPoItems([{ material_id: materials.length > 0 ? materials[0].id : '', quantity: 1, unit_price: 0 }]);
    setError('');
    setBudgetWarning('');
    setShowModal(true);
  };

  const handleAddItemRow = () => {
    setPoItems([...poItems, { material_id: materials.length > 0 ? materials[0].id : '', quantity: 1, unit_price: 0 }]);
  };

  const handleRemoveItemRow = (index) => {
    const list = [...poItems];
    list.splice(index, 1);
    setPoItems(list);
  };

  const handleItemChange = (index, field, value) => {
    const list = [...poItems];
    list[index][field] = value;
    
    // Auto populate rate if material is chosen and supplier rate exists
    if (field === 'material_id' && supplierId) {
      // Find matching rate in the rates state of the component (if matching rate exists in DB)
      // For this sample, let's keep unit price customizable or query rates if needed.
    }
    setPoItems(list);
  };

  const calculateTotal = () => {
    return poItems.reduce((acc, curr) => acc + (curr.quantity * curr.unit_price), 0);
  };

  const handleCreatePO = async (e) => {
    e.preventDefault();
    setError('');
    setBudgetWarning('');

    const payload = {
      project_id: Number(projectId),
      supplier_id: Number(supplierId),
      delivery_date: deliveryDate,
      items: poItems.map(item => ({
        material_id: Number(item.material_id),
        quantity: Number(item.quantity),
        unit_price: Number(item.unit_price)
      }))
    };

    try {
      const response = await authFetch('/purchase-orders', {
        method: 'POST',
        body: JSON.stringify(payload)
      });
      const data = await response.json();
      
      if (response.ok) {
        if (data.budget_warning) {
          // Budget alert triggered, show warning but database is updated
          alert(`Warning: PO generated successfully but has triggered a Project BUDGET OVERRUN warning!`);
        }
        setShowModal(false);
        fetchData();
      } else {
        setError(data.message || 'Error creating purchase order.');
      }
    } catch (err) {
      setError(err.message || 'Connection error.');
    }
  };

  const handleApprove = async (id) => {
    if (window.confirm('Are you sure you want to APPROVE this purchase order? This will also log a pending invoice ledger item.')) {
      try {
        const response = await authFetch(`/purchase-orders/${id}/approve`, { method: 'POST' });
        if (response.ok) {
          fetchData();
        } else {
          const data = await response.json();
          alert(data.message || 'Approval failed.');
        }
      } catch (err) {
        alert(err.message);
      }
    }
  };

  const handleCancel = async (id) => {
    if (window.confirm('Are you sure you want to CANCEL this purchase order?')) {
      try {
        const response = await authFetch(`/purchase-orders/${id}/cancel`, { method: 'POST' });
        if (response.ok) {
          fetchData();
        }
      } catch (err) {
        alert(err.message);
      }
    }
  };

  const canCreate = hasRole(['Construction Admin', 'Project Manager', 'Procurement Staff']);
  const canApprove = hasRole(['Construction Admin', 'Project Manager']);

  return (
    <div className="page-wrapper">
      <div className="page-header">
        <div className="page-title-area">
          <h2>Purchase Orders Hub</h2>
          <p>Generate material procurement orders, verify site allocation budgets, and authorize pending shipments.</p>
        </div>
        {canCreate && (
          <button className="btn btn-primary" onClick={openCreateModal}>
            ➕ Generate PO
          </button>
        )}
      </div>

      {loading ? (
        <div style={{ padding: '80px', textAlign: 'center', color: 'var(--text-secondary)' }}>Loading PO ledger...</div>
      ) : (
        <div className="glass-card" style={{ padding: 0 }}>
          <div className="table-container">
            <table className="custom-table">
              <thead>
                <tr>
                  <th>PO Number</th>
                  <th>Project Site</th>
                  <th>Supplier Dealer</th>
                  <th>Total Cost</th>
                  <th>Scheduled Delivery</th>
                  <th>Creator</th>
                  <th>Status</th>
                  <th style={{ textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {purchaseOrders.map((po) => (
                  <tr key={po.id}>
                    <td style={{ fontWeight: '700' }}>{po.po_number}</td>
                    <td>{po.project_name}</td>
                    <td>{po.supplier_name}</td>
                    <td style={{ fontWeight: '700' }}>₹{po.total_cost.toLocaleString('en-IN')}</td>
                    <td>{new Date(po.delivery_date).toLocaleDateString()}</td>
                    <td>{po.created_by || 'System'}</td>
                    <td>
                      <span className={`badge ${
                        po.status === 'Approved' ? 'badge-success' : 
                        po.status === 'Pending Approval' ? 'badge-warning' : 
                        po.status === 'Completed' ? 'badge-success' : 'badge-danger'
                      }`}>
                        {po.status}
                      </span>
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      <div style={{ display: 'inline-flex', gap: '8px' }}>
                        {po.status === 'Pending Approval' && canApprove && (
                          <button className="btn btn-primary" style={{ padding: '4px 10px', fontSize: '11px', backgroundColor: 'var(--success)' }} onClick={() => handleApprove(po.id)}>
                            ✓ Approve
                          </button>
                        )}
                        {['Pending Approval', 'Approved'].includes(po.status) && canCreate && (
                          <button className="btn btn-danger" style={{ padding: '4px 10px', fontSize: '11px' }} onClick={() => handleCancel(po.id)}>
                            ✕ Cancel
                          </button>
                        )}
                        {po.status === 'Completed' && (
                          <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Fulfilled</span>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* PO Form Modal */}
      {showModal && (
        <div className="modal-overlay">
          <div className="modal-content" style={{ maxWidth: '650px' }}>
            <div className="modal-header">
              <h3>Generate Purchase Order</h3>
              <button style={{ background: 'none', border: 'none', fontSize: '20px', cursor: 'pointer', color: 'var(--text-secondary)' }} onClick={() => setShowModal(false)}>✕</button>
            </div>
            <form onSubmit={handleCreatePO}>
              <div className="modal-body" style={{ maxHeight: '60vh' }}>
                {error && <div style={{ color: 'var(--danger)', marginBottom: '15px', fontSize: '13px' }}>{error}</div>}
                
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px' }}>
                  <div className="form-group">
                    <label className="form-label">Project Site Location</label>
                    <select className="form-input" value={projectId} onChange={(e) => setProjectId(e.target.value)} required>
                      {projects.map(p => (
                        <option key={p.id} value={p.id}>{p.name}</option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Supplier Vendor</label>
                    <select className="form-input" value={supplierId} onChange={(e) => setSupplierId(e.target.value)} required>
                      {suppliers.map(s => (
                        <option key={s.id} value={s.id}>{s.name} ({s.company_name})</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="form-group">
                  <label className="form-label">Scheduled Target Delivery Date</label>
                  <input className="form-input" type="date" value={deliveryDate} onChange={(e) => setDeliveryDate(e.target.value)} required />
                </div>

                <div style={{ borderTop: '1px solid var(--border-color)', marginTop: '20px', paddingTop: '15px' }}>
                  <div className="flex-between" style={{ marginBottom: '10px' }}>
                    <h4 style={{ fontSize: '15px' }}>Material Order Lines</h4>
                    <button type="button" className="btn btn-secondary" style={{ padding: '4px 10px', fontSize: '12px' }} onClick={handleAddItemRow}>
                      ＋ Add Item
                    </button>
                  </div>

                  {poItems.map((item, idx) => (
                    <div key={idx} style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr auto', gap: '10px', alignItems: 'end', marginBottom: '10px' }}>
                      <div className="form-group" style={{ marginBottom: 0 }}>
                        {idx === 0 && <label className="form-label">Material Name</label>}
                        <select className="form-input" value={item.material_id} onChange={(e) => handleItemChange(idx, 'material_id', e.target.value)} required>
                          {materials.map(m => (
                            <option key={m.id} value={m.id}>{m.name} ({m.unit})</option>
                          ))}
                        </select>
                      </div>
                      
                      <div className="form-group" style={{ marginBottom: 0 }}>
                        {idx === 0 && <label className="form-label">Quantity</label>}
                        <input className="form-input" type="number" step="0.1" value={item.quantity} onChange={(e) => handleItemChange(idx, 'quantity', Number(e.target.value))} required />
                      </div>

                      <div className="form-group" style={{ marginBottom: 0 }}>
                        {idx === 0 && <label className="form-label">Price (₹)</label>}
                        <input className="form-input" type="number" step="0.01" value={item.unit_price} onChange={(e) => handleItemChange(idx, 'unit_price', Number(e.target.value))} required />
                      </div>

                      {poItems.length > 1 && (
                        <button type="button" className="btn btn-danger" style={{ padding: '8px 10px' }} onClick={() => handleRemoveItemRow(idx)}>
                          ✕
                        </button>
                      )}
                    </div>
                  ))}
                </div>

                <div style={{ borderTop: '1px solid var(--border-color)', marginTop: '20px', paddingTop: '15px', textAlign: 'right' }}>
                  <span style={{ fontSize: '16px', fontWeight: '700' }}>
                    Estimated Total Cost: <span style={{ color: 'var(--secondary)' }}>₹{calculateTotal().toLocaleString('en-IN')}</span>
                  </span>
                </div>
              </div>
              
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Submit PO</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default PurchaseOrders;
