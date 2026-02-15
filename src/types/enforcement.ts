// Types for enforcement and legal actions

export interface AlertSignal {
  id: string;
  parcelId: string;
  type: 'warning' | 'critical' | 'urgent';
  status: 'pending' | 'sent' | 'acknowledged' | 'ignored';
  sentDate: string;
  acknowledgedDate?: string;
  recipients: {
    industry: string[];
    company: string[];
    government: string[];
  };
  intelligenceReport: IntelligenceReport;
}

export interface IntelligenceReport {
  id: string;
  generatedDate: string;
  parcelId: string;
  summary: string;
  riskScore: number;
  violations: ViolationDetail[];
  evidenceImages: string[];
  shapAnalysis: {
    factor: string;
    contribution: number;
  }[];
  changeDetection: {
    date: string;
    changeType: string;
    confidence: number;
  }[];
  predictiveAnalysis: {
    futureRisk: number;
    timeframe: string;
    reason: string;
  };
  recommendations: string[];
}

export interface ViolationDetail {
  type: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  detectedDate: string;
  description: string;
  evidence: string[];
  estimatedLoss: number;
}

export interface PaymentDue {
  id: string;
  parcelId: string;
  amount: number;
  dueDate: string;
  type: 'lease' | 'penalty' | 'tax' | 'fine';
  status: 'pending' | 'sent' | 'paid' | 'overdue';
  sentDate?: string;
  paidDate?: string;
  paymentLink?: string;
  invoiceUrl?: string;
}

export interface LegalNotice {
  id: string;
  noticeNumber: string;
  parcelId: string;
  type: 'show_cause' | 'eviction' | 'penalty' | 'seizure' | 'demolition';
  status: 'draft' | 'approved' | 'issued' | 'served' | 'complied' | 'legal_action';
  issuedDate?: string;
  servedDate?: string;
  responseDeadline?: string;
  responseReceived?: boolean;
  filedInCourt: boolean;
  courtCaseNumber?: string;
  legalClauses: string[];
  noticeDocument: string;
  affidavitOfService?: string;
  officerDetails: {
    name: string;
    designation: string;
    signature: string;
  };
}

export interface EnforcementWorkflow {
  id: string;
  parcelId: string;
  currentStage: 'detection' | 'alert' | 'payment' | 'legal' | 'enforcement' | 'resolved';
  stages: {
    detection: {
      status: 'completed' | 'pending';
      date: string;
      aiConfidence: number;
    };
    alert: {
      status: 'completed' | 'pending' | 'skipped';
      alertId?: string;
      sentDate?: string;
      acknowledged?: boolean;
    };
    payment: {
      status: 'completed' | 'pending' | 'failed' | 'skipped';
      paymentDueId?: string;
      amountDue: number;
      paid: boolean;
    };
    legal: {
      status: 'completed' | 'pending' | 'skipped';
      noticeId?: string;
      issuedDate?: string;
      responded?: boolean;
    };
    enforcement: {
      status: 'completed' | 'pending' | 'skipped';
      actionType?: 'demolition' | 'seizure' | 'closure' | 'arrest';
      scheduledDate?: string;
    };
  };
  timeline: {
    date: string;
    action: string;
    actor: string;
    notes: string;
  }[];
}

