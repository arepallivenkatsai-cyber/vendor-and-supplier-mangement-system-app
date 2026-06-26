import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';

const Deliveries = () => {
  const { authFetch, hasRole } = useAuth();
  const [deliveries, setDeliveries] = useState([]);
  const [purchaseOrders, setPurchaseOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [error, setError] = useState('');

  // Form State
  const [deliveryId, setDeliveryId] = useState(''); // Challan Number
  const [selectedPoId, setSelectedPoId] = useState('');
  const [selectedMatId, setSelectedMatId] = useState('');
  const [quantity, setQuantity] = useState(0);
  const [deliveryDate, setDeliveryDate] = useState('');
  const [status, setStatus] = useState('Pending');
  const [vehicleNo, setVehicleNo] = useState('');
  const [qualityRemarks, setQualityRemarks] = useState('');

  // Helper arrays for form dropdown
  const [availableMaterials, setAvailableMaterials] = useState([]);

  const fetchData = async () => {
    setLoading(true);
    try {
      const delRes = await authFetch('/deliveries');
      const poRes = await authFetch('/purchase-orders');
      
      if (delRes.ok && poRes.ok) {
        const delData = await delRes.json();
        const poData = await poRes.json();
        
        setDeliveries(delData);
        // Only active approved POs can receive deliveries
        const activePOs = poData.filter(p => p.status === 'Approved');
        setPurchaseOrders(activePOs);
        
        if (activePOs.length > 0) {
          setSelectedPoId(activePOs[0].id);
          if (activePOs[0].items.length > 0) {
            setAvailableMaterials(activePOs[0].items);
            setSelectedMatId(activePOs[0].items[0].material_id);
          }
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

  // Update materials dropdown when selected PO changes
  useEffect(() => {
    const selectedPO = purchaseOrders.find(p => p.id === Number(selectedPoId));
    if (selectedPO && selectedPO.items.length > 0) {
      setAvailableMaterials(selectedPO.items);
      setSelectedMatId(selectedPO.items[0].material_id);
    } else {
      setAvailableMaterials([]);
      setSelectedMatId('');
    }
  }, [selectedPoId, purchaseOrders]);

  const openLogModal = () => {
    setDeliveryId('');
    setQuantity(0);
    setDeliveryDate(new Date().toISOString().substring(0, 10));
    setStatus('Pending');
    setVehicleNo('');
    setQualityRemarks('');
    setError('');
    setShowModal(true);
  };

  const handleCreateDelivery = async (e) => {
    e.preventDefault();
    setError('');
    const payload = {
      delivery_id: deliveryId,
      purchase_order_id: Number(selectedPoId),
      material_id: Number(selectedMatId),
      quantity: Number(quantity),
      delivery_date: deliveryDate,
      status,
      vehicle_no: vehicleNo,
      quality_remarks: qualityRemarks
    };

    try {
      const response = await authFetch('/deliveries', {
        method: 'POST',
        body: JSON.stringify(payload)
      });
      if (response.ok) {
        setShowModal(false);
        fetchData();
      } else {
        const data = await response.json();
        setError(data.message || 'Error creating delivery challan.');
      }
    } catch (err) {
      setError(err.message || 'Connection error.');
    }
  };

  const handleUpdateStatus = async (id, newStatus) => {
    let remarksInput = '';
    if (newStatus === 'Delivered') {
      const confirmMsg = 'Confirm receipt? This registers materials into site consumption and auto-closes the PO if fully delivered.';
      if (window.confirm(confirmMsg)) {
        const userRemarks = window.prompt('Enter final material quality / receipt remarks (optional):', 'Quality checked. Materials received in good condition.');
        if (userRemarks === null) return; // cancelled
        remarksInput = userRemarks;
      } else {
        return;
      }
    } else {
      const confirmMsg = `Mark status as ${newStatus}?`;
      if (!window.confirm(confirmMsg)) return;
    }

    try {
      const response = await authFetch(`/deliveries/${id}`, {
        method: 'PUT',
        body: JSON.stringify({ 
          status: newStatus,
          quality_remarks: remarksInput
        })
      });
      if (response.ok) {
        fetchData();
      }
    } catch (err) {
      alert(err.message);
    }
  };

  const canLog = hasRole(['Construction Admin', 'Site Engineer', 'Procurement Staff', 'Supplier']);
  const canReceive = hasRole(['Construction Admin', 'Site Engineer']);

  return (
    <div className="page-wrapper">
      <div className="page-header">
        <div className="page-title-area">
          <h2>Delivery Tracking Console</h2>
          <p>Monitor material dispatches, log delivery challans, and record site receipt checklists.</p>
        </div>
        {canLog && purchaseOrders.length > 0 && (
          <button className="btn btn-primary" onClick={openLogModal}>
            🚚 Log Dispatch Challan
          </button>
        )}
      </div>

      {purchaseOrders.length === 0 && !loading && (
        <div style={styles.warningBanner}>
          ⚠️ Notice: There are currently no APPROVED Purchase Orders available to log material deliveries against. 
          Approve POs in the "Purchase Orders" module.
        </div>
      )}

      {loading ? (
        <div style={{ padding: '80px', textAlign: 'center', color: 'var(--text-secondary)' }}>Loading shipments data...</div>
      ) : (
        <div className="glass-card" style={{ padding: 0 }}>
          <div className="table-container">
            <table className="custom-table">
              <thead>
                <tr>
                  <th>Challan No</th>
                  <th>PO Number</th>
                  <th>Material / Item</th>
                  <th>Quantity Shipped</th>
                  <th>Expected Delivery</th>
                  <th>Vehicle No</th>
                  <th>Recipient / Auditor</th>
                  <th>Status</th>
                  <th>Quality / Remarks</th>
                  <th style={{ textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {deliveries.map(d => (
                  <tr key={d.id}>
                    <td style={{ fontWeight: '700' }}>{d.delivery_id}</td>
                    <td style={{ fontWeight: '600' }}>{d.purchase_order_number}</td>
                    <td>{d.material_name}</td>
                    <td style={{ fontWeight: '700' }}>
                      {d.quantity.toLocaleString()} <span style={{ fontSize: '11px', color: 'var(--text-secondary)', fontWeight: 'normal' }}>{d.material_unit}</span>
                    </td>
                    <td>{new Date(d.delivery_date).toLocaleDateString()}</td>
                    <td style={{ fontWeight: '600', color: 'var(--primary)' }}>{d.vehicle_no || 'N/A'}</td>
                    <td>{d.received_by_name || 'System'}</td>
                    <td>
                      <span className={`badge ${
                        d.status === 'Delivered' ? 'badge-success' : 
                        d.status === 'Delayed' ? 'badge-danger' : 'badge-warning'
                      }`}>
                        {d.status}
                      </span>
                    </td>
                    <td style={{ fontSize: '12px', color: 'var(--text-secondary)', maxWidth: '180px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }} title={d.quality_remarks}>
                      {d.quality_remarks || 'N/A'}
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      <div style={{ display: 'inline-flex', gap: '8px' }}>
                        {d.status !== 'Delivered' && canReceive && (
                          <>
                            <button className="btn btn-primary" style={{ padding: '4px 10px', fontSize: '11px', backgroundColor: 'var(--success)' }} onClick={() => handleUpdateStatus(d.id, 'Delivered')}>
                              ✓ Received
                            </button>
                            <button className="btn btn-secondary" style={{ padding: '4px 10px', fontSize: '11px' }} onClick={() => handleUpdateStatus(d.id, 'Delayed')}>
                              ⚠️ Delay
                            </button>
                          </>
                        )}
                        {d.status === 'Delivered' && (
                          <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Verified receipt</span>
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

      {/* Challan Modal */}
      {showModal && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div className="modal-header">
              <h3>Log Dispatch Challan</h3>
              <button style={{ background: 'none', border: 'none', fontSize: '20px', cursor: 'pointer', color: 'var(--text-secondary)' }} onClick={() => setShowModal(false)}>✕</button>
            </div>
            <form onSubmit={handleCreateDelivery}>
              <div className="modal-body">
                {error && <div style={{ color: 'var(--danger)', marginBottom: '15px', fontSize: '13px' }}>{error}</div>}
                
                <div className="form-group">
                  <label className="form-label">Delivery / Challan Number</label>
                  <input className="form-input" type="text" placeholder="e.g. CHN-2026-9283" value={deliveryId} onChange={(e) => setDeliveryId(e.target.value)} required />
                </div>

                <div className="form-group">
                  <label className="form-label">Purchase Order (PO)</label>
                  <select className="form-input" value={selectedPoId} onChange={(e) => setSelectedPoId(e.target.value)} required>
                    {purchaseOrders.map(p => (
                      <option key={p.id} value={p.id}>{p.po_number} - {p.supplier_name}</option>
                    ))}
                  </select>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px' }}>
                  <div className="form-group">
                    <label className="form-label">Material Shipped</label>
                    <select className="form-input" value={selectedMatId} onChange={(e) => setSelectedMatId(e.target.value)} required>
                      {availableMaterials.map(m => (
                        <option key={m.material_id} value={m.material_id}>{m.material_name} (Max: {m.quantity})</option>
                      ))}
                    </select>
                  </div>
                  
                  <div className="form-group">
                    <label className="form-label">Quantity Shipped</label>
                    <input className="form-input" type="number" step="0.1" value={quantity} onChange={(e) => setQuantity(Number(e.target.value))} required />
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px' }}>
                  <div className="form-group">
                    <label className="form-label">Expected Date of Delivery</label>
                    <input className="form-input" type="date" value={deliveryDate} onChange={(e) => setDeliveryDate(e.target.value)} required />
                  </div>

                  <div className="form-group">
                    <label className="form-label">Initial Status</label>
                    <select className="form-input" value={status} onChange={(e) => setStatus(e.target.value)}>
                      <option value="Pending">Pending / Dispatched</option>
                      <option value="Delivered">Delivered</option>
                    </select>
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px' }}>
                  <div className="form-group">
                    <label className="form-label">Vehicle Registration Number</label>
                    <input className="form-input" type="text" placeholder="e.g. KA-03-HA-4592" value={vehicleNo} onChange={(e) => setVehicleNo(e.target.value)} />
                  </div>

                  <div className="form-group">
                    <label className="form-label">Dispatch / Quality Remarks</label>
                    <input className="form-input" type="text" placeholder="e.g. Material loaded ok" value={qualityRemarks} onChange={(e) => setQualityRemarks(e.target.value)} />
                  </div>
                </div>
              </div>
              
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Log Shipment</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

const styles = {
  warningBanner: {
    padding: '12px 20px',
    backgroundColor: 'rgba(245, 158, 11, 0.1)',
    color: 'var(--warning)',
    border: '1px solid rgba(245, 158, 11, 0.2)',
    borderRadius: '8px',
    fontSize: '13px',
    fontWeight: '500',
    lineHeight: '1.4',
    marginBottom: '20px'
  }
};

export default Deliveries;
