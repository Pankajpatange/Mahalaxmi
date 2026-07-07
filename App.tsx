import React, { useState, useEffect } from 'react';
import { InvoiceProvider, useInvoice } from './state/InvoiceContext';
import { ClientSelector } from './components/ClientSelector';
import { ItemizedList } from './components/ItemizedList';
import { InvoiceMetaForm } from './components/InvoiceMetaForm';
import { LiveSummaryFooter } from './components/LiveSummaryFooter';
import { exportInvoicePDF } from './services/PDFService';
import { 
  FileText, 
  Plus, 
  Trash2, 
  Edit, 
  Share2, 
  Download, 
  CheckCircle, 
  Clock, 
  ArrowLeft, 
  Wallet,
  Sun,
  Moon
} from 'lucide-react';

const InvoiceAppContent: React.FC = () => {
  const { 
    invoices, 
    activeStep, 
    currentInvoice, 
    isEditing, 
    startNewInvoice, 
    editInvoice, 
    deleteInvoice,
    updateCurrentInvoice,
    setActiveStep,
    view,
    setView,
    theme,
    toggleTheme
  } = useInvoice();

  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
  const [isInstallable, setIsInstallable] = useState(false);

  useEffect(() => {
    const handleBeforeInstallPrompt = (e: any) => {
      // Prevent default browser install dialog
      e.preventDefault();
      // Cache the prompt event
      setDeferredPrompt(e);
      // Toggle button visibility
      setIsInstallable(true);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);

    // If app is already run as installed, hide button
    if (window.matchMedia('(display-mode: standalone)').matches) {
      setIsInstallable(false);
    }

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    };
  }, []);

  const handleInstallApp = async () => {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    console.log(`PWA installer decision: ${outcome}`);
    setDeferredPrompt(null);
    setIsInstallable(false);
  };

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  const handleBackToDashboard = () => {
    if (confirm('Are you sure you want to go back to the dashboard? Any unsaved changes to this invoice will be lost.')) {
      setView('dashboard');
    }
  };

  // Calculations for dashboard summary cards
  const totalInvoices = invoices.length;
  const paidInvoices = invoices.filter(inv => inv.isPaid).length;
  const pendingInvoices = totalInvoices - paidInvoices;
  
  const totalRevenue = invoices.reduce((acc, inv) => {
    const totals = inv.lineItems.reduce((sum, item) => sum + (item.quantity * item.rate * (1 + item.taxPercentage/100)), 0);
    return acc + totals;
  }, 0);

  const pendingRevenue = invoices
    .filter(inv => !inv.isPaid)
    .reduce((acc, inv) => {
      const totals = inv.lineItems.reduce((sum, item) => sum + (item.quantity * item.rate * (1 + item.taxPercentage/100)), 0);
      return acc + totals;
    }, 0);

  return (
    <div className="app-container">
      {/* App Header */}
      <header className="app-header">
        <div className="brand">
          <img src="/logo.png" alt="Mahalaxmi Logo" style={{ height: '36px', borderRadius: '4px', border: '1px solid rgba(255,255,255,0.1)', objectFit: 'contain' }} />
          <div>
            <h1 className="brand-logo">MAHALAXMI</h1>
            <div className="brand-subtitle">Invoice & Quotation Creator</div>
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          {isInstallable && (
            <button className="btn btn-secondary animate-pulse" onClick={handleInstallApp} style={{ borderColor: 'var(--accent-gold)', color: 'var(--accent-gold)' }}>
              <Download size={18} />
              Install App
            </button>
          )}
          <button 
            className="btn btn-secondary" 
            onClick={toggleTheme} 
            title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: '36px', height: '36px', padding: 0, borderRadius: '50%', cursor: 'pointer' }}
          >
            {theme === 'dark' ? <Sun size={18} className="text-amber-500" /> : <Moon size={18} />}
          </button>
          {view === 'dashboard' && (
            <button className="btn btn-primary" onClick={startNewInvoice}>
              <Plus size={18} />
              New Invoice
            </button>
          )}
        </div>
      </header>

      {view === 'wizard' ? (
        /* CREATOR WIZARD MODE */
        <div className="fade-in">
          {/* Back Action Bar */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
            <button className="btn btn-secondary" onClick={handleBackToDashboard}>
              <ArrowLeft size={16} />
              Cancel Draft
            </button>
            <div style={{ fontSize: '14px', fontWeight: 600, color: 'var(--text-secondary)' }}>
              {isEditing ? `Editing ${currentInvoice.documentType === 'quotation' ? 'Quotation' : 'Invoice'} #${currentInvoice.invoiceNumber}` : `Drafting New ${currentInvoice.documentType === 'quotation' ? 'Quotation' : 'Invoice'}`}
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>Mark as Paid:</span>
              <input
                type="checkbox"
                style={{ width: '18px', height: '18px', cursor: 'pointer' }}
                checked={currentInvoice.isPaid}
                onChange={(e) => updateCurrentInvoice({ isPaid: e.target.checked })}
              />
            </div>
          </div>

          {/* Wizard Progress steps */}
          <div className="wizard-progress">
            <div 
              className="wizard-progress-bar" 
              style={{ width: `${(activeStep / 2) * 100}%` }}
            />
            <div 
              className={`wizard-step ${activeStep >= 0 ? 'active' : ''} ${activeStep > 0 ? 'completed' : ''}`}
              onClick={() => activeStep > 0 && setActiveStep(0)}
              style={{ cursor: activeStep > 0 ? 'pointer' : 'default' }}
            >
              <div className="wizard-step-node">1</div>
              <span className="wizard-step-label">Client</span>
            </div>
            <div 
              className={`wizard-step ${activeStep >= 1 ? 'active' : ''} ${activeStep > 1 ? 'completed' : ''}`}
              onClick={() => activeStep > 1 && setActiveStep(1)}
              style={{ cursor: activeStep > 1 ? 'pointer' : 'default' }}
            >
              <div className="wizard-step-node">2</div>
              <span className="wizard-step-label">Items</span>
            </div>
            <div 
              className={`wizard-step ${activeStep >= 2 ? 'active' : ''} ${activeStep > 2 ? 'completed' : ''}`}
              style={{ cursor: 'default' }}
            >
              <div className="wizard-step-node">3</div>
              <span className="wizard-step-label">Finalize</span>
            </div>
          </div>

          {/* Wizard Form Panels */}
          {activeStep === 0 && <ClientSelector />}
          {activeStep === 1 && <ItemizedList />}
          {activeStep === 2 && <InvoiceMetaForm />}


          {/* Wrap footer inside context */}
          <LiveSummaryFooter />
        </div>
      ) : (
        /* DASHBOARD MODE */
        <div className="fade-in">
          {/* Summary Row */}
          <div className="form-grid" style={{ marginBottom: '24px' }}>
            <div className="glass-card" style={{ margin: 0, padding: '16px 20px', display: 'flex', alignItems: 'center', gap: '16px' }}>
              <div style={{ background: 'rgba(217, 119, 6, 0.1)', padding: '12px', borderRadius: '12px' }}>
                <Wallet className="text-amber-500" size={24} />
              </div>
              <div>
                <div style={{ fontSize: '12px', color: 'var(--text-secondary)', textTransform: 'uppercase' }}>Total Billings</div>
                <div style={{ fontSize: '20px', fontWeight: 800 }}>₹{totalRevenue.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</div>
              </div>
            </div>
            <div className="glass-card" style={{ margin: 0, padding: '16px 20px', display: 'flex', alignItems: 'center', gap: '16px' }}>
              <div style={{ background: 'rgba(239, 68, 68, 0.1)', padding: '12px', borderRadius: '12px' }}>
                <Clock className="text-red-500" size={24} />
              </div>
              <div>
                <div style={{ fontSize: '12px', color: 'var(--text-secondary)', textTransform: 'uppercase' }}>Outstanding Amount</div>
                <div style={{ fontSize: '20px', fontWeight: 800, color: 'var(--danger-color)' }}>₹{pendingRevenue.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</div>
              </div>
            </div>
            <div className="glass-card" style={{ margin: 0, padding: '16px 20px', display: 'flex', alignItems: 'center', gap: '16px' }}>
              <div style={{ background: 'rgba(16, 185, 129, 0.1)', padding: '12px', borderRadius: '12px' }}>
                <CheckCircle className="text-emerald-500" size={24} />
              </div>
              <div>
                <div style={{ fontSize: '12px', color: 'var(--text-secondary)', textTransform: 'uppercase' }}>Invoice Status</div>
                <div style={{ fontSize: '16px', fontWeight: 700 }}>
                  {paidInvoices} Paid / {pendingInvoices} Pending
                </div>
              </div>
            </div>
          </div>

          <h2 style={{ fontSize: '20px', fontWeight: 700, marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <FileText size={22} className="text-amber-500" />
            Recent Invoices
          </h2>

          {invoices.length === 0 ? (
            <div className="glass-card" style={{ textAlign: 'center', padding: '60px 20px' }}>
              <FileText size={48} className="text-muted" style={{ marginBottom: '16px', opacity: 0.5 }} />
              <h3>No Invoices Yet</h3>
              <p style={{ color: 'var(--text-secondary)', marginTop: '8px', marginBottom: '20px' }}>
                Create your very first business invoice by tapping the button below.
              </p>
              <button className="btn btn-primary" onClick={startNewInvoice}>
                <Plus size={16} />
                Create First Invoice
              </button>
            </div>
          ) : (
            <div className="dashboard-grid">
              {invoices.map((inv) => {
                const subtotal = inv.lineItems.reduce((sum, item) => sum + (item.quantity * item.rate), 0);
                const tax = inv.lineItems.reduce((sum, item) => sum + (item.quantity * item.rate * (item.taxPercentage/100)), 0);
                const grandTotal = subtotal + tax;

                return (
                  <div key={inv.id} className="glass-card invoice-card fade-in">
                    <div className="invoice-card-header">
                      <div>
                        <span style={{ fontSize: '12px', color: 'var(--text-secondary)', fontWeight: 600, textTransform: 'capitalize' }}>
                          {inv.documentType || 'invoice'} #{inv.invoiceNumber}
                        </span>
                        <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '2px' }}>
                          Issued: {new Date(inv.date).toLocaleDateString('en-IN')}
                        </div>
                      </div>
                      <span className={`invoice-badge ${inv.isPaid ? 'paid' : 'pending'}`}>
                        {inv.isPaid ? 'Paid' : 'Pending'}
                      </span>
                    </div>

                    <div className="invoice-card-client">{inv.client.name}</div>
                    {inv.client.siteName && (
                      <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
                        Site: {inv.client.siteName}
                      </div>
                    )}

                    <div className="invoice-card-details">
                      <div>
                        <span style={{ display: 'block', fontSize: '10px', textTransform: 'uppercase', color: 'var(--text-muted)' }}>Amount</span>
                        <span style={{ fontWeight: 800, fontSize: '15px' }}>₹{grandTotal.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</span>
                      </div>
                      <div style={{ display: 'flex', gap: '8px', alignSelf: 'flex-end' }}>
                        <button 
                          className="btn btn-ghost" 
                          style={{ padding: '6px' }}
                          title="Edit Invoice"
                          onClick={(e) => { e.stopPropagation(); editInvoice(inv); }}
                        >
                          <Edit size={16} className="text-amber-500" />
                        </button>
                        <button 
                          className="btn btn-ghost" 
                          style={{ padding: '6px' }}
                          title="Download PDF"
                          onClick={(e) => { e.stopPropagation(); exportInvoicePDF(inv, false); }}
                        >
                          <Download size={16} className="text-blue-500" />
                        </button>
                        <button 
                          className="btn btn-ghost" 
                          style={{ padding: '6px' }}
                          title="Share Invoice"
                          onClick={(e) => { e.stopPropagation(); exportInvoicePDF(inv, true); }}
                        >
                          <Share2 size={16} className="text-emerald-500" />
                        </button>
                        <button 
                          className="btn btn-ghost" 
                          style={{ padding: '6px' }}
                          title="Delete Invoice"
                          onClick={(e) => { e.stopPropagation(); if (confirm('Are you sure you want to delete this invoice?')) deleteInvoice(inv.id); }}
                        >
                          <Trash2 size={16} className="text-red-500" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default function App() {
  return (
    <InvoiceProvider>
      <InvoiceAppContent />
    </InvoiceProvider>
  );
}
