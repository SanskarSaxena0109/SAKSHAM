import { AlertSignal, PaymentDue, LegalNotice, EnforcementWorkflow } from '../types/enforcement';

export const alertSignals: AlertSignal[] = [
  {
    id: 'ALERT-001',
    parcelId: 'CG-RAI-IND-001',
    type: 'critical',
    status: 'sent',
    sentDate: '2024-12-10T10:30:00',
    acknowledgedDate: '2024-12-11T14:20:00',
    recipients: {
      industry: ['csidc@cg.gov.in', 'enforcement@csidc.in'],
      company: ['admin@bhilaisteel.com', 'legal@bhilaisteel.com'],
      government: ['collector-raipur@cg.gov.in', 'revenue@cg.gov.in']
    },
    intelligenceReport: {
      id: 'IR-001',
      generatedDate: '2024-12-10T09:00:00',
      parcelId: 'CG-RAI-IND-001',
      summary: 'Unauthorized construction detected with 87% AI confidence. Additional floor constructed beyond approved height limit.',
      riskScore: 87,
      violations: [
        {
          type: 'Unauthorized Construction',
          severity: 'high',
          detectedDate: '2024-12-05',
          description: 'Building height exceeds approved 12m limit by 4.2m',
          evidence: ['SAT-001.jpg', 'SAT-002.jpg'],
          estimatedLoss: 450000
        }
      ],
      evidenceImages: [],
      shapAnalysis: [
        { factor: 'Height Violation', contribution: 45 },
        { factor: 'Neighbor Pattern', contribution: 30 },
        { factor: 'Payment Delay', contribution: 25 }
      ],
      changeDetection: [
        {
          date: '2024-11-15',
          changeType: 'Vertical Expansion',
          confidence: 92
        }
      ],
      predictiveAnalysis: {
        futureRisk: 95,
        timeframe: '30 days',
        reason: 'Continued construction activity detected'
      },
      recommendations: [
        'Immediate site inspection required',
        'Issue show cause notice',
        'Initiate penalty proceedings'
      ]
    }
  }
];

export const paymentDues: PaymentDue[] = [
  {
    id: 'PAY-001',
    parcelId: 'CG-RAI-IND-001',
    amount: 1250000,
    dueDate: '2024-12-20',
    type: 'penalty',
    status: 'sent',
    sentDate: '2024-12-12T11:00:00',
    paymentLink: 'https://payment.csidc.in/pay/PAY-001',
    invoiceUrl: 'https://docs.csidc.in/invoice/PAY-001.pdf'
  },
  {
    id: 'PAY-002',
    parcelId: 'CG-RAI-IND-002',
    amount: 85000,
    dueDate: '2024-12-15',
    type: 'lease',
    status: 'overdue',
    sentDate: '2024-11-15T10:00:00',
    paymentLink: 'https://payment.csidc.in/pay/PAY-002',
    invoiceUrl: 'https://docs.csidc.in/invoice/PAY-002.pdf'
  }
];

export const legalNotices: LegalNotice[] = [
  {
    id: 'LEGAL-001',
    noticeNumber: 'CSIDC/RAI/2024/LEGAL/0156',
    parcelId: 'CG-RAI-IND-001',
    type: 'show_cause',
    status: 'issued',
    issuedDate: '2024-12-13T10:00:00',
    responseDeadline: '2024-12-28T17:00:00',
    responseReceived: false,
    filedInCourt: false,
    legalClauses: [
      'Section 7(2) - CSIDC Act 1965',
      'Rule 12 - Industrial Area Development Rules 2010',
      'Section 420 - IPC (Cheating)'
    ],
    noticeDocument: 'https://docs.csidc.in/notices/LEGAL-001.pdf',
    officerDetails: {
      name: 'Shri Rajesh Kumar Verma',
      designation: 'Chief Enforcement Officer, CSIDC Raipur',
      signature: 'RKV/CEO/2024'
    }
  }
];

export const enforcementWorkflows: EnforcementWorkflow[] = [
  {
    id: 'WORKFLOW-001',
    parcelId: 'CG-RAI-IND-001',
    currentStage: 'legal',
    stages: {
      detection: {
        status: 'completed',
        date: '2024-12-05T08:00:00',
        aiConfidence: 87
      },
      alert: {
        status: 'completed',
        alertId: 'ALERT-001',
        sentDate: '2024-12-10T10:30:00',
        acknowledged: true
      },
      payment: {
        status: 'pending',
        paymentDueId: 'PAY-001',
        amountDue: 1250000,
        paid: false
      },
      legal: {
        status: 'completed',
        noticeId: 'LEGAL-001',
        issuedDate: '2024-12-13T10:00:00',
        responded: false
      },
      enforcement: {
        status: 'pending'
      }
    },
    timeline: [
      {
        date: '2024-12-05T08:00:00',
        action: 'Violation Detected',
        actor: 'AEGIS-X AI System',
        notes: 'Unauthorized construction detected via SAM + GNN analysis'
      },
      {
        date: '2024-12-10T10:30:00',
        action: 'Alert Signal Sent',
        actor: 'System Auto-Alert',
        notes: 'Intelligence report sent to all stakeholders'
      },
      {
        date: '2024-12-11T14:20:00',
        action: 'Alert Acknowledged',
        actor: 'Company Legal Team',
        notes: 'Acknowledgment received via email'
      },
      {
        date: '2024-12-12T11:00:00',
        action: 'Payment Due Issued',
        actor: 'Finance Department',
        notes: 'Penalty of ₹12,50,000 issued for unauthorized construction'
      },
      {
        date: '2024-12-13T10:00:00',
        action: 'Legal Notice Issued',
        actor: 'Shri Rajesh Kumar Verma (CEO)',
        notes: 'Show cause notice issued. Response deadline: 28-Dec-2024'
      }
    ]
  }
];

