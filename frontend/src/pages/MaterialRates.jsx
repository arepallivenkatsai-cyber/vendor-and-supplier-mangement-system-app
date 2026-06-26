import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';

const MaterialRates = () => {
  const { authFetch, hasRole } = useAuth();
  const [rates, setRates] = useState([]);
  const [materials, setMaterials] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [aiRecs, setAiRecs] = useState([]);
  const [trends, setTrends] = useState([]);
  const [selectedTrendMatId, setSelectedTrendMatId] = useState('');
  
  const [loading, setLoading] = useState(true);
  const [showRateModal, setShowRateModal] = useState(false);
  const [showMaterialModal, setShowMaterialModal] = useState(false);
  const [error, setError] = useState('');

  // Form states - Rate update
  const [materialId, setMaterialId] = useState('');
  const [supplierId, setSupplierId] = useState('');
  const [currentRate, setCurrentRate] = useState(0);
  const [effectiveDate, setEffectiveDate] = useState('');

  // Form states - Material creation
  const [matName, setMatName] = useState('');
  const [matCategory, setMatCategory] = useState('');
  const [matUnit, setMatUnit] = useState('');
  const [matDesc, setMatDesc] = useState('');

  const fetchRatesData = async () => {
    setLoading(true);
    try {
      const ratesRes = await authFetch('/rates');
      const matRes = await authFetch('/rates/materials');
      const supRes = await authFetch('/suppliers');
      const aiRes = await authFetch('/rates/recommendation');
      
      if (ratesRes.ok && matRes.ok && supRes.ok && aiRes.ok) {
        const ratesData = await ratesRes.json();
        const matData = await matRes.json();
        const supData = await supRes.json();
        const aiData = await aiRes.json();
        
        setRates(ratesData);
        setMaterials(matData);
        setSuppliers(supData);
        setAiRecs(aiData);
        
        if (matData.length > 0) {
          setSelectedTrendMatId(matData[0].id);
          setMaterialId(matData[0].id);
        }
        if (supData.length > 0) {
          setSupplierId(supData[0].id);
        }
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const fetchTrends = async () => {
    if (!selectedTrendMatId) return;
    try {
      const response = await authFetch(`/rates/trends/${selectedTrendMatId}`);
      if (response.ok) {
        const data = await response.json();
        setTrends(data);
      }
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchRatesData();
  }, []);

  useEffect(() => {
    fetchTrends();
  }, [selectedTrendMatId]);

  const openAddRateModal = () => {
    setCurrentRate(0);
    setEffectiveDate(new Date().toISOString().substring(0, 10));
    setError('');
    setShowRateModal(true);
  };

  const openAddMaterialModal = () => {
    setMatName('');
    setMatCategory('Cement');
    setMatUnit('Bags');
    setMatDesc('');
    setError('');
    setShowMaterialModal(true);
  };

  const handleSaveRate = async (e) => {
    e.preventDefault();
    setError('');
    try {
      const response = await authFetch('/rates', {
        method: 'POST',
        body: JSON.stringify({
          material_id: Number(materialId),
          supplier_id: Number(supplierId),
          rate: Number(currentRate),
          effective_date: effectiveDate
        })
      });
      if (response.ok) {
        setShowRateModal(false);
        fetchRatesData();
      } else {
        const data = await response.json();
        setError(data.message || 'Error updating rate.');
      }
    } catch (err) {
      setError(err.message || 'Connection error.');
    }
  };

  const handleCreateMaterial = async (e) => {
    e.preventDefault();
    setError('');
    try {
      const response = await authFetch('/rates/materials', {
        method: 'POST',
        body: JSON.stringify({
          name: matName,
          category: matCategory,
          unit: matUnit,
          description: matDesc
        })
      });
      if (response.ok) {
        setShowMaterialModal(false);
        fetchRatesData();
      } else {
        const data = await response.json();
        setError(data.message || 'Error creating material.');
      }
    } catch (err) {
      setError(err.message || 'Connection error.');
    }
  };

  const canModify = hasRole(['Construction Admin', 'Procurement Staff']);

  return (
    <div className="page-wrapper">
      <div className="page-header">
        <div className="page-title-area">
          <h2>Material Pricing & Rate Tracker</h2>
          <p>Analyze construction material prices, log supplier rate variations, and view AI recommendations.</p>
        </div>
        
        <div style={{ display: 'flex', gap: '10px' }}>
          {canModify && (
            <>
              <button className="btn btn-secondary" onClick={openAddMaterialModal}>
                ➕ Create Material
              </button>
              <button className="btn btn-primary" onClick={openAddRateModal}>
                💵 Link Supplier Rate
              </button>
            </>
          )}
        </div>
      </div>

      {loading ? (
        <div style={{ padding: '80px', textAlign: 'center', color: 'var(--text-secondary)' }}>Compiling rates history...</div>
      ) : (
        <div className="page-grid-3">
          {/* AI Recommendation Panel */}
          <div className="glass-card" style={{ gridColumn: 'span 2' }}>
            <h3 style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              🧠 AI Smart Supplier Advisor
            </h3>
            <p style={{ color: 'var(--text-secondary)', marginBottom: '20px', fontSize: '13px' }}>
              Suggestions computed using Supplier Rating (30%) and Material Price rates (70%)
            </p>
            
            <div style={styles.recsGrid}>
              {aiRecs.map(rec => (
                <div key={rec.material_id} style={styles.recItem}>
                  <div>
                    <span style={styles.recCategory}>{rec.category}</span>
                    <h4 style={{ margin: '4px 0' }}>{rec.material_name}</h4>
                    <span style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
                      Recommend: <strong>{rec.best_supplier_name}</strong>
                    </span>
                  </div>
                  
                  <div style={{ textAlign: 'right' }}>
                    <div style={{ fontSize: '16px', fontWeight: '700', color: 'var(--success)' }}>
                      ₹{rec.best_rate.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      <span style={{ fontSize: '10px', color: 'var(--text-secondary)', fontWeight: 'normal' }}> / {rec.unit}</span>
                    </div>
                    <span className="badge badge-success" style={{ fontSize: '10px', marginTop: '6px' }}>
                      Score: {rec.score}/100
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Price Trend Graph */}
          <div className="glass-card">
            <h3>Price Trend History</h3>
            <p style={{ color: 'var(--text-secondary)', fontSize: '13px', marginBottom: '15px' }}>Line trend of historical pricing</p>
            
            <div className="form-group" style={{ marginBottom: '15px' }}>
              <select 
                className="form-input"
                value={selectedTrendMatId}
                onChange={(e) => setSelectedTrendMatId(e.target.value)}
              >
                {materials.map(m => (
                  <option key={m.id} value={m.id}>{m.name}</option>
                ))}
              </select>
            </div>

            <div style={{ height: '180px' }}>
              {trends.length === 0 ? (
                <div style={styles.emptyTrends}>No price history for trend line</div>
              ) : (
                <svg viewBox="0 0 300 150" style={{ width: '100%', height: '100%' }}>
                  {/* Grid Lines */}
                  <line x1="30" y1="20" x2="280" y2="20" stroke="rgba(255,255,255,0.03)" />
                  <line x1="30" y1="65" x2="280" y2="65" stroke="rgba(255,255,255,0.03)" />
                  <line x1="30" y1="110" x2="280" y2="110" stroke="rgba(255,255,255,0.08)" />

                  {/* Draw trendline paths */}
                  {trends.map((t, idx) => {
                    const color = idx === 0 ? 'var(--primary)' : idx === 1 ? 'var(--secondary)' : 'var(--success)';
                    const ratesList = t.history.map(h => h.rate);
                    const min = Math.min(...ratesList) * 0.9;
                    const max = Math.max(...ratesList) * 1.1;
                    const range = max - min || 1;

                    const points = t.history.map((h, i) => {
                      const x = 40 + i * 110;
                      const y = 110 - ((h.rate - min) / range) * 80;
                      return `${x},${y}`;
                    }).join(' ');

                    return (
                      <g key={idx}>
                        <polyline fill="none" stroke={color} strokeWidth="2.5" points={points} />
                        {t.history.map((h, i) => {
                          const x = 40 + i * 110;
                          const y = 110 - ((h.rate - min) / range) * 80;
                          return (
                            <circle key={i} cx={x} cy={y} r="3.5" fill="var(--bg-secondary)" stroke={color} strokeWidth="1.5" />
                          );
                        })}
                      </g>
                    );
                  })}
                  
                  {/* X Axis Labels */}
                  <text x="40" y="130" fill="var(--text-secondary)" fontSize="9" textAnchor="middle">Apr 26</text>
                  <text x="150" y="130" fill="var(--text-secondary)" fontSize="9" textAnchor="middle">May 26</text>
                  <text x="260" y="130" fill="var(--text-secondary)" fontSize="9" textAnchor="middle">Jun 26</text>
                </svg>
              )}
            </div>
            
            <div style={{ marginTop: '10px', fontSize: '11px', color: 'var(--text-secondary)' }}>
              Legend: {trends.map((t, idx) => (
                <span key={idx} style={{ marginRight: '10px' }}>
                  <span style={{ display: 'inline-block', width: '8px', height: '8px', borderRadius: '50%', backgroundColor: idx === 0 ? 'var(--primary)' : idx === 1 ? 'var(--secondary)' : 'var(--success)', marginRight: '4px' }}></span>
                  {t.supplier_name.split(' ')[0]}
                </span>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Main Material Link Rates List */}
      {!loading && (
        <div className="glass-card" style={{ padding: 0, marginTop: '30px' }}>
          <div className="table-container">
            <table className="custom-table">
              <thead>
                <tr>
                  <th>Material Name</th>
                  <th>Category</th>
                  <th>Supplier / Dealer</th>
                  <th>Current Price</th>
                  <th>Previous Price</th>
                  <th>Effective Date</th>
                </tr>
              </thead>
              <tbody>
                {rates.map(r => {
                  const diff = r.current_rate - r.previous_rate;
                  const percentDiff = r.previous_rate > 0 ? (diff / r.previous_rate) * 100 : 0;
                  
                  return (
                    <tr key={r.id}>
                      <td style={{ fontWeight: '600' }}>{r.material_name}</td>
                      <td>
                        <span className="badge badge-info" style={{ fontSize: '11px' }}>{r.category}</span>
                      </td>
                      <td>{r.supplier_name}</td>
                      <td style={{ fontWeight: '700' }}>
                        ₹{r.current_rate.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}{' '}
                        <span style={{ fontWeight: 'normal', fontSize: '11px', color: 'var(--text-secondary)' }}>/ {r.material_unit}</span>
                      </td>
                      <td>
                        {r.previous_rate > 0 ? (
                          <span>
                            ₹{r.previous_rate.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}{' '}
                            <span style={{ fontSize: '11px', color: diff > 0 ? 'var(--danger)' : 'var(--success)' }}>
                              {diff > 0 ? '▲' : '▼'} {Math.abs(percentDiff).toFixed(1)}%
                            </span>
                          </span>
                        ) : (
                          <span style={{ color: 'var(--text-muted)' }}>Initial setup</span>
                        )}
                      </td>
                      <td>{new Date(r.effective_date).toLocaleDateString()}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Supplier Rate Link Modal */}
      {showRateModal && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div className="modal-header">
              <h3>Link Supplier Rate</h3>
              <button style={styles.closeBtn} onClick={() => setShowRateModal(false)}>✕</button>
            </div>
            <form onSubmit={handleSaveRate}>
              <div className="modal-body">
                {error && <div style={{ color: 'var(--danger)', marginBottom: '15px', fontSize: '13px' }}>{error}</div>}
                
                <div className="form-group">
                  <label className="form-label">Material Name</label>
                  <select className="form-input" value={materialId} onChange={(e) => setMaterialId(e.target.value)} required>
                    {materials.map(m => (
                      <option key={m.id} value={m.id}>{m.name} ({m.unit})</option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label">Supplier Name</label>
                  <select className="form-input" value={supplierId} onChange={(e) => setSupplierId(e.target.value)} required>
                    {suppliers.map(s => (
                      <option key={s.id} value={s.id}>{s.name} ({s.company_name})</option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label">Current Supplier Rate (₹)</label>
                  <input className="form-input" type="number" step="0.01" value={currentRate} onChange={(e) => setCurrentRate(Number(e.target.value))} required />
                </div>

                <div className="form-group">
                  <label className="form-label">Effective Date</label>
                  <input className="form-input" type="date" value={effectiveDate} onChange={(e) => setEffectiveDate(e.target.value)} required />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowRateModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Save Rate Link</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Material Creation Modal */}
      {showMaterialModal && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div className="modal-header">
              <h3>Create Master Material</h3>
              <button style={styles.closeBtn} onClick={() => setShowMaterialModal(false)}>✕</button>
            </div>
            <form onSubmit={handleCreateMaterial}>
              <div className="modal-body">
                {error && <div style={{ color: 'var(--danger)', marginBottom: '15px', fontSize: '13px' }}>{error}</div>}
                
                <div className="form-group">
                  <label className="form-label">Material Name</label>
                  <input className="form-input" type="text" placeholder="e.g. Portland Slag Cement" value={matName} onChange={(e) => setMatName(e.target.value)} required />
                </div>

                <div className="form-group">
                  <label className="form-label">Category</label>
                  <select className="form-input" value={matCategory} onChange={(e) => setMatCategory(e.target.value)} required>
                    <option value="Cement">Cement</option>
                    <option value="Steel">Steel</option>
                    <option value="Aggregates">Aggregates</option>
                    <option value="Masonry">Masonry</option>
                    <option value="Electrical">Electrical</option>
                    <option value="Plumbing">Plumbing</option>
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label">Unit of Measure</label>
                  <select className="form-input" value={matUnit} onChange={(e) => setMatUnit(e.target.value)} required>
                    <option value="Bags">Bags</option>
                    <option value="Tons">Tons</option>
                    <option value="Brass">Brass</option>
                    <option value="Nos">Nos</option>
                    <option value="Meters">Meters</option>
                    <option value="Coils">Coils</option>
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label">Material Specifications (Optional)</label>
                  <textarea className="form-input" rows="2" value={matDesc} onChange={(e) => setMatDesc(e.target.value)}></textarea>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowMaterialModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Create Material</button>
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
  },
  recsGrid: {
    display: 'flex',
    flexDirection: 'column',
    gap: '12px'
  },
  recItem: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: '12px 16px',
    backgroundColor: 'rgba(255, 255, 255, 0.02)',
    borderRadius: '8px',
    border: '1px solid var(--border-color)',
    transition: 'var(--transition-fast)'
  },
  recCategory: {
    fontSize: '10px',
    fontWeight: '700',
    color: 'var(--secondary)',
    textTransform: 'uppercase',
    letterSpacing: '0.05em'
  },
  emptyTrends: {
    height: '150px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    color: 'var(--text-muted)',
    fontSize: '13px'
  }
};

export default MaterialRates;
