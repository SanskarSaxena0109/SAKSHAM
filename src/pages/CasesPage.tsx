import { useState, useEffect } from 'react';
import { ArrowLeft, Briefcase, Clock, Send, Plus, MessageSquare } from 'lucide-react';
import { useStore, CaseItem } from '../store/useStore';

interface CasesPageProps {
  onBack: () => void;
}

export default function CasesPage({ onBack }: CasesPageProps) {
  const { cases, userName, userRole, updateCaseStatus, addCaseNote, fetchCases } = useStore();
  const [selectedCase, setSelectedCase] = useState<CaseItem | null>(null);
  const [newNote, setNewNote] = useState('');
  const [filter, setFilter] = useState<'all' | 'open' | 'in_progress' | 'pending_approval' | 'closed'>('all');

  useEffect(() => {
    fetchCases();
  }, [fetchCases]);

  const filteredCases = cases.filter(c => filter === 'all' || c.status === filter);

  const getStatusColor = (status: CaseItem['status']) => {
    switch (status) {
      case 'open': return 'bg-blue-500/10 border-blue-500/30 text-blue-400';
      case 'in_progress': return 'bg-yellow-500/10 border-yellow-500/30 text-yellow-400';
      case 'pending_approval': return 'bg-purple-500/10 border-purple-500/30 text-purple-400';
      case 'closed': return 'bg-green-500/10 border-green-500/30 text-green-400';
    }
  };

  const getPriorityColor = (priority: CaseItem['priority']) => {
    switch (priority) {
      case 'critical': return 'text-red-400';
      case 'high': return 'text-orange-400';
      case 'medium': return 'text-yellow-400';
      case 'low': return 'text-green-400';
    }
  };

  const handleAddNote = () => {
    if (selectedCase && newNote.trim()) {
      addCaseNote(selectedCase.id, newNote, userName);
      setNewNote('');
    }
  };

  const handleStatusChange = (caseId: string, newStatus: CaseItem['status']) => {
    updateCaseStatus(caseId, newStatus);
    if (selectedCase?.id === caseId) {
      setSelectedCase({ ...selectedCase, status: newStatus });
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-blue-900 to-slate-900">
      <header className="border-b border-white/10 bg-slate-900/50 backdrop-blur-xl sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <button onClick={onBack} className="p-2 hover:bg-white/10 rounded-lg transition-colors">
                <ArrowLeft className="w-5 h-5 text-white" />
              </button>
              <div className="p-2 bg-gradient-to-br from-purple-500 to-pink-600 rounded-xl">
                <Briefcase className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-white">Case Management</h1>
                <p className="text-xs text-purple-300">Track and manage enforcement cases</p>
              </div>
            </div>
            {userRole === 'admin' && (
              <button className="px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-lg font-medium flex items-center gap-2">
                <Plus className="w-4 h-4" />
                New Case
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-1 space-y-4">
            <div className="flex gap-2 flex-wrap">
              {(['all', 'open', 'in_progress', 'pending_approval', 'closed'] as const).map(status => (
                <button
                  key={status}
                  onClick={() => setFilter(status)}
                  className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                    filter === status 
                      ? 'bg-purple-600 text-white' 
                      : 'bg-slate-800 text-gray-400 hover:text-white'
                  }`}
                >
                  {status === 'all' ? 'All' : status.replace('_', ' ').replace(/\b\w/g, (l: string) => l.toUpperCase())}
                </button>
              ))}
            </div>

            <div className="space-y-3">
              {filteredCases.map(c => (
                <div
                  key={c.id}
                  onClick={() => setSelectedCase(c)}
                  className={`p-4 rounded-xl border cursor-pointer transition-all ${
                    selectedCase?.id === c.id 
                      ? 'bg-purple-500/20 border-purple-500/40' 
                      : 'bg-slate-800/50 border-white/10 hover:border-white/20'
                  }`}
                >
                  <div className="flex items-start justify-between mb-2">
                    <div>
                      <div className="font-semibold text-white text-sm">{c.title}</div>
                      <div className="text-xs text-gray-400">{c.parcelId}</div>
                    </div>
                    <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${getStatusColor(c.status)}`}>
                      {c.status.replace('_', ' ')}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-1 text-gray-500">
                      <Clock className="w-3 h-3" />
                      <span>{new Date(c.createdAt).toLocaleDateString()}</span>
                    </div>
                    <span className={getPriorityColor(c.priority)}>{c.priority.toUpperCase()}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-2">
            {selectedCase ? (
              <div className="bg-slate-800/50 backdrop-blur-sm border border-white/10 rounded-2xl p-6">
                <div className="flex items-start justify-between mb-6">
                  <div>
                    <h2 className="text-xl font-bold text-white mb-1">{selectedCase.title}</h2>
                    <div className="flex items-center gap-3 text-sm text-gray-400">
                      <span>{selectedCase.parcelId}</span>
                      <span>•</span>
                      <span>Created: {new Date(selectedCase.createdAt).toLocaleDateString()}</span>
                    </div>
                  </div>
                  <span className={`px-3 py-1 rounded-full text-sm font-medium ${getStatusColor(selectedCase.status)}`}>
                    {selectedCase.status.replace('_', ' ')}
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-4 mb-6">
                  <div className="bg-slate-700/30 rounded-xl p-4">
                    <div className="text-gray-400 text-xs mb-1">Priority</div>
                    <div className={`font-bold ${getPriorityColor(selectedCase.priority)}`}>
                      {selectedCase.priority.toUpperCase()}
                    </div>
                  </div>
                  <div className="bg-slate-700/30 rounded-xl p-4">
                    <div className="text-gray-400 text-xs mb-1">Assigned To</div>
                    <div className="text-white font-medium">{selectedCase.assignedTo || 'Unassigned'}</div>
                  </div>
                  <div className="bg-slate-700/30 rounded-xl p-4">
                    <div className="text-gray-400 text-xs mb-1">Created By</div>
                    <div className="text-white font-medium">{selectedCase.createdBy}</div>
                  </div>
                </div>

                <div className="mb-6">
                  <h3 className="text-sm font-semibold text-gray-400 mb-2">Description</h3>
                  <p className="text-white">{selectedCase.description}</p>
                </div>

                <div className="mb-6">
                  <h3 className="text-sm font-semibold text-gray-400 mb-3 flex items-center gap-2">
                    <MessageSquare className="w-4 h-4" />
                    Case Notes ({selectedCase.notes.length})
                  </h3>
                  <div className="space-y-3 max-h-60 overflow-y-auto">
                    {selectedCase.notes.map((note: { text: string; author: string; timestamp: string }, idx: number) => (
                      <div key={idx} className="p-3 bg-slate-700/30 rounded-lg">
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-sm font-medium text-white">{note.author}</span>
                          <span className="text-xs text-gray-500">{new Date(note.timestamp).toLocaleString()}</span>
                        </div>
                        <p className="text-sm text-gray-300">{note.text}</p>
                      </div>
                    ))}
                  </div>
                  <div className="mt-3 flex gap-2">
                    <input
                      type="text"
                      value={newNote}
                      onChange={(e) => setNewNote(e.target.value)}
                      placeholder="Add a note..."
                      className="flex-1 px-4 py-2 bg-slate-700/50 border border-gray-600 rounded-lg text-white placeholder-gray-400 focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                    />
                    <button
                      onClick={handleAddNote}
                      className="px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-lg"
                    >
                      <Send className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {userRole === 'admin' && (
                  <div className="border-t border-white/10 pt-4">
                    <h3 className="text-sm font-semibold text-gray-400 mb-3">Update Status</h3>
                    <div className="flex gap-2">
                      {(['open', 'in_progress', 'pending_approval', 'closed'] as const).map(status => (
                        <button
                          key={status}
                          onClick={() => handleStatusChange(selectedCase.id, status)}
                          disabled={selectedCase.status === status}
                          className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors disabled:opacity-50 ${
                            selectedCase.status === status 
                              ? 'bg-purple-600 text-white'
                              : 'bg-slate-700 text-gray-400 hover:text-white'
                          }`}
                        >
                          {status.replace('_', ' ').replace(/\b\w/g, (l: string) => l.toUpperCase())}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="bg-slate-800/50 backdrop-blur-sm border border-white/10 rounded-2xl p-12 text-center">
                <Briefcase className="w-16 h-16 mx-auto text-gray-600 mb-4" />
                <p className="text-gray-400">Select a case to view details</p>
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}

