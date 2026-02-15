import { useState } from 'react';
import { motion } from 'framer-motion';
import { FileText, Download, Calendar, AlertTriangle, CheckCircle, Clock, Eye, Printer, Share2, Plus, X } from 'lucide-react';
import { useStore } from '../../store/useStore';
import { downloadReportAsPDF, ReportData } from '../../utils/pdfGenerator';

interface Report {
  id: string;
  title: string;
  type: 'violation' | 'prediction' | 'summary' | 'legal';
  parcelId?: string;
  date: string;
  status: 'generated' | 'pending' | 'approved';
  pages: number;
  content?: ReportData['content'];
}

const INITIAL_REPORTS: Report[] = [
  {
    id: 'RPT-001',
    title: 'Violation Report - Plot A-2 (Siltara)',
    type: 'violation',
    parcelId: 'CG-RPR-SLT-002',
    date: '2024-12-15',
    status: 'generated',
    pages: 12,
    content: {
      summary: 'Multiple violations detected including height violation (14m vs approved 10m) and unauthorized storage facility.',
      riskScore: 87,
      violations: [
        { type: 'Height Violation', description: 'Detected Height: 14m (Approved: 10m) - Unauthorized 4m extension', detectedDate: '2024-11-15' },
        { type: 'Usage Violation', description: 'Unauthorized storage facility detected in addition to approved textile usage', detectedDate: '2024-10-20' }
      ],
      shapAnalysis: [
        { factor: 'Payment Default', contribution: 42 },
        { factor: 'Neighbor Violation', contribution: 28 },
        { factor: 'Vegetation Clearing', contribution: 15 },
        { factor: 'Industry Risk Factor', contribution: 8 }
      ],
      recommendations: [
        'Issue immediate show-cause notice to the owner',
        'Conduct physical verification within 15 days',
        'Initiate penalty proceedings as per CG Industrial Policy 2019'
      ]
    }
  },
  {
    id: 'RPT-002',
    title: 'Height Violation Analysis - Plot B-1',
    type: 'violation',
    parcelId: 'CG-RPR-SLT-004',
    date: '2024-12-14',
    status: 'approved',
    pages: 8,
    content: {
      summary: 'Height violation detected with building exceeding approved limit by 3 meters.',
      riskScore: 72,
      violations: [
        { type: 'Height Violation', description: 'Building height exceeds approved 12m limit by 3m', detectedDate: '2024-12-10' }
      ],
      recommendations: ['Issue warning notice', 'Schedule site inspection']
    }
  },
  {
    id: 'RPT-003',
    title: 'Monthly Prediction Report - December 2024',
    type: 'prediction',
    date: '2024-12-01',
    status: 'generated',
    pages: 24,
    content: {
      summary: 'AI-powered prediction analysis for December 2024. 18 parcels identified with high violation probability in next 90 days.',
      riskScore: 78,
      recommendations: ['Prioritize monitoring of high-risk parcels', 'Deploy satellite surveillance', 'Initiate preventive alerts']
    }
  },
  {
    id: 'RPT-004',
    title: 'Quarterly Summary - Q4 2024',
    type: 'summary',
    date: '2024-12-01',
    status: 'pending',
    pages: 45,
    content: {
      summary: 'Comprehensive quarterly analysis of land violation trends, enforcement actions, and revenue impact.',
      recommendations: ['Review enforcement procedures', 'Update risk scoring model', 'Enhance satellite monitoring frequency']
    }
  },
  {
    id: 'RPT-005',
    title: 'Legal Evidence Package - Bhilai Rolling Mills',
    type: 'legal',
    parcelId: 'CG-DRG-BHL-002',
    date: '2024-12-10',
    status: 'approved',
    pages: 32,
    content: {
      summary: 'Court-ready evidence package with satellite imagery, SHAP analysis, and violation timeline.',
      riskScore: 65,
      violations: [
        { type: 'Encroachment', description: 'Unauthorized land use extending 500 sqm beyond approved boundary', detectedDate: '2024-11-20' }
      ],
      legalClauses: ['Section 7(2) - CSIDC Act 1965', 'Rule 12 - Industrial Area Development Rules 2010'],
      recommendations: ['File court case with attached evidence', 'Request interim stay on further construction']
    }
  },
];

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
        <div className="p-6 overflow-y-auto max-h-[calc(90vh-80px)]">{children}</div>
      </div>
    </div>
  );
}

// Toast Component
function Toast({ message, onClose }: { message: string; onClose: () => void }) {
  return (
    <div className="fixed bottom-4 right-4 z-50 bg-green-500 text-white px-6 py-3 rounded-lg shadow-lg flex items-center gap-3">
      <CheckCircle className="w-5 h-5" />
      <span>{message}</span>
      <button onClick={onClose} className="ml-2 hover:opacity-80"><X className="w-4 h-4" /></button>
    </div>
  );
}

export function ReportsView() {
  const { setSelectedParcel, getParcelById, setActiveTab, parcels, filteredParcels } = useStore();
  // Use same parcel list as the map (filteredParcels) for "Select Property" in Generate New Report
  const mapParcels = filteredParcels && filteredParcels.length > 0 ? filteredParcels : parcels;
  const [reports, setReports] = useState<Report[]>(INITIAL_REPORTS);
  const [generateModal, setGenerateModal] = useState(false);
  const [viewModal, setViewModal] = useState<{ isOpen: boolean; report: Report | null }>({ isOpen: false, report: null });
  const [toast, setToast] = useState<string | null>(null);
  const [filterType, setFilterType] = useState<string>('all');
  
  // Generate report form
  const [newReport, setNewReport] = useState({
    type: 'violation' as 'violation' | 'prediction' | 'summary' | 'legal',
    parcelId: '',
    title: '',
    includeShap: true,
    includeSatellite: true,
    includeRecommendations: true
  });

  const showToast = (message: string) => {
    setToast(message);
    setTimeout(() => setToast(null), 3000);
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'generated':
        return (<span className="flex items-center gap-1 px-2 py-1 bg-blue-500/20 text-blue-400 rounded text-xs"><CheckCircle size={12} /> Generated</span>);
      case 'approved':
        return (<span className="flex items-center gap-1 px-2 py-1 bg-green-500/20 text-green-400 rounded text-xs"><CheckCircle size={12} /> Approved</span>);
      case 'pending':
        return (<span className="flex items-center gap-1 px-2 py-1 bg-yellow-500/20 text-yellow-400 rounded text-xs"><Clock size={12} /> Pending</span>);
      default:
        return null;
    }
  };

  const getTypeBadge = (type: string) => {
    switch (type) {
      case 'violation': return <span className="px-2 py-1 bg-red-500/20 text-red-400 rounded text-xs">Violation</span>;
      case 'prediction': return <span className="px-2 py-1 bg-purple-500/20 text-purple-400 rounded text-xs">Prediction</span>;
      case 'summary': return <span className="px-2 py-1 bg-cyan-500/20 text-cyan-400 rounded text-xs">Summary</span>;
      case 'legal': return <span className="px-2 py-1 bg-orange-500/20 text-orange-400 rounded text-xs">Legal</span>;
      default: return null;
    }
  };

  const handleViewParcel = (parcelId: string) => {
    const parcel = getParcelById(parcelId);
    if (parcel) {
      setSelectedParcel(parcel);
      setActiveTab('map');
    }
  };

  const handleDownloadReport = (report: Report) => {
    const parcel = report.parcelId ? parcels.find(p => p.id === report.parcelId) : null;
    const reportData: ReportData = {
      id: report.id,
      title: report.title,
      type: report.type,
      parcelId: report.parcelId,
      parcelName: parcel ? `${parcel.khasraNo} - ${parcel.ownerName}` : undefined,
      date: report.date,
      content: report.content || {
        summary: 'Report generated by AEGIS-X system.',
        recommendations: ['Review and take appropriate action']
      }
    };
    downloadReportAsPDF(reportData);
    showToast(`Report "${report.title}" opened for download`);
  };

  const handleViewReport = (report: Report) => {
    setViewModal({ isOpen: true, report });
  };

  const handleGenerateReport = () => {
    const parcel = newReport.parcelId ? parcels.find(p => p.id === newReport.parcelId) : null;
    const reportId = `RPT-${String(reports.length + 1).padStart(3, '0')}`;
    const parcelLabel = parcel ? `Plot ${parcel.plotNo} — ${parcel.village} (${parcel.ownerName})` : null;
    const title = newReport.title || (parcelLabel 
      ? `${newReport.type.charAt(0).toUpperCase() + newReport.type.slice(1)} Report - ${parcelLabel}`
      : `${newReport.type.charAt(0).toUpperCase() + newReport.type.slice(1)} Report - ${new Date().toLocaleDateString()}`);
    
    const violationList = parcel && parcel.violationType !== 'none'
      ? [{ type: parcel.violationType, description: parcel.violationDescription || `${parcel.violationType} detected via satellite imagery and AI analysis`, detectedDate: parcel.violationDate || new Date().toISOString().split('T')[0] }]
      : undefined;
    const violationSummary = parcel && parcel.violationType !== 'none'
      ? `${parcel.violationType}${parcel.violationDescription ? ': ' + parcel.violationDescription : ''}`
      : 'None';

    const newReportData: Report = {
      id: reportId,
      title,
      type: newReport.type,
      parcelId: newReport.parcelId || undefined,
      date: new Date().toISOString().split('T')[0],
      status: 'generated',
      pages: Math.floor(Math.random() * 20) + 8,
      content: {
        summary: parcel 
          ? `AI-generated ${newReport.type} report for Plot ${parcel.plotNo}, ${parcel.village}. Risk score: ${parcel.riskScore}%. Violations: ${violationSummary}. Industry: ${parcel.industryType}.`
          : `AI-generated ${newReport.type} report analyzing land parcels and violations across monitored regions.`,
        riskScore: parcel?.riskScore ?? Math.floor(Math.random() * 40) + 50,
        violations: violationList,
        shapAnalysis: newReport.includeShap ? [
          { factor: 'Payment Default', contribution: Math.floor(Math.random() * 30) + 20 },
          { factor: 'Neighbor Violations', contribution: Math.floor(Math.random() * 25) + 15 },
          { factor: 'Construction Activity', contribution: Math.floor(Math.random() * 20) + 10 },
          { factor: 'Historical Patterns', contribution: Math.floor(Math.random() * 15) + 5 }
        ] : undefined,
        recommendations: newReport.includeRecommendations ? [
          'Conduct immediate site inspection',
          'Issue show cause notice within 7 days',
          'Monitor adjacent parcels for similar patterns',
          'Update risk scoring model with new data'
        ] : undefined
      }
    };
    
    setReports([newReportData, ...reports]);
    setGenerateModal(false);
    setNewReport({ type: 'violation', parcelId: '', title: '', includeShap: true, includeSatellite: true, includeRecommendations: true });
    showToast(`Report "${title}" generated successfully!`);
  };

  const filteredReports = filterType === 'all' ? reports : reports.filter(r => r.type === filterType);

  return (
    <div className="min-h-screen bg-gray-900 text-white p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold flex items-center gap-2">
              <FileText className="text-cyan-400" />
              Reports & Documentation
            </h1>
            <p className="text-gray-400">AI-generated legal reports with SHAP explainability</p>
          </div>
          <button 
            onClick={() => setGenerateModal(true)}
            className="flex items-center gap-2 px-4 py-2 bg-cyan-600 hover:bg-cyan-700 rounded-lg text-sm font-medium transition-colors"
          >
            <Plus size={16} />
            Generate New Report
          </button>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
          {[
            { label: 'Total Reports', value: reports.length, icon: FileText, color: 'bg-blue-500' },
            { label: 'Approved', value: reports.filter(r => r.status === 'approved').length, icon: CheckCircle, color: 'bg-green-500' },
            { label: 'Pending Review', value: reports.filter(r => r.status === 'pending').length, icon: Clock, color: 'bg-yellow-500' },
            { label: 'Violation Reports', value: reports.filter(r => r.type === 'violation').length, icon: AlertTriangle, color: 'bg-red-500' },
          ].map((stat, i) => (
            <motion.div
              key={stat.label}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.1 }}
              className="bg-gray-800 rounded-xl p-4 border border-gray-700"
            >
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-gray-400 text-sm">{stat.label}</p>
                  <p className="text-2xl font-bold mt-1">{stat.value}</p>
                </div>
                <div className={`p-3 rounded-lg ${stat.color}`}>
                  <stat.icon className="w-5 h-5 text-white" />
                </div>
              </div>
            </motion.div>
          ))}
        </div>

        {/* Reports List */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="bg-gray-800 rounded-xl border border-gray-700 overflow-hidden"
        >
          <div className="p-4 border-b border-gray-700 flex items-center justify-between">
            <h3 className="font-semibold">Recent Reports</h3>
            <select 
              value={filterType}
              onChange={(e) => setFilterType(e.target.value)}
              className="bg-gray-700 border border-gray-600 rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:border-cyan-500"
            >
              <option value="all">All Types</option>
              <option value="violation">Violation</option>
              <option value="prediction">Prediction</option>
              <option value="summary">Summary</option>
              <option value="legal">Legal</option>
            </select>
          </div>

          <div className="divide-y divide-gray-700">
            {filteredReports.map((report, index) => (
              <motion.div
                key={report.id}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.5 + index * 0.05 }}
                className="p-4 hover:bg-gray-700/50 transition-colors"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 bg-gray-700 rounded-lg flex items-center justify-center">
                      <FileText className="text-gray-400" size={24} />
                    </div>
                    <div>
                      <h4 className="font-medium">{report.title}</h4>
                      <div className="flex items-center gap-3 mt-1">
                        <span className="text-xs text-gray-400 flex items-center gap-1">
                          <Calendar size={12} />
                          {report.date}
                        </span>
                        <span className="text-xs text-gray-400">{report.pages} pages</span>
                        {getTypeBadge(report.type)}
                        {getStatusBadge(report.status)}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    {report.parcelId && (
                      <button
                        onClick={() => handleViewParcel(report.parcelId!)}
                        className="p-2 hover:bg-gray-600 rounded-lg transition-colors text-gray-400 hover:text-white"
                        title="View Parcel on Map"
                      >
                        <Eye size={18} />
                      </button>
                    )}
                    <button
                      onClick={() => handleViewReport(report)}
                      className="p-2 hover:bg-gray-600 rounded-lg transition-colors text-gray-400 hover:text-white"
                      title="View Report"
                    >
                      <Printer size={18} />
                    </button>
                    <button
                      className="p-2 hover:bg-gray-600 rounded-lg transition-colors text-gray-400 hover:text-white"
                      title="Share"
                    >
                      <Share2 size={18} />
                    </button>
                    <button
                      onClick={() => handleDownloadReport(report)}
                      className="flex items-center gap-2 px-3 py-2 bg-cyan-600 hover:bg-cyan-700 rounded-lg text-sm font-medium transition-colors"
                    >
                      <Download size={16} />
                      Download
                    </button>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        </motion.div>

        {/* Sample Report Preview */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.8 }}
          className="mt-6 bg-gray-800 rounded-xl border border-gray-700 overflow-hidden"
        >
          <div className="p-4 border-b border-gray-700">
            <h3 className="font-semibold">Report Preview: {reports[0]?.title || 'No reports'}</h3>
          </div>
          {reports[0] && (
            <div className="p-6 bg-white text-gray-900">
              <div className="max-w-3xl mx-auto">
                <div className="text-center border-b-2 border-gray-300 pb-4 mb-6">
                  <h1 className="text-2xl font-bold text-gray-800">VIOLATION REPORT</h1>
                  <p className="text-gray-600">Chhattisgarh Industrial Development Corporation</p>
                  <p className="text-sm text-gray-500">Generated by AEGIS-X AI System</p>
                </div>
                <div className="grid grid-cols-2 gap-4 mb-6 text-sm">
                  <div><span className="text-gray-500">Report ID:</span><span className="ml-2 font-semibold">{reports[0].id}</span></div>
                  <div><span className="text-gray-500">Date:</span><span className="ml-2 font-semibold">{new Date(reports[0].date).toLocaleDateString('en-IN', { day: '2-digit', month: 'long', year: 'numeric' })}</span></div>
                </div>
                {reports[0].content?.riskScore && (
                  <div className="mb-6">
                    <h2 className="text-lg font-bold mb-3 text-red-600">⚠️ AI RISK ASSESSMENT</h2>
                    <div className="bg-red-50 border border-red-200 rounded-lg p-4">
                      <p className="font-semibold text-red-800">Risk Score: <span className="text-red-600">{reports[0].content.riskScore}%</span></p>
                      <p className="mt-2 text-gray-600">{reports[0].content.summary}</p>
                    </div>
                  </div>
                )}
                <div className="bg-gray-100 rounded-lg p-4">
                  <h2 className="text-lg font-bold mb-2">RECOMMENDED ACTION</h2>
                  <ol className="list-decimal ml-6 mt-2 text-gray-600">
                    {reports[0].content?.recommendations?.map((r, i) => (<li key={i} className="mb-1">{r}</li>))}
                  </ol>
                </div>
                <div className="mt-8 pt-4 border-t border-gray-300 text-center text-xs text-gray-500">
                  <p>This report was generated automatically by AEGIS-X Geospatial Intelligence Platform</p>
                  <p className="font-semibold mt-2">CONFIDENTIAL - FOR OFFICIAL USE ONLY</p>
                </div>
              </div>
            </div>
          )}
        </motion.div>
      </div>

      {/* Generate Report Modal */}
      <Modal isOpen={generateModal} onClose={() => setGenerateModal(false)} title="Generate New Report">
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-1">Report Type</label>
            <select 
              value={newReport.type} 
              onChange={(e) => setNewReport({ ...newReport, type: e.target.value as any })}
              className="w-full bg-gray-700 border border-gray-600 rounded-lg px-4 py-2 text-white focus:outline-none focus:border-cyan-500"
            >
              <option value="violation">Violation Report</option>
              <option value="prediction">Prediction Report</option>
              <option value="summary">Summary Report</option>
              <option value="legal">Legal Evidence Package</option>
            </select>
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-1">Select Property (Optional)</label>
            <select 
              value={newReport.parcelId} 
              onChange={(e) => setNewReport({ ...newReport, parcelId: e.target.value })}
              className="w-full bg-gray-700 border border-gray-600 rounded-lg px-4 py-2 text-white focus:outline-none focus:border-cyan-500"
            >
              <option value="">-- General Report (No specific parcel) --</option>
              {mapParcels.map(p => (
                <option key={p.id} value={p.id}>
                  Plot {p.plotNo} — {p.village} · {p.ownerName} · {p.industryType} (Risk: {p.riskScore}%)
                </option>
              ))}
            </select>
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-1">Custom Title (Optional)</label>
            <input 
              type="text"
              value={newReport.title}
              onChange={(e) => setNewReport({ ...newReport, title: e.target.value })}
              placeholder="Leave empty for auto-generated title"
              className="w-full bg-gray-700 border border-gray-600 rounded-lg px-4 py-2 text-white focus:outline-none focus:border-cyan-500"
            />
          </div>
          
          <div className="space-y-2">
            <label className="block text-sm font-medium text-gray-300 mb-2">Include Sections</label>
            <label className="flex items-center gap-3 p-3 bg-gray-700/50 rounded-lg cursor-pointer">
              <input 
                type="checkbox" 
                checked={newReport.includeShap}
                onChange={(e) => setNewReport({ ...newReport, includeShap: e.target.checked })}
                className="rounded text-cyan-500"
              />
              <span className="text-white">SHAP Explainability Analysis</span>
            </label>
            <label className="flex items-center gap-3 p-3 bg-gray-700/50 rounded-lg cursor-pointer">
              <input 
                type="checkbox" 
                checked={newReport.includeSatellite}
                onChange={(e) => setNewReport({ ...newReport, includeSatellite: e.target.checked })}
                className="rounded text-cyan-500"
              />
              <span className="text-white">Satellite Imagery Evidence</span>
            </label>
            <label className="flex items-center gap-3 p-3 bg-gray-700/50 rounded-lg cursor-pointer">
              <input 
                type="checkbox" 
                checked={newReport.includeRecommendations}
                onChange={(e) => setNewReport({ ...newReport, includeRecommendations: e.target.checked })}
                className="rounded text-cyan-500"
              />
              <span className="text-white">AI Recommendations</span>
            </label>
          </div>
          
          <button
            onClick={handleGenerateReport}
            className="w-full bg-cyan-600 hover:bg-cyan-700 py-3 rounded-lg font-medium flex items-center justify-center gap-2"
          >
            <FileText className="w-4 h-4" />
            Generate Report
          </button>
        </div>
      </Modal>

      {/* View Report Modal */}
      <Modal isOpen={viewModal.isOpen} onClose={() => setViewModal({ isOpen: false, report: null })} title={viewModal.report?.title || 'Report'}>
        {viewModal.report && (
          <div className="space-y-4">
            <div className="bg-gray-700/50 rounded-lg p-4">
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div><span className="text-gray-400">Report ID:</span><span className="ml-2 text-white">{viewModal.report.id}</span></div>
                <div><span className="text-gray-400">Date:</span><span className="ml-2 text-white">{viewModal.report.date}</span></div>
                <div><span className="text-gray-400">Type:</span><span className="ml-2 text-white capitalize">{viewModal.report.type}</span></div>
                <div><span className="text-gray-400">Pages:</span><span className="ml-2 text-white">{viewModal.report.pages}</span></div>
              </div>
            </div>
            
            {viewModal.report.content?.riskScore && (
              <div className="bg-red-500/10 border border-red-500/30 rounded-lg p-4">
                <h3 className="text-red-400 font-bold mb-2">Risk Assessment</h3>
                <p className="text-3xl font-bold text-white">{viewModal.report.content.riskScore}%</p>
              </div>
            )}
            
            {viewModal.report.content?.summary && (
              <div>
                <h4 className="font-semibold text-white mb-2">Summary</h4>
                <p className="text-gray-300">{viewModal.report.content.summary}</p>
              </div>
            )}
            
            {viewModal.report.content?.violations && viewModal.report.content.violations.length > 0 && (
              <div>
                <h4 className="font-semibold text-white mb-2">Detected Violations</h4>
                {viewModal.report.content.violations.map((v, i) => (
                  <div key={i} className="bg-gray-700/50 rounded-lg p-3 mb-2">
                    <p className="font-medium text-white">{v.type}</p>
                    <p className="text-sm text-gray-400">{v.description}</p>
                    <p className="text-xs text-gray-500">Detected: {v.detectedDate}</p>
                  </div>
                ))}
              </div>
            )}
            
            {viewModal.report.content?.shapAnalysis && (
              <div>
                <h4 className="font-semibold text-white mb-2">SHAP Analysis</h4>
                <div className="space-y-2">
                  {viewModal.report.content.shapAnalysis.map((s, i) => (
                    <div key={i}>
                      <div className="flex justify-between text-sm mb-1">
                        <span className="text-gray-300">{s.factor}</span>
                        <span className="text-white font-medium">{s.contribution}%</span>
                      </div>
                      <div className="bg-gray-700 h-2 rounded-full">
                        <div className="bg-cyan-500 h-full rounded-full" style={{ width: `${s.contribution}%` }}></div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
            
            {viewModal.report.content?.recommendations && (
              <div>
                <h4 className="font-semibold text-white mb-2">Recommendations</h4>
                <ul className="list-disc list-inside text-gray-300 space-y-1">
                  {viewModal.report.content.recommendations.map((r, i) => (<li key={i}>{r}</li>))}
                </ul>
              </div>
            )}
            
            <button 
              onClick={() => { handleDownloadReport(viewModal.report!); setViewModal({ isOpen: false, report: null }); }}
              className="w-full bg-cyan-600 hover:bg-cyan-700 py-3 rounded-lg font-medium flex items-center justify-center gap-2"
            >
              <Download className="w-4 h-4" />
              Download Full Report
            </button>
          </div>
        )}
      </Modal>

      {toast && <Toast message={toast} onClose={() => setToast(null)} />}
    </div>
  );
}

