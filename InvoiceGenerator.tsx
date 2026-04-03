import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Receipt, 
  Plus, 
  Trash2, 
  Download, 
  Printer,
  Building2,
  User,
  Calendar,
  Hash,
  Save,
  ArrowLeft,
  ChevronRight,
  Info,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Layout,
  FileText,
  Settings2,
  Mail,
  MapPin,
  Globe,
  Eye,
  CreditCard,
  Layout as LayoutIcon
} from 'lucide-react';
import { Invoice, InvoiceItem } from '../types';
import { formatCurrency, cn } from '../lib/utils';
import { jsPDF } from 'jspdf';
import { toast } from 'sonner';
import { SubscriptionGate } from '../components/SubscriptionGate';
import { useAuth } from '../hooks/useAuth';
import { useUsage } from '../hooks/useUsage';
import { db, auth } from '../lib/firebase';
import { collection, addDoc } from 'firebase/firestore';
import { handleFirestoreError, OperationType } from '../lib/firestoreErrors';
import { useNavigate } from 'react-router-dom';

const INVOICE_TEMPLATES = [
  {
    id: 'web',
    name: 'Web Development',
    icon: Globe,
    color: 'text-blue-600',
    bg: 'bg-blue-50',
    items: [
      { description: 'Website Design & Development', quantity: 1, price: 150000 },
      { description: 'Domain & Hosting (1 Year)', quantity: 1, price: 25000 },
      { description: 'SEO Optimization', quantity: 1, price: 50000 },
    ]
  },
  {
    id: 'design',
    name: 'Graphic Design',
    icon: Layout,
    color: 'text-purple-600',
    bg: 'bg-purple-50',
    items: [
      { description: 'Logo Design & Branding', quantity: 1, price: 45000 },
      { description: 'Social Media Graphics', quantity: 5, price: 5000 },
      { description: 'Business Card Design', quantity: 1, price: 10000 },
    ]
  },
  {
    id: 'consulting',
    name: 'Consulting',
    icon: FileText,
    color: 'text-orange-600',
    bg: 'bg-orange-50',
    items: [
      { description: 'Business Strategy Session', quantity: 2, price: 35000 },
      { description: 'Market Research Report', quantity: 1, price: 80000 },
    ]
  }
];

export function InvoiceGenerator() {
  const { profile, loading } = useAuth();
  const { incrementUsage } = useUsage();
  const navigate = useNavigate();
  const [invoice, setInvoice] = useState<Partial<Invoice>>({
    invoiceNumber: `INV-${Date.now().toString().slice(-6)}`,
    clientName: '',
    clientEmail: '',
    items: [{ description: '', quantity: 1, price: 0 }],
    tax: 7.5,
    discount: 0,
    companyName: '',
    companyAddress: '',
    logoUrl: '',
    bankName: '',
    accountNumber: '',
    accountName: '',
    notes: 'Payment is due within 30 days. Thank you for your business!',
  });

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 1024 * 1024) {
        toast.error("Logo must be less than 1MB");
        return;
      }
      const reader = new FileReader();
      reader.onloadend = () => {
        setInvoice(prev => ({ ...prev, logoUrl: reader.result as string }));
        toast.success("Logo uploaded!");
      };
      reader.readAsDataURL(file);
    }
  };
  const [isSaving, setIsSaving] = useState(false);
  const [activeTab, setActiveTab] = useState<'edit' | 'preview'>('edit');

  useEffect(() => {
    if (profile) {
      setInvoice(prev => ({
        ...prev,
        companyName: profile.displayName || '',
        companyAddress: profile.location || '',
      }));
    }
  }, [profile]);

  const applyTemplate = (template: typeof INVOICE_TEMPLATES[0]) => {
    setInvoice(prev => ({
      ...prev,
      items: [...template.items]
    }));
    toast.success(`${template.name} template applied!`);
  };

  const addItem = () => {
    setInvoice(prev => ({
      ...prev,
      items: [...(prev.items || []), { description: '', quantity: 1, price: 0 }]
    }));
  };

  const removeItem = (index: number) => {
    if ((invoice.items || []).length <= 1) {
      toast.error("Invoice must have at least one item.");
      return;
    }
    setInvoice(prev => ({
      ...prev,
      items: (prev.items || []).filter((_, i) => i !== index)
    }));
  };

  const updateItem = (index: number, field: keyof InvoiceItem, value: string | number) => {
    setInvoice(prev => {
      const items = [...(prev.items || [])];
      items[index] = { ...items[index], [field]: value };
      return { ...prev, items };
    });
  };

  const subtotal = (invoice.items || []).reduce((acc, item) => acc + (item.quantity * item.price), 0);
  const taxAmount = subtotal * ((invoice.tax || 0) / 100);
  const total = subtotal + taxAmount - (invoice.discount || 0);

  const generatePDF = async () => {
    const doc = new jsPDF();
    const primaryColor = [10, 10, 10];
    const secondaryColor = [100, 100, 100];
    const accentColor = [240, 240, 240];

    // Background
    doc.setFillColor(255, 255, 255);
    doc.rect(0, 0, 210, 297, 'F');

    // Decorative Sidebar
    doc.setFillColor(245, 245, 245);
    doc.rect(0, 0, 10, 297, 'F');

    // Header Bar
    doc.setFillColor(primaryColor[0], primaryColor[1], primaryColor[2]);
    doc.rect(10, 0, 200, 50, 'F');

    // Logo
    if (invoice.logoUrl) {
      try {
        doc.addImage(invoice.logoUrl, 'PNG', 25, 10, 30, 30);
      } catch (e) {
        console.warn("Logo failed to load in PDF", e);
      }
    }

    // Logo/Title
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(32);
    doc.setTextColor(255, 255, 255);
    doc.text(invoice.companyName?.toUpperCase() || 'INVOICE', invoice.logoUrl ? 65 : 25, 30);
    
    doc.setFontSize(10);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(200, 200, 200);
    doc.text('OFFICIAL DIGITAL INVOICE • NEURAL SYNTHESIS v4.0', invoice.logoUrl ? 65 : 25, 38);

    // Invoice Details (Top Right)
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(9);
    doc.setFont('helvetica', 'bold');
    doc.text(`INVOICE NO: ${invoice.invoiceNumber}`, 190, 25, { align: 'right' });
    doc.setFont('helvetica', 'normal');
    doc.text(`DATE: ${new Date().toLocaleDateString()}`, 190, 32, { align: 'right' });

    let y = 75;

    // Sender & Recipient
    doc.setTextColor(primaryColor[0], primaryColor[1], primaryColor[2]);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.text('FROM', 25, y);
    doc.text('BILL TO', 115, y);
    
    y += 10;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.setTextColor(secondaryColor[0], secondaryColor[1], secondaryColor[2]);
    
    // Sender Info
    const senderLines = [invoice.companyAddress].filter(Boolean);
    senderLines.forEach((line, i) => {
      doc.text(line || '', 25, y + (i * 6));
    });

    // Recipient Info
    doc.setTextColor(primaryColor[0], primaryColor[1], primaryColor[2]);
    doc.setFont('helvetica', 'bold');
    doc.text(invoice.clientName || 'Client Name', 115, y);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(secondaryColor[0], secondaryColor[1], secondaryColor[2]);
    const recipientLines = [
      invoice.clientEmail,
      invoice.clientAddress,
      invoice.clientDetails
    ].filter(Boolean);
    recipientLines.forEach((line, i) => {
      doc.text(line || '', 115, y + 6 + (i * 6));
    });

    y += 45;

    // Table Header
    doc.setFillColor(primaryColor[0], primaryColor[1], primaryColor[2]);
    doc.rect(25, y, 170, 12, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.setTextColor(255, 255, 255);
    doc.text('DESCRIPTION', 30, y + 7.5);
    doc.text('QTY', 125, y + 7.5, { align: 'center' });
    doc.text('PRICE', 155, y + 7.5, { align: 'right' });
    doc.text('TOTAL', 190, y + 7.5, { align: 'right' });

    y += 22;

    // Items
    doc.setTextColor(primaryColor[0], primaryColor[1], primaryColor[2]);
    doc.setFont('helvetica', 'normal');
    invoice.items?.forEach((item, i) => {
      doc.setFont('helvetica', 'bold');
      doc.text(item.description || 'Item', 30, y);
      doc.setFont('helvetica', 'normal');
      doc.text(item.quantity.toString(), 125, y, { align: 'center' });
      doc.text(formatCurrency(item.price).replace('₦', 'N'), 155, y, { align: 'right' });
      doc.text(formatCurrency(item.quantity * item.price).replace('₦', 'N'), 190, y, { align: 'right' });
      
      doc.setDrawColor(240, 240, 240);
      doc.line(25, y + 5, 195, y + 5);
      y += 15;
    });

    y += 10;

    // Totals Section
    const renderTotalRow = (label: string, value: string, isBold = false) => {
      doc.setFont('helvetica', isBold ? 'bold' : 'normal');
      doc.setFontSize(isBold ? 12 : 10);
      
      if (isBold) {
        // Prominent Total Box
        doc.setFillColor(primaryColor[0], primaryColor[1], primaryColor[2]);
        doc.roundedRect(120, y - 9, 75, 14, 3, 3, 'F');
        doc.setTextColor(255, 255, 255);
        
        // Label
        doc.setFontSize(8);
        doc.text(label, 125, y - 2);
        
        // Value
        doc.setFontSize(14);
        doc.text(value, 190, y + 1, { align: 'right' });
      } else {
        doc.setTextColor(secondaryColor[0], secondaryColor[1], secondaryColor[2]);
        doc.text(label, 150, y, { align: 'right' });
        doc.setTextColor(primaryColor[0], primaryColor[1], primaryColor[2]);
        doc.text(value, 190, y, { align: 'right' });
      }
      y += 12;
    };

    y += 5;
    renderTotalRow('SUBTOTAL', formatCurrency(subtotal).replace('₦', 'N'));
    renderTotalRow(`TAX (${invoice.tax}%)`, formatCurrency(taxAmount).replace('₦', 'N'));
    
    if (invoice.discount && invoice.discount > 0) {
      renderTotalRow('DISCOUNT', `-${formatCurrency(invoice.discount).replace('₦', 'N')}`);
    }

    y += 4;
    renderTotalRow('TOTAL PAYABLE', formatCurrency(total).replace('₦', 'N'), true);

    // Notes & Payment Info
    if (invoice.notes || invoice.bankName) {
      y += 10;
      const startY = y;
      
      if (invoice.notes) {
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(9);
        doc.setTextColor(primaryColor[0], primaryColor[1], primaryColor[2]);
        doc.text('NOTES / TERMS', 25, y);
        y += 6;
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(8);
        doc.setTextColor(secondaryColor[0], secondaryColor[1], secondaryColor[2]);
        const splitNotes = doc.splitTextToSize(invoice.notes, 80);
        doc.text(splitNotes, 25, y);
        y += (splitNotes.length * 4) + 10;
      }

      if (invoice.bankName) {
        const paymentY = invoice.notes ? startY : y;
        const xPos = invoice.notes ? 115 : 25;
        
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(9);
        doc.setTextColor(primaryColor[0], primaryColor[1], primaryColor[2]);
        doc.text('PAYMENT INFORMATION', xPos, paymentY);
        
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(8);
        doc.setTextColor(secondaryColor[0], secondaryColor[1], secondaryColor[2]);
        doc.text(`Bank: ${invoice.bankName}`, xPos, paymentY + 6);
        doc.text(`Acc No: ${invoice.accountNumber}`, xPos, paymentY + 11);
        doc.text(`Acc Name: ${invoice.accountName}`, xPos, paymentY + 16);
        doc.text(`Ref: #${invoice.invoiceNumber}`, xPos, paymentY + 21);
      }
    }

    // Footer
    doc.setFontSize(9);
    doc.setTextColor(secondaryColor[0], secondaryColor[1], secondaryColor[2]);
    doc.text('Thank you for your business. We appreciate your partnership.', 25, 280);
    
    doc.setFillColor(primaryColor[0], primaryColor[1], primaryColor[2]);
    doc.rect(10, 285, 200, 12, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(8);
    doc.text('GENERATED BY EMYGENPRO NEURAL ENGINE • ALL RIGHTS RESERVED © 2026', 105, 293, { align: 'center' });

    doc.save(`Invoice_${invoice.invoiceNumber}.pdf`);
    toast.success('Invoice generated successfully!');
    await incrementUsage('invoice');
  };

  const handleSave = async () => {
    if (!auth.currentUser) {
      toast.error('Please login to save your invoice');
      return;
    }
    setIsSaving(true);
    const toastId = toast.loading("Saving invoice...");
    try {
      const invoiceData = {
        ...invoice,
        uid: auth.currentUser.uid,
        total,
        createdAt: new Date().toISOString()
      };
      await addDoc(collection(db, 'invoices'), invoiceData);
      toast.success('Invoice saved to your dashboard!', { id: toastId });
      await incrementUsage('invoice');
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'invoices');
      toast.error("Failed to save invoice.", { id: toastId });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto space-y-8 md:space-y-12 pb-20 md:pb-32 px-4">
      {/* Premium Header Section */}
      <div className="relative mb-8 md:mb-12 rounded-[2rem] md:rounded-[3rem] overflow-hidden bg-neutral-900 p-8 md:p-16 border border-white/10 shadow-3xl">
        <div className="absolute inset-0 opacity-40">
          <img 
            src="https://images.unsplash.com/photo-1554224155-6726b3ff858f?auto=format&fit=crop&q=80&w=2000" 
            alt="Financial Data" 
            className="w-full h-full object-cover mix-blend-overlay"
            referrerPolicy="no-referrer"
          />
        </div>
        <div className="absolute inset-0 bg-gradient-to-r from-neutral-900 via-neutral-900/80 to-transparent" />
        
        <div className="relative z-10 flex flex-col md:flex-row md:items-end justify-between gap-8">
          <div className="max-w-2xl">
            <motion.div 
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              className="flex items-center gap-3 mb-4"
            >
              <div className="w-8 h-8 bg-white/10 backdrop-blur-xl rounded-xl flex items-center justify-center border border-white/20">
                <Receipt className="w-4 h-4 text-white" />
              </div>
              <span className="text-[10px] font-bold text-white/60 uppercase tracking-[0.4em]">Financial Synthesis v2.1</span>
            </motion.div>
            <h1 className="text-xl md:text-5xl font-bold text-white uppercase tracking-tighter leading-tight md:leading-[1.1] mb-3">
              Financial <span className="text-neutral-500">Precision.</span>
            </h1>
            <p className="text-[8px] md:text-base text-neutral-400 font-medium leading-relaxed max-w-lg">
              Generate industry-standard invoices with real-time preview and AI-ready formatting. 
              Precision-engineered for global operations.
            </p>
          </div>

          <div className="flex flex-col gap-4">
            <div className="flex flex-wrap items-center gap-3">
              <SubscriptionGate profile={profile} loading={loading} feature="Archive Invoice" minPlan="basic" service="invoice">
                <button 
                  onClick={handleSave}
                  disabled={isSaving}
                  className="flex items-center gap-3 px-4 py-2.5 md:px-6 md:py-3.5 bg-white/10 backdrop-blur-md border border-white/10 rounded-xl md:rounded-2xl text-[8px] md:text-xs font-bold uppercase tracking-widest text-white hover:bg-white/20 transition-all disabled:opacity-50 shadow-xl"
                >
                  {isSaving ? <Loader2 className="w-3 h-3 md:w-4 md:h-4 animate-spin" /> : <Save className="w-3 h-3 md:w-4 md:h-4" />}
                  Archive
                </button>
              </SubscriptionGate>
              <SubscriptionGate profile={profile} loading={loading} feature="PDF Download" minPlan="basic" service="invoice">
                <button 
                  onClick={generatePDF}
                  className="flex items-center gap-3 px-4 py-2.5 md:px-7 md:py-3.5 bg-white text-neutral-900 rounded-xl md:rounded-2xl text-[8px] md:text-xs font-bold uppercase tracking-widest hover:bg-neutral-100 transition-all shadow-2xl group"
                >
                  <Download className="w-3 h-3 md:w-4 md:h-4 group-hover:translate-y-0.5 transition-transform" />
                  Export PDF
                </button>
              </SubscriptionGate>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
        {/* Left Column: Editor */}
        <div className={cn(
          "lg:col-span-7 space-y-8 md:space-y-12",
          activeTab === 'preview' ? 'hidden lg:block' : 'block'
        )}>
          {/* View Toggle (Mobile Only) */}
          <div className="lg:hidden flex p-1 bg-neutral-100 rounded-xl md:rounded-2xl">
            <button 
              onClick={() => setActiveTab('edit')}
              className={cn(
                "flex-1 py-2.5 rounded-lg md:rounded-xl text-[10px] font-bold uppercase tracking-widest transition-all",
                activeTab === 'edit' ? "bg-white text-neutral-900 shadow-sm" : "text-neutral-400"
              )}
            >
              Editor
            </button>
            <button 
              onClick={() => setActiveTab('preview')}
              className={cn(
                "flex-1 py-2.5 rounded-lg md:rounded-xl text-[10px] font-bold uppercase tracking-widest transition-all",
                activeTab === 'preview' ? "bg-white text-neutral-900 shadow-sm" : "text-neutral-400"
              )}
            >
              Preview
            </button>
          </div>

          <AnimatePresence mode="wait">
            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="space-y-8 md:space-y-12"
            >
              {/* Template Selector */}
              <section className="space-y-4 md:space-y-6">
                <div className="flex items-center justify-between">
                  <h3 className="text-[8px] md:text-[10px] font-bold text-neutral-400 uppercase tracking-[0.3em]">Industry Presets</h3>
                  <div className="w-12 h-px bg-neutral-100" />
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {INVOICE_TEMPLATES.map(template => (
                    <button
                      key={template.id}
                      onClick={() => applyTemplate(template)}
                      className="flex items-center gap-4 p-4 md:p-5 bg-white border border-neutral-100 rounded-2xl md:rounded-[2rem] hover:border-neutral-900 hover:shadow-xl transition-all group text-left"
                    >
                      <div className={cn("w-10 h-10 md:w-12 md:h-12 rounded-xl md:rounded-2xl flex items-center justify-center transition-colors", template.bg)}>
                        <template.icon className={cn("w-5 h-5 md:w-6 md:h-6", template.color)} />
                      </div>
                      <div>
                        <p className="text-[8px] md:text-[10px] font-bold text-neutral-900 uppercase tracking-tight">{template.name}</p>
                        <p className="text-[7px] md:text-[9px] text-neutral-400 font-medium uppercase tracking-widest mt-0.5">{template.items.length} Items</p>
                      </div>
                    </button>
                  ))}
                </div>
              </section>

              {/* Identity Section */}
              <section className="bg-white p-6 md:p-10 rounded-2xl md:rounded-[4rem] border border-neutral-200 shadow-2xl space-y-8 md:space-y-10">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8 md:gap-12">
                      <div className="space-y-4 md:space-y-6">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 bg-neutral-900 rounded-xl flex items-center justify-center">
                            <Building2 className="w-4 h-4 text-white" />
                          </div>
                          <h3 className="text-[10px] font-bold text-neutral-900 uppercase tracking-widest">Bill From (Your Company)</h3>
                        </div>
                        <div className="space-y-4">
                          <div className="space-y-1.5">
                            <label className="text-[7px] md:text-[8px] font-bold text-neutral-400 uppercase tracking-widest ml-4">Company Logo</label>
                            <div className="flex items-center gap-4">
                              {invoice.logoUrl && (
                                <div className="w-16 h-16 rounded-xl overflow-hidden border border-neutral-100 bg-neutral-50 flex items-center justify-center">
                                  <img src={invoice.logoUrl} alt="Logo" className="w-full h-full object-contain" />
                                </div>
                              )}
                              <label className="flex-1 cursor-pointer">
                                <div className="w-full px-4 py-3 bg-neutral-50 border border-dashed border-neutral-200 rounded-xl hover:border-neutral-900 transition-colors flex items-center justify-center gap-2">
                                  <Plus className="w-4 h-4 text-neutral-400" />
                                  <span className="text-[10px] font-bold text-neutral-400 uppercase tracking-widest">Upload Logo</span>
                                </div>
                                <input type="file" accept="image/*" onChange={handleLogoUpload} className="hidden" />
                              </label>
                            </div>
                          </div>
                          <div className="space-y-1.5">
                            <label className="text-[7px] md:text-[8px] font-bold text-neutral-400 uppercase tracking-widest ml-4">Legal Entity Name</label>
                            <input 
                              placeholder="Your Company Name (e.g. Acme Corp Ltd)" 
                              value={invoice.companyName}
                              onChange={(e) => setInvoice(prev => ({ ...prev, companyName: e.target.value }))}
                              className="w-full px-4 py-3 bg-neutral-50 border border-neutral-100 rounded-xl outline-none focus:border-neutral-900 transition-colors font-medium text-[10px] md:text-xs" 
                            />
                          </div>
                      <div className="space-y-1.5">
                        <label className="text-[7px] md:text-[8px] font-bold text-neutral-400 uppercase tracking-widest ml-4">Registered Address</label>
                        <textarea 
                          placeholder="Your Company Address (e.g. 123 Business Ave, Lagos, Nigeria)" 
                          value={invoice.companyAddress}
                          onChange={(e) => setInvoice(prev => ({ ...prev, companyAddress: e.target.value }))}
                          className="w-full px-4 py-3 bg-neutral-50 border border-neutral-100 rounded-xl outline-none focus:border-neutral-900 transition-colors font-medium text-[10px] md:text-xs h-20 resize-none" 
                        />
                      </div>
                    </div>
                  </div>

                  <div className="space-y-4 md:space-y-6">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 bg-neutral-100 rounded-xl flex items-center justify-center">
                        <User className="w-4 h-4 text-neutral-400" />
                      </div>
                      <h3 className="text-[10px] font-bold text-neutral-900 uppercase tracking-widest">Bill To (Client Target)</h3>
                    </div>
                    <div className="space-y-4">
                      <div className="space-y-1.5">
                        <label className="text-[7px] md:text-[8px] font-bold text-neutral-400 uppercase tracking-widest ml-4">Client Representative</label>
                        <input 
                          placeholder="Client Name (e.g. John Doe - Procurement Manager)" 
                          value={invoice.clientName}
                          onChange={(e) => setInvoice(prev => ({ ...prev, clientName: e.target.value }))}
                          className="w-full px-4 py-3 bg-neutral-50 border border-neutral-100 rounded-xl outline-none focus:border-neutral-900 transition-colors font-medium text-[10px] md:text-xs" 
                        />
                      </div>
                      <div className="space-y-1.5">
                        <label className="text-[7px] md:text-[8px] font-bold text-neutral-400 uppercase tracking-widest ml-4">Communication Email</label>
                        <input 
                          placeholder="Client Email (e.g. accounts@clientcompany.com)" 
                          value={invoice.clientEmail}
                          onChange={(e) => setInvoice(prev => ({ ...prev, clientEmail: e.target.value }))}
                          className="w-full px-4 py-3 bg-neutral-50 border border-neutral-100 rounded-xl outline-none focus:border-neutral-900 transition-colors font-medium text-[10px] md:text-xs" 
                        />
                      </div>
                      <div className="space-y-1.5">
                        <label className="text-[7px] md:text-[8px] font-bold text-neutral-400 uppercase tracking-widest ml-4">Client Address</label>
                        <input 
                          placeholder="Client Address (e.g. 456 Client St, Abuja, Nigeria)" 
                          value={invoice.clientAddress || ''}
                          onChange={(e) => setInvoice(prev => ({ ...prev, clientAddress: e.target.value }))}
                          className="w-full px-4 py-3 bg-neutral-50 border border-neutral-100 rounded-xl outline-none focus:border-neutral-900 transition-colors font-medium text-[10px] md:text-xs" 
                        />
                      </div>
                      <div className="space-y-1.5">
                        <label className="text-[7px] md:text-[8px] font-bold text-neutral-400 uppercase tracking-widest ml-4">Other Client Details</label>
                        <input 
                          placeholder="Tax ID, Phone, etc." 
                          value={invoice.clientDetails || ''}
                          onChange={(e) => setInvoice(prev => ({ ...prev, clientDetails: e.target.value }))}
                          className="w-full px-4 py-3 bg-neutral-50 border border-neutral-100 rounded-xl outline-none focus:border-neutral-900 transition-colors font-medium text-[10px] md:text-xs" 
                        />
                      </div>
                    </div>
                  </div>
                </div>

                {/* Payment Details Section */}
                <div className="pt-8 border-t border-neutral-100">
                  <div className="flex items-center gap-3 mb-6">
                    <div className="w-8 h-8 bg-neutral-100 rounded-xl flex items-center justify-center">
                      <CreditCard className="w-4 h-4 text-neutral-400" />
                    </div>
                    <h3 className="text-[10px] font-bold text-neutral-900 uppercase tracking-widest">Payment Information (Account Details)</h3>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    <div className="space-y-1.5">
                      <label className="text-[7px] md:text-[8px] font-bold text-neutral-400 uppercase tracking-widest ml-4">Bank Name</label>
                      <input 
                        placeholder="e.g. Zenith Bank" 
                        value={invoice.bankName || ''}
                        onChange={(e) => setInvoice(prev => ({ ...prev, bankName: e.target.value }))}
                        className="w-full px-4 py-3 bg-neutral-50 border border-neutral-100 rounded-xl outline-none focus:border-neutral-900 transition-colors font-medium text-[10px] md:text-xs" 
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-[7px] md:text-[8px] font-bold text-neutral-400 uppercase tracking-widest ml-4">Account Number</label>
                      <input 
                        placeholder="e.g. 1234567890" 
                        value={invoice.accountNumber || ''}
                        onChange={(e) => setInvoice(prev => ({ ...prev, accountNumber: e.target.value }))}
                        className="w-full px-4 py-3 bg-neutral-50 border border-neutral-100 rounded-xl outline-none focus:border-neutral-900 transition-colors font-medium text-[10px] md:text-xs" 
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-[7px] md:text-[8px] font-bold text-neutral-400 uppercase tracking-widest ml-4">Account Name</label>
                      <input 
                        placeholder="e.g. Acme Corp Ltd" 
                        value={invoice.accountName || ''}
                        onChange={(e) => setInvoice(prev => ({ ...prev, accountName: e.target.value }))}
                        className="w-full px-4 py-3 bg-neutral-50 border border-neutral-100 rounded-xl outline-none focus:border-neutral-900 transition-colors font-medium text-[10px] md:text-xs" 
                      />
                    </div>
                  </div>
                </div>
              </section>

                {/* Line Items Section */}
                <section className="space-y-8">
                  <div className="flex items-center justify-between px-4">
                    <h3 className="text-base md:text-lg font-bold text-neutral-900 uppercase tracking-tight flex items-center gap-3">
                      <Receipt className="w-4 h-4 md:w-5 md:h-5 text-neutral-400" />
                      Line Items
                    </h3>
                    <button 
                      onClick={addItem}
                      className="flex items-center gap-2 px-4 py-2 md:px-5 md:py-2.5 bg-neutral-900 text-white rounded-2xl text-[8px] md:text-[9px] font-bold uppercase tracking-widest hover:bg-neutral-800 transition-all shadow-xl shadow-neutral-200"
                    >
                      <Plus className="w-3 h-3 md:w-4 md:h-4" />
                      Add Entry
                    </button>
                  </div>

                  <div className="space-y-4">
                    {invoice.items?.map((item, i) => (
                      <motion.div 
                        key={i}
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        className="bg-white p-6 rounded-[2.5rem] border border-neutral-200 shadow-sm flex flex-col md:flex-row gap-6 items-start md:items-center group hover:shadow-md transition-all"
                      >
                        <div className="flex-1 space-y-1.5 w-full">
                          <label className="text-[7px] md:text-[8px] font-bold text-neutral-400 uppercase tracking-widest ml-2">Description</label>
                          <input 
                            placeholder="Service or Product description" 
                            value={item.description}
                            onChange={(e) => updateItem(i, 'description', e.target.value)}
                            className="w-full px-4 py-3 bg-neutral-50 border border-neutral-100 rounded-xl outline-none focus:border-neutral-900 transition-colors font-medium text-[10px] md:text-xs" 
                          />
                        </div>
                        <div className="w-full md:w-24 space-y-1.5">
                          <label className="text-[7px] md:text-[8px] font-bold text-neutral-400 uppercase tracking-widest ml-2">Quantity</label>
                          <input 
                            type="number" 
                            value={item.quantity}
                            onChange={(e) => updateItem(i, 'quantity', parseInt(e.target.value) || 0)}
                            className="w-full px-4 py-3 bg-neutral-50 border border-neutral-100 rounded-xl outline-none focus:border-neutral-900 transition-colors font-medium text-[10px] md:text-xs text-center" 
                          />
                        </div>
                        <div className="w-full md:w-40 space-y-1.5">
                          <label className="text-[7px] md:text-[8px] font-bold text-neutral-400 uppercase tracking-widest ml-2">Unit Price</label>
                          <div className="relative">
                            <span className="absolute left-4 top-1/2 -translate-y-1/2 text-neutral-400 font-bold text-[10px] md:text-xs">₦</span>
                            <input 
                              type="number" 
                              value={item.price}
                              onChange={(e) => updateItem(i, 'price', parseFloat(e.target.value) || 0)}
                              className="w-full pl-8 pr-4 py-3 bg-neutral-50 border border-neutral-100 rounded-xl outline-none focus:border-neutral-900 transition-colors font-medium text-[10px] md:text-xs" 
                            />
                          </div>
                        </div>
                        <div className="pt-5">
                          <button 
                            onClick={() => removeItem(i)}
                            className="p-3 text-neutral-300 hover:text-red-500 hover:bg-red-50 rounded-xl transition-all"
                          >
                            <Trash2 className="w-5 h-5" />
                          </button>
                        </div>
                      </motion.div>
                    ))}
                  </div>
                </section>
              </motion.div>
          </AnimatePresence>
        </div>

        {/* Right Column: Preview & Summary */}
        <div className={cn(
          "lg:col-span-5 space-y-8 md:space-y-12",
          activeTab === 'edit' ? 'hidden lg:block' : 'block'
        )}>
          <AnimatePresence mode="wait">
            <motion.div 
              initial={{ opacity: 0, scale: 0.98, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.98, y: -10 }}
              className="sticky top-8 space-y-8 md:space-y-12"
            >
              {/* Physical Invoice Preview */}
              <div className="relative group">
                <div className="absolute -inset-4 bg-neutral-900/5 rounded-[4rem] blur-3xl group-hover:bg-neutral-900/10 transition-all duration-500" />
                <div className="relative bg-white p-8 md:p-16 rounded-[2.5rem] md:rounded-[3.5rem] shadow-2xl border border-neutral-100 aspect-[1/1.414] flex flex-col overflow-hidden">
                    {/* Decorative Elements */}
                    <div className="absolute top-0 right-0 w-64 h-64 bg-neutral-50 rounded-full -mr-32 -mt-32 opacity-50" />
                    <div className="absolute bottom-0 left-0 w-48 h-48 bg-neutral-50 rounded-full -ml-24 -mb-24 opacity-50" />

                    {/* Preview Header */}
                    <div className="flex justify-between items-start mb-16 relative z-10">
                      <div className="space-y-6">
                        {invoice.logoUrl ? (
                          <div className="w-20 h-20 bg-white rounded-3xl p-3 flex items-center justify-center overflow-hidden shadow-xl border border-neutral-50">
                            <img src={invoice.logoUrl} alt="Company Logo" className="w-full h-full object-contain" />
                          </div>
                        ) : (
                          <div className="w-16 h-16 bg-neutral-900 rounded-3xl flex items-center justify-center shadow-xl">
                            <Receipt className="w-8 h-8 text-white" />
                          </div>
                        )}
                        <div className="space-y-1">
                          <h4 className="text-2xl font-black tracking-tighter uppercase text-neutral-900 leading-none">
                            {invoice.companyName || 'YOUR COMPANY'}
                          </h4>
                          <p className="text-[10px] text-neutral-400 font-bold uppercase tracking-[0.2em]">
                            Official Settlement
                          </p>
                        </div>
                      </div>
                      <div className="text-right space-y-4">
                        <div className="inline-flex px-4 py-1.5 bg-neutral-900 text-white rounded-full text-[9px] font-black uppercase tracking-widest shadow-lg">
                          Invoice
                        </div>
                        <div className="space-y-1">
                          <p className="text-[10px] font-bold text-neutral-300 uppercase tracking-widest">Reference</p>
                          <p className="text-xl font-black tracking-tighter text-neutral-900">#{invoice.invoiceNumber}</p>
                          <p className="text-[9px] font-bold text-neutral-400 uppercase tracking-widest">
                            {new Date().toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}
                          </p>
                        </div>
                      </div>
                    </div>

                    {/* Preview Grid */}
                    <div className="grid grid-cols-2 gap-16 mb-16 relative z-10">
                      <div className="space-y-4">
                        <div className="flex items-center gap-2">
                          <div className="w-1.5 h-1.5 bg-neutral-900 rounded-full" />
                          <p className="text-[10px] font-black text-neutral-300 uppercase tracking-[0.3em]">Origin</p>
                        </div>
                        <div className="space-y-1 pl-3.5">
                          <p className="text-sm font-black text-neutral-900 uppercase tracking-tight">{invoice.companyName || 'Your Business'}</p>
                          <p className="text-[10px] text-neutral-400 font-medium leading-relaxed max-w-[180px]">{invoice.companyAddress}</p>
                        </div>
                      </div>
                      <div className="space-y-4">
                        <div className="flex items-center gap-2">
                          <div className="w-1.5 h-1.5 bg-neutral-400 rounded-full" />
                          <p className="text-[10px] font-black text-neutral-300 uppercase tracking-[0.3em]">Recipient</p>
                        </div>
                        <div className="space-y-1 pl-3.5">
                          <p className="text-sm font-black text-neutral-900 uppercase tracking-tight">{invoice.clientName || 'Client Name'}</p>
                          <p className="text-[10px] text-neutral-400 font-medium leading-relaxed max-w-[180px]">{invoice.clientEmail}</p>
                          {invoice.clientAddress && <p className="text-[10px] text-neutral-400 font-medium leading-relaxed max-w-[180px]">{invoice.clientAddress}</p>}
                        </div>
                      </div>
                    </div>

                    {/* Preview Table */}
                    <div className="flex-1 relative z-10">
                      <div className="grid grid-cols-12 pb-4 border-b border-neutral-100 text-[9px] font-black text-neutral-400 uppercase tracking-[0.2em]">
                        <div className="col-span-6">Description</div>
                        <div className="col-span-2 text-center">Qty</div>
                        <div className="col-span-4 text-right">Amount</div>
                      </div>
                      <div className="divide-y divide-neutral-50">
                        {invoice.items?.map((item, i) => (
                          <div key={i} className="grid grid-cols-12 py-5 text-xs font-bold text-neutral-900">
                            <div className="col-span-6 pr-4">
                              <p className="truncate uppercase tracking-tight">{item.description || 'New Service'}</p>
                            </div>
                            <div className="col-span-2 text-center text-neutral-300 font-medium">{item.quantity}</div>
                            <div className="col-span-4 text-right font-black tracking-tight">{formatCurrency(item.quantity * item.price)}</div>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Preview Footer */}
                    <div className="mt-12 pt-12 border-t border-neutral-100 relative z-10">
                      <div className="flex justify-end">
                        <div className="w-full max-w-[320px] space-y-8">
                          <div className="space-y-4 px-6">
                            <div className="flex justify-between items-center">
                              <span className="text-[10px] font-black text-neutral-300 uppercase tracking-widest">Subtotal</span>
                              <span className="text-sm font-black text-neutral-900 tracking-tight">{formatCurrency(subtotal)}</span>
                            </div>
                            <div className="flex justify-between items-center">
                              <span className="text-[10px] font-black text-neutral-300 uppercase tracking-widest">Tax ({invoice.tax}%)</span>
                              <span className="text-sm font-black text-neutral-900 tracking-tight">{formatCurrency(taxAmount)}</span>
                            </div>
                            {invoice.discount && invoice.discount > 0 && (
                              <div className="flex justify-between items-center">
                                <span className="text-[10px] font-black text-red-500 uppercase tracking-widest">Discount</span>
                                <span className="text-sm font-black text-red-500 tracking-tight">-{formatCurrency(invoice.discount)}</span>
                              </div>
                            )}
                          </div>
                          
                          <div className="relative overflow-hidden bg-neutral-900 rounded-[2.5rem] p-10 text-white shadow-2xl shadow-neutral-200 group/total">
                            <div className="absolute top-0 right-0 w-40 h-40 bg-white/5 rounded-full -mr-20 -mt-20 group-hover/total:scale-110 transition-transform duration-700" />
                            <div className="relative z-10 flex justify-between items-end">
                              <div className="space-y-2">
                                <p className="text-[10px] font-black text-white/40 uppercase tracking-[0.4em]">Total Payable</p>
                                <h4 className="text-xs font-black text-white uppercase tracking-widest opacity-80">Final Settlement</h4>
                              </div>
                              <div className="text-right">
                                <span className="text-4xl font-black tracking-tighter block leading-none">{formatCurrency(total)}</span>
                                <p className="text-[9px] font-black text-white/20 uppercase tracking-[0.3em] mt-2">Currency: NGN</p>
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                      
                      <div className="mt-16 grid grid-cols-2 gap-12">
                        {invoice.notes && (
                          <div className="space-y-3">
                            <p className="text-[9px] font-black text-neutral-300 uppercase tracking-[0.3em]">Notes & Terms</p>
                            <p className="text-[10px] text-neutral-500 leading-relaxed font-medium">{invoice.notes}</p>
                          </div>
                        )}
                        {invoice.bankName && (
                          <div className="space-y-3">
                            <p className="text-[9px] font-black text-neutral-300 uppercase tracking-[0.3em]">Payment Details</p>
                            <div className="space-y-1 text-[10px] font-bold text-neutral-900 uppercase tracking-tight">
                              <p>{invoice.bankName}</p>
                              <p className="text-neutral-400">Acc: {invoice.accountNumber}</p>
                              <p className="text-neutral-400">Name: {invoice.accountName}</p>
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                </div>
              </div>

              {/* Configuration Sidebar */}
              <div className="bg-neutral-900 text-white p-10 rounded-[4rem] shadow-2xl space-y-10 border border-white/5">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-white/10 rounded-2xl flex items-center justify-center">
                    <Settings2 className="w-6 h-6 text-neutral-400" />
                  </div>
                  <div>
                    <h3 className="text-xl font-black tracking-tight uppercase">Global <span className="text-neutral-600">Config.</span></h3>
                    <p className="text-neutral-500 text-[10px] font-bold uppercase tracking-widest">Adjust tax and identifiers</p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-8">
                  <div className="space-y-3">
                    <p className="text-neutral-600 text-[10px] font-black uppercase tracking-[0.3em]">Tax Rate (%)</p>
                    <div className="relative">
                      <input 
                        type="number" 
                        value={invoice.tax}
                        onChange={(e) => setInvoice(prev => ({ ...prev, tax: parseFloat(e.target.value) || 0 }))}
                        className="w-full bg-white/5 border border-white/10 rounded-2xl px-6 py-4 outline-none focus:border-white/30 transition-all font-black text-xl" 
                      />
                    </div>
                  </div>
                  <div className="space-y-3">
                    <p className="text-neutral-600 text-[10px] font-black uppercase tracking-[0.3em]">Discount (₦)</p>
                    <div className="relative">
                      <input 
                        type="number" 
                        value={invoice.discount}
                        onChange={(e) => setInvoice(prev => ({ ...prev, discount: parseFloat(e.target.value) || 0 }))}
                        className="w-full bg-white/5 border border-white/10 rounded-2xl px-6 py-4 outline-none focus:border-white/30 transition-all font-black text-xl" 
                      />
                    </div>
                  </div>
                </div>

                <div className="space-y-3">
                  <p className="text-neutral-600 text-[10px] font-black uppercase tracking-[0.3em]">Invoice Identifier</p>
                  <div className="flex items-center gap-4 bg-white/5 p-5 rounded-3xl border border-white/10">
                    <Hash className="w-5 h-5 text-neutral-600" />
                    <input 
                      value={invoice.invoiceNumber}
                      onChange={(e) => setInvoice(prev => ({ ...prev, invoiceNumber: e.target.value }))}
                      className="bg-transparent font-black tracking-widest outline-none flex-1" 
                    />
                  </div>
                </div>

                <div className="space-y-3">
                  <p className="text-neutral-600 text-[10px] font-black uppercase tracking-[0.3em]">Notes & Terms</p>
                  <textarea 
                    value={invoice.notes}
                    onChange={(e) => setInvoice(prev => ({ ...prev, notes: e.target.value }))}
                    className="w-full bg-white/5 border border-white/10 rounded-2xl px-6 py-4 outline-none focus:border-white/30 transition-all font-medium text-sm h-32 resize-none" 
                    placeholder="Enter payment terms, bank details, etc."
                  />
                </div>

                <div className="p-8 bg-blue-600/10 rounded-[2.5rem] border border-blue-500/20 flex items-start gap-4">
                  <Info className="w-5 h-5 text-blue-400 flex-shrink-0 mt-1" />
                  <p className="text-xs text-blue-100/60 leading-relaxed font-medium italic">
                    "Professional invoices with clear tax breakdowns increase payment speed by up to 40%."
                  </p>
                </div>
              </div>
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
