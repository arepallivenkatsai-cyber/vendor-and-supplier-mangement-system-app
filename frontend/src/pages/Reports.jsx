import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';

const Reports = () => {
  const { authFetch } = useAuth();
  const [downloading, setDownloading] = useState('');

  const handleSecureDownload = async (endpoint, filename) => {
    setDownloading(filename);
    try {
      const response = await authFetch(endpoint);
      if (!response.ok) {
        throw new Error('Export download failed.');
      }
      
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      
      // Cleanup
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);
    } catch (err) {
      alert(err.message || 'Error downloading report.');
    } finally {
      setDownloading('');
    }
  };

  const reportCards = [
    {
      title: 'Suppliers & Performance Ledger',
      description: 'Vendor registry catalog containing contact profiles, material offerings, and evaluation rating points.',
      csvEndpoint: '/reports/suppliers/csv',
      csvFile: 'suppliers_performance_catalog.csv',
      pdfEndpoint: '/reports/suppliers/pdf',
      pdfFile: 'suppliers_performance_catalog.pdf'
    },
    {
      title: 'Purchase Orders Master Ledger',
      description: 'Aggregation of materials procurement orders matching site allocations, delivery dates, and status codes.',
      csvEndpoint: '/reports/purchase-orders/csv',
      csvFile: 'purchase_orders_master.csv',
      pdfEndpoint: '/reports/purchase-orders/pdf',
      pdfFile: 'purchase_orders_master.pdf'
    },
    {
      title: 'Accounts Payable & Invoices',
      description: 'Outlays register listing vendor billing invoices, outstanding dues, payment modes, and paid dates.',
      csvEndpoint: '/reports/payments/csv',
      csvFile: 'accounts_payable_register.csv',
      pdfEndpoint: '/reports/payments/pdf',
      pdfFile: 'accounts_payable_register.pdf'
    },
    {
      title: 'Construction Sites & Projects',
      description: 'Active worksites listing project client details, budget thresholds, and progress scheduling.',
      csvEndpoint: '/reports/projects/csv',
      csvFile: 'projects_summary_catalog.csv',
      pdfEndpoint: '/reports/projects/pdf',
      pdfFile: 'projects_summary_catalog.pdf'
    }
  ];

  return (
    <div className="page-wrapper">
      <div className="page-header">
        <div className="page-title-area">
          <h2>Reporting & Exports Center</h2>
          <p>Export operational ledgers, materials catalogs, financial statements, and payroll tables in secure PDF/CSV formats.</p>
        </div>
      </div>

      <div style={styles.grid}>
        {reportCards.map((rc, idx) => (
          <div key={idx} className="glass-card" style={styles.card}>
            <div style={styles.cardHeader}>
              <span style={styles.icon}>📊</span>
              <h3 style={{ fontSize: '18px' }}>{rc.title}</h3>
            </div>
            
            <p style={styles.description}>{rc.description}</p>
            
            <div style={styles.btnRow}>
              <button 
                className="btn btn-secondary" 
                style={styles.btn}
                onClick={() => handleSecureDownload(rc.csvEndpoint, rc.csvFile)}
                disabled={downloading !== ''}
              >
                📥 {downloading === rc.csvFile ? 'Exporting CSV...' : 'Download CSV'}
              </button>
              
              <button 
                className="btn btn-primary" 
                style={styles.btn}
                onClick={() => handleSecureDownload(rc.pdfEndpoint, rc.pdfFile)}
                disabled={downloading !== ''}
              >
                📄 {downloading === rc.pdfFile ? 'Exporting PDF...' : 'Download PDF'}
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

const styles = {
  grid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))',
    gap: '24px',
    marginTop: '10px'
  },
  card: {
    display: 'flex',
    flexDirection: 'column',
    justifyContent: 'space-between',
    minHeight: '200px'
  },
  cardHeader: {
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
    marginBottom: '10px'
  },
  icon: {
    fontSize: '24px'
  },
  description: {
    fontSize: '13.5px',
    lineHeight: '1.5',
    color: 'var(--text-secondary)',
    marginBottom: '20px',
    flex: 1
  },
  btnRow: {
    display: 'flex',
    gap: '12px'
  },
  btn: {
    flex: 1,
    padding: '10px',
    fontSize: '13px'
  }
};

export default Reports;
