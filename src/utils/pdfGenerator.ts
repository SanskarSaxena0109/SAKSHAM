/**
 * PDF Generator Utility for AEGIS-X Reports
 * Generates downloadable PDF documents for reports, invoices, and legal notices
 */

export interface ReportData {
  id: string;
  title: string;
  type: 'violation' | 'prediction' | 'summary' | 'legal' | 'invoice' | 'notice';
  parcelId?: string;
  parcelName?: string;
  date: string;
  content: {
    summary?: string;
    riskScore?: number;
    violations?: Array<{
      type: string;
      description: string;
      detectedDate: string;
    }>;
    recommendations?: string[];
    shapAnalysis?: Array<{ factor: string; contribution: number }>;
    amount?: number;
    dueDate?: string;
    legalClauses?: string[];
    officerName?: string;
    officerDesignation?: string;
  };
}

// Generate HTML content for the report
function generateReportHTML(data: ReportData): string {
  const header = `
    <div style="text-align: center; border-bottom: 2px solid #333; padding-bottom: 20px; margin-bottom: 20px;">
      <h1 style="margin: 0; color: #1a365d; font-size: 24px;">CHHATTISGARH INDUSTRIAL DEVELOPMENT CORPORATION</h1>
      <p style="margin: 5px 0; color: #666;">AEGIS-X Geospatial Intelligence Platform</p>
      <h2 style="margin: 15px 0 5px; color: #c53030;">${data.title.toUpperCase()}</h2>
      <p style="margin: 0; color: #888; font-size: 12px;">Report ID: ${data.id} | Generated: ${new Date(data.date).toLocaleDateString('en-IN', { day: '2-digit', month: 'long', year: 'numeric' })}</p>
    </div>
  `;

  let body = '';

  if (data.parcelName) {
    body += `
      <div style="background: #f7fafc; padding: 15px; border-radius: 8px; margin-bottom: 20px;">
        <h3 style="margin: 0 0 10px; color: #2d3748;">Property Details</h3>
        <p style="margin: 5px 0;"><strong>Plot/Khasra:</strong> ${data.parcelName}</p>
        <p style="margin: 5px 0;"><strong>Parcel ID:</strong> ${data.parcelId || 'N/A'}</p>
      </div>
    `;
  }

  if (data.content.riskScore !== undefined) {
    const riskColor = data.content.riskScore >= 70 ? '#c53030' : data.content.riskScore >= 30 ? '#d69e2e' : '#38a169';
    body += `
      <div style="background: #fff5f5; border: 1px solid #feb2b2; padding: 15px; border-radius: 8px; margin-bottom: 20px;">
        <h3 style="margin: 0 0 10px; color: #c53030;">⚠️ AI Risk Assessment</h3>
        <p style="font-size: 18px; font-weight: bold; color: ${riskColor};">Risk Score: ${data.content.riskScore}%</p>
        ${data.content.summary ? `<p style="color: #4a5568;">${data.content.summary}</p>` : ''}
      </div>
    `;
  }

  if (data.content.violations && data.content.violations.length > 0) {
    body += `
      <div style="margin-bottom: 20px;">
        <h3 style="color: #2d3748; border-bottom: 1px solid #e2e8f0; padding-bottom: 10px;">Detected Violations</h3>
        <table style="width: 100%; border-collapse: collapse; font-size: 14px;">
          <thead>
            <tr style="background: #edf2f7;">
              <th style="border: 1px solid #e2e8f0; padding: 10px; text-align: left;">Type</th>
              <th style="border: 1px solid #e2e8f0; padding: 10px; text-align: left;">Description</th>
              <th style="border: 1px solid #e2e8f0; padding: 10px; text-align: left;">Detected Date</th>
            </tr>
          </thead>
          <tbody>
            ${data.content.violations.map(v => `
              <tr>
                <td style="border: 1px solid #e2e8f0; padding: 10px;">${v.type}</td>
                <td style="border: 1px solid #e2e8f0; padding: 10px;">${v.description}</td>
                <td style="border: 1px solid #e2e8f0; padding: 10px;">${v.detectedDate}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    `;
  }

  if (data.content.shapAnalysis && data.content.shapAnalysis.length > 0) {
    body += `
      <div style="margin-bottom: 20px;">
        <h3 style="color: #2d3748; border-bottom: 1px solid #e2e8f0; padding-bottom: 10px;">SHAP Explainability Analysis</h3>
        <div style="background: #f7fafc; padding: 15px; border-radius: 8px;">
          ${data.content.shapAnalysis.map(s => `
            <div style="margin-bottom: 10px;">
              <div style="display: flex; justify-content: space-between; margin-bottom: 5px;">
                <span>${s.factor}</span>
                <span style="font-weight: bold;">${s.contribution}%</span>
              </div>
              <div style="background: #e2e8f0; height: 8px; border-radius: 4px;">
                <div style="background: #3182ce; height: 100%; width: ${s.contribution}%; border-radius: 4px;"></div>
              </div>
            </div>
          `).join('')}
        </div>
      </div>
    `;
  }

  if (data.content.amount !== undefined) {
    body += `
      <div style="background: #fffff0; border: 1px solid #ecc94b; padding: 15px; border-radius: 8px; margin-bottom: 20px;">
        <h3 style="margin: 0 0 10px; color: #744210;">Payment Details</h3>
        <p style="font-size: 24px; font-weight: bold; color: #2d3748;">₹${data.content.amount.toLocaleString('en-IN')}</p>
        ${data.content.dueDate ? `<p style="color: #718096;">Due Date: ${new Date(data.content.dueDate).toLocaleDateString('en-IN')}</p>` : ''}
      </div>
    `;
  }

  if (data.content.legalClauses && data.content.legalClauses.length > 0) {
    body += `
      <div style="margin-bottom: 20px;">
        <h3 style="color: #2d3748; border-bottom: 1px solid #e2e8f0; padding-bottom: 10px;">Legal Clauses Invoked</h3>
        <ul style="margin: 0; padding-left: 20px;">
          ${data.content.legalClauses.map(c => `<li style="margin-bottom: 5px; color: #c53030; font-family: monospace;">${c}</li>`).join('')}
        </ul>
      </div>
    `;
  }

  if (data.content.recommendations && data.content.recommendations.length > 0) {
    body += `
      <div style="background: #f0fff4; border: 1px solid #9ae6b4; padding: 15px; border-radius: 8px; margin-bottom: 20px;">
        <h3 style="margin: 0 0 10px; color: #276749;">Recommended Actions</h3>
        <ol style="margin: 0; padding-left: 20px;">
          ${data.content.recommendations.map(r => `<li style="margin-bottom: 5px; color: #2d3748;">${r}</li>`).join('')}
        </ol>
      </div>
    `;
  }

  if (data.content.officerName) {
    body += `
      <div style="margin-top: 40px; border-top: 1px solid #e2e8f0; padding-top: 20px;">
        <p style="margin: 5px 0;"><strong>Issuing Authority:</strong></p>
        <p style="margin: 5px 0;">${data.content.officerName}</p>
        <p style="margin: 5px 0; color: #718096;">${data.content.officerDesignation || ''}</p>
      </div>
    `;
  }

  const footer = `
    <div style="margin-top: 40px; padding-top: 20px; border-top: 2px solid #e2e8f0; text-align: center; font-size: 11px; color: #a0aec0;">
      <p style="margin: 5px 0;">This document was generated automatically by AEGIS-X Geospatial Intelligence Platform</p>
      <p style="margin: 5px 0;">Data Sources: Sentinel-2 (Optical), Sentinel-1 (SAR), CG Land Records Database</p>
      <p style="margin: 10px 0; font-weight: bold; color: #718096;">CONFIDENTIAL - FOR OFFICIAL USE ONLY</p>
    </div>
  `;

  return `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="UTF-8">
      <title>${data.title}</title>
      <style>
        body {
          font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
          line-height: 1.6;
          color: #2d3748;
          max-width: 800px;
          margin: 0 auto;
          padding: 40px;
        }
        @media print {
          body { padding: 20px; }
        }
      </style>
    </head>
    <body>
      ${header}
      ${body}
      ${footer}
    </body>
    </html>
  `;
}

// Download as HTML (opens in new tab for printing/saving as PDF)
export function downloadReportAsPDF(data: ReportData): void {
  const html = generateReportHTML(data);
  const blob = new Blob([html], { type: 'text/html' });
  const url = URL.createObjectURL(blob);
  
  // Open in new window for printing
  const printWindow = window.open(url, '_blank');
  if (printWindow) {
    printWindow.onload = () => {
      printWindow.print();
    };
  }
}

// View report in modal (returns HTML string)
export function getReportHTML(data: ReportData): string {
  return generateReportHTML(data);
}

// Generate invoice PDF
export function generateInvoice(payment: {
  id: string;
  parcelId: string;
  parcelName: string;
  amount: number;
  dueDate: string;
  type: string;
}): void {
  const data: ReportData = {
    id: payment.id,
    title: `Payment Invoice - ${payment.type.toUpperCase()}`,
    type: 'invoice',
    parcelId: payment.parcelId,
    parcelName: payment.parcelName,
    date: new Date().toISOString(),
    content: {
      amount: payment.amount,
      dueDate: payment.dueDate,
      summary: `This invoice is generated for ${payment.type} payment for the property ${payment.parcelName}.`,
    }
  };
  downloadReportAsPDF(data);
}

// Generate legal notice PDF
export function generateLegalNoticePDF(notice: {
  id: string;
  noticeNumber: string;
  parcelId: string;
  parcelName: string;
  type: string;
  legalClauses: string[];
  officerName: string;
  officerDesignation: string;
  responseDeadline?: string;
}): void {
  const data: ReportData = {
    id: notice.id,
    title: `Legal Notice - ${notice.type.replace('_', ' ').toUpperCase()}`,
    type: 'notice',
    parcelId: notice.parcelId,
    parcelName: notice.parcelName,
    date: new Date().toISOString(),
    content: {
      legalClauses: notice.legalClauses,
      officerName: notice.officerName,
      officerDesignation: notice.officerDesignation,
      summary: `Notice Number: ${notice.noticeNumber}. Response required by ${notice.responseDeadline ? new Date(notice.responseDeadline).toLocaleDateString('en-IN') : 'N/A'}.`,
      recommendations: [
        'Review the violations mentioned in this notice carefully',
        'Submit your response before the deadline',
        'Contact the issuing authority for clarifications',
        'Failure to respond may result in legal action'
      ]
    }
  };
  downloadReportAsPDF(data);
}

