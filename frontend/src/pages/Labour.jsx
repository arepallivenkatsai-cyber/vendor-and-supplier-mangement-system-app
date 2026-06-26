import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';

const Labour = () => {
  const { authFetch, hasRole } = useAuth();
  const [activeTab, setActiveTab] = useState('directory'); // directory, attendance, payroll
  const [labourList, setLabourList] = useState([]);
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  
  // Attendance Logging State
  const [attendanceDate, setAttendanceDate] = useState('');
  const [selectedProjectId, setSelectedProjectId] = useState('');
  const [attendanceSheet, setAttendanceSheet] = useState([]);

  // Payroll Reports State
  const [reportStart, setReportStart] = useState('');
  const [reportEnd, setReportEnd] = useState('');
  const [reportProjectId, setReportProjectId] = useState('');
  const [payrollReport, setPayrollReport] = useState([]);
  const [payrollLoading, setPayrollLoading] = useState(false);

  // Labour creation modal
  const [showModal, setShowModal] = useState(false);
  const [error, setError] = useState('');
  const [labName, setLabName] = useState('');
  const [labTrade, setLabTrade] = useState('Mason');
  const [labWage, setLabWage] = useState(0);
  const [labOvertime, setLabOvertime] = useState(0);

  const fetchData = async () => {
    setLoading(true);
    try {
      const labRes = await authFetch('/labour');
      const projRes = await authFetch('/projects');
      
      if (labRes.ok && projRes.ok) {
        const labData = await labRes.json();
        const projData = await projRes.json();
        
        setLabourList(labData);
        const activeProjs = projData.filter(p => p.status === 'Active');
        setProjects(activeProjs);
        
        if (activeProjs.length > 0) {
          setSelectedProjectId(activeProjs[0].id);
          setReportProjectId(activeProjs[0].id);
        }
        
        // Initialize attendance sheet local inputs
        setAttendanceSheet(labData.map(l => ({
          labour_id: l.id,
          name: l.name,
          trade: l.trade,
          status: 'Present',
          overtime_hours: 0
        })));
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
    setAttendanceDate(new Date().toISOString().substring(0, 10));
    setReportStart(new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().substring(0, 10));
    setReportEnd(new Date().toISOString().substring(0, 10));
  }, []);

  const handleCreateLabour = async (e) => {
    e.preventDefault();
    setError('');
    try {
      const response = await authFetch('/labour', {
        method: 'POST',
        body: JSON.stringify({
          name: labName,
          trade: labTrade,
          daily_wage: Number(labWage),
          overtime_rate: Number(labOvertime)
        })
      });
      if (response.ok) {
        setShowModal(false);
        fetchData();
      } else {
        const data = await response.json();
        setError(data.message || 'Error saving labourer profile.');
      }
    } catch (err) {
      setError(err.message || 'Network error.');
    }
  };

  const handleAttendanceChange = (index, field, value) => {
    const list = [...attendanceSheet];
    list[index][field] = value;
    setAttendanceSheet(list);
  };

  const handleSubmitAttendance = async () => {
    try {
      const response = await authFetch('/labour/attendance', {
        method: 'POST',
        body: JSON.stringify({
          project_id: Number(selectedProjectId),
          date: attendanceDate,
          attendance: attendanceSheet.map(a => ({
            labour_id: a.labour_id,
            status: a.status,
            overtime_hours: Number(a.overtime_hours)
          }))
        })
      });
      if (response.ok) {
        alert('Daily site attendance sheet logged successfully!');
      } else {
        const data = await response.json();
        alert(data.message || 'Submission failed.');
      }
    } catch (err) {
      alert(err.message);
    }
  };

  const fetchPayrollReport = async () => {
    setPayrollLoading(true);
    try {
      let url = `/labour/wage-report?start_date=${reportStart}&end_date=${reportEnd}`;
      if (reportProjectId) url += `&project_id=${reportProjectId}`;
      
      const response = await authFetch(url);
      if (response.ok) {
        const data = await response.json();
        setPayrollReport(data);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setPayrollLoading(false);
    }
  };

  useEffect(() => {
    if (activeTab === 'payroll') {
      fetchPayrollReport();
    }
  }, [activeTab, reportStart, reportEnd, reportProjectId]);

  const canModify = hasRole(['Construction Admin', 'Project Manager', 'Labour Supervisor']);

  return (
    <div className="page-wrapper">
      <div className="page-header">
        <div className="page-title-area">
          <h2>Labour & Daily Attendance</h2>
          <p>Maintain labourer roles, check in daily site attendance, and process monthly trade wages.</p>
        </div>
        
        <div style={styles.tabGroup}>
          <button 
            style={{...styles.tabBtn, ...(activeTab === 'directory' ? styles.tabBtnActive : {})}}
            onClick={() => setActiveTab('directory')}
          >
            👷 Directory
          </button>
          <button 
            style={{...styles.tabBtn, ...(activeTab === 'attendance' ? styles.tabBtnActive : {})}}
            onClick={() => setActiveTab('attendance')}
          >
            📝 Attendance Sheet
          </button>
          <button 
            style={{...styles.tabBtn, ...(activeTab === 'payroll' ? styles.tabBtnActive : {})}}
            onClick={() => setActiveTab('payroll')}
          >
            💵 Payroll Report
          </button>
        </div>
      </div>

      {loading ? (
        <div style={{ padding: '80px', textAlign: 'center', color: 'var(--text-secondary)' }}>Loading labour directories...</div>
      ) : (
        <>
          {/* TAB 1: DIRECTORY */}
          {activeTab === 'directory' && (
            <div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '20px' }}>
                {canModify && (
                  <button className="btn btn-primary" onClick={() => { setShowModal(true); setLabName(''); setError(''); }}>
                    ➕ Add Labourer
                  </button>
                )}
              </div>
              
              <div className="glass-card" style={{ padding: 0 }}>
                <div className="table-container">
                  <table className="custom-table">
                    <thead>
                      <tr>
                        <th>Labourer Name</th>
                        <th>Trade Skill</th>
                        <th>Daily Base Wage</th>
                        <th>Overtime (Hr)</th>
                        <th>Supervisor</th>
                        <th>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {labourList.map(l => (
                        <tr key={l.id}>
                          <td style={{ fontWeight: '600' }}>{l.name}</td>
                          <td>
                            <span className="badge badge-info" style={{ fontSize: '11px' }}>{l.trade}</span>
                          </td>
                          <td style={{ fontWeight: '700' }}>₹{l.daily_wage.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                          <td>₹{l.overtime_rate.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                          <td>{l.supervisor_name || 'System Default'}</td>
                          <td>
                            <span className="badge badge-success">{l.status}</span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: ATTENDANCE SHEET */}
          {activeTab === 'attendance' && (
            <div>
              <div className="glass-card" style={{ marginBottom: '20px', padding: '16px 20px', display: 'flex', gap: '20px', alignItems: 'end' }}>
                <div>
                  <label className="form-label">Active Project Site</label>
                  <select 
                    className="form-input" 
                    style={{ width: '220px' }}
                    value={selectedProjectId}
                    onChange={(e) => setSelectedProjectId(e.target.value)}
                  >
                    {projects.map(p => (
                      <option key={p.id} value={p.id}>{p.name}</option>
                    ))}
                  </select>
                </div>
                
                <div>
                  <label className="form-label">Attendance Date</label>
                  <input 
                    className="form-input" 
                    type="date"
                    style={{ width: '180px' }}
                    value={attendanceDate}
                    onChange={(e) => setAttendanceDate(e.target.value)}
                  />
                </div>
              </div>

              <div className="glass-card" style={{ padding: 0 }}>
                <div className="table-container">
                  <table className="custom-table">
                    <thead>
                      <tr>
                        <th>Labourer Name</th>
                        <th>Trade Skill</th>
                        <th>Attendance Status Check</th>
                        <th>Overtime Hours Log</th>
                      </tr>
                    </thead>
                    <tbody>
                      {attendanceSheet.map((item, idx) => (
                        <tr key={item.labour_id}>
                          <td style={{ fontWeight: '600' }}>{item.name}</td>
                          <td><span className="badge badge-info" style={{ fontSize: '11px' }}>{item.trade}</span></td>
                          <td>
                            <div style={{ display: 'flex', gap: '8px' }}>
                              <button 
                                type="button" 
                                className="btn" 
                                style={{
                                  padding: '5px 12px', 
                                  fontSize: '12px',
                                  backgroundColor: item.status === 'Present' ? 'var(--success)' : 'var(--bg-tertiary)',
                                  color: 'white'
                                }}
                                onClick={() => handleAttendanceChange(idx, 'status', 'Present')}
                              >
                                Present
                              </button>
                              <button 
                                type="button" 
                                className="btn" 
                                style={{
                                  padding: '5px 12px', 
                                  fontSize: '12px',
                                  backgroundColor: item.status === 'Half Day' ? 'var(--warning)' : 'var(--bg-tertiary)',
                                  color: 'white'
                                }}
                                onClick={() => handleAttendanceChange(idx, 'status', 'Half Day')}
                              >
                                Half Day
                              </button>
                              <button 
                                type="button" 
                                className="btn" 
                                style={{
                                  padding: '5px 12px', 
                                  fontSize: '12px',
                                  backgroundColor: item.status === 'Absent' ? 'var(--danger)' : 'var(--bg-tertiary)',
                                  color: 'white'
                                }}
                                onClick={() => handleAttendanceChange(idx, 'status', 'Absent')}
                              >
                                Absent
                              </button>
                            </div>
                          </td>
                          <td>
                            <input 
                              className="form-input" 
                              type="number" 
                              step="0.5" 
                              style={{ width: '80px' }}
                              value={item.overtime_hours}
                              onChange={(e) => handleAttendanceChange(idx, 'overtime_hours', Number(e.target.value))}
                              disabled={item.status === 'Absent'}
                            />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                
                {canModify && (
                  <div style={{ padding: '20px', textAlign: 'right' }}>
                    <button className="btn btn-primary" onClick={handleSubmitAttendance}>
                      💾 Submit Site Sheet
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 3: PAYROLL REPORT */}
          {activeTab === 'payroll' && (
            <div>
              <div className="glass-card" style={{ marginBottom: '20px', padding: '16px 20px', display: 'flex', gap: '20px', alignItems: 'end' }}>
                <div>
                  <label className="form-label">Project Site</label>
                  <select 
                    className="form-input" 
                    style={{ width: '220px' }}
                    value={reportProjectId}
                    onChange={(e) => setReportProjectId(e.target.value)}
                  >
                    <option value="">All Projects</option>
                    {projects.map(p => (
                      <option key={p.id} value={p.id}>{p.name}</option>
                    ))}
                  </select>
                </div>
                
                <div>
                  <label className="form-label">Billing Cycle Start</label>
                  <input className="form-input" type="date" value={reportStart} onChange={(e) => setReportStart(e.target.value)} />
                </div>
                
                <div>
                  <label className="form-label">Billing Cycle End</label>
                  <input className="form-input" type="date" value={reportEnd} onChange={(e) => setReportEnd(e.target.value)} />
                </div>
              </div>

              {payrollLoading ? (
                <div style={{ padding: '40px', textAlign: 'center' }}>Aggregating timecards...</div>
              ) : (
                <div className="glass-card" style={{ padding: 0 }}>
                  <div className="table-container">
                    <table className="custom-table">
                      <thead>
                        <tr>
                          <th>Labourer Name</th>
                          <th>Trade</th>
                          <th>Present Days</th>
                          <th>Half Days</th>
                          <th>Absent Days</th>
                          <th>Overtime (Hrs)</th>
                          <th>Total Wage Amount</th>
                        </tr>
                      </thead>
                      <tbody>
                        {payrollReport.map(rep => (
                          <tr key={rep.labour_id}>
                            <td style={{ fontWeight: '600' }}>{rep.labour_name}</td>
                            <td><span className="badge badge-info" style={{ fontSize: '11px' }}>{rep.trade}</span></td>
                            <td>{rep.days_present} days</td>
                            <td>{rep.days_half} days</td>
                            <td>{rep.days_absent} days</td>
                            <td>{rep.total_overtime_hours} hrs</td>
                            <td style={{ fontWeight: '700', color: 'var(--success)' }}>
                              ₹{rep.total_wage.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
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
        </>
      )}

      {/* Register Modal */}
      {showModal && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div className="modal-header">
              <h3>Register Labour Personnel</h3>
              <button style={{ background: 'none', border: 'none', fontSize: '20px', cursor: 'pointer', color: 'var(--text-secondary)' }} onClick={() => setShowModal(false)}>✕</button>
            </div>
            <form onSubmit={handleCreateLabour}>
              <div className="modal-body">
                {error && <div style={{ color: 'var(--danger)', marginBottom: '15px', fontSize: '13px' }}>{error}</div>}
                
                <div className="form-group">
                  <label className="form-label">Labourer Full Name</label>
                  <input className="form-input" type="text" placeholder="e.g. Raju Paswan" value={labName} onChange={(e) => setLabName(e.target.value)} required />
                </div>

                <div className="form-group">
                  <label className="form-label">Trade Designation Skill</label>
                  <select className="form-input" value={labTrade} onChange={(e) => setLabTrade(e.target.value)} required>
                    <option value="Mason">Mason / Bricklayer</option>
                    <option value="Helper">Helper / Excavator</option>
                    <option value="Electrician">Electrician</option>
                    <option value="Plumber">Plumber</option>
                    <option value="Bar Bender">Bar Bender / Steel Fitter</option>
                    <option value="Carpenter">Carpenter</option>
                  </select>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px' }}>
                  <div className="form-group">
                    <label className="form-label">Daily Base Wage (₹)</label>
                    <input className="form-input" type="number" value={labWage} onChange={(e) => setLabWage(Number(e.target.value))} required />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Overtime Rate per Hour (₹)</label>
                    <input className="form-input" type="number" value={labOvertime} onChange={(e) => setLabOvertime(Number(e.target.value))} required />
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Add Worker</button>
              </div>
            </form>
          </div>
        </div>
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
  }
};

export default Labour;
