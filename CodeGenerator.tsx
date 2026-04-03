import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { QrCode, Barcode, Download, RefreshCw, Type, Link as LinkIcon, Tag, CheckCircle2, Save, Sparkles, Wifi, MapPin, Share2, FileText, User, Briefcase, Calendar, Shield, Printer, FileJson, Image as ImageIcon, MessageSquare, Globe, Mail, Phone, History, Eye, Layout, Smartphone, CreditCard as CardIcon, Trash2, ChevronRight, Loader2, Search, Filter, Zap, BookOpen, Palette, Megaphone } from 'lucide-react';
import { Link } from 'react-router-dom';
import { cn } from '../lib/utils';
import QRCode from 'qrcode';
import bwipjs from 'bwip-js';
import { jsPDF } from 'jspdf';
import { toast } from 'sonner';
import { SubscriptionGate } from '../components/SubscriptionGate';
import { useAuth } from '../hooks/useAuth';
import { useUsage } from '../hooks/useUsage';
import { db, auth } from '../lib/firebase';
import { collection, addDoc, query, where, orderBy, onSnapshot, limit, deleteDoc, doc } from 'firebase/firestore';
import { handleFirestoreError, OperationType } from '../lib/firestoreErrors';
import { gemini } from '../lib/gemini';
import { BarcodeFormat, QRContentType, GeneratedCode } from '../types';

type Tab = 'qrcode' | 'barcode' | 'ai';
type PreviewMode = 'standard' | 'phone' | 'card' | 'business';

const AI_CATEGORIES = [
  { 
    id: 'personal', 
    label: 'Personal Identity', 
    icon: User, 
    description: 'Bios, vCards, and personal profiles',
    subCategories: [
      { id: 'profile', label: 'Profile Page', icon: Layout },
      { id: 'bio', label: 'Professional Bio', icon: Type },
      { id: 'vcard', label: 'Digital Business Card', icon: CardIcon }
    ]
  },
  { 
    id: 'documents', 
    label: 'Documents', 
    icon: FileText, 
    description: 'CVs, Cover letters, and Reports',
    subCategories: [
      { id: 'cv', label: 'CV / Resume', icon: Briefcase },
      { id: 'cover-letter', label: 'Cover Letter', icon: Mail },
      { id: 'certificate', label: 'Certificate', icon: Shield },
      { id: 'proposal', label: 'Proposal', icon: Megaphone }
    ]
  },
  { 
    id: 'social', 
    label: 'Social & Comm', 
    icon: Share2, 
    description: 'Social hubs and direct links',
    subCategories: [
      { id: 'social-hub', label: 'Social Hub Page', icon: Globe },
      { id: 'whatsapp', label: 'WhatsApp Link', icon: MessageSquare },
      { id: 'email-link', label: 'Email Link', icon: Mail }
    ]
  },
  { 
    id: 'creative', 
    label: 'AI Content', 
    icon: Palette, 
    description: 'Art, Avatars, and Gallery',
    subCategories: [
      { id: 'avatar', label: 'AI Avatar', icon: User },
      { id: 'gallery', label: 'Art Gallery', icon: ImageIcon }
    ]
  }
];

export function CodeGenerator() {
  const { profile, user, loading } = useAuth();
  const { incrementUsage } = useUsage();
  const [activeTab, setActiveTab] = useState<Tab>('ai');
  const [qrType, setQrType] = useState<QRContentType>('url');
  const [barcodeFormat, setBarcodeFormat] = useState<BarcodeFormat>('CODE128');
  const [content, setContent] = useState('');
  const [label, setLabel] = useState('');
  const [resultUrl, setResultUrl] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [metadata, setMetadata] = useState<any>({
    ssid: '',
    password: '',
    encryption: 'WPA',
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    org: '',
    title: '',
    address: '',
    url: '',
    photo: '',
    whatsapp: '',
    linkedin: '',
    twitter: '',
    instagram: '',
    productName: '',
    companyName: ''
  });
  const [previewMode, setPreviewMode] = useState<PreviewMode>('standard');
  const [history, setHistory] = useState<GeneratedCode[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(true);
  const [aiPrompt, setAiPrompt] = useState('');
  const [selectedAiCategory, setSelectedAiCategory] = useState('personal');
  const [selectedSubCategory, setSelectedSubCategory] = useState('profile');
  const [aiGeneratedData, setAiGeneratedData] = useState<any>(null);

  useEffect(() => {
    if (user) {
      const q = query(
        collection(db, 'codes'),
        where('uid', '==', user.uid),
        orderBy('createdAt', 'desc'),
        limit(10)
      );
      const unsubscribe = onSnapshot(q, (snapshot) => {
        setHistory(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as GeneratedCode)));
        setLoadingHistory(false);
      }, (error) => {
        handleFirestoreError(error, OperationType.GET, 'codes');
      });
      return () => unsubscribe();
    }
  }, [user]);

  const generateCode = async () => {
    const isSpecialQR = activeTab === 'qrcode' && (qrType === 'wifi' || qrType === 'vcard');
    if (!content && activeTab !== 'ai' && !isSpecialQR) {
      toast.error('Please enter content to generate.');
      return;
    }

    // For special QR types, check if metadata is filled
    if (isSpecialQR) {
      if (qrType === 'wifi' && (!metadata.ssid || !metadata.password)) {
        toast.error('Please enter SSID and Password for WiFi.');
        return;
      }
      if (qrType === 'vcard' && (!metadata.firstName || !metadata.lastName)) {
        toast.error('Please enter First and Last Name for vCard.');
        return;
      }
    }

    if (activeTab === 'barcode') {
      if (barcodeFormat === 'UPCA' && !/^\d{11,12}$/.test(content)) {
        toast.error('UPC-A must be 11 or 12 digits.');
        return;
      }
      if (barcodeFormat === 'EAN13' && !/^\d{12,13}$/.test(content)) {
        toast.error('EAN-13 must be 12 or 13 digits.');
        return;
      }
    }

    setIsGenerating(true);
    try {
      if (activeTab === 'qrcode') {
        let finalContent = content;
        if (qrType === 'wifi') {
          finalContent = `WIFI:S:${metadata.ssid};T:${metadata.encryption || 'WPA'};P:${metadata.password};;`;
        } else if (qrType === 'vcard') {
          const vcard = [
            'BEGIN:VCARD',
            'VERSION:3.0',
            `FN:${metadata.firstName} ${metadata.lastName}`,
            `N:${metadata.lastName};${metadata.firstName};;;`,
            metadata.email ? `EMAIL;TYPE=INTERNET;TYPE=WORK:${metadata.email}` : '',
            metadata.phone ? `TEL;TYPE=CELL:${metadata.phone}` : '',
            metadata.org ? `ORG:${metadata.org}` : '',
            metadata.title ? `TITLE:${metadata.title}` : '',
            metadata.url ? `URL:${metadata.url}` : '',
            metadata.address ? `ADR;TYPE=WORK:;;${metadata.address};;;;` : '',
            metadata.photo ? `PHOTO;VALUE=URI:${metadata.photo}` : '',
            metadata.whatsapp ? `X-SOCIALPROFILE;TYPE=whatsapp:${metadata.whatsapp}` : '',
            metadata.linkedin ? `X-SOCIALPROFILE;TYPE=linkedin:${metadata.linkedin}` : '',
            metadata.twitter ? `X-SOCIALPROFILE;TYPE=twitter:${metadata.twitter}` : '',
            metadata.instagram ? `X-SOCIALPROFILE;TYPE=instagram:${metadata.instagram}` : '',
            'END:VCARD'
          ].filter(Boolean).join('\n');
          finalContent = vcard;
        }

        const url = await QRCode.toDataURL(finalContent, {
          width: 1000,
          margin: 1,
          color: {
            dark: '#000000',
            light: '#ffffff',
          },
        });
        setResultUrl(url);
      } else if (activeTab === 'barcode') {
        const canvas = document.createElement('canvas');
        try {
          bwipjs.toCanvas(canvas, {
            bcid: barcodeFormat.toLowerCase(),
            text: content,
            scale: 10,
            height: 20,
            includetext: true,
            textxalign: 'center',
            textsize: 10,
            paddingwidth: 10,
            paddingheight: 10,
          });
          setResultUrl(canvas.toDataURL('image/png'));
        } catch (e) {
          console.error('Barcode generation error:', e);
          toast.error('Barcode generation failed. Check your input.');
          return;
        }
      }
      toast.success(`${activeTab === 'qrcode' ? 'QR Code' : 'Barcode'} generated!`);
      await incrementUsage('code');
    } catch (error) {
      console.error(error);
      toast.error('Failed to generate code.');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleAIGenerate = async (prompt: string) => {
    if (!prompt) {
      toast.error('Please describe what you want to create.');
      return;
    }
    setIsGenerating(true);
    try {
      if (selectedSubCategory === 'avatar' || selectedSubCategory === 'gallery') {
        const imageUrl = await gemini.generateImage(prompt);
        setAiGeneratedData({ type: 'image', url: imageUrl });
        setResultUrl(imageUrl);
        toast.success('AI image generated!');
        return;
      }

      const aiContent = await gemini.generateDocument(selectedSubCategory, { prompt, metadata });
      
      // If it's a profile or CV, let's also generate a profile image if not provided
      if ((selectedSubCategory === 'profile' || selectedSubCategory === 'cv') && !aiContent.metadata?.photoURL) {
        try {
          const profileImage = await gemini.generateImage(`A professional profile photo for: ${aiContent.title}`);
          aiContent.metadata = { ...aiContent.metadata, photoURL: profileImage };
        } catch (e) {
          console.warn('Failed to generate profile image', e);
        }
      }

      setAiGeneratedData(aiContent);
      setLabel(aiContent.title);
      
      // Auto-configure QR code based on content type
      if (selectedSubCategory === 'vcard' && aiContent.metadata?.vcardData) {
        setQrType('vcard');
        setMetadata(aiContent.metadata.vcardData);
        setContent(`BEGIN:VCARD\nVERSION:3.0\nFN:${aiContent.title}\nEND:VCARD`); // Placeholder, will be updated by generateCode
      } else if (selectedSubCategory === 'profile' || selectedSubCategory === 'cv') {
        setQrType('url');
        // We'll generate a temporary link for preview, but real link comes after saving
        const tempId = Math.random().toString(36).substring(7);
        const publicUrl = `${window.location.origin}/p/${tempId}`;
        setContent(publicUrl);
        setMetadata({ ...aiContent.metadata, tempId });
      } else if (selectedSubCategory === 'whatsapp') {
        setQrType('social');
        setContent(`https://wa.me/${aiContent.metadata?.phone || ''}`);
      } else if (selectedSubCategory === 'email-link') {
        setQrType('social');
        setContent(`mailto:${aiContent.metadata?.email || ''}`);
      } else {
        setQrType('text');
      }

      setActiveTab('qrcode');
      toast.success('AI content generated! Now generate your QR code.');
      await incrementUsage('code');
    } catch (error) {
      console.error(error);
      toast.error('AI generation failed.');
    } finally {
      setIsGenerating(false);
    }
  };

  const downloadImage = async (format: 'png' | 'svg' | 'pdf') => {
    if (format === 'pdf') {
      const pdf = new jsPDF();
      pdf.addImage(resultUrl, 'PNG', 10, 10, 100, 100);
      if (label) pdf.text(label, 10, 120);
      pdf.save(`${activeTab}-${label || 'code'}.pdf`);
    } else {
      const link = document.createElement('a');
      link.download = `${activeTab}-${label || 'code'}.${format}`;
      link.href = resultUrl;
      link.click();
    }
    await incrementUsage('code');
  };

  const handlePrint = () => {
    const win = window.open('', '_blank');
    if (!win) return;
    win.document.write(`
      <html>
        <head>
          <title>Print Asset - ${label || 'Code'}</title>
          <style>
            body { 
              display: flex; 
              flex-direction: column; 
              align-items: center; 
              justify-content: center; 
              height: 100vh; 
              margin: 0;
              font-family: 'Inter', sans-serif;
              background: white;
            }
            .container {
              text-align: center;
              padding: 40px;
              border: 1px solid #eee;
              border-radius: 20px;
            }
            img { 
              max-width: 100%; 
              height: auto;
              margin: 20px 0;
              image-rendering: pixelated;
            }
            .product-name {
              font-size: 24px;
              font-weight: 700;
              margin-bottom: 20px;
              text-transform: uppercase;
              letter-spacing: 2px;
            }
            .company-name {
              font-size: 14px;
              font-weight: 400;
              color: #666;
              margin-top: 20px;
              text-transform: uppercase;
              letter-spacing: 4px;
            }
            .label-text {
              font-size: 12px;
              margin-top: 10px;
              color: #999;
              font-weight: bold;
              letter-spacing: 1px;
            }
            @media print {
              .no-print { display: none; }
              body { height: auto; padding: 20px; }
              .container { border: none; }
            }
          </style>
        </head>
        <body>
          <div class="container">
            ${metadata.productName ? `<div class="product-name">${metadata.productName}</div>` : ''}
            <img src="${resultUrl}" />
            ${metadata.companyName ? `<div class="company-name">${metadata.companyName}</div>` : ''}
            <div class="label-text">${label || (activeTab === 'barcode' ? barcodeFormat : 'QR CODE')}</div>
          </div>
          <script>window.onload = () => { window.print(); setTimeout(() => window.close(), 500); }</script>
        </body>
      </html>
    `);
  };

  const handleSave = async () => {
    if (!user) {
      toast.error('Please login to save your code');
      return;
    }
    if (!resultUrl) {
      toast.error('Please generate a code first');
      return;
    }
    setIsSaving(true);
    try {
      const codeData = {
        uid: user.uid,
        type: activeTab,
        format: activeTab === 'barcode' ? barcodeFormat : undefined,
        contentType: activeTab === 'qrcode' ? qrType : undefined,
        content,
        label: label || 'Untitled Code',
        metadata: {
          ...metadata,
          aiGenerated: !!aiGeneratedData,
          subCategory: selectedSubCategory,
          profileData: selectedSubCategory === 'profile' ? aiGeneratedData : undefined,
          cvData: selectedSubCategory === 'cv' ? aiGeneratedData : undefined
        },
        createdAt: new Date().toISOString()
      };
      const docRef = await addDoc(collection(db, 'codes'), codeData);
      
      // If it's a profile or CV, update the content with the real public URL
      if (activeTab === 'ai' && (selectedSubCategory === 'profile' || selectedSubCategory === 'cv')) {
        const publicUrl = `${window.location.origin}/p/${docRef.id}`;
        setContent(publicUrl);
        // Regenerate QR code with real URL
        const url = await QRCode.toDataURL(publicUrl, { width: 800, margin: 2 });
        setResultUrl(url);
      }

      toast.success('Code saved to your dashboard!');
      await incrementUsage('code');
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'codes');
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteHistory = async (id: string) => {
    try {
      await deleteDoc(doc(db, 'codes', id));
      toast.success('Code deleted from history');
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, 'codes');
    }
  };

  return (
    <div className="max-w-7xl mx-auto space-y-8 md:space-y-12 pb-20 px-4">
      <header className="flex flex-col md:flex-row md:items-end justify-between gap-6 md:gap-8">
        <div className="space-y-3 md:space-y-4">
          <motion.div 
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            className="inline-flex items-center gap-2 px-3 md:px-4 py-1 md:py-1.5 rounded-full bg-neutral-900 text-white text-[9px] md:text-[10px] font-bold uppercase tracking-[0.2em]"
          >
            <Sparkles className="w-2.5 h-2.5 md:w-3 md:h-3 text-yellow-400" />
            Neural Asset Synthesis
          </motion.div>
          <h1 className="text-2xl md:text-4xl lg:text-5xl font-bold tracking-tighter text-neutral-900 font-display leading-tight md:leading-[1.1]">
            Orchestrate <br className="hidden md:block" />Your Presence
          </h1>
          <p className="text-neutral-500 text-[10px] sm:text-xs md:text-base max-w-md leading-relaxed">
            Synthesize professional assets, identities, and identifiers using advanced neural models.
          </p>
        </div>
        <div className="flex flex-wrap p-1 md:p-1.5 bg-neutral-100 rounded-xl md:rounded-[2rem] shadow-inner border border-neutral-200">
          {[
            { id: 'ai', icon: Sparkles, label: 'AI Generator' },
            { id: 'qrcode', icon: QrCode, label: 'QR Code' },
            { id: 'barcode', icon: Barcode, label: 'Barcode' }
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as Tab)}
              className={cn(
                "flex items-center gap-2 px-3 md:px-6 py-1.5 md:py-2.5 rounded-lg md:rounded-[1.25rem] text-[9px] md:text-[10px] font-bold uppercase tracking-widest transition-all",
                activeTab === tab.id 
                  ? "bg-white text-neutral-900 shadow-lg scale-[1.02]" 
                  : "text-neutral-500 hover:text-neutral-700"
              )}
            >
              <tab.icon className="w-3.5 h-3.5 md:w-4 md:h-4" />
              <span className="hidden sm:inline">{tab.label}</span>
              <span className="sm:hidden">{tab.id === 'qrcode' ? 'QR' : tab.id === 'barcode' ? 'Bar' : 'AI'}</span>
            </button>
          ))}
        </div>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
        {/* Input Panel */}
        <div className="lg:col-span-7 space-y-8">
          <div className="bg-white p-5 md:p-10 rounded-[2rem] md:rounded-[3.5rem] border border-neutral-200 shadow-sm space-y-8 md:space-y-10">
            <AnimatePresence mode="wait">
              {activeTab === 'qrcode' && (
                <motion.div
                  key="qr-inputs"
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 20 }}
                  className="space-y-6 md:space-y-10"
                >
                  <div className="grid grid-cols-3 sm:grid-cols-5 gap-2 md:gap-4">
                    {[
                      { id: 'url', icon: Globe, label: 'URL' },
                      { id: 'text', icon: Type, label: 'Text' },
                      { id: 'vcard', icon: User, label: 'Contact' },
                      { id: 'wifi', icon: Wifi, label: 'WiFi' },
                      { id: 'location', icon: MapPin, label: 'Location' },
                      { id: 'social', icon: Share2, label: 'Social' },
                      { id: 'document', icon: FileText, label: 'Doc' },
                      { id: 'profile', icon: User, label: 'Profile' },
                      { id: 'event', icon: Calendar, label: 'Event' }
                    ].map((type) => (
                      <button
                        key={type.id}
                        onClick={() => setQrType(type.id as QRContentType)}
                        className={cn(
                          "flex flex-col items-center gap-1.5 md:gap-3 p-2.5 md:p-5 rounded-xl md:rounded-[2rem] border-2 transition-all group",
                          qrType === type.id 
                            ? "bg-neutral-900 text-white border-neutral-900 shadow-2xl scale-[1.05]" 
                            : "bg-white text-neutral-400 border-neutral-100 hover:border-neutral-900 hover:text-neutral-900"
                        )}
                      >
                        <type.icon className={cn("w-4 h-4 md:w-6 md:h-6", qrType === type.id ? "text-white" : "text-neutral-400 group-hover:text-neutral-900")} />
                        <span className="text-[7px] md:text-[9px] font-bold uppercase tracking-[0.15em]">{type.label}</span>
                      </button>
                    ))}
                  </div>

                  <div className="space-y-4 md:space-y-6">
                    {qrType === 'wifi' ? (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 md:gap-4">
                        <div className="space-y-1.5 md:space-y-2">
                          <label className="label-micro ml-1 !text-[8px] md:!text-[10px]">Network SSID</label>
                          <input 
                            value={metadata.ssid || ''}
                            onChange={(e) => setMetadata({...metadata, ssid: e.target.value})}
                            className="w-full px-4 md:px-6 py-3 md:py-4 rounded-xl md:rounded-2xl bg-neutral-50 border border-neutral-100 outline-none focus:ring-4 focus:ring-neutral-900/5 focus:border-neutral-900 transition-all font-bold text-xs md:text-sm"
                            placeholder="Home Network"
                          />
                        </div>
                        <div className="space-y-1.5 md:space-y-2">
                          <label className="label-micro ml-1 !text-[8px] md:!text-[10px]">Security Key</label>
                          <input 
                            type="password"
                            value={metadata.password || ''}
                            onChange={(e) => setMetadata({...metadata, password: e.target.value})}
                            className="w-full px-4 md:px-6 py-3 md:py-4 rounded-xl md:rounded-2xl bg-neutral-50 border border-neutral-100 outline-none focus:ring-4 focus:ring-neutral-900/5 focus:border-neutral-900 transition-all font-bold text-xs md:text-sm"
                            placeholder="••••••••"
                          />
                        </div>
                      </div>
                    ) : qrType === 'vcard' ? (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 md:gap-4">
                        <input 
                          value={metadata.firstName || ''}
                          placeholder="First Name"
                          onChange={(e) => setMetadata({...metadata, firstName: e.target.value})}
                          className="w-full px-4 md:px-6 py-3 md:py-4 rounded-xl md:rounded-2xl bg-neutral-50 border border-neutral-100 outline-none focus:ring-4 focus:ring-neutral-900/5 focus:border-neutral-900 transition-all font-bold text-xs md:text-sm"
                        />
                        <input 
                          value={metadata.lastName || ''}
                          placeholder="Last Name"
                          onChange={(e) => setMetadata({...metadata, lastName: e.target.value})}
                          className="w-full px-4 md:px-6 py-3 md:py-4 rounded-xl md:rounded-2xl bg-neutral-50 border border-neutral-100 outline-none focus:ring-4 focus:ring-neutral-900/5 focus:border-neutral-900 transition-all font-bold text-xs md:text-sm"
                        />
                        <input 
                          value={metadata.email || ''}
                          placeholder="Email Address"
                          onChange={(e) => setMetadata({...metadata, email: e.target.value})}
                          className="w-full px-4 md:px-6 py-3 md:py-4 rounded-xl md:rounded-2xl bg-neutral-50 border border-neutral-100 outline-none focus:ring-4 focus:ring-neutral-900/5 focus:border-neutral-900 transition-all font-bold text-xs md:text-sm"
                        />
                        <input 
                          value={metadata.phone || ''}
                          placeholder="Phone Number"
                          onChange={(e) => setMetadata({...metadata, phone: e.target.value})}
                          className="w-full px-4 md:px-6 py-3 md:py-4 rounded-xl md:rounded-2xl bg-neutral-50 border border-neutral-100 outline-none focus:ring-4 focus:ring-neutral-900/5 focus:border-neutral-900 transition-all font-bold text-xs md:text-sm"
                        />
                        <input 
                          value={metadata.photo || ''}
                          placeholder="Photo URL (Optional)"
                          onChange={(e) => setMetadata({...metadata, photo: e.target.value})}
                          className="w-full px-4 md:px-6 py-3 md:py-4 rounded-xl md:rounded-2xl bg-neutral-50 border border-neutral-100 outline-none focus:ring-4 focus:ring-neutral-900/5 focus:border-neutral-900 transition-all font-bold text-xs md:text-sm"
                        />
                        <input 
                          value={metadata.whatsapp || ''}
                          placeholder="WhatsApp Number"
                          onChange={(e) => setMetadata({...metadata, whatsapp: e.target.value})}
                          className="w-full px-4 md:px-6 py-3 md:py-4 rounded-xl md:rounded-2xl bg-neutral-50 border border-neutral-100 outline-none focus:ring-4 focus:ring-neutral-900/5 focus:border-neutral-900 transition-all font-bold text-xs md:text-sm"
                        />
                        <input 
                          value={metadata.linkedin || ''}
                          placeholder="LinkedIn URL"
                          onChange={(e) => setMetadata({...metadata, linkedin: e.target.value})}
                          className="w-full px-4 md:px-6 py-3 md:py-4 rounded-xl md:rounded-2xl bg-neutral-50 border border-neutral-100 outline-none focus:ring-4 focus:ring-neutral-900/5 focus:border-neutral-900 transition-all font-bold text-xs md:text-sm"
                        />
                        <input 
                          value={metadata.twitter || ''}
                          placeholder="Twitter Handle"
                          onChange={(e) => setMetadata({...metadata, twitter: e.target.value})}
                          className="w-full px-4 md:px-6 py-3 md:py-4 rounded-xl md:rounded-2xl bg-neutral-50 border border-neutral-100 outline-none focus:ring-4 focus:ring-neutral-900/5 focus:border-neutral-900 transition-all font-bold text-xs md:text-sm"
                        />
                      </div>
                    ) : (
                      <div className="space-y-1.5 md:space-y-2">
                        <label className="label-micro ml-1 !text-[8px] md:!text-[10px]">Data Payload</label>
                        <textarea 
                          value={content}
                          onChange={(e) => setContent(e.target.value)}
                          placeholder={qrType === 'url' ? "https://example.com" : "Enter text or data"}
                          className="w-full px-4 md:px-6 py-3 md:py-4 rounded-xl md:rounded-[1.5rem] bg-neutral-50 border border-neutral-100 outline-none focus:ring-4 focus:ring-neutral-900/5 focus:border-neutral-900 transition-all min-h-[100px] md:min-h-[120px] resize-none font-bold text-xs md:text-sm"
                        />
                      </div>
                    )}

                    <div className="space-y-1.5 md:space-y-2">
                      <label className="label-micro ml-1 !text-[8px] md:!text-[10px]">Asset Label (Metadata)</label>
                      <input 
                        value={label}
                        onChange={(e) => setLabel(e.target.value)}
                        placeholder="e.g. Personal Website"
                        className="w-full px-4 md:px-6 py-3 md:py-4 rounded-xl md:rounded-2xl bg-neutral-50 border border-neutral-100 outline-none focus:ring-4 focus:ring-neutral-900/5 focus:border-neutral-900 transition-all font-bold text-xs md:text-sm"
                      />
                    </div>
                  </div>
                </motion.div>
              )}

              {activeTab === 'barcode' && (
                <motion.div
                  key="barcode-inputs"
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 20 }}
                  className="space-y-8 md:space-y-10"
                >
                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 md:gap-4">
                    {(['CODE128', 'CODE39', 'EAN13', 'UPCA', 'ITF'] as BarcodeFormat[]).map((format) => (
                      <button
                        key={format}
                        onClick={() => setBarcodeFormat(format)}
                        className={cn(
                          "py-2.5 md:py-4 rounded-xl md:rounded-[1.5rem] border-2 text-[7px] md:text-[10px] font-black uppercase tracking-widest transition-all",
                          barcodeFormat === format 
                            ? "bg-neutral-900 text-white border-neutral-900 shadow-xl scale-[1.05]" 
                            : "bg-white text-neutral-400 border-neutral-100 hover:border-neutral-900 hover:text-neutral-900"
                        )}
                      >
                        {format}
                      </button>
                    ))}
                  </div>

                  <div className="space-y-6 md:space-y-8">
                    <div className="flex flex-wrap gap-2">
                      {[
                        { label: 'Product SKU', value: 'SKU-' },
                        { label: 'Price Tag', value: 'PRICE: ₦' },
                        { label: 'Serial No', value: 'SN:' },
                        { label: 'EAN Code', value: '5901234123457' }
                      ].map((helper) => (
                        <button
                          key={helper.label}
                          onClick={() => setContent(prev => prev + helper.value)}
                          className="px-3 py-1.5 rounded-lg bg-neutral-50 border border-neutral-100 text-[8px] md:text-[10px] font-bold text-neutral-600 hover:bg-neutral-900 hover:text-white transition-all"
                        >
                          + {helper.label}
                        </button>
                      ))}
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 md:gap-4">
                      <div className="space-y-1.5 md:space-y-2">
                        <label className="label-micro ml-1 !text-[8px] md:!text-[10px]">Product Name (Top Label)</label>
                        <input 
                          value={metadata.productName || ''}
                          placeholder="e.g. Premium Coffee"
                          onChange={(e) => setMetadata({...metadata, productName: e.target.value})}
                          className="w-full px-4 md:px-6 py-3 md:py-4 rounded-xl md:rounded-2xl bg-neutral-50 border border-neutral-100 outline-none focus:ring-4 focus:ring-neutral-900/5 focus:border-neutral-900 transition-all font-bold text-xs md:text-sm"
                        />
                      </div>
                      <div className="space-y-1.5 md:space-y-2">
                        <label className="label-micro ml-1 !text-[8px] md:!text-[10px]">Company/Website (Bottom Label)</label>
                        <input 
                          value={metadata.companyName || ''}
                          placeholder="e.g. www.acme.com"
                          onChange={(e) => setMetadata({...metadata, companyName: e.target.value})}
                          className="w-full px-4 md:px-6 py-3 md:py-4 rounded-xl md:rounded-2xl bg-neutral-50 border border-neutral-100 outline-none focus:ring-4 focus:ring-neutral-900/5 focus:border-neutral-900 transition-all font-bold text-xs md:text-sm"
                        />
                      </div>
                    </div>

                    <div className="space-y-1.5 md:space-y-3">
                      <label className="label-micro ml-1 !text-[8px] md:!text-[10px]">Symbology Content</label>
                      <input 
                        value={content}
                        onChange={(e) => setContent(e.target.value)}
                        placeholder="Enter symbology data"
                        className="w-full px-5 md:px-8 py-3.5 md:py-5 rounded-xl md:rounded-[2rem] bg-neutral-50 border border-neutral-100 outline-none focus:ring-4 focus:ring-neutral-900/5 focus:border-neutral-900 transition-all font-bold text-xs md:text-sm"
                      />
                    </div>
                    <div className="space-y-1.5 md:space-y-3">
                      <label className="label-micro ml-1 !text-[8px] md:!text-[10px]">Inventory Label</label>
                      <input 
                        value={label}
                        onChange={(e) => setLabel(e.target.value)}
                        placeholder="e.g. SKU-990-X"
                        className="w-full px-5 md:px-8 py-3.5 md:py-5 rounded-xl md:rounded-[2rem] bg-neutral-50 border border-neutral-100 outline-none focus:ring-4 focus:ring-neutral-900/5 focus:border-neutral-900 transition-all font-bold text-xs md:text-sm"
                      />
                    </div>
                  </div>
                </motion.div>
              )}

              {activeTab === 'ai' && (
                <motion.div
                  key="ai-inputs"
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 20 }}
                  className="space-y-8 md:space-y-12"
                >
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 md:gap-6">
                    {AI_CATEGORIES.map((cat) => (
                      <button
                        key={cat.id}
                        onClick={() => {
                          setSelectedAiCategory(cat.id);
                          setSelectedSubCategory(cat.subCategories[0].id);
                        }}
                        className={cn(
                          "flex items-start gap-3 md:gap-6 p-4 md:p-8 rounded-[1.5rem] md:rounded-[3rem] border transition-all text-left group",
                          selectedAiCategory === cat.id 
                            ? "bg-neutral-900 text-white border-neutral-900 shadow-2xl scale-[1.02]" 
                            : "bg-neutral-50 text-neutral-900 border-neutral-100 hover:border-neutral-300"
                        )}
                      >
                        <div className={cn(
                          "w-10 h-10 md:w-14 md:h-14 rounded-xl md:rounded-2xl flex items-center justify-center flex-shrink-0 transition-colors",
                          selectedAiCategory === cat.id ? "bg-white/10" : "bg-white shadow-sm"
                        )}>
                          <cat.icon className={cn("w-5 h-5 md:w-7 md:h-7", selectedAiCategory === cat.id ? "text-white" : "text-neutral-400 group-hover:text-neutral-900")} />
                        </div>
                        <div className="space-y-0.5 md:space-y-1">
                          <h3 className="font-bold text-[8px] md:text-xs uppercase tracking-[0.15em]">{cat.label}</h3>
                          <p className={cn(
                            "text-[7px] md:text-xs leading-relaxed",
                            selectedAiCategory === cat.id ? "text-neutral-400" : "text-neutral-500"
                          )}>{cat.description}</p>
                        </div>
                      </button>
                    ))}
                  </div>

                  {/* Sub-categories - Brutalist Pills */}
                  <div className="flex flex-wrap gap-1.5 md:gap-2">
                    {AI_CATEGORIES.find(c => c.id === selectedAiCategory)?.subCategories.map((sub) => (
                      <button
                        key={sub.id}
                        onClick={() => setSelectedSubCategory(sub.id)}
                        className={cn(
                          "flex items-center gap-1.5 md:gap-2 px-3.5 md:px-5 py-1.5 md:py-2.5 rounded-full text-[8px] md:text-[10px] font-bold uppercase tracking-widest transition-all border",
                          selectedSubCategory === sub.id
                            ? "bg-neutral-900 text-white border-neutral-900 shadow-md"
                            : "bg-white text-neutral-400 border-neutral-100 hover:border-neutral-900 hover:text-neutral-900"
                        )}
                      >
                        <sub.icon className="w-3 md:w-3.5 h-3 md:h-3.5" />
                        {sub.label}
                      </button>
                    ))}
                  </div>

                  <div className="space-y-4 md:space-y-6">
                    {selectedSubCategory === 'cv' && (
                      <div className="space-y-1.5 md:space-y-2">
                        <label className="label-micro ml-1 !text-[8px] md:!text-[10px]">Geographic Protocol</label>
                        <select 
                          onChange={(e) => setMetadata({...metadata, country: e.target.value})}
                          className="w-full px-4 md:px-6 py-3 md:py-4 rounded-xl md:rounded-2xl bg-neutral-50 border border-neutral-100 outline-none focus:ring-4 focus:ring-neutral-900/5 focus:border-neutral-900 transition-all font-bold text-xs md:text-sm"
                          defaultValue="NG"
                        >
                          <option value="NG">Nigeria (Standard)</option>
                          <option value="US">United States (ATS Optimized)</option>
                          <option value="UK">United Kingdom (Standard)</option>
                          <option value="EU">European Union (Europass)</option>
                          <option value="CA">Canada (Standard)</option>
                          <option value="AU">Australia (Standard)</option>
                        </select>
                      </div>
                    )}

                    {selectedSubCategory === 'social-hub' && (
                      <div className="grid grid-cols-2 gap-3 md:gap-4">
                        {['Instagram', 'Twitter', 'LinkedIn', 'GitHub', 'TikTok', 'YouTube'].map(platform => (
                          <div key={platform} className="space-y-1">
                            <label className="label-micro ml-1 !text-[8px] md:!text-[10px]">{platform}</label>
                            <input 
                              placeholder={`@handle or URL`}
                              onChange={(e) => setMetadata({...metadata, [platform.toLowerCase()]: e.target.value})}
                              className="w-full px-4 md:px-5 py-2 md:py-3 rounded-lg md:rounded-xl bg-neutral-50 border border-neutral-100 outline-none focus:ring-4 focus:ring-neutral-900/5 focus:border-neutral-900 transition-all text-[10px] md:text-xs font-bold"
                            />
                          </div>
                        ))}
                      </div>
                    )}

                    <div className="space-y-1.5 md:space-y-2">
                      <label className="label-micro ml-1 !text-[8px] md:!text-[10px]">Synthesis Parameters</label>
                      <textarea 
                        value={aiPrompt}
                        onChange={(e) => setAiPrompt(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
                            handleAIGenerate(aiPrompt);
                          }
                        }}
                        placeholder={`e.g. ${
                          selectedSubCategory === 'cv' ? 'A professional CV for a Senior Accountant in Lagos with 5 years experience...' :
                          selectedSubCategory === 'profile' ? 'A modern personal profile for a tech entrepreneur in Abuja...' :
                          selectedSubCategory === 'avatar' ? 'A futuristic cyberpunk avatar of a robot with neon lights...' :
                          'Describe what you want to create in detail...'
                        }`}
                        className="w-full px-4 md:px-6 py-3 md:py-4 rounded-xl md:rounded-[2rem] bg-neutral-50 border border-neutral-100 outline-none focus:ring-4 focus:ring-neutral-900/5 focus:border-neutral-900 min-h-[100px] md:min-h-[140px] resize-none text-xs md:text-sm font-bold leading-relaxed"
                      />
                    </div>
                    
                    <SubscriptionGate profile={profile} loading={loading} feature="AI Synthesis" minPlan="basic">
                      <button
                        onClick={() => handleAIGenerate(aiPrompt)}
                        disabled={isGenerating || !aiPrompt}
                        className="w-full py-3.5 md:py-5 bg-neutral-900 text-white rounded-xl md:rounded-[2rem] text-[9px] md:text-[10px] font-bold uppercase tracking-[0.2em] hover:bg-neutral-800 transition-all flex items-center justify-center gap-2 md:gap-3 disabled:opacity-50 shadow-xl shadow-neutral-900/10"
                      >
                        {isGenerating ? (
                          <Loader2 className="w-4 h-4 md:w-5 md:h-5 animate-spin" />
                        ) : (
                          <Sparkles className="w-4 h-4 md:w-5 md:h-5 text-yellow-400" />
                        )}
                        Synthesize {AI_CATEGORIES.find(c => c.id === selectedAiCategory)?.subCategories.find(s => s.id === selectedSubCategory)?.label || 'Neural Content'}
                      </button>
                    </SubscriptionGate>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {activeTab !== 'ai' && (
              <SubscriptionGate profile={profile} loading={loading} feature="Asset Generation" minPlan="basic">
                <button
                  onClick={generateCode}
                  disabled={isGenerating}
                  className="w-full py-3.5 md:py-5 bg-neutral-900 text-white rounded-xl md:rounded-[2rem] text-[9px] md:text-[10px] font-bold uppercase tracking-[0.2em] hover:bg-neutral-800 transition-all flex items-center justify-center gap-2 md:gap-3 disabled:opacity-50 shadow-xl shadow-neutral-900/10"
                >
                  {isGenerating ? (
                    <RefreshCw className="w-4 h-4 md:w-5 md:h-5 animate-spin" />
                  ) : (
                    <RefreshCw className="w-4 h-4 md:w-5 md:h-5" />
                  )}
                  Generate {activeTab === 'qrcode' ? 'QR Code' : 'Barcode'} Asset
                </button>
              </SubscriptionGate>
            )}
          </div>

          {/* History Section */}
          <section className="space-y-4 md:space-y-6">
            <div className="flex items-center justify-between px-2 md:px-4">
              <div className="space-y-0.5 md:space-y-1">
                <h2 className="text-lg md:text-2xl font-bold text-neutral-900 tracking-tight">
                  Recent Assets
                </h2>
                <p className="text-[8px] md:text-[10px] text-neutral-400 font-bold uppercase tracking-widest">Your latest generated identity identifiers</p>
              </div>
              <Link to="/dashboard" className="px-3 md:px-5 py-1.5 md:py-2 rounded-full border border-neutral-200 text-[8px] md:text-[10px] font-bold text-neutral-900 uppercase tracking-widest hover:bg-neutral-900 hover:text-white transition-all">
                Registry
              </Link>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 md:gap-4">
              {loadingHistory ? (
                [1, 2].map(i => (
                  <div key={i} className="h-20 md:h-24 bg-neutral-50 rounded-xl md:rounded-2xl animate-pulse border border-neutral-100" />
                ))
              ) : history.length === 0 ? (
                <div className="col-span-1 md:col-span-2 py-10 md:py-16 text-center bg-neutral-50 rounded-2xl md:rounded-[2rem] border-2 border-dashed border-neutral-200">
                  <div className="w-10 h-10 md:w-12 md:h-12 bg-white rounded-lg md:rounded-xl flex items-center justify-center mx-auto mb-2 md:mb-3 shadow-sm">
                    <History className="w-5 h-5 md:w-6 md:h-6 text-neutral-300" />
                  </div>
                  <p className="text-[8px] md:text-[10px] text-neutral-400 font-bold uppercase tracking-widest">No recent creations yet</p>
                </div>
              ) : (
                history.map((code) => (
                  <motion.div 
                    key={code.id} 
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="bg-white p-3 md:p-4 rounded-xl md:rounded-2xl border border-neutral-100 shadow-sm flex items-center gap-3 md:gap-4 group hover:border-neutral-900 transition-all"
                  >
                    <div className="w-12 h-12 md:w-16 md:h-16 bg-neutral-50 rounded-lg md:rounded-xl flex items-center justify-center flex-shrink-0 border border-neutral-100 group-hover:bg-neutral-900 transition-colors overflow-hidden p-1.5 md:p-2">
                      <img 
                        src={code.dataUrl} 
                        alt={code.label} 
                        className="w-full h-full object-contain mix-blend-multiply group-hover:invert transition-all"
                        referrerPolicy="no-referrer"
                      />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-[10px] md:text-xs font-bold text-neutral-900 truncate uppercase tracking-tight">{code.label || 'Untitled Asset'}</p>
                      <p className="text-[7px] md:text-[8px] text-neutral-400 font-bold uppercase tracking-[0.15em] mt-0.5">{code.type} • {new Date(code.createdAt).toLocaleDateString()}</p>
                    </div>
                    <div className="flex items-center gap-0.5 md:gap-1">
                      <button 
                        onClick={() => {
                          setContent(code.content);
                          setLabel(code.label);
                          setActiveTab(code.type as Tab);
                          if (code.type === 'qrcode') setQrType(code.contentType as QRContentType);
                          if (code.type === 'barcode') setBarcodeFormat(code.format as BarcodeFormat);
                        }}
                        className="p-1.5 md:p-2 text-neutral-400 hover:text-neutral-900 hover:bg-neutral-50 rounded-lg md:rounded-xl transition-all"
                        title="Inspect Asset"
                      >
                        <Eye className="w-3 md:w-3.5 h-3 md:h-3.5" />
                      </button>
                      <button 
                        onClick={() => code.id && handleDeleteHistory(code.id)}
                        className="p-1.5 md:p-2 text-neutral-400 hover:text-red-600 hover:bg-red-50 rounded-lg md:rounded-xl transition-all"
                        title="Delete Asset"
                      >
                        <Trash2 className="w-3 md:w-3.5 h-3 md:h-3.5" />
                      </button>
                    </div>
                  </motion.div>
                ))
              )}
            </div>
          </section>
        </div>

        {/* Live Preview Panel - Immersive Dark Mode */}
        <div className="lg:col-span-5">
          <div className="sticky top-12 space-y-6">
            <div className="flex items-center justify-between px-6">
              <h2 className="label-micro !text-neutral-500 !text-[8px] md:!text-[10px]">Live Synthesis Preview</h2>
              <div className="flex items-center gap-2">
                <div className="w-1.5 h-1.5 md:w-2 md:h-2 bg-green-500 rounded-full animate-pulse" />
                <span className="text-[8px] md:text-[10px] font-bold uppercase tracking-widest text-neutral-400">Neural Stream Active</span>
              </div>
            </div>

            <div className="bg-neutral-950 rounded-[2rem] md:rounded-[4rem] p-1 overflow-hidden shadow-3xl shadow-neutral-900/40 aspect-[3/4] lg:aspect-auto lg:h-[750px] relative group">
              <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_0%,rgba(255,255,255,0.05),transparent_50%)] pointer-events-none" />
              
              <div className="h-full overflow-y-auto custom-scrollbar p-5 md:p-12 space-y-10 md:space-y-12">
                {resultUrl || aiGeneratedData ? (
                  <motion.div
                    key={previewMode + (aiGeneratedData ? 'content' : 'code')}
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    className="w-full h-full flex flex-col"
                  >
                    {/* AI Content Specific Previews */}
                    {aiGeneratedData ? (
                      <div className="space-y-8 md:space-y-14 text-white">
                        <div className="flex flex-col md:flex-row gap-6 md:gap-8 items-center md:items-start">
                          <div className="w-24 h-24 md:w-40 md:h-40 rounded-[2rem] md:rounded-[3.5rem] bg-neutral-900 border border-white/10 overflow-hidden shadow-2xl relative shrink-0">
                            {aiGeneratedData.metadata?.photoURL ? (
                              <img 
                                src={aiGeneratedData.metadata.photoURL} 
                                alt="Preview" 
                                className="w-full h-full object-cover grayscale hover:grayscale-0 transition-all duration-700"
                                referrerPolicy="no-referrer"
                              />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center text-neutral-800">
                                <User className="w-10 h-10 md:w-16 md:h-16" />
                              </div>
                            )}
                          </div>
                          <div className="text-center md:text-left space-y-2 md:space-y-4">
                            <h3 className="text-lg md:text-4xl font-bold font-display tracking-tighter leading-none">
                              {aiGeneratedData.title || 'Identity Name'}
                            </h3>
                            <p className="text-xs md:text-lg text-neutral-400 font-bold tracking-tight">
                              {aiGeneratedData.metadata?.title || 'Professional Title'}
                            </p>
                            <div className="flex flex-wrap justify-center md:justify-start gap-3 md:gap-6 pt-1 md:pt-2">
                              {aiGeneratedData.metadata?.email && (
                                <div className="flex items-center gap-1.5 md:gap-2 text-[8px] md:text-[9px] font-bold uppercase tracking-widest text-neutral-500">
                                  <Mail className="w-3 h-3 md:w-3.5 md:h-3.5" />
                                  {aiGeneratedData.metadata.email}
                                </div>
                              )}
                              {aiGeneratedData.metadata?.location && (
                                <div className="flex items-center gap-1.5 md:gap-2 text-[8px] md:text-[9px] font-bold uppercase tracking-widest text-neutral-500">
                                  <MapPin className="w-3 h-3 md:w-3.5 md:h-3.5" />
                                  {aiGeneratedData.metadata.location}
                                </div>
                              )}
                            </div>
                          </div>
                        </div>

                        <div className="space-y-8 md:space-y-12">
                          <div className="space-y-3 md:space-y-4">
                            <h4 className="label-micro !text-neutral-700 !text-[8px] md:!text-[10px]">The Narrative</h4>
                            <p className="text-xs md:text-lg text-neutral-400 leading-relaxed font-bold italic max-w-md">
                              "{aiGeneratedData.content || 'Your professional narrative will manifest here...'}"
                            </p>
                          </div>

                          {/* Experience Preview */}
                          {(aiGeneratedData.metadata?.experience || [])?.length > 0 && (
                            <div className="space-y-6 md:space-y-8">
                              <h4 className="label-micro !text-neutral-700 !text-[8px] md:!text-[10px]">Trajectory</h4>
                              <div className="space-y-6 md:space-y-8">
                                {aiGeneratedData.metadata.experience.map((exp: any, i: number) => (
                                  <div key={i} className="border-l-2 border-white/5 pl-6 md:pl-8 space-y-1.5 md:space-y-2 group/exp">
                                    <h5 className="text-lg md:text-xl font-bold font-display text-white group-hover/exp:text-yellow-400 transition-colors">{exp.role || exp.title}</h5>
                                    <p className="text-xs md:text-sm font-bold text-neutral-500 uppercase tracking-widest">{exp.company}</p>
                                    <p className="text-[9px] md:text-[10px] text-neutral-600 font-bold uppercase tracking-[0.2em]">{exp.period || exp.dates}</p>
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}
                        </div>

                        <div className="pt-10 md:pt-16 border-t border-white/5 flex flex-col md:flex-row justify-between items-center gap-6 md:gap-8">
                          <div className="space-y-1.5 md:space-y-2 text-center md:text-left">
                            <p className="label-micro !text-neutral-700 !text-[8px] md:!text-[10px]">Digital Gateway</p>
                            <p className="text-[9px] md:text-[10px] text-neutral-500 font-bold uppercase tracking-widest">Scan to access full digital identity</p>
                          </div>
                          <div className="w-24 h-24 md:w-32 md:h-32 bg-white p-2 md:p-3 rounded-[1.5rem] md:rounded-[2rem] rotate-6 group-hover:rotate-0 transition-all duration-700 shadow-2xl">
                            {resultUrl && <img src={resultUrl} alt="QR Preview" className="w-full h-full mix-blend-multiply" />}
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div className="h-full flex flex-col items-center justify-center text-center space-y-10 md:space-y-14">
                        <div className="relative">
                          <div className="absolute inset-0 bg-white/5 blur-[100px] rounded-full" />
                          <div className="relative bg-white p-8 md:p-12 rounded-[2.5rem] md:rounded-[3.5rem] shadow-3xl rotate-3 group-hover:rotate-0 transition-all duration-1000">
                            {resultUrl ? (
                              <img src={resultUrl} alt="QR Code" className="w-48 h-48 md:w-80 md:h-80 mix-blend-multiply" />
                            ) : (
                              <div className="w-48 h-48 md:w-80 md:h-80 flex items-center justify-center text-neutral-100">
                                <QrCode className="w-24 h-24 md:w-40 md:h-40" />
                              </div>
                            )}
                          </div>
                        </div>
                        <div className="space-y-3 md:space-y-4 max-w-sm">
                          <h3 className="text-xl md:text-5xl font-bold text-white font-display tracking-tighter leading-none">
                            {label || 'Untitled Asset'}
                          </h3>
                          <p className="text-neutral-500 text-[9px] md:text-base leading-relaxed font-bold uppercase tracking-widest opacity-60">
                            {content ? (
                              content.length > 100 ? content.substring(0, 100) + '...' : content
                            ) : (
                              'Configure parameters to visualize asset.'
                            )}
                          </p>
                        </div>
                      </div>
                    )}
                  </motion.div>
                ) : (
                  <div className="h-full flex flex-col items-center justify-center text-center text-neutral-700 space-y-6 md:space-y-8">
                    <div className="w-20 h-20 md:w-24 md:h-24 rounded-[1.5rem] md:rounded-[2rem] bg-neutral-900 border border-white/5 flex items-center justify-center text-white animate-pulse shadow-2xl">
                      <Sparkles className="w-10 h-10 md:w-12 md:h-12 text-yellow-400" />
                    </div>
                    <div className="space-y-1.5 md:space-y-2">
                      <p className="text-[10px] md:text-xs font-bold uppercase tracking-[0.4em] text-white">Neural Stream Standby</p>
                      <p className="text-[8px] md:text-[10px] font-bold uppercase tracking-[0.2em] opacity-40">Awaiting Synthesis Input</p>
                    </div>
                  </div>
                )}
              </div>
            </div>

            <AnimatePresence>
              {resultUrl && (
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="space-y-4 md:space-y-6"
                >
                  <div className="grid grid-cols-2 gap-3 md:gap-4">
                    <SubscriptionGate profile={profile} loading={loading} feature="Cloud Sync" minPlan="basic" service="code">
                      <button
                        onClick={handleSave}
                        disabled={isSaving}
                        className="w-full flex items-center justify-center gap-2 md:gap-3 py-3.5 md:py-5 bg-white border border-neutral-200 text-neutral-900 rounded-xl md:rounded-[1.5rem] text-[8px] md:text-[10px] font-bold uppercase tracking-widest hover:bg-neutral-50 transition-all disabled:opacity-50 shadow-xl shadow-neutral-900/5"
                      >
                        {isSaving ? <Loader2 className="w-4 h-4 md:w-5 md:h-5 animate-spin" /> : <Save className="w-4 h-4 md:w-5 md:h-5" />}
                        Synchronize to Cloud
                      </button>
                    </SubscriptionGate>
                    <SubscriptionGate profile={profile} loading={loading} feature="Physical Print" minPlan="basic" service="code">
                      <button
                        onClick={handlePrint}
                        className="flex items-center justify-center gap-2 md:gap-3 py-3.5 md:py-5 bg-white border border-neutral-200 text-neutral-900 rounded-xl md:rounded-[1.5rem] text-[8px] md:text-[10px] font-bold uppercase tracking-widest hover:bg-neutral-50 transition-all shadow-xl shadow-neutral-900/5"
                      >
                        <Printer className="w-4 h-4 md:w-5 md:h-5" />
                        Physical Print
                      </button>
                    </SubscriptionGate>
                  </div>

                  <SubscriptionGate profile={profile} loading={loading} feature="High-Res Downloads" minPlan="basic" service="code">
                    <div className="grid grid-cols-3 gap-3 md:gap-4">
                      {[
                        { id: 'png', label: 'PNG', icon: Download },
                        { id: 'svg', label: 'SVG', icon: FileJson },
                        { id: 'pdf', label: 'PDF', icon: FileText }
                      ].map((format) => (
                        <button
                          key={format.id}
                          onClick={() => downloadImage(format.id as any)}
                          className="flex flex-col items-center gap-2 md:gap-3 py-3.5 md:py-5 bg-neutral-900 text-white rounded-xl md:rounded-[1.5rem] font-bold hover:scale-[1.05] transition-all shadow-2xl shadow-neutral-900/20 group"
                        >
                          <format.icon className="w-4 h-4 md:w-5 md:h-5 group-hover:text-yellow-400 transition-colors" />
                          <span className="text-[8px] md:text-[9px] uppercase tracking-[0.2em]">{format.label}</span>
                        </button>
                      ))}
                    </div>
                  </SubscriptionGate>
                </motion.div>
              )}
            </AnimatePresence>

            <div className="pt-6 md:pt-8 border-t border-neutral-100 flex items-center justify-between">
              <div className="flex items-center gap-3 md:gap-4">
                <div className="w-10 h-10 md:w-12 md:h-12 bg-green-50 rounded-xl md:rounded-2xl flex items-center justify-center shadow-sm">
                  <Shield className="w-5 h-5 md:w-6 md:h-6 text-green-500" />
                </div>
                <div className="space-y-0.5">
                  <p className="text-[8px] md:text-[10px] font-bold text-neutral-900 uppercase tracking-widest">Secure Protocol</p>
                  <p className="text-[7px] md:text-[9px] text-neutral-400 font-bold uppercase tracking-widest">End-to-end Encrypted</p>
                </div>
              </div>
              <div className="flex items-center gap-1.5 md:gap-2">
                <span className="w-1.5 h-1.5 md:w-2 md:h-2 bg-green-500 rounded-full animate-pulse" />
                <span className="text-[8px] md:text-[10px] font-bold text-neutral-400 uppercase tracking-widest">Neural Link Active</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
