import { useState } from 'react';
import { ArrowLeft, DollarSign, CreditCard, CheckCircle, Clock, Lock, Smartphone, Building2 } from 'lucide-react';
import { useStore } from '../store/useStore';

interface MakePaymentPageProps {
  onBack: () => void;
}

export default function MakePaymentPage({ onBack }: MakePaymentPageProps) {
  const { parcels, invoices } = useStore();
  const [selectedInvoice, setSelectedInvoice] = useState<string | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<'upi' | 'card' | 'netbanking'>('upi');
  const [isProcessing, setIsProcessing] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  
  const [upiId, setUpiId] = useState('');
  const [cardNumber, setCardNumber] = useState('');
  const [cardExpiry, setCardExpiry] = useState('');
  const [cardCvv, setCardCvv] = useState('');
  const [cardName, setCardName] = useState('');
  const [selectedBank, setSelectedBank] = useState('');

  const banks = [
    { id: 'sbi', name: 'State Bank of India' },
    { id: 'hdfc', name: 'HDFC Bank' },
    { id: 'icici', name: 'ICICI Bank' },
    { id: 'axis', name: 'Axis Bank' },
    { id: 'pnb', name: 'Punjab National Bank' },
    { id: 'bob', name: 'Bank of Baroda' },
  ];

  const userParcel = parcels[0];
  const userInvoices = invoices.filter(i => i.parcelId === userParcel?.id || i.status === 'pending' || i.status === 'overdue');

  const formatCurrency = (amount: number) => {
    return `₹${amount.toLocaleString()}`;
  };

  const formatCardNumber = (value: string) => {
    const v = value.replace(/\s+/g, '').replace(/[^0-9]/gi, '');
    const matches = v.match(/\d{4,16}/g);
    const match = (matches && matches[0]) || '';
    const parts = [];
    for (let i = 0, len = match.length; i < len; i += 4) {
      parts.push(match.substring(i, i + 4));
    }
    return parts.length ? parts.join(' ') : value;
  };

  const formatExpiry = (value: string) => {
    const v = value.replace(/\s+/g, '').replace(/[^0-9]/gi, '');
    if (v.length >= 2) {
      return v.substring(0, 2) + '/' + v.substring(2, 4);
    }
    return v;
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'paid':
        return <span className="px-2 py-1 bg-green-500/20 text-green-400 rounded-full text-xs font-medium">PAID</span>;
      case 'pending':
        return <span className="px-2 py-1 bg-yellow-500/20 text-yellow-400 rounded-full text-xs font-medium">PENDING</span>;
      case 'overdue':
        return <span className="px-2 py-1 bg-red-500/20 text-red-400 rounded-full text-xs font-medium">OVERDUE</span>;
      default:
        return null;
    }
  };

  const validatePayment = (): boolean => {
    if (paymentMethod === 'upi') {
      return upiId.length >= 8 && upiId.includes('@');
    } else if (paymentMethod === 'card') {
      return cardNumber.replace(/\s/g, '').length >= 16 && cardExpiry.length === 5 && cardCvv.length >= 3 && cardName.length > 0;
    } else {
      return selectedBank.length > 0;
    }
  };

  const handlePayment = () => {
    if (!selectedInvoice || !validatePayment()) return;
    
    setIsProcessing(true);
    
    setTimeout(() => {
      setIsProcessing(false);
      setShowSuccess(true);
      
      setTimeout(() => {
        setShowSuccess(false);
        onBack();
      }, 3000);
    }, 2500);
  };

  const selectedInvoiceData = invoices.find(i => i.id === selectedInvoice);

  if (showSuccess) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-green-900 to-slate-900 flex items-center justify-center">
        <div className="text-center">
          <div className="w-24 h-24 bg-green-500/20 rounded-full flex items-center justify-center mx-auto mb-6">
            <CheckCircle className="w-12 h-12 text-green-500" />
          </div>
          <h2 className="text-3xl font-bold text-white mb-2">Payment Successful!</h2>
          <p className="text-gray-400">Your payment has been processed successfully</p>
          <p className="text-gray-500 text-sm mt-4">The officer has been notified</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-blue-900 to-slate-900">
      <header className="border-b border-white/10 bg-slate-900/50 backdrop-blur-xl sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <button onClick={onBack} className="p-2 hover:bg-white/10 rounded-lg transition-colors">
                <ArrowLeft className="w-5 h-5 text-white" />
              </button>
              <div className="p-2 bg-gradient-to-br from-green-500 to-emerald-600 rounded-xl">
                <DollarSign className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-white">Make Payment</h1>
                <p className="text-xs text-green-300">Pay pending penalties and fees online</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Lock className="w-4 h-4 text-green-400" />
              <span className="text-green-400 text-sm">Secure Payment</span>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-6 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <div className="space-y-4">
            <h3 className="text-lg font-bold text-white">Select Invoice to Pay</h3>
            
            {userInvoices.length === 0 ? (
              <div className="bg-slate-800/50 border border-slate-700 rounded-2xl p-8 text-center">
                <CheckCircle className="w-12 h-12 mx-auto text-green-500 mb-4" />
                <p className="text-white font-medium">No pending payments</p>
                <p className="text-gray-400 text-sm">All payments are cleared</p>
              </div>
            ) : (
              <div className="space-y-3">
                {userInvoices.map(inv => (
                  <div 
                    key={inv.id}
                    onClick={() => setSelectedInvoice(inv.id)}
                    className={`p-4 rounded-xl border cursor-pointer transition-all ${
                      selectedInvoice === inv.id 
                        ? 'bg-green-500/20 border-green-500/40' 
                        : 'bg-slate-800/50 border-slate-700 hover:border-slate-600'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-white font-medium">{inv.type.toUpperCase()} - {inv.id}</span>
                      {getStatusBadge(inv.status)}
                    </div>
                    <div className="text-2xl font-bold text-white mb-1">{formatCurrency(inv.amount)}</div>
                    <p className="text-gray-400 text-sm mb-2">{inv.description}</p>
                    <div className="flex items-center gap-1 text-gray-500 text-sm">
                      <Clock className="w-3 h-3" />
                      <span>Due: {inv.dueDate}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div>
            {selectedInvoiceData ? (
              <div className="bg-slate-800/50 border border-slate-700 rounded-2xl p-6">
                <h3 className="text-lg font-bold text-white mb-4">Payment Details</h3>
                
                <div className="bg-slate-700/30 rounded-xl p-4 mb-4">
                  <div className="text-gray-400 text-sm mb-1">Amount Due</div>
                  <div className="text-3xl font-bold text-white">{formatCurrency(selectedInvoiceData.amount)}</div>
                  <div className="text-gray-400 text-sm mt-2">{selectedInvoiceData.description}</div>
                </div>

                <div className="mb-4">
                  <div className="text-gray-400 text-sm mb-2">Select Payment Method</div>
                  <div className="grid grid-cols-3 gap-2">
                    <button
                      onClick={() => setPaymentMethod('upi')}
                      className={`p-3 rounded-lg border flex flex-col items-center gap-1 transition-all ${
                        paymentMethod === 'upi' 
                          ? 'bg-green-500/20 border-green-500/40 text-white' 
                          : 'bg-slate-700/30 border-slate-600 text-gray-300 hover:text-white'
                      }`}
                    >
                      <Smartphone className="w-5 h-5" />
                      <span className="text-xs">UPI</span>
                    </button>
                    <button
                      onClick={() => setPaymentMethod('card')}
                      className={`p-3 rounded-lg border flex flex-col items-center gap-1 transition-all ${
                        paymentMethod === 'card' 
                          ? 'bg-green-500/20 border-green-500/40 text-white' 
                          : 'bg-slate-700/30 border-slate-600 text-gray-300 hover:text-white'
                      }`}
                    >
                      <CreditCard className="w-5 h-5" />
                      <span className="text-xs">Card</span>
                    </button>
                    <button
                      onClick={() => setPaymentMethod('netbanking')}
                      className={`p-3 rounded-lg border flex flex-col items-center gap-1 transition-all ${
                        paymentMethod === 'netbanking' 
                          ? 'bg-green-500/20 border-green-500/40 text-white' 
                          : 'bg-slate-700/30 border-slate-600 text-gray-300 hover:text-white'
                      }`}
                    >
                      <Building2 className="w-5 h-5" />
                      <span className="text-xs">Net Banking</span>
                    </button>
                  </div>
                </div>

                {paymentMethod === 'upi' && (
                  <div className="mb-4 space-y-3">
                    <div>
                      <label className="text-gray-400 text-sm mb-1 block">UPI ID</label>
                      <input
                        type="text"
                        value={upiId}
                        onChange={(e) => setUpiId(e.target.value)}
                        placeholder="yourname@upi"
                        className="w-full px-4 py-3 bg-slate-700/50 border border-slate-600 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-green-500"
                      />
                    </div>
                    <p className="text-xs text-gray-500">Enter your UPI ID (e.g., mobile number@upi)</p>
                  </div>
                )}

                {paymentMethod === 'card' && (
                  <div className="mb-4 space-y-3">
                    <div>
                      <label className="text-gray-400 text-sm mb-1 block">Card Number</label>
                      <input
                        type="text"
                        value={cardNumber}
                        onChange={(e) => setCardNumber(formatCardNumber(e.target.value))}
                        placeholder="1234 5678 9012 3456"
                        maxLength={19}
                        className="w-full px-4 py-3 bg-slate-700/50 border border-slate-600 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-green-500"
                      />
                    </div>
                    <div>
                      <label className="text-gray-400 text-sm mb-1 block">Cardholder Name</label>
                      <input
                        type="text"
                        value={cardName}
                        onChange={(e) => setCardName(e.target.value)}
                        placeholder="John Doe"
                        className="w-full px-4 py-3 bg-slate-700/50 border border-slate-600 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-green-500"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="text-gray-400 text-sm mb-1 block">Expiry Date</label>
                        <input
                          type="text"
                          value={cardExpiry}
                          onChange={(e) => setCardExpiry(formatExpiry(e.target.value))}
                          placeholder="MM/YY"
                          maxLength={5}
                          className="w-full px-4 py-3 bg-slate-700/50 border border-slate-600 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-green-500"
                        />
                      </div>
                      <div>
                        <label className="text-gray-400 text-sm mb-1 block">CVV</label>
                        <input
                          type="password"
                          value={cardCvv}
                          onChange={(e) => setCardCvv(e.target.value.replace(/\D/g, ''))}
                          placeholder="123"
                          maxLength={4}
                          className="w-full px-4 py-3 bg-slate-700/50 border border-slate-600 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-green-500"
                        />
                      </div>
                    </div>
                  </div>
                )}

                {paymentMethod === 'netbanking' && (
                  <div className="mb-4">
                    <label className="text-gray-400 text-sm mb-2 block">Select Bank</label>
                    <div className="grid grid-cols-2 gap-2">
                      {banks.map(bank => (
                        <button
                          key={bank.id}
                          onClick={() => setSelectedBank(bank.id)}
                          className={`p-3 rounded-lg border text-left text-sm transition-all ${
                            selectedBank === bank.id 
                              ? 'bg-green-500/20 border-green-500/40 text-white' 
                              : 'bg-slate-700/30 border-slate-600 text-gray-300 hover:text-white'
                          }`}
                        >
                          {bank.name}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <button
                  onClick={handlePayment}
                  disabled={isProcessing || !validatePayment()}
                  className="w-full py-4 bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700 text-white font-bold rounded-xl flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isProcessing ? (
                    <>
                      <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                      <span>Processing Payment...</span>
                    </>
                  ) : (
                    <>
                      <Lock className="w-5 h-5" />
                      <span>Pay {formatCurrency(selectedInvoiceData.amount)}</span>
                    </>
                  )}
                </button>

                <div className="flex items-center justify-center gap-4 mt-4">
                  <div className="flex items-center gap-1 text-gray-500 text-xs">
                    <Lock className="w-3 h-3" />
                    <span>SSL Secured</span>
                  </div>
                  <div className="flex items-center gap-1 text-gray-500 text-xs">
                    <CreditCard className="w-3 h-3" />
                    <span>PCI Compliant</span>
                  </div>
                </div>
                <p className="text-center text-gray-500 text-xs mt-2">
                  Secure payment powered by Razorpay
                </p>
              </div>
            ) : (
              <div className="bg-slate-800/50 border border-slate-700 rounded-2xl p-12 text-center">
                <DollarSign className="w-16 h-16 mx-auto text-gray-600 mb-4" />
                <p className="text-gray-400">Select an invoice to make payment</p>
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}

