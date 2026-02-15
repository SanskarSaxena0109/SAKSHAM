import { useState, useEffect } from 'react';
import { ArrowLeft, ThumbsUp, ThumbsDown, HelpCircle, Send, CheckCircle, XCircle, Clock } from 'lucide-react';
import { useStore, AlertItem } from '../store/useStore';

interface FeedbackPageProps {
  onBack: () => void;
}

export default function FeedbackPage({ onBack }: FeedbackPageProps) {
  const { alerts, feedbacks, userName, addFeedback, getParcelById, fetchAlerts } = useStore();
  const [selectedAlert, setSelectedAlert] = useState<AlertItem | null>(null);
  const [feedbackType, setFeedbackType] = useState<'confirmed' | 'false_positive' | 'needs_more_info' | null>(null);
  const [comments, setComments] = useState('');

  useEffect(() => {
    fetchAlerts();
  }, [fetchAlerts]);

  const pendingAlerts = alerts.filter(a => a.status === 'pending');

  const handleSubmitFeedback = () => {
    if (selectedAlert && feedbackType) {
      addFeedback({
        parcelId: selectedAlert.parcelId,
        alertId: selectedAlert.id,
        feedback: feedbackType,
        comments: comments || undefined,
        officerName: userName,
      });
      setFeedbackType(null);
      setComments('');
      setSelectedAlert(null);
    }
  };

  const getSeverityColor = (severity: AlertItem['severity']) => {
    switch (severity) {
      case 'critical': return 'text-red-400 bg-red-500/10 border-red-500/30';
      case 'high': return 'text-orange-400 bg-orange-500/10 border-orange-500/30';
      case 'medium': return 'text-yellow-400 bg-yellow-500/10 border-yellow-500/30';
      case 'low': return 'text-green-400 bg-green-500/10 border-green-500/30';
    }
  };

  const getFeedbackStats = () => {
    const confirmed = feedbacks.filter(f => f.feedback === 'confirmed').length;
    const falsePositive = feedbacks.filter(f => f.feedback === 'false_positive').length;
    const needsMore = feedbacks.filter(f => f.feedback === 'needs_more_info').length;
    return { confirmed, falsePositive, needsMore, total: feedbacks.length };
  };

  const stats = getFeedbackStats();

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-blue-900 to-slate-900">
      <header className="border-b border-white/10 bg-slate-900/50 backdrop-blur-xl sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <button onClick={onBack} className="p-2 hover:bg-white/10 rounded-lg transition-colors">
                <ArrowLeft className="w-5 h-5 text-white" />
              </button>
              <div className="p-2 bg-gradient-to-br from-cyan-500 to-blue-600 rounded-xl">
                <ThumbsUp className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-white">AI Feedback System</h1>
                <p className="text-xs text-cyan-300">Human-in-the-Loop validation for AI detections</p>
              </div>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 mb-8">
          <div className="bg-gradient-to-br from-green-600/20 to-emerald-600/20 border border-green-500/30 rounded-2xl p-6">
            <div className="flex items-center gap-3">
              <CheckCircle className="w-8 h-8 text-green-400" />
              <div>
                <div className="text-2xl font-bold text-white">{stats.confirmed}</div>
                <div className="text-xs text-green-300">Confirmed</div>
              </div>
            </div>
          </div>
          
          <div className="bg-gradient-to-br from-red-600/20 to-orange-600/20 border border-red-500/30 rounded-2xl p-6">
            <div className="flex items-center gap-3">
              <XCircle className="w-8 h-8 text-red-400" />
              <div>
                <div className="text-2xl font-bold text-white">{stats.falsePositive}</div>
                <div className="text-xs text-red-300">False Positives</div>
              </div>
            </div>
          </div>
          
          <div className="bg-gradient-to-br from-yellow-600/20 to-amber-600/20 border border-yellow-500/30 rounded-2xl p-6">
            <div className="flex items-center gap-3">
              <HelpCircle className="w-8 h-8 text-yellow-400" />
              <div>
                <div className="text-2xl font-bold text-white">{stats.needsMore}</div>
                <div className="text-xs text-yellow-300">Need More Info</div>
              </div>
            </div>
          </div>
          
          <div className="bg-gradient-to-br from-blue-600/20 to-cyan-600/20 border border-blue-500/30 rounded-2xl p-6">
            <div className="flex items-center gap-3">
              <Clock className="w-8 h-8 text-blue-400" />
              <div>
                <div className="text-2xl font-bold text-white">{pendingAlerts.length}</div>
                <div className="text-xs text-blue-300">Pending Review</div>
              </div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="space-y-4">
            <h2 className="text-lg font-bold text-white">Pending AI Alerts for Review</h2>
            <div className="space-y-3">
              {pendingAlerts.map(alert => {
                const parcel = getParcelById(alert.parcelId);
                return (
                  <div
                    key={alert.id}
                    onClick={() => setSelectedAlert(alert)}
                    className={`p-4 rounded-xl border cursor-pointer transition-all ${
                      selectedAlert?.id === alert.id 
                        ? 'bg-cyan-500/20 border-cyan-500/40' 
                        : 'bg-slate-800/50 border-white/10 hover:border-white/20'
                    }`}
                  >
                    <div className="flex items-start justify-between mb-2">
                      <div>
                        <div className="font-semibold text-white text-sm">{alert.title}</div>
                        <div className="text-xs text-gray-400">{alert.parcelId} - {parcel?.plotNo}</div>
                      </div>
                      <span className={`px-2 py-1 rounded-full text-xs font-medium ${getSeverityColor(alert.severity)}`}>
                        {alert.severity}
                      </span>
                    </div>
                    <p className="text-xs text-gray-400 line-clamp-2">{alert.description}</p>
                    <div className="mt-2 flex items-center justify-between text-xs text-gray-500">
                      <span>Priority: {alert.priority}</span>
                      <span>Raised: {new Date(alert.raisedAt).toLocaleDateString()}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div>
            {selectedAlert ? (
              <div className="bg-slate-800/50 backdrop-blur-sm border border-white/10 rounded-2xl p-6 sticky top-24">
                <h3 className="text-lg font-bold text-white mb-4">Review Alert: {selectedAlert.id}</h3>
                
                <div className="mb-4 p-4 bg-slate-700/30 rounded-xl">
                  <div className="text-sm text-gray-400 mb-1">Alert Description</div>
                  <p className="text-white">{selectedAlert.description}</p>
                </div>

                <div className="mb-4">
                  <div className="text-sm text-gray-400 mb-2">Your Validation</div>
                  <div className="grid grid-cols-3 gap-2">
                    <button
                      onClick={() => setFeedbackType('confirmed')}
                      className={`p-3 rounded-xl border transition-all flex flex-col items-center gap-1 ${
                        feedbackType === 'confirmed' 
                          ? 'bg-green-500/20 border-green-500/40 text-green-400' 
                          : 'bg-slate-700/30 border-white/10 text-gray-400 hover:text-white'
                      }`}
                    >
                      <ThumbsUp className="w-5 h-5" />
                      <span className="text-xs font-medium">Confirmed</span>
                    </button>
                    <button
                      onClick={() => setFeedbackType('false_positive')}
                      className={`p-3 rounded-xl border transition-all flex flex-col items-center gap-1 ${
                        feedbackType === 'false_positive' 
                          ? 'bg-red-500/20 border-red-500/40 text-red-400' 
                          : 'bg-slate-700/30 border-white/10 text-gray-400 hover:text-white'
                      }`}
                    >
                      <ThumbsDown className="w-5 h-5" />
                      <span className="text-xs font-medium">False Positive</span>
                    </button>
                    <button
                      onClick={() => setFeedbackType('needs_more_info')}
                      className={`p-3 rounded-xl border transition-all flex flex-col items-center gap-1 ${
                        feedbackType === 'needs_more_info' 
                          ? 'bg-yellow-500/20 border-yellow-500/40 text-yellow-400' 
                          : 'bg-slate-700/30 border-white/10 text-gray-400 hover:text-white'
                      }`}
                    >
                      <HelpCircle className="w-5 h-5" />
                      <span className="text-xs font-medium">Need Info</span>
                    </button>
                  </div>
                </div>

                <div className="mb-4">
                  <div className="text-sm text-gray-400 mb-2">Additional Comments (Optional)</div>
                  <textarea
                    value={comments}
                    onChange={(e) => setComments(e.target.value)}
                    placeholder="Add any observations or reasons for your decision..."
                    className="w-full px-4 py-3 bg-slate-700/50 border border-gray-600 rounded-xl text-white placeholder-gray-400 focus:ring-2 focus:ring-cyan-500 focus:border-transparent resize-none"
                    rows={3}
                  />
                </div>

                <button
                  onClick={handleSubmitFeedback}
                  disabled={!feedbackType}
                  className="w-full py-3 bg-cyan-600 hover:bg-cyan-700 disabled:bg-slate-700 disabled:cursor-not-allowed text-white rounded-xl font-medium transition-colors flex items-center justify-center gap-2"
                >
                  <Send className="w-4 h-4" />
                  Submit Feedback
                </button>
              </div>
            ) : (
              <div className="bg-slate-800/50 backdrop-blur-sm border border-white/10 rounded-2xl p-12 text-center">
                <HelpCircle className="w-16 h-16 mx-auto text-gray-600 mb-4" />
                <p className="text-gray-400">Select an alert to provide feedback</p>
                <p className="text-gray-500 text-sm mt-2">Your feedback helps improve AI model accuracy</p>
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}

