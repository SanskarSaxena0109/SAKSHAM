import { useState } from 'react';
import { motion } from 'framer-motion';
import { TrendingUp, TrendingDown, AlertTriangle, CheckCircle, MapPin, DollarSign, Building2, Activity, Database, TrendingUp as RiskTrend, FileText, Download, X, ExternalLink } from 'lucide-react';
import { PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Legend, AreaChart, Area } from 'recharts';
import { useStore } from '../../store/useStore';
import { TIME_SERIES } from '../../data/cgLandRecords';

interface AnalyticsDashboardProps {
  onNavigateToMap?: (parcelId: string) => void;
}

export function AnalyticsDashboard({ onNavigateToMap }: AnalyticsDashboardProps) {
  const { getStatistics, setSelectedParcel, parcels, dataSource, setMapCenter, setMapZoom, underutilizedLands } = useStore();
  const stats = getStatistics();
  const [showValuationReport, setShowValuationReport] = useState(false);
  const [reportGenerated, setReportGenerated] = useState(false);
  const [selectedParcelId, setSelectedParcelId] = useState<string | null>(null);
  const [isDownloading, setIsDownloading] = useState(false);
  const [showReportPreview, setShowReportPreview] = useState(false);

  const selectedParcel = parcels.find(p => p.id === selectedParcelId);
  const selectedValuation = underutilizedLands.find(u => u.parcelId === selectedParcelId);

  const totalPotentialValue = selectedValuation ? selectedValuation.estimatedValue : 0;

  const riskDistribution = [
    { name: 'High Risk', value: stats.highRisk, color: '#ef4444' },
    { name: 'Medium Risk', value: stats.mediumRisk, color: '#f59e0b' },
    { name: 'Low Risk', value: stats.lowRisk, color: '#22c55e' },
  ];

  const violationTypes = [
    { type: 'Encroachment', count: parcels.filter(p => p.violationType === 'encroachment').length },
    { type: 'Height', count: parcels.filter(p => p.violationType === 'height').length },
    { type: 'Usage', count: parcels.filter(p => p.violationType === 'usage').length },
    { type: 'Multiple', count: parcels.filter(p => p.violationType === 'multiple').length },
  ];

  const industryTypes = [...new Set(parcels.map(p => p.industryType))];

  const getIndustryColor = (type: string): string => {
    switch (type.toLowerCase()) {
      case 'steel manufacturing': return '#dc2626';
      case 'textile mill': return '#7c3aed';
      case 'warehouse': return '#2563eb';
      case 'auto parts': return '#ea580c';
      case 'chemical': return '#059669';
      case 'food processing': return '#db2777';
      case 'cement': return '#64748b';
      case 'power plant': return '#dc2626';
      default: return '#06b6d4';
    }
  };

  const getRiskColor = (score: number): string => {
    if (score >= 70) return '#ef4444';
    if (score >= 30) return '#f59e0b';
    return '#22c55e';
  };

  const handleViewOnMap = (parcelId: string) => {
    if (onNavigateToMap) {
      onNavigateToMap(parcelId);
      return;
    }
    const parcel = parcels.find(p => p.id === parcelId);
    if (parcel) {
      setSelectedParcel(parcel);
      setMapCenter(parcel.coordinates);
      setMapZoom(16);
    }
  };

  const handleGenerateValuation = (parcelId: string) => {
    setSelectedParcelId(parcelId);
    setShowValuationReport(true);
    setTimeout(() => {
      setReportGenerated(true);
    }, 1000);
  };

  const handleCloseReport = () => {
    setShowValuationReport(false);
    setReportGenerated(false);
    setSelectedParcelId(null);
  };

  const handleDownloadReport = () => {
    if (!selectedParcel) return;
    
    setIsDownloading(true);
    
    const areaSqM = getParcelAreaSqM(selectedParcel);
    const landValue = selectedValuation?.estimatedValue ?? areaSqM * 2500;
    const monthlyRevenue = selectedValuation?.monthlyRevenuePotential ?? landValue * 0.03;
    const reportDate = new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'long', year: 'numeric' });
    const reportId = `VAL-${selectedParcel.id}-${Date.now()}`;
    
    const reportContent = `
================================================================================
                    AEGIS-X LAND VALUATION REPORT
                    Chhattisgarh State Industrial Development Corporation
================================================================================

Report Date: ${reportDate}
Report ID: ${reportId}

--------------------------------------------------------------------------------
                        PARCEL DETAILS
--------------------------------------------------------------------------------

Plot Number:         ${selectedParcel.plotNo}
Khasra Number:       ${selectedParcel.khasraNo}
Owner Name:          ${selectedParcel.ownerName}
Owner Type:          ${String(selectedParcel.ownerType ?? '').toUpperCase()}
Industry Type:       ${selectedParcel.industryType}
Location:            ${selectedParcel.village}, ${selectedParcel.tehsil ?? ''}, ${selectedParcel.district}
Area:                ${getParcelAreaHa(selectedParcel).toFixed(2)} Hectares (${areaSqM.toLocaleString()} sq.m)

--------------------------------------------------------------------------------
                        VALUATION ANALYSIS
--------------------------------------------------------------------------------

Estimated Land Value:        ${formatCurrency(landValue)}
Monthly Revenue Potential:   ${formatCurrency(monthlyRevenue)}
Annual Revenue Potential:     ${formatCurrency(monthlyRevenue * 12)}
Current Usage:              ${getParcelCurrentUsage(selectedParcel)}
${selectedValuation ? `
Potential Usage:            ${selectedValuation.potentialUsage}
Identification Reason:      ${selectedValuation.reason}
` : ''}
--------------------------------------------------------------------------------
                        RISK ASSESSMENT
--------------------------------------------------------------------------------

Current Risk Score:     ${selectedParcel.riskScore}%
Risk Level:             ${selectedParcel.riskScore >= 70 ? 'HIGH' : selectedParcel.riskScore >= 30 ? 'MEDIUM' : 'LOW'}
Violation Type:         ${selectedParcel.violationType === 'none' ? 'None' : String(selectedParcel.violationType).toUpperCase()}
Violation Probability:  ${((selectedParcel.violationProbability ?? 0) * 100).toFixed(1)}%

--------------------------------------------------------------------------------
                        PAYMENT STATUS
--------------------------------------------------------------------------------

Payment Status:    ${String(getParcelPaymentStatus(selectedParcel)).toUpperCase()}
Last Payment:      ${getParcelLastPayment(selectedParcel)}
Payment Delay:     ${getParcelPaymentDelayDays(selectedParcel)} days

--------------------------------------------------------------------------------
                        RECOMMENDATIONS
--------------------------------------------------------------------------------

${selectedValuation ? `
1. ${selectedValuation.potentialUsage}
   - Reason: ${selectedValuation.reason}
   - Expected Revenue Increase: ${((selectedValuation.monthlyRevenuePotential / monthlyRevenue - 1) * 100).toFixed(0)}%
` : ''}
2. Regular monitoring recommended due to ${selectedParcel.riskScore >= 70 ? 'high risk score' : selectedParcel.violationProbability > 0.5 ? 'high violation probability' : 'moderate risk level'}

--------------------------------------------------------------------------------
                        CERTIFICATION
--------------------------------------------------------------------------------

This report is generated by AEGIS-X (Autonomous Geospatial Intelligence System)
using satellite imagery analysis and AI-powered risk assessment models.

The valuation estimates are based on:
- Sentinel-1/2 Satellite Data
- Computer Vision Analysis (SAM, DINOv2)
- Graph Neural Networks for risk prediction
- Market rates for Chhattisgarh industrial zones

For queries, contact: csidc-land-gov.in

================================================================================
                         END OF REPORT
================================================================================
    `;

    const blob = new Blob([reportContent], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `LandValuation_${selectedParcel.plotNo}_${selectedParcel.id}_${new Date().toISOString().split('T')[0]}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    
    setTimeout(() => {
      setIsDownloading(false);
    }, 1000);
  };

  const formatCurrency = (amount: number) => {
    if (amount >= 10000000) return `₹${(amount / 10000000).toFixed(1)}Cr`;
    if (amount >= 100000) return `₹${(amount / 100000).toFixed(1)}L`;
    return `₹${amount.toLocaleString()}`;
  };

  // Safe parcel accessors for reports (avoid white screen from undefined optional fields)
  const getParcelAreaSqM = (p: typeof selectedParcel) =>
    p?.areaSqMeters ?? (p as { plotArea?: number })?.plotArea ?? 0;
  const getParcelAreaHa = (p: typeof selectedParcel) =>
    p?.areaHectares ?? (getParcelAreaSqM(p) / 10000);
  const getParcelPaymentStatus = (p: typeof selectedParcel) =>
    (p?.paymentStatus as string) ?? '—';
  const getParcelLastPayment = (p: typeof selectedParcel) =>
    p?.lastPaymentDate ?? '—';
  const getParcelPaymentDelayDays = (p: typeof selectedParcel) =>
    p?.paymentDelayDays ?? (p as { paymentDelay?: number })?.paymentDelay ?? '—';
  const getParcelCurrentUsage = (p: typeof selectedParcel) =>
    p?.currentUsage ?? p?.approvedUsage ?? 'Industrial';

  const monthlyChanges = TIME_SERIES
    .filter(t => t.parcelId === 'CG-RPR-SLT-002')
    .map(t => ({
      date: t.date,
      area: t.detectedArea,
      change: t.changeScore * 100,
    }));

  const districtStats = [
    { district: 'Raipur', parcels: parcels.filter(p => p.district === 'Raipur').length, violations: parcels.filter(p => p.district === 'Raipur' && p.violationType !== 'none').length, risk: Math.round(parcels.filter(p => p.district === 'Raipur').reduce((sum, p) => sum + p.riskScore, 0) / Math.max(parcels.filter(p => p.district === 'Raipur').length, 1)) },
    { district: 'Durg', parcels: parcels.filter(p => p.district === 'Durg').length, violations: parcels.filter(p => p.district === 'Durg' && p.violationType !== 'none').length, risk: Math.round(parcels.filter(p => p.district === 'Durg').reduce((sum, p) => sum + p.riskScore, 0) / Math.max(parcels.filter(p => p.district === 'Durg').length, 1)) },
    { district: 'Bilaspur', parcels: parcels.filter(p => p.district === 'Bilaspur').length, violations: parcels.filter(p => p.district === 'Bilaspur' && p.violationType !== 'none').length, risk: Math.round(parcels.filter(p => p.district === 'Bilaspur').reduce((sum, p) => sum + p.riskScore, 0) / Math.max(parcels.filter(p => p.district === 'Bilaspur').length, 1)) },
    { district: 'Korba', parcels: parcels.filter(p => p.district === 'Korba').length, violations: parcels.filter(p => p.district === 'Korba' && p.violationType !== 'none').length, risk: Math.round(parcels.filter(p => p.district === 'Korba').reduce((sum, p) => sum + p.riskScore, 0) / Math.max(parcels.filter(p => p.district === 'Korba').length, 1)) },
  ];

  const StatCard = ({ 
    title, 
    value, 
    subValue, 
    icon: Icon, 
    trend, 
    color 
  }: { 
    title: string; 
    value: string | number; 
    subValue?: string; 
    icon: React.ElementType; 
    trend?: 'up' | 'down'; 
    color: string;
  }) => (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-gray-800 rounded-xl p-5 border border-gray-700"
    >
      <div className="flex items-start justify-between">
        <div>
          <p className="text-gray-400 text-sm mb-1">{title}</p>
          <p className="text-2xl font-bold text-white">{value}</p>
          {subValue && (
            <p className="text-xs text-gray-500 mt-1">{subValue}</p>
          )}
        </div>
        <div className={`p-3 rounded-lg ${color}`}>
          <Icon className="w-5 h-5 text-white" />
        </div>
      </div>
      {trend && (
        <div className={`flex items-center gap-1 mt-3 text-sm ${
          trend === 'up' ? 'text-red-400' : 'text-green-400'
        }`}>
          {trend === 'up' ? <TrendingUp size={14} /> : <TrendingDown size={14} />}
          <span>{trend === 'up' ? '+12%' : '-8%'} from last month</span>
        </div>
      )}
    </motion.div>
  );

  return (
    <div className="min-h-screen bg-gray-900 text-white p-6">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold">Analytics Dashboard</h1>
            <p className="text-gray-400">Chhattisgarh Land Intelligence Overview</p>
          </div>
        </div>

        {/* Valuation Report for Specific Industry */}
        {showValuationReport && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-gradient-to-r from-emerald-900/50 to-cyan-900/50 border border-emerald-500/30 rounded-xl p-6"
          >
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-xl font-bold flex items-center gap-2">
                  <TrendingUp className="text-emerald-400" size={24} />
                  Land Valuation Report
                </h3>
                {selectedParcel && (
                  <p className="text-emerald-400 text-sm mt-1">
                    {selectedParcel.industryType} - {selectedParcel.plotNo} ({selectedParcel.ownerName})
                  </p>
                )}
              </div>
              <div className="flex items-center gap-3">
                <button 
                  onClick={() => handleViewOnMap(selectedParcelId!)}
                  className="px-3 py-1.5 bg-cyan-600 hover:bg-cyan-700 rounded-lg text-sm font-medium flex items-center gap-1"
                >
                  <MapPin size={14} />
                  View on Map
                </button>
                <button
                  onClick={handleCloseReport}
                  className="text-gray-400 hover:text-white p-1"
                >
                  <X size={20} />
                </button>
              </div>
            </div>
            
            {reportGenerated ? (
              <div className="space-y-4">
                {selectedParcel && (
                  <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                    <div className="bg-emerald-500/20 border border-emerald-500/30 rounded-lg p-4">
                      <div className="text-emerald-400 text-sm mb-1">Plot Number</div>
                      <div className="text-xl font-bold text-white">{selectedParcel.plotNo}</div>
                    </div>
                    <div className="bg-cyan-500/20 border border-cyan-500/30 rounded-lg p-4">
                      <div className="text-cyan-400 text-sm mb-1">Industry Type</div>
                      <div className="text-xl font-bold text-white">{selectedParcel.industryType}</div>
                    </div>
                    <div className="bg-purple-500/20 border border-purple-500/30 rounded-lg p-4">
                      <div className="text-purple-400 text-sm mb-1">Area</div>
                      <div className="text-xl font-bold text-white">{getParcelAreaHa(selectedParcel).toFixed(2)} Ha</div>
                    </div>
                    <div className="bg-yellow-500/20 border border-yellow-500/30 rounded-lg p-4">
                      <div className="text-yellow-400 text-sm mb-1">Est. Land Value</div>
                      <div className="text-xl font-bold text-white">{formatCurrency(totalPotentialValue || getParcelAreaSqM(selectedParcel) * 2500)}</div>
                    </div>
                  </div>
                )}

                {/* Land Details */}
                <div className="mt-4">
                  <h4 className="font-semibold mb-3 text-emerald-400">Land Details</h4>
                  <div className="bg-gray-800/50 rounded-lg p-4 grid grid-cols-2 md:grid-cols-4 gap-4">
                    <div>
                      <div className="text-gray-400 text-xs">Owner</div>
                      <div className="text-white font-medium">{selectedParcel?.ownerName}</div>
                    </div>
                    <div>
                      <div className="text-gray-400 text-xs">Location</div>
                      <div className="text-white font-medium">{selectedParcel?.village}, {selectedParcel?.district}</div>
                    </div>
                    <div>
                      <div className="text-gray-400 text-xs">Current Usage</div>
                      <div className="text-white font-medium">{selectedParcel ? getParcelCurrentUsage(selectedParcel) : '—'}</div>
                    </div>
                    <div>
                      <div className="text-gray-400 text-xs">Risk Score</div>
                      <div className="text-white font-medium" style={{ color: getRiskColor(selectedParcel?.riskScore || 0) }}>
                        {selectedParcel?.riskScore}%
                      </div>
                    </div>
                  </div>
                </div>

                {/* Valuation Details */}
                {selectedValuation && (
                  <div className="mt-4">
                    <h4 className="font-semibold mb-3 text-cyan-400">Valuation Analysis</h4>
                    <div className="bg-gray-800/50 rounded-lg p-4 grid grid-cols-2 md:grid-cols-4 gap-4">
                      <div>
                        <div className="text-gray-400 text-xs">Estimated Value</div>
                        <div className="text-green-400 font-bold text-lg">{formatCurrency(selectedValuation.estimatedValue)}</div>
                      </div>
                      <div>
                        <div className="text-gray-400 text-xs">Monthly Revenue Potential</div>
                        <div className="text-cyan-400 font-bold text-lg">{formatCurrency(selectedValuation.monthlyRevenuePotential)}</div>
                      </div>
                      <div>
                        <div className="text-gray-400 text-xs">Annual Revenue</div>
                        <div className="text-purple-400 font-bold text-lg">{formatCurrency(selectedValuation.monthlyRevenuePotential * 12)}</div>
                      </div>
                      <div>
                        <div className="text-gray-400 text-xs">Current Usage</div>
                        <div className="text-white font-medium">{selectedValuation.currentUsage}</div>
                      </div>
                    </div>
                    <div className="mt-3 p-3 bg-yellow-500/10 border border-yellow-500/30 rounded-lg">
                      <div className="text-yellow-400 text-sm font-medium">Recommendation</div>
                      <div className="text-white">{selectedValuation.potentialUsage}</div>
                      <div className="text-gray-400 text-xs mt-1">{selectedValuation.reason}</div>
                    </div>
                  </div>
                )}

                <div className="mt-4 flex justify-end gap-3">
                  <button 
                    onClick={() => setShowReportPreview(true)}
                    className="px-4 py-2 bg-purple-600 hover:bg-purple-700 rounded-lg flex items-center gap-2"
                  >
                    <ExternalLink size={16} />
                    Preview Report
                  </button>
                  <button 
                    onClick={handleDownloadReport}
                    disabled={isDownloading}
                    className="px-4 py-2 bg-blue-600 hover:bg-blue-700 rounded-lg flex items-center gap-2 disabled:opacity-50"
                  >
                    {isDownloading ? (
                      <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                    ) : (
                      <Download size={16} />
                    )}
                    {isDownloading ? 'Generating...' : 'Download Report'}
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex items-center justify-center py-8">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-emerald-400"></div>
                <span className="ml-3 text-emerald-400">Generating Valuation Report...</span>
              </div>
            )}
          </motion.div>
        )}

        {/* Report Preview Modal */}
        {showReportPreview && selectedParcel && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="bg-gray-900 border border-gray-700 rounded-2xl max-w-4xl w-full max-h-[90vh] overflow-hidden"
            >
              {/* Preview Header */}
              <div className="flex items-center justify-between p-4 border-b border-gray-700 bg-gray-800">
                <div>
                  <h3 className="text-lg font-bold text-white">Land Valuation Report Preview</h3>
                  <p className="text-sm text-gray-400">{selectedParcel.plotNo} - {selectedParcel.industryType}</p>
                </div>
                <div className="flex gap-2">
                  <button 
                    onClick={handleDownloadReport}
                    className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 rounded-lg text-sm flex items-center gap-1"
                  >
                    <Download size={14} />
                    Download
                  </button>
                  <button 
                    onClick={() => setShowReportPreview(false)}
                    className="p-2 hover:bg-gray-700 rounded-lg"
                  >
                    <X size={20} className="text-gray-400" />
                  </button>
                </div>
              </div>

              {/* Preview Content */}
              <div className="p-6 overflow-y-auto max-h-[70vh]">
                <div className="bg-white text-gray-900 rounded-lg p-8 font-mono text-sm">
                  <div className="text-center border-b-2 border-gray-300 pb-4 mb-4">
                    <h1 className="text-2xl font-bold">AEGIS-X LAND VALUATION REPORT</h1>
                    <p className="text-gray-600">Chhattisgarh State Industrial Development Corporation</p>
                  </div>
                  
                  <div className="mb-4">
                    <p><strong>Report Date:</strong> {new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'long', year: 'numeric' })}</p>
                    <p><strong>Report ID:</strong> VAL-{selectedParcel.id}-{Date.now()}</p>
                  </div>

                  <h2 className="text-lg font-bold border-b border-gray-300 pb-1 mb-3">PARCEL DETAILS</h2>
                  <div className="grid grid-cols-2 gap-2 mb-4">
                    <p><strong>Plot Number:</strong> {selectedParcel.plotNo}</p>
                    <p><strong>Khasra Number:</strong> {selectedParcel.khasraNo}</p>
                    <p><strong>Owner Name:</strong> {selectedParcel.ownerName}</p>
                    <p><strong>Industry Type:</strong> {selectedParcel.industryType}</p>
                    <p><strong>Location:</strong> {selectedParcel.village}, {selectedParcel.district}</p>
                    <p><strong>Area:</strong> {getParcelAreaHa(selectedParcel).toFixed(2)} Ha ({getParcelAreaSqM(selectedParcel).toLocaleString()} sq.m)</p>
                  </div>

                  <h2 className="text-lg font-bold border-b border-gray-300 pb-1 mb-3">VALUATION ANALYSIS</h2>
                  <div className="grid grid-cols-2 gap-2 mb-4">
                    <p><strong>Estimated Land Value:</strong> {formatCurrency(selectedValuation?.estimatedValue ?? getParcelAreaSqM(selectedParcel) * 2500)}</p>
                    <p><strong>Monthly Revenue Potential:</strong> {formatCurrency(selectedValuation?.monthlyRevenuePotential ?? (getParcelAreaSqM(selectedParcel) * 2500 * 0.03))}</p>
                    <p><strong>Annual Revenue Potential:</strong> {formatCurrency((selectedValuation?.monthlyRevenuePotential ?? (getParcelAreaSqM(selectedParcel) * 2500 * 0.03)) * 12)}</p>
                    <p><strong>Current Usage:</strong> {getParcelCurrentUsage(selectedParcel)}</p>
                    {selectedValuation && (
                      <>
                        <p><strong>Potential Usage:</strong> {selectedValuation.potentialUsage}</p>
                        <p><strong>Identification Reason:</strong> {selectedValuation.reason}</p>
                      </>
                    )}
                  </div>

                  <h2 className="text-lg font-bold border-b border-gray-300 pb-1 mb-3">RISK ASSESSMENT</h2>
                  <div className="grid grid-cols-2 gap-2 mb-4">
                    <p><strong>Current Risk Score:</strong> {selectedParcel.riskScore}%</p>
                    <p><strong>Risk Level:</strong> {selectedParcel.riskScore >= 70 ? 'HIGH' : selectedParcel.riskScore >= 30 ? 'MEDIUM' : 'LOW'}</p>
                    <p><strong>Violation Type:</strong> {selectedParcel.violationType === 'none' ? 'None' : String(selectedParcel.violationType).toUpperCase()}</p>
                    <p><strong>Violation Probability:</strong> {((selectedParcel.violationProbability ?? 0) * 100).toFixed(1)}%</p>
                  </div>

                  <h2 className="text-lg font-bold border-b border-gray-300 pb-1 mb-3">PAYMENT STATUS</h2>
                  <div className="grid grid-cols-2 gap-2 mb-4">
                    <p><strong>Payment Status:</strong> {String(getParcelPaymentStatus(selectedParcel)).toUpperCase()}</p>
                    <p><strong>Last Payment:</strong> {getParcelLastPayment(selectedParcel)}</p>
                    <p><strong>Payment Delay:</strong> {getParcelPaymentDelayDays(selectedParcel)} days</p>
                  </div>

                  <div className="text-center text-gray-500 text-xs mt-8 pt-4 border-t border-gray-300">
                    <p>This report is generated by AEGIS-X using satellite imagery analysis and AI-powered risk assessment models.</p>
                    <p>For queries, contact: csidc-land-gov.in</p>
                  </div>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}

        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard
            title="Total Parcels Monitored"
            value={stats.totalParcels}
            subValue={`${stats.totalArea.toFixed(1)} Hectares`}
            icon={MapPin}
            color="bg-blue-500"
          />
          <StatCard
            title="High Risk Parcels"
            value={stats.highRisk}
            subValue="Immediate attention required"
            icon={AlertTriangle}
            trend="up"
            color="bg-red-500"
          />
          <StatCard
            title="Active Violations"
            value={stats.totalViolations}
            subValue={`${stats.predictedViolations} predicted`}
            icon={Building2}
            trend="up"
            color="bg-orange-500"
          />
          <StatCard
            title="Estimated Revenue Loss"
            value={`₹${(stats.estimatedLoss / 10000000).toFixed(1)} Cr`}
            subValue="Based on current violations"
            icon={DollarSign}
            color="bg-purple-500"
          />
        </div>

        {/* Industrial Areas with Land Valuation */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.15 }}
          className="bg-gray-800 rounded-xl p-5 border border-gray-700"
        >
          <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
            <Building2 className="text-cyan-400" size={20} />
            Industrial Areas with Land Valuation
          </h3>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="text-left text-gray-400 text-sm border-b border-gray-700">
                  <th className="pb-3 font-medium">Plot No.</th>
                  <th className="pb-3 font-medium">Industry Type</th>
                  <th className="pb-3 font-medium">Owner</th>
                  <th className="pb-3 font-medium">District</th>
                  <th className="pb-3 font-medium">Area</th>
                  <th className="pb-3 font-medium">Est. Land Value</th>
                  <th className="pb-3 font-medium">Risk</th>
                  <th className="pb-3 font-medium">Actions</th>
                </tr>
              </thead>
              <tbody>
                {parcels.map((parcel) => {
                  const valuation = underutilizedLands.find(u => u.parcelId === parcel.id);
                  const landValue = valuation?.estimatedValue ?? (getParcelAreaSqM(parcel) * 2500);
                  return (
                    <tr key={parcel.id} className="border-b border-gray-700/50 hover:bg-gray-700/30">
                      <td className="py-3 font-medium">{parcel.plotNo}</td>
                      <td className="py-3">
                        <span 
                          className="px-2 py-1 rounded text-xs font-medium"
                          style={{ backgroundColor: getIndustryColor(parcel.industryType) + '20', color: getIndustryColor(parcel.industryType) }}
                        >
                          {parcel.industryType}
                        </span>
                      </td>
                      <td className="py-3 text-gray-300">{parcel.ownerName}</td>
                      <td className="py-3 text-gray-300">{parcel.district}</td>
                      <td className="py-3 text-gray-300">{getParcelAreaHa(parcel).toFixed(2)} Ha</td>
                      <td className="py-3">
                        <span className="text-green-400 font-medium">{formatCurrency(landValue)}</span>
                      </td>
                      <td className="py-3">
                        <div className="flex items-center gap-2">
                          <div className="w-16 h-2 bg-gray-700 rounded-full overflow-hidden">
                            <div 
                              className="h-full rounded-full"
                              style={{ width: `${parcel.riskScore}%`, backgroundColor: getRiskColor(parcel.riskScore) }}
                            />
                          </div>
                          <span className="text-sm" style={{ color: getRiskColor(parcel.riskScore) }}>{parcel.riskScore}%</span>
                        </div>
                      </td>
                      <td className="py-3">
                        <button 
                          onClick={() => handleGenerateValuation(parcel.id)}
                          className="px-3 py-1.5 bg-emerald-500/20 text-emerald-400 rounded text-xs hover:bg-emerald-500/30 flex items-center gap-1"
                        >
                          <FileText size={12} />
                          Generate Valuation
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </motion.div>

        {/* Charts Row */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Risk Distribution Pie */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="bg-gray-800 rounded-xl p-5 border border-gray-700"
          >
            <h3 className="text-lg font-semibold mb-4">Risk Distribution</h3>
            <ResponsiveContainer width="100%" height={250}>
              <PieChart>
                <Pie
                  data={riskDistribution}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={80}
                  paddingAngle={5}
                  dataKey="value"
                >
                  {riskDistribution.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip 
                  contentStyle={{ 
                    backgroundColor: '#1f2937', 
                    border: '1px solid #374151',
                    borderRadius: '8px'
                  }}
                />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </motion.div>

          {/* Violation Types Bar */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="bg-gray-800 rounded-xl p-5 border border-gray-700"
          >
            <h3 className="text-lg font-semibold mb-4">Violations by Type</h3>
            <ResponsiveContainer width="100%" height={250}>
              <BarChart data={violationTypes}>
                <XAxis 
                  dataKey="type" 
                  tick={{ fill: '#9ca3af', fontSize: 12 }}
                  axisLine={{ stroke: '#4b5563' }}
                />
                <YAxis 
                  tick={{ fill: '#9ca3af', fontSize: 12 }}
                  axisLine={{ stroke: '#4b5563' }}
                />
                <Tooltip 
                  contentStyle={{ 
                    backgroundColor: '#1f2937', 
                    border: '1px solid #374151',
                    borderRadius: '8px'
                  }}
                />
                <Bar dataKey="count" fill="#ef4444" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </motion.div>

          {/* Industry Types Distribution */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.25 }}
            className="bg-gray-800 rounded-xl p-5 border border-gray-700"
          >
            <h3 className="text-lg font-semibold mb-4">Industry Distribution</h3>
            <ResponsiveContainer width="100%" height={250}>
              <PieChart>
                <Pie
                  data={industryTypes.map(type => ({ 
                    name: type, 
                    value: parcels.filter(p => p.industryType === type).length,
                    color: getIndustryColor(type)
                  }))}
                  cx="50%"
                  cy="50%"
                  innerRadius={50}
                  outerRadius={80}
                  paddingAngle={3}
                  dataKey="value"
                >
                  {industryTypes.map((type, index) => (
                    <Cell key={`cell-${index}`} fill={getIndustryColor(type)} />
                  ))}
                </Pie>
                <Tooltip 
                  contentStyle={{ 
                    backgroundColor: '#1f2937', 
                    border: '1px solid #374151',
                    borderRadius: '8px'
                  }}
                />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </motion.div>
        </div>

        {/* Change Detection Timeline */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="bg-gray-800 rounded-xl p-5 border border-gray-700"
        >
          <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
            <RiskTrend className="text-cyan-400" size={20} />
            Change Detection Trend
          </h3>
          <ResponsiveContainer width="100%" height={250}>
            <AreaChart data={monthlyChanges}>
              <defs>
                <linearGradient id="colorArea" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#06b6d4" stopOpacity={0.4}/>
                  <stop offset="95%" stopColor="#06b6d4" stopOpacity={0}/>
                </linearGradient>
              </defs>
              <XAxis 
                dataKey="date" 
                tick={{ fill: '#9ca3af', fontSize: 10 }}
                axisLine={{ stroke: '#4b5563' }}
              />
              <YAxis 
                tick={{ fill: '#9ca3af', fontSize: 10 }}
                axisLine={{ stroke: '#4b5563' }}
              />
              <Tooltip 
                contentStyle={{ 
                  backgroundColor: '#1f2937', 
                  border: '1px solid #374151',
                  borderRadius: '8px'
                }}
              />
              <Area 
                type="monotone" 
                dataKey="change" 
                stroke="#06b6d4" 
                fill="url(#colorArea)"
                strokeWidth={2}
              />
            </AreaChart>
          </ResponsiveContainer>
        </motion.div>

        {/* District Overview */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="bg-gray-800 rounded-xl p-5 border border-gray-700"
        >
          <h3 className="text-lg font-semibold mb-4">District-wise Overview</h3>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="text-left text-gray-400 text-sm border-b border-gray-700">
                  <th className="pb-3 font-medium">District</th>
                  <th className="pb-3 font-medium">Total Parcels</th>
                  <th className="pb-3 font-medium">Active Violations</th>
                  <th className="pb-3 font-medium">Avg Risk Score</th>
                  <th className="pb-3 font-medium">Status</th>
                </tr>
              </thead>
              <tbody>
                {districtStats.map((district) => (
                  <tr key={district.district} className="border-b border-gray-700/50">
                    <td className="py-4 font-medium">{district.district}</td>
                    <td className="py-4">{district.parcels}</td>
                    <td className="py-4">
                      <span className={`px-2 py-1 rounded text-xs font-medium ${
                        district.violations > 0 ? 'bg-red-500/20 text-red-400' : 'bg-green-500/20 text-green-400'
                      }`}>
                        {district.violations}
                      </span>
                    </td>
                    <td className="py-4">
                      <div className="flex items-center gap-2">
                        <div className="w-20 h-2 bg-gray-700 rounded-full overflow-hidden">
                          <div 
                            className={`h-full ${
                              district.risk >= 70 ? 'bg-red-500' :
                              district.risk >= 30 ? 'bg-orange-500' : 'bg-green-500'
                            }`}
                            style={{ width: `${district.risk}%` }}
                          />
                        </div>
                        <span className="text-sm">{district.risk}%</span>
                      </div>
                    </td>
                    <td className="py-4">
                      {district.violations > 0 ? (
                        <span className="flex items-center gap-1 text-orange-400 text-sm">
                          <Activity size={14} /> Monitoring
                        </span>
                      ) : (
                        <span className="flex items-center gap-1 text-green-400 text-sm">
                          <CheckCircle size={14} /> Clear
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </motion.div>

        {/* Data Source Indicator */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.45 }}
          className="bg-gray-800 rounded-xl p-4 border border-gray-700 mb-6"
        >
          <div className="flex items-center gap-3">
            <Database className={dataSource === 'api' ? 'text-green-400' : 'text-yellow-400'} size={20} />
            <span className="text-sm">
              Data Source: <span className={dataSource === 'api' ? 'text-green-400 font-bold' : 'text-yellow-400 font-bold'}>
                {dataSource === 'api' ? '🔗 PostgreSQL Database (Live)' : '📁 Mock Data (Offline)'}
              </span>
            </span>
          </div>
        </motion.div>
      </div>
    </div>
  );
}

