import { useState } from 'react';
import { useStore } from '../../store/useStore';
import { AlertSignal, PaymentDue, LegalNotice, EnforcementWorkflow } from '../../types/enforcement';
import { alertSignals, paymentDues, legalNotices, enforcementWorkflows } from '../../data/enforcementData';
import { Bell, DollarSign, FileText, AlertTriangle, Send, Download, Eye, X, Mail, CreditCard, CheckCircle, Gavel, Plus } from 'lucide-react';
import { downloadReportAsPDF, generateInvoice, generateLegalNoticePDF, ReportData } from '../../utils/pdfGenerator';
import { sendAlertEmail, isValidEmail } from '../../utils/emailHelpers';

// Modal Component
function Modal({ isOpen, onClose, title, children }: { isOpen: boolean; onClose: () => void; title: string; children: React.ReactNode }) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={onClose}></div>
      <div className="relative bg-gray-800 rounded-2xl border border-gray-700 w-full max-w-2xl max-h-[90vh] overflow-hidden shadow-2xl">
        <div className="flex items-center justify-between p-4 border-b border-gray-700">
          <h2 className="text-xl font-bold text-white">{title}</h2>
          <button onClick={onClose} className="p-2 hover:bg-gray-700 rounded-lg transition-colors">
            <X className="w-5 h-5 text-gray-400" />
          </button>
        </div>
        <div className="p-6 overflow-y-auto max-h-[calc(90vh-80px)]">
          {children}
        </div>
      </div>
    </div>
  );
}

// Toast Notification Component
function Toast({ message, type, onClose }: { message: string; type: 'success' | 'error' | 'info'; onClose: () => void }) {
  const colors = {
    success: 'bg-green-500',
    error: 'bg-red-500',
    info: 'bg-blue-500'
  };

  return (
    <div className={`fixed bottom-4 right-4 z-50 ${colors[type]} text-white px-6 py-3 rounded-lg shadow-lg flex items-center gap-3`}>
      <CheckCircle className="w-5 h-5" />
      <span>{message}</span>
      <button onClick={onClose} className="ml-2 hover:opacity-80">
        <X className="w-4 h-4" />
      </button>
    </div>
  );
}

export function ActionCenterDashboard() {
  const [activeTab, setActiveTab] = useState<'overview' | 'alerts' | 'payments' | 'legal'>('overview');
  const { parcels } = useStore();

  // Modal states
  const [viewReportModal, setViewReportModal] = useState<{ isOpen: boolean; alert: AlertSignal | null }>({ isOpen: false, alert: null });
  const [emailModal, setEmailModal] = useState<{ isOpen: boolean; type: 'alert' | 'payment'; data: any }>({ isOpen: false, type: 'alert', data: null });
  const [paymentModal, setPaymentModal] = useState<{ isOpen: boolean; payment: PaymentDue | null }>({ isOpen: false, payment: null });
  const [legalNoticeModal, setLegalNoticeModal] = useState<{ isOpen: boolean; notice: LegalNotice | null }>({ isOpen: false, notice: null });
  const [initiateActionModal, setInitiateActionModal] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' | 'info' } | null>(null);
  const [isSendingEmail, setIsSendingEmail] = useState(false);

  // Form states
  const [emailForm, setEmailForm] = useState({ to: '', subject: '', message: '' });
  const [newActionForm, setNewActionForm] = useState({ parcelId: '', actionType: 'alert', notes: '' });

  const showToast = (message: string, type: 'success' | 'error' | 'info') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed':
      case 'paid':
      case 'complied':
      case 'acknowledged':
        return 'text-green-400 bg-green-400/10';
      case 'pending':
      case 'sent':
        return 'text-yellow-400 bg-yellow-400/10';
      case 'overdue':
      case 'ignored':
      case 'failed':
        return 'text-red-400 bg-red-400/10';
      default:
        return 'text-gray-400 bg-gray-400/10';
    }
  };

  const getParcelName = (parcelId: string) => {
    const parcel = parcels.find(p => p.id === parcelId);
    return parcel ? `${parcel.khasraNo} - ${parcel.ownerName}` : parcelId;
  };

  // Handlers
  const handleViewReport = (alert: AlertSignal) => {
    setViewReportModal({ isOpen: true, alert });
  };

  const handleDownloadReport = (alert: AlertSignal) => {
    const reportData: ReportData = {
      id: alert.intelligenceReport.id,
      title: `Intelligence Report - ${getParcelName(alert.parcelId)}`,
      type: 'violation',
      parcelId: alert.parcelId,
      parcelName: getParcelName(alert.parcelId),
      date: alert.intelligenceReport.generatedDate,
      content: {
        summary: alert.intelligenceReport.summary,
        riskScore: alert.intelligenceReport.riskScore,
        violations: alert.intelligenceReport.violations.map(v => ({
          type: v.type,
          description: v.description,
          detectedDate: v.detectedDate
        })),
        shapAnalysis: alert.intelligenceReport.shapAnalysis,
        recommendations: alert.intelligenceReport.recommendations
      }
    };
    downloadReportAsPDF(reportData);
    showToast('Report opened for download/print', 'success');
  };

  const handleSendEmail = (type: 'alert' | 'payment', data: any) => {
    const defaultSubject = type === 'alert'
      ? `Alert Notification - ${getParcelName(data.parcelId)}`
      : `Payment Reminder - ${getParcelName(data.parcelId)}`;
    const defaultMessage = type === 'alert'
      ? `Dear Sir/Madam,\n\nThis is to notify you about a violation alert for the property ${getParcelName(data.parcelId)}.\n\nRisk Score: ${data.intelligenceReport?.riskScore}%\n\nPlease take necessary action.\n\nRegards,\nAEGIS-X System`
      : `Dear Sir/Madam,\n\nThis is a payment reminder for the property ${getParcelName(data.parcelId)}.\n\nAmount Due: ₹${data.amount?.toLocaleString()}\nDue Date: ${new Date(data.dueDate).toLocaleDateString()}\n\nPayment Link: ${data.paymentLink || 'Will be shared shortly'}\n\nRegards,\nAEGIS-X System`;

    setEmailForm({
      to: type === 'alert' ? data.recipients?.company?.join(', ') || '' : '',
      subject: defaultSubject,
      message: defaultMessage
    });
    setEmailModal({ isOpen: true, type, data });
  };

  const handleSendEmailSubmit = async () => {
    if (!emailForm.to) {
      showToast('Please enter an email address', 'error');
      return;
    }

    // Email validation
    if (!isValidEmail(emailForm.to)) {
      showToast('Please enter a valid email address', 'error');
      return;
    }

    setIsSendingEmail(true);

    try {
      // Call backend API to send email
      await sendAlertEmail(
        emailModal.data.id,
        emailForm.to,
        emailForm.subject,
        emailForm.message
      );

      showToast(`✅ Email sent successfully to ${emailForm.to}!`, 'success');
      setEmailModal({ isOpen: false, type: 'alert', data: null });
      setEmailForm({ to: '', subject: '', message: '' });
    } catch (error) {
      console.error('Email send error:', error);
      showToast('❌ Failed to send email. Please check your email configuration.', 'error');
    } finally {
      setIsSendingEmail(false);
    }
  };

  const handlePayNow = (payment: PaymentDue) => {
    setPaymentModal({ isOpen: true, payment });
  };

  const handleProcessPayment = () => {
    showToast('Payment initiated! Redirecting to payment gateway...', 'info');
    setTimeout(() => {
      window.open('https://razorpay.com/payment-link/demo', '_blank');
      showToast('Payment completed successfully!', 'success');
      setPaymentModal({ isOpen: false, payment: null });
    }, 1500);
  };

  const handleDownloadInvoice = (payment: PaymentDue) => {
    generateInvoice({
      id: payment.id,
      parcelId: payment.parcelId,
      parcelName: getParcelName(payment.parcelId),
      amount: payment.amount,
      dueDate: payment.dueDate,
      type: payment.type
    });
    showToast('Invoice opened for download', 'success');
  };

  const handleViewLegalNotice = (notice: LegalNotice) => {
    setLegalNoticeModal({ isOpen: true, notice });
  };

  const handleDownloadLegalNotice = (notice: LegalNotice) => {
    generateLegalNoticePDF({
      id: notice.id,
      noticeNumber: notice.noticeNumber,
      parcelId: notice.parcelId,
      parcelName: getParcelName(notice.parcelId),
      type: notice.type,
      legalClauses: notice.legalClauses,
      officerName: notice.officerDetails.name,
      officerDesignation: notice.officerDetails.designation,
      responseDeadline: notice.responseDeadline
    });
    showToast('Legal notice opened for download', 'success');
  };

  const handleFileInCourt = (notice: LegalNotice) => {
    showToast(`Court filing initiated for Notice ${notice.noticeNumber}`, 'info');
  };

  const handleInitiateAction = () => {
    if (!newActionForm.parcelId) {
      showToast('Please select a parcel', 'error');
      return;
    }
    showToast(`New ${newActionForm.actionType} action initiated for parcel`, 'success');
    setInitiateActionModal(false);
    setNewActionForm({ parcelId: '', actionType: 'alert', notes: '' });
  };

  const totalAlerts = alertSignals.length;
  const pendingPayments = paymentDues.filter(p => p.status !== 'paid').length;
  const activeNotices = legalNotices.filter(n => n.status !== 'complied').length;
  const totalRevenueLoss = paymentDues.reduce((sum, p) => sum + p.amount, 0);

  return (
    <div className="h-full bg-gray-900 text-white p-6 overflow-y-auto">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-white flex items-center gap-3">
              <AlertTriangle className="w-8 h-8 text-red-500" />
              Enforcement Action Center
            </h1>
            <p className="text-gray-400 mt-1">AI-Powered Legal & Enforcement Workflow Management</p>
          </div>
          <button
            onClick={() => setInitiateActionModal(true)}
            className="bg-blue-600 hover:bg-blue-700 px-6 py-2 rounded-lg font-semibold flex items-center gap-2"
          >
            <Plus className="w-4 h-4" />
            Initiate New Action
          </button>
        </div>

        {/* Stats Overview */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="bg-gradient-to-br from-blue-900/40 to-blue-800/20 border border-blue-700/50 rounded-xl p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-blue-300 text-sm font-medium">Total Alerts Sent</p>
                <p className="text-3xl font-bold text-white mt-2">{totalAlerts}</p>
              </div>
              <Bell className="w-12 h-12 text-blue-400 opacity-50" />
            </div>
          </div>
          <div className="bg-gradient-to-br from-yellow-900/40 to-yellow-800/20 border border-yellow-700/50 rounded-xl p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-yellow-300 text-sm font-medium">Pending Payments</p>
                <p className="text-3xl font-bold text-white mt-2">{pendingPayments}</p>
              </div>
              <DollarSign className="w-12 h-12 text-yellow-400 opacity-50" />
            </div>
          </div>
          <div className="bg-gradient-to-br from-red-900/40 to-red-800/20 border border-red-700/50 rounded-xl p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-red-300 text-sm font-medium">Active Legal Notices</p>
                <p className="text-3xl font-bold text-white mt-2">{activeNotices}</p>
              </div>
              <FileText className="w-12 h-12 text-red-400 opacity-50" />
            </div>
          </div>
          <div className="bg-gradient-to-br from-purple-900/40 to-purple-800/20 border border-purple-700/50 rounded-xl p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-purple-300 text-sm font-medium">Revenue at Risk</p>
                <p className="text-2xl font-bold text-white mt-2">₹{(totalRevenueLoss / 100000).toFixed(1)}L</p>
              </div>
              <AlertTriangle className="w-12 h-12 text-purple-400 opacity-50" />
            </div>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex gap-2 border-b border-gray-700">
          {[
            { id: 'overview', label: 'Workflow Overview', icon: Eye },
            { id: 'alerts', label: 'Alert Signals', icon: Bell },
            { id: 'payments', label: 'Payment Dues', icon: DollarSign },
            { id: 'legal', label: 'Legal Notices', icon: FileText }
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`px-6 py-3 font-medium flex items-center gap-2 border-b-2 transition-colors ${activeTab === tab.id ? 'border-blue-500 text-blue-400' : 'border-transparent text-gray-400 hover:text-gray-300'
                }`}
            >
              <tab.icon className="w-4 h-4" />
              {tab.label}
            </button>
          ))}
        </div>

        {/* Content */}
        <div className="space-y-4">
          {activeTab === 'overview' && enforcementWorkflows.map(workflow => (
            <WorkflowCard key={workflow.id} workflow={workflow} getParcelName={getParcelName} />
          ))}
          {activeTab === 'alerts' && alertSignals.map(alert => (
            <AlertCard
              key={alert.id}
              alert={alert}
              getParcelName={getParcelName}
              getStatusColor={getStatusColor}
              onViewReport={() => handleViewReport(alert)}
              onDownload={() => handleDownloadReport(alert)}
              onResend={() => handleSendEmail('alert', alert)}
            />
          ))}
          {activeTab === 'payments' && paymentDues.map(payment => (
            <PaymentCard
              key={payment.id}
              payment={payment}
              getParcelName={getParcelName}
              getStatusColor={getStatusColor}
              onDownloadInvoice={() => handleDownloadInvoice(payment)}
              onSendPaymentLink={() => handleSendEmail('payment', payment)}
              onPayNow={() => handlePayNow(payment)}
            />
          ))}
          {activeTab === 'legal' && legalNotices.map(notice => (
            <LegalNoticeCard
              key={notice.id}
              notice={notice}
              getParcelName={getParcelName}
              getStatusColor={getStatusColor}
              onViewNotice={() => handleViewLegalNotice(notice)}
              onDownload={() => handleDownloadLegalNotice(notice)}
              onFileInCourt={() => handleFileInCourt(notice)}
            />
          ))}
        </div>
      </div>

      {/* View Report Modal */}
      <Modal isOpen={viewReportModal.isOpen} onClose={() => setViewReportModal({ isOpen: false, alert: null })} title="Intelligence Report">
        {viewReportModal.alert && (
          <div className="space-y-4">
            <div className="bg-red-500/10 border border-red-500/30 rounded-lg p-4">
              <h3 className="text-red-400 font-bold text-lg mb-2">⚠️ Risk Assessment</h3>
              <p className="text-3xl font-bold text-white mb-2">{viewReportModal.alert.intelligenceReport.riskScore}% Risk Score</p>
              <p className="text-gray-300">{viewReportModal.alert.intelligenceReport.summary}</p>
            </div>
            <div>
              <h4 className="font-semibold text-white mb-2">Violations Detected</h4>
              {viewReportModal.alert.intelligenceReport.violations.map((v, i) => (
                <div key={i} className="bg-gray-700/50 rounded-lg p-3 mb-2">
                  <p className="font-medium text-white">{v.type}</p>
                  <p className="text-sm text-gray-400">{v.description}</p>
                  <p className="text-xs text-gray-500">Detected: {v.detectedDate}</p>
                </div>
              ))}
            </div>
            <div>
              <h4 className="font-semibold text-white mb-2">SHAP Analysis</h4>
              <div className="space-y-2">
                {viewReportModal.alert.intelligenceReport.shapAnalysis.map((s, i) => (
                  <div key={i}>
                    <div className="flex justify-between text-sm mb-1">
                      <span className="text-gray-300">{s.factor}</span>
                      <span className="text-white font-medium">{s.contribution}%</span>
                    </div>
                    <div className="bg-gray-700 h-2 rounded-full">
                      <div className="bg-blue-500 h-full rounded-full" style={{ width: `${s.contribution}%` }}></div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
            <div>
              <h4 className="font-semibold text-white mb-2">Recommendations</h4>
              <ul className="list-disc list-inside text-gray-300 space-y-1">
                {viewReportModal.alert.intelligenceReport.recommendations.map((r, i) => (<li key={i}>{r}</li>))}
              </ul>
            </div>
            <button onClick={() => { handleDownloadReport(viewReportModal.alert!); setViewReportModal({ isOpen: false, alert: null }); }} className="w-full bg-blue-600 hover:bg-blue-700 py-3 rounded-lg font-medium flex items-center justify-center gap-2"><Download className="w-4 h-4" />Download Full Report</button>
          </div>
        )}
      </Modal>

      {/* Email Modal */}
      <Modal isOpen={emailModal.isOpen} onClose={() => setEmailModal({ isOpen: false, type: 'alert', data: null })} title={emailModal.type === 'alert' ? 'Send Alert Notification' : 'Send Payment Link'}>
        <div className="space-y-4">
          <div className="bg-blue-500/10 border border-blue-500/30 rounded-lg p-4 mb-4">
            <p className="text-blue-300 text-sm">📧 Enter the email address where you want to send this alert notification. The email will be sent immediately to the specified address.</p>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-1">To (Email) *</label>
            <input type="email" value={emailForm.to} onChange={(e) => setEmailForm({ ...emailForm, to: e.target.value })} className="w-full bg-gray-700 border border-gray-600 rounded-lg px-4 py-2 text-white focus:outline-none focus:border-blue-500" placeholder="recipient@example.com" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-1">Subject</label>
            <input type="text" value={emailForm.subject} onChange={(e) => setEmailForm({ ...emailForm, subject: e.target.value })} className="w-full bg-gray-700 border border-gray-600 rounded-lg px-4 py-2 text-white focus:outline-none focus:border-blue-500" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-1">Message</label>
            <textarea value={emailForm.message} onChange={(e) => setEmailForm({ ...emailForm, message: e.target.value })} rows={8} className="w-full bg-gray-700 border border-gray-600 rounded-lg px-4 py-2 text-white focus:outline-none focus:border-blue-500 resize-none" />
          </div>
          <button
            onClick={handleSendEmailSubmit}
            disabled={isSendingEmail}
            className="w-full bg-green-600 hover:bg-green-700 disabled:bg-gray-600 disabled:cursor-not-allowed py-3 rounded-lg font-medium flex items-center justify-center gap-2"
          >
            <Mail className="w-4 h-4" />
            {isSendingEmail ? 'Sending...' : 'Send Email'}
          </button>
        </div>
      </Modal>

      {/* Payment Modal */}
      <Modal isOpen={paymentModal.isOpen} onClose={() => setPaymentModal({ isOpen: false, payment: null })} title="Payment Gateway">
        {paymentModal.payment && (
          <div className="space-y-4">
            <div className="bg-gradient-to-br from-purple-900/40 to-blue-900/40 border border-purple-500/30 rounded-xl p-6 text-center">
              <p className="text-gray-400 mb-2">Amount Due</p>
              <p className="text-4xl font-bold text-white">₹{paymentModal.payment.amount.toLocaleString()}</p>
              <p className="text-sm text-gray-400 mt-2">Due Date: {new Date(paymentModal.payment.dueDate).toLocaleDateString()}</p>
            </div>
            <div className="bg-gray-700/50 rounded-lg p-4">
              <h4 className="font-medium text-white mb-2">Payment Details</h4>
              <div className="text-sm space-y-1">
                <p className="text-gray-300"><span className="text-gray-500">Property:</span> {getParcelName(paymentModal.payment.parcelId)}</p>
                <p className="text-gray-300"><span className="text-gray-500">Type:</span> {paymentModal.payment.type.toUpperCase()}</p>
                <p className="text-gray-300"><span className="text-gray-500">Payment ID:</span> {paymentModal.payment.id}</p>
              </div>
            </div>
            <div className="border border-gray-600 rounded-lg p-4">
              <h4 className="font-medium text-white mb-3 flex items-center gap-2"><CreditCard className="w-4 h-4" />Payment Method</h4>
              <div className="space-y-2">
                <label className="flex items-center gap-3 p-3 bg-gray-700 rounded-lg cursor-pointer border-2 border-blue-500">
                  <input type="radio" name="payment" defaultChecked className="text-blue-500" />
                  <span className="text-white">Razorpay (UPI/Cards/NetBanking)</span>
                </label>
                <label className="flex items-center gap-3 p-3 bg-gray-700/50 rounded-lg cursor-pointer border-2 border-transparent">
                  <input type="radio" name="payment" className="text-blue-500" />
                  <span className="text-gray-400">Bank Transfer (NEFT/RTGS)</span>
                </label>
              </div>
            </div>
            <button onClick={handleProcessPayment} className="w-full bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700 py-4 rounded-lg font-bold text-lg flex items-center justify-center gap-2"><DollarSign className="w-5 h-5" />Pay ₹{paymentModal.payment.amount.toLocaleString()}</button>
            <p className="text-xs text-gray-500 text-center">Secure payment powered by Razorpay. Your payment information is encrypted.</p>
          </div>
        )}
      </Modal>

      {/* Legal Notice Modal */}
      <Modal isOpen={legalNoticeModal.isOpen} onClose={() => setLegalNoticeModal({ isOpen: false, notice: null })} title="Legal Notice Details">
        {legalNoticeModal.notice && (
          <div className="space-y-4">
            <div className="bg-red-500/10 border border-red-500/30 rounded-lg p-4">
              <div className="flex items-center gap-2 mb-2"><Gavel className="w-5 h-5 text-red-400" /><h3 className="text-red-400 font-bold">Show Cause Notice</h3></div>
              <p className="text-white font-mono">{legalNoticeModal.notice.noticeNumber}</p>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div><p className="text-xs text-gray-400">Property</p><p className="text-white">{getParcelName(legalNoticeModal.notice.parcelId)}</p></div>
              <div><p className="text-xs text-gray-400">Status</p><p className="text-yellow-400 capitalize">{legalNoticeModal.notice.status}</p></div>
              <div><p className="text-xs text-gray-400">Issued Date</p><p className="text-white">{legalNoticeModal.notice.issuedDate ? new Date(legalNoticeModal.notice.issuedDate).toLocaleDateString() : 'N/A'}</p></div>
              <div><p className="text-xs text-gray-400">Response Deadline</p><p className="text-red-400">{legalNoticeModal.notice.responseDeadline ? new Date(legalNoticeModal.notice.responseDeadline).toLocaleDateString() : 'N/A'}</p></div>
            </div>
            <div>
              <h4 className="font-semibold text-white mb-2">Legal Clauses Invoked</h4>
              <div className="flex flex-wrap gap-2">
                {legalNoticeModal.notice.legalClauses.map((clause, i) => (<span key={i} className="px-3 py-1 bg-red-500/20 text-red-400 rounded-lg text-sm font-mono">{clause}</span>))}
              </div>
            </div>
            <div className="bg-gray-700/50 rounded-lg p-4">
              <h4 className="font-medium text-white mb-2">Issuing Authority</h4>
              <p className="text-white">{legalNoticeModal.notice.officerDetails.name}</p>
              <p className="text-sm text-gray-400">{legalNoticeModal.notice.officerDetails.designation}</p>
            </div>
            <div className="flex gap-2">
              <button onClick={() => { handleDownloadLegalNotice(legalNoticeModal.notice!); setLegalNoticeModal({ isOpen: false, notice: null }); }} className="flex-1 bg-blue-600 hover:bg-blue-700 py-3 rounded-lg font-medium flex items-center justify-center gap-2"><Download className="w-4 h-4" />Download Notice</button>
              <button onClick={() => { handleFileInCourt(legalNoticeModal.notice!); setLegalNoticeModal({ isOpen: false, notice: null }); }} className="flex-1 bg-red-600 hover:bg-red-700 py-3 rounded-lg font-medium flex items-center justify-center gap-2"><Gavel className="w-4 h-4" />File in Court</button>
            </div>
          </div>
        )}
      </Modal>

      {/* Initiate Action Modal */}
      <Modal isOpen={initiateActionModal} onClose={() => setInitiateActionModal(false)} title="Initiate New Enforcement Action">
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-1">Select Property</label>
            <select value={newActionForm.parcelId} onChange={(e) => setNewActionForm({ ...newActionForm, parcelId: e.target.value })} className="w-full bg-gray-700 border border-gray-600 rounded-lg px-4 py-2 text-white focus:outline-none focus:border-blue-500">
              <option value="">Select a parcel...</option>
              {parcels.map(p => (<option key={p.id} value={p.id}>{p.khasraNo} - {p.ownerName}</option>))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-1">Action Type</label>
            <select value={newActionForm.actionType} onChange={(e) => setNewActionForm({ ...newActionForm, actionType: e.target.value })} className="w-full bg-gray-700 border border-gray-600 rounded-lg px-4 py-2 text-white focus:outline-none focus:border-blue-500">
              <option value="alert">Send Alert Signal</option>
              <option value="payment">Issue Payment Notice</option>
              <option value="legal">Issue Legal Notice</option>
              <option value="enforcement">Initiate Enforcement</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-1">Notes</label>
            <textarea value={newActionForm.notes} onChange={(e) => setNewActionForm({ ...newActionForm, notes: e.target.value })} rows={4} className="w-full bg-gray-700 border border-gray-600 rounded-lg px-4 py-2 text-white focus:outline-none focus:border-blue-500 resize-none" placeholder="Add any notes or comments..." />
          </div>
          <button onClick={handleInitiateAction} className="w-full bg-blue-600 hover:bg-blue-700 py-3 rounded-lg font-medium flex items-center justify-center gap-2"><Send className="w-4 h-4" />Initiate Action</button>
        </div>
      </Modal>

      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}
    </div>
  );
}

function WorkflowCard({ workflow, getParcelName }: { workflow: EnforcementWorkflow; getParcelName: (id: string) => string }) {
  const stages = [
    { key: 'detection', label: 'Detection', icon: Eye },
    { key: 'alert', label: 'Alert', icon: Bell },
    { key: 'payment', label: 'Payment', icon: DollarSign },
    { key: 'legal', label: 'Legal', icon: FileText },
    { key: 'enforcement', label: 'Enforcement', icon: AlertTriangle }
  ];
  const getStageColor = (status: string) => status === 'completed' ? 'bg-green-500' : status === 'pending' ? 'bg-yellow-500' : 'bg-gray-600';

  return (
    <div className="bg-gray-800 rounded-xl border border-gray-700 p-6">
      <div className="flex items-start justify-between mb-6">
        <div><h3 className="text-xl font-bold text-white">{getParcelName(workflow.parcelId)}</h3><p className="text-sm text-gray-400 mt-1">Workflow ID: {workflow.id}</p></div>
        <span className="px-3 py-1 rounded-full bg-blue-400/10 text-blue-400 text-sm font-medium">Stage: {workflow.currentStage.toUpperCase()}</span>
      </div>
      <div className="flex items-center gap-2 mb-6">
        {stages.map((stage, idx) => {
          const stageData = workflow.stages[stage.key as keyof typeof workflow.stages];
          return (
            <div key={stage.key} className="flex items-center flex-1">
              <div className="flex flex-col items-center flex-1">
                <div className={`w-10 h-10 rounded-full ${getStageColor(stageData.status)} flex items-center justify-center`}><stage.icon className="w-5 h-5 text-white" /></div>
                <p className="text-xs text-gray-400 mt-1">{stage.label}</p>
              </div>
              {idx < stages.length - 1 && <div className={`h-1 flex-1 ${stageData.status === 'completed' ? 'bg-green-500' : 'bg-gray-700'}`}></div>}
            </div>
          );
        })}
      </div>
      <div className="border-t border-gray-700 pt-4">
        <h4 className="text-sm font-semibold text-gray-300 mb-3">Recent Activity</h4>
        <div className="space-y-2">
          {workflow.timeline.slice(-3).reverse().map((event, idx) => (
            <div key={idx} className="flex items-start gap-3 text-sm">
              <div className="w-2 h-2 bg-blue-400 rounded-full mt-1.5"></div>
              <div className="flex-1"><p className="text-white font-medium">{event.action}</p><p className="text-gray-400 text-xs">{new Date(event.date).toLocaleString()} • {event.actor}</p><p className="text-gray-500 text-xs">{event.notes}</p></div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function AlertCard({ alert, getParcelName, getStatusColor, onViewReport, onDownload, onResend }: { alert: AlertSignal; getParcelName: (id: string) => string; getStatusColor: (s: string) => string; onViewReport: () => void; onDownload: () => void; onResend: () => void }) {
  return (
    <div className="bg-gray-800 rounded-xl border border-gray-700 p-6">
      <div className="flex items-start justify-between mb-4">
        <div><h3 className="text-lg font-bold text-white">{getParcelName(alert.parcelId)}</h3><p className="text-sm text-gray-400">Alert ID: {alert.id}</p></div>
        <div className="flex items-center gap-2">
          <span className={`px-3 py-1 rounded-full ${getStatusColor(alert.status)} text-sm font-medium`}>{alert.status.toUpperCase()}</span>
          <span className={`px-3 py-1 rounded-full ${alert.type === 'critical' ? 'bg-red-500/20 text-red-400' : 'bg-yellow-500/20 text-yellow-400'} text-sm font-medium`}>{alert.type.toUpperCase()}</span>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-4 mb-4">
        <div><p className="text-xs text-gray-400">Sent Date</p><p className="text-sm text-white">{new Date(alert.sentDate).toLocaleString()}</p></div>
        {alert.acknowledgedDate && <div><p className="text-xs text-gray-400">Acknowledged</p><p className="text-sm text-green-400">{new Date(alert.acknowledgedDate).toLocaleString()}</p></div>}
      </div>
      <div className="bg-gray-900/50 rounded-lg p-4 mb-4">
        <h4 className="text-sm font-semibold text-gray-300 mb-2">Intelligence Report Summary</h4>
        <p className="text-sm text-gray-400 mb-3">{alert.intelligenceReport.summary}</p>
        <div className="flex items-center gap-4 text-sm"><span className="text-red-400">Risk Score: {alert.intelligenceReport.riskScore}%</span><span className="text-gray-400">Violations: {alert.intelligenceReport.violations.length}</span></div>
      </div>
      <div className="flex gap-2">
        <button onClick={onViewReport} className="flex-1 bg-blue-600 hover:bg-blue-700 px-4 py-2 rounded-lg text-sm font-medium flex items-center justify-center gap-2"><Eye className="w-4 h-4" />View Full Report</button>
        <button onClick={onDownload} className="flex-1 bg-gray-700 hover:bg-gray-600 px-4 py-2 rounded-lg text-sm font-medium flex items-center justify-center gap-2"><Download className="w-4 h-4" />Download PDF</button>
        <button onClick={onResend} className="flex-1 bg-green-600 hover:bg-green-700 px-4 py-2 rounded-lg text-sm font-medium flex items-center justify-center gap-2"><Send className="w-4 h-4" />Resend Alert</button>
      </div>
    </div>
  );
}

function PaymentCard({ payment, getParcelName, getStatusColor, onDownloadInvoice, onSendPaymentLink, onPayNow }: { payment: PaymentDue; getParcelName: (id: string) => string; getStatusColor: (s: string) => string; onDownloadInvoice: () => void; onSendPaymentLink: () => void; onPayNow: () => void }) {
  return (
    <div className="bg-gray-800 rounded-xl border border-gray-700 p-6">
      <div className="flex items-start justify-between mb-4">
        <div><h3 className="text-lg font-bold text-white">{getParcelName(payment.parcelId)}</h3><p className="text-sm text-gray-400">Payment ID: {payment.id}</p></div>
        <span className={`px-3 py-1 rounded-full ${getStatusColor(payment.status)} text-sm font-medium`}>{payment.status.toUpperCase()}</span>
      </div>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
        <div><p className="text-xs text-gray-400">Amount</p><p className="text-xl font-bold text-white">₹{payment.amount.toLocaleString()}</p></div>
        <div><p className="text-xs text-gray-400">Type</p><p className="text-sm text-white capitalize">{payment.type}</p></div>
        <div><p className="text-xs text-gray-400">Due Date</p><p className="text-sm text-white">{new Date(payment.dueDate).toLocaleDateString()}</p></div>
        <div><p className="text-xs text-gray-400">Days Overdue</p><p className="text-sm text-red-400">{Math.max(0, Math.floor((new Date().getTime() - new Date(payment.dueDate).getTime()) / (1000 * 60 * 60 * 24)))}</p></div>
      </div>
      <div className="flex gap-2">
        <button onClick={onDownloadInvoice} className="flex-1 bg-blue-600 hover:bg-blue-700 px-4 py-2 rounded-lg text-sm font-medium flex items-center justify-center gap-2"><Download className="w-4 h-4" />Download Invoice</button>
        <button onClick={onSendPaymentLink} className="flex-1 bg-green-600 hover:bg-green-700 px-4 py-2 rounded-lg text-sm font-medium flex items-center justify-center gap-2"><Send className="w-4 h-4" />Send Payment Link</button>
        <button onClick={onPayNow} className="flex-1 bg-purple-600 hover:bg-purple-700 px-4 py-2 rounded-lg text-sm font-medium flex items-center justify-center gap-2"><DollarSign className="w-4 h-4" />Pay Now</button>
      </div>
    </div>
  );
}

function LegalNoticeCard({ notice, getParcelName, getStatusColor, onViewNotice, onDownload, onFileInCourt }: { notice: LegalNotice; getParcelName: (id: string) => string; getStatusColor: (s: string) => string; onViewNotice: () => void; onDownload: () => void; onFileInCourt: () => void }) {
  return (
    <div className="bg-gray-800 rounded-xl border border-gray-700 p-6">
      <div className="flex items-start justify-between mb-4">
        <div><h3 className="text-lg font-bold text-white">{getParcelName(notice.parcelId)}</h3><p className="text-sm text-gray-400">Notice No: {notice.noticeNumber}</p></div>
        <div className="flex items-center gap-2">
          <span className={`px-3 py-1 rounded-full ${getStatusColor(notice.status)} text-sm font-medium`}>{notice.status.toUpperCase()}</span>
          {notice.filedInCourt && <span className="px-3 py-1 rounded-full bg-red-500/20 text-red-400 text-sm font-medium">COURT FILED</span>}
        </div>
      </div>
      <div className="grid grid-cols-2 md:grid-cols-3 gap-4 mb-4">
        <div><p className="text-xs text-gray-400">Notice Type</p><p className="text-sm text-white capitalize">{notice.type.replace('_', ' ')}</p></div>
        <div><p className="text-xs text-gray-400">Issued Date</p><p className="text-sm text-white">{notice.issuedDate ? new Date(notice.issuedDate).toLocaleDateString() : 'N/A'}</p></div>
        <div><p className="text-xs text-gray-400">Response Deadline</p><p className="text-sm text-yellow-400">{notice.responseDeadline ? new Date(notice.responseDeadline).toLocaleDateString() : 'N/A'}</p></div>
      </div>
      <div className="bg-gray-900/50 rounded-lg p-4 mb-4">
        <h4 className="text-sm font-semibold text-gray-300 mb-2">Legal Clauses Invoked</h4>
        <div className="flex flex-wrap gap-2">{notice.legalClauses.map((clause, idx) => (<span key={idx} className="px-2 py-1 bg-red-500/10 text-red-400 rounded text-xs font-mono">{clause}</span>))}</div>
      </div>
      <div className="bg-gray-900/50 rounded-lg p-4 mb-4">
        <h4 className="text-sm font-semibold text-gray-300 mb-2">Issuing Officer</h4>
        <p className="text-sm text-white">{notice.officerDetails.name}</p>
        <p className="text-xs text-gray-400">{notice.officerDetails.designation}</p>
      </div>
      <div className="flex gap-2">
        <button onClick={onViewNotice} className="flex-1 bg-blue-600 hover:bg-blue-700 px-4 py-2 rounded-lg text-sm font-medium flex items-center justify-center gap-2"><Eye className="w-4 h-4" />View Notice</button>
        <button onClick={onDownload} className="flex-1 bg-gray-700 hover:bg-gray-600 px-4 py-2 rounded-lg text-sm font-medium flex items-center justify-center gap-2"><Download className="w-4 h-4" />Download PDF</button>
        <button onClick={onFileInCourt} className="flex-1 bg-red-600 hover:bg-red-700 px-4 py-2 rounded-lg text-sm font-medium flex items-center justify-center gap-2"><FileText className="w-4 h-4" />File in Court</button>
      </div>
    </div>
  );
}

