import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Plus, 
  Trash2, 
  Sparkles, 
  Download, 
  FileText, 
  ChevronRight,
  ChevronLeft,
  CheckCircle2,
  Save,
  Upload,
  Link as LinkIcon,
  QrCode,
  Loader2,
  UserCircle,
  Mail,
  Phone,
  MapPin,
  Globe,
  Linkedin,
  ExternalLink,
  Eye,
  Layout as LayoutIcon,
  Briefcase,
  GraduationCap,
  Wand2,
  Settings2,
  Info,
  AlertCircle,
  Trophy,
  Target,
  Zap,
  ShieldCheck,
  Maximize2,
  Minimize2,
  Palette,
  Users
} from 'lucide-react';
import { cn } from '../lib/utils';
import { gemini } from '../lib/gemini';
import { CVData } from '../types';
import { toast } from 'sonner';
import { jsPDF } from 'jspdf';
import QRCode from 'qrcode';
import bwipjs from 'bwip-js';
import { SubscriptionGate } from '../components/SubscriptionGate';
import { useAuth } from '../hooks/useAuth';
import { useUsage } from '../hooks/useUsage';
import { db, auth } from '../lib/firebase';
import { collection, addDoc, query, where, getDocs } from 'firebase/firestore';
import { handleFirestoreError, OperationType } from '../lib/firestoreErrors';

const initialData: CVData = {
  personalInfo: { fullName: '', email: '', phone: '', address: '', summary: '', linkedin: '', portfolio: '', profilePhoto: '', digitalProfileLink: '' },
  education: [{ school: '', degree: '', year: '', location: '' }],
  experience: [{ company: '', position: '', duration: '', description: '', location: '' }],
  skills: [''],
  languages: [''],
  certifications: [''],
  references: [{ name: '', position: '', company: '', email: '', phone: '' }],
};

const countries = [
  'Nigeria', 'USA', 'UK', 'Canada', 'Europe', 'Australia', 'India', 'UAE', 'South Africa', 'Germany', 'France', 'Global Tech'
];

export function CVGenerator() {
  const { profile, loading } = useAuth();
  const { incrementUsage } = useUsage();
  const [data, setData] = useState<CVData>(initialData);
  const [country, setCountry] = useState('Nigeria');
  const [title, setTitle] = useState('My Professional CV');
  const [isOptimizing, setIsOptimizing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [view, setView] = useState<'editor' | 'preview'>('editor'); // For mobile toggle
  const [isPreviewZoomed, setIsPreviewZoomed] = useState(false);
  const [selectedTemplate, setSelectedTemplate] = useState('modern');

  useEffect(() => {
    const fetchDigitalProfile = async () => {
      if (!auth.currentUser) return;
      
      // Pre-fill from profile if available
      if (profile) {
        setData(prev => ({
          ...prev,
          personalInfo: {
            ...prev.personalInfo,
            fullName: prev.personalInfo.fullName || profile.displayName || '',
            email: prev.personalInfo.email || profile.email || '',
            profilePhoto: prev.personalInfo.profilePhoto || profile.photoURL || ''
          }
        }));
      }

      try {
        const q = query(collection(db, 'profiles'), where('uid', '==', auth.currentUser.uid));
        const querySnapshot = await getDocs(q);
        if (!querySnapshot.empty) {
          const profileData = querySnapshot.docs[0].data();
          const link = `${window.location.origin}/p/${profileData.username}`;
          setData(prev => ({
            ...prev,
            personalInfo: { ...prev.personalInfo, digitalProfileLink: link }
          }));
        }
      } catch (error) {
        console.error("Error fetching digital profile:", error);
      }
    };
    fetchDigitalProfile();
  }, [profile]);

  const handlePersonalInfo = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setData(prev => ({
      ...prev,
      personalInfo: { ...prev.personalInfo, [name]: value }
    }));
  };

  const handleArrayChange = (index: number, field: keyof CVData, subField: string, value: string) => {
    setData(prev => {
      const arr = [...(prev[field] as any[])];
      arr[index] = { ...arr[index], [subField]: value };
      return { ...prev, [field]: arr };
    });
  };

  const addArrayItem = (field: keyof CVData, item: any) => {
    setData(prev => ({ ...prev, [field]: [...(prev[field] as any[]), item] }));
  };

  const removeArrayItem = (field: keyof CVData, index: number) => {
    setData(prev => ({ ...prev, [field]: (prev[field] as any[]).filter((_, i) => i !== index) }));
  };

  const handleOptimize = async () => {
    setIsOptimizing(true);
    try {
      const optimized = await gemini.optimizeCV(data, country);
      setData(optimized);
      toast.success('AI has optimized your CV content!');
      await incrementUsage('cv');
    } catch (error) {
      toast.error('Failed to optimize CV. Please try again.');
    } finally {
      setIsOptimizing(false);
    }
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !auth.currentUser) return;

    if (file.size > 2 * 1024 * 1024) {
      toast.error("Image must be less than 2MB");
      return;
    }

    setIsUploading(true);
    try {
      const formData = new FormData();
      formData.append('photo', file);

      const response = await fetch('/api/upload-photo', {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        throw new Error('Upload failed');
      }

      const result = await response.json();
      const downloadUrl = result.fileUrl;
      
      setData(prev => ({
        ...prev,
        personalInfo: { ...prev.personalInfo, profilePhoto: downloadUrl }
      }));
      toast.success("Profile photo uploaded!");
    } catch (error) {
      console.error("Error uploading photo:", error);
      toast.error("Failed to upload photo");
    } finally {
      setIsUploading(false);
    }
  };

  const generatePDF = async () => {
    const doc = new jsPDF();
    const isMinimal = selectedTemplate === 'minimal';
    const isCreative = selectedTemplate === 'creative';
    
    // Colors
    const primaryColor = [10, 10, 10];
    const secondaryColor = [80, 80, 80];
    const accentColor = isCreative ? [30, 30, 30] : [10, 10, 10];
    const lightGray = [245, 245, 245];
    
    // Background
    doc.setFillColor(255, 255, 255);
    doc.rect(0, 0, 210, 297, 'F');
    
    // Sidebar for Modern/Creative
    if (!isMinimal) {
      doc.setFillColor(245, 245, 245);
      doc.rect(0, 0, 75, 297, 'F');
      
      // Accent Bar
      doc.setFillColor(primaryColor[0], primaryColor[1], primaryColor[2]);
      doc.rect(0, 0, 75, 60, 'F');
    } else {
      // Minimal Top Bar
      doc.setFillColor(primaryColor[0], primaryColor[1], primaryColor[2]);
      doc.rect(0, 0, 210, 15, 'F');
    }

    let xOffset = isMinimal ? 20 : 85;
    let y = isMinimal ? 35 : 40;

    // Profile Photo
    if (data.personalInfo.profilePhoto) {
      try {
        const img = new Image();
        img.crossOrigin = "Anonymous";
        img.src = data.personalInfo.profilePhoto;
        await new Promise((resolve, reject) => {
          img.onload = resolve;
          img.onerror = reject;
        });
        
        const canvas = document.createElement('canvas');
        canvas.width = img.width;
        canvas.height = img.height;
        const ctx = canvas.getContext('2d');
        ctx?.drawImage(img, 0, 0);
        const base64 = canvas.toDataURL('image/jpeg');
        
        if (isMinimal) {
          doc.addImage(base64, 'JPEG', 160, 25, 30, 30);
        } else {
          // Sidebar photo - Circular mask simulation
          doc.setFillColor(255, 255, 255);
          doc.rect(15, 15, 45, 45, 'F');
          doc.addImage(base64, 'JPEG', 17.5, 17.5, 40, 40);
        }
      } catch (error) {
        console.error("Error adding image to PDF:", error);
      }
    }

    // Name & Title
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(isMinimal ? 32 : 36);
    doc.setTextColor(primaryColor[0], primaryColor[1], primaryColor[2]);
    doc.text(data.personalInfo.fullName.toUpperCase() || 'YOUR NAME', xOffset, y);
    
    y += 12;
    doc.setFontSize(11);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(secondaryColor[0], secondaryColor[1], secondaryColor[2]);
    doc.text('PROFESSIONAL PROFILE • NEURAL SYNTHESIS v4.0', xOffset, y);
    
    y += 18;
    
    // Contact Info in Sidebar or Top
    if (!isMinimal) {
      let sy = 85;
      const renderSidebarSection = (title: string, content: string[]) => {
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(10);
        doc.setTextColor(primaryColor[0], primaryColor[1], primaryColor[2]);
        doc.text(title.toUpperCase(), 15, sy);
        sy += 4;
        doc.setDrawColor(220, 220, 220);
        doc.setLineWidth(0.2);
        doc.line(15, sy, 60, sy);
        sy += 8;
        
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(9);
        doc.setTextColor(secondaryColor[0], secondaryColor[1], secondaryColor[2]);
        content.forEach(line => {
          if (line) {
            const lines = doc.splitTextToSize(line, 50);
            doc.text(lines, 15, sy);
            sy += (lines.length * 5) + 2;
          }
        });
        sy += 10;
      };

      renderSidebarSection('Contact', [
        data.personalInfo.email,
        data.personalInfo.phone,
        data.personalInfo.address
      ]);

      if (data.personalInfo.linkedin || data.personalInfo.portfolio) {
        renderSidebarSection('Digital', [
          data.personalInfo.linkedin ? `LinkedIn: ${data.personalInfo.linkedin}` : '',
          data.personalInfo.portfolio ? `Portfolio: ${data.personalInfo.portfolio}` : ''
        ]);
      }

      if (data.skills.length > 0 && data.skills[0]) {
        renderSidebarSection('Expertise', data.skills);
      }
      
      if (data.languages.length > 0 && data.languages[0]) {
        renderSidebarSection('Languages', data.languages);
      }
    } else {
      // Minimal contact line
      doc.setFontSize(9);
      doc.setTextColor(secondaryColor[0], secondaryColor[1], secondaryColor[2]);
      const contact = [data.personalInfo.email, data.personalInfo.phone, data.personalInfo.address].filter(Boolean).join('  •  ');
      doc.text(contact, xOffset, y - 8);
    }

    // Main Content Sections
    const renderSectionHeader = (title: string) => {
      y += 12;
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(12);
      doc.setTextColor(primaryColor[0], primaryColor[1], primaryColor[2]);
      doc.text(title.toUpperCase(), xOffset, y);
      doc.setDrawColor(primaryColor[0], primaryColor[1], primaryColor[2]);
      doc.setLineWidth(0.5);
      doc.line(xOffset, y + 2.5, 195, y + 2.5);
      y += 15;
    };

    // Summary
    if (data.personalInfo.summary) {
      renderSectionHeader('Profile');
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(10);
      doc.setTextColor(secondaryColor[0], secondaryColor[1], secondaryColor[2]);
      const summaryLines = doc.splitTextToSize(data.personalInfo.summary, isMinimal ? 175 : 110);
      doc.text(summaryLines, xOffset, y);
      y += (summaryLines.length * 5.5) + 12;
    }

    // Experience
    if (data.experience.length > 0 && data.experience[0].company) {
      renderSectionHeader('Experience');
      data.experience.forEach(exp => {
        if (y > 250) { 
          doc.addPage(); 
          y = 25; 
          if (!isMinimal) { 
            doc.setFillColor(245, 245, 245); 
            doc.rect(0, 0, 75, 297, 'F'); 
          } 
        }
        
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(11);
        doc.setTextColor(primaryColor[0], primaryColor[1], primaryColor[2]);
        doc.text(exp.position || 'Position', xOffset, y);
        
        doc.setFontSize(9);
        doc.setFont('helvetica', 'normal');
        doc.setTextColor(secondaryColor[0], secondaryColor[1], secondaryColor[2]);
        doc.text(exp.duration || '', 195, y, { align: 'right' });
        
        y += 6;
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(10);
        doc.setTextColor(primaryColor[0], primaryColor[1], primaryColor[2]);
        doc.text(`${exp.company || ''}${exp.location ? '  •  ' + exp.location : ''}`, xOffset, y);
        
        y += 7;
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(10);
        doc.setTextColor(secondaryColor[0], secondaryColor[1], secondaryColor[2]);
        const lines = doc.splitTextToSize(exp.description || '', isMinimal ? 175 : 110);
        doc.text(lines, xOffset, y);
        y += (lines.length * 5.5) + 10;
      });
    }

    // Education
    if (data.education.length > 0 && data.education[0].school) {
      renderSectionHeader('Education');
      data.education.forEach(edu => {
        if (y > 260) { doc.addPage(); y = 20; if (!isMinimal) { doc.setFillColor(250, 250, 250); doc.rect(0, 0, 70, 297, 'F'); } }
        
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(10);
        doc.text(edu.degree || '', xOffset, y);
        doc.setFontSize(8);
        doc.text(edu.year || '', 195, y, { align: 'right' });
        
        y += 5;
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(9);
        doc.text(edu.school || '', xOffset, y);
        y += 10;
      });
    }

    // References
    if (data.references && data.references.length > 0 && data.references[0].name) {
      renderSectionHeader('References');
      data.references.forEach(ref => {
        if (y > 260) { doc.addPage(); y = 20; if (!isMinimal) { doc.setFillColor(250, 250, 250); doc.rect(0, 0, 70, 297, 'F'); } }
        
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(10);
        doc.text(ref.name || '', xOffset, y);
        
        y += 5;
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(9);
        doc.text(`${ref.position || ''} at ${ref.company || ''}`, xOffset, y);
        
        y += 5;
        doc.setFontSize(8);
        doc.setTextColor(secondaryColor[0], secondaryColor[1], secondaryColor[2]);
        doc.text(`${ref.email || ''}  •  ${ref.phone || ''}`, xOffset, y);
        y += 10;
      });
    }

    // Barcode & QR Code for Digital Profile
    if (data.personalInfo.digitalProfileLink) {
      y = 250;
      if (y > 260) { doc.addPage(); y = 20; if (!isMinimal) { doc.setFillColor(250, 250, 250); doc.rect(0, 0, 70, 297, 'F'); } }
      
      try {
        // QR Code
        const qrDataUrl = await QRCode.toDataURL(data.personalInfo.digitalProfileLink);
        if (isMinimal) {
          doc.addImage(qrDataUrl, 'PNG', 160, y, 30, 30);
          doc.setFontSize(7);
          doc.setTextColor(secondaryColor[0], secondaryColor[1], secondaryColor[2]);
          doc.text('DIGITAL PROFILE', 175, y + 32, { align: 'center' });
        } else {
          doc.addImage(qrDataUrl, 'PNG', 20, 240, 30, 30);
          doc.setFontSize(7);
          doc.setTextColor(secondaryColor[0], secondaryColor[1], secondaryColor[2]);
          doc.text('DIGITAL PROFILE', 35, 275, { align: 'center' });
          
          // Barcode (Username or ID)
          const canvas = document.createElement('canvas');
          const profileId = data.personalInfo.digitalProfileLink.split('/').pop() || 'PROFILE';
          try {
            bwipjs.toCanvas(canvas, {
              bcid: 'code128',
              text: profileId.toUpperCase(),
              scale: 3,
              height: 10,
              includetext: true,
              textxalign: 'center',
            });
            doc.addImage(canvas.toDataURL(), 'PNG', 15, 210, 40, 15);
          } catch (err) {
            console.warn("Barcode generation failed, skipping", err);
          }
        }
      } catch (e) {
        console.error("Code generation failed", e);
      }
    }

    doc.save(`${data.personalInfo.fullName.replace(/\s+/g, '_') || 'CV'}_Professional.pdf`);
    toast.success('CV downloaded successfully!');
    await incrementUsage('cv');
  };

  const [qrCodeDataUrl, setQrCodeDataUrl] = useState<string>('');

  useEffect(() => {
    if (data.personalInfo.digitalProfileLink) {
      QRCode.toDataURL(data.personalInfo.digitalProfileLink)
        .then(url => setQrCodeDataUrl(url))
        .catch(err => console.error(err));
    }
  }, [data.personalInfo.digitalProfileLink]);

  const CVPreview = () => {
    const isMinimal = selectedTemplate === 'minimal';
    const isCreative = selectedTemplate === 'creative';
    
    return (
      <div className={cn(
        "bg-white shadow-[0_40px_100px_rgba(0,0,0,0.12)] rounded-sm min-h-[1056px] w-full max-w-[816px] mx-auto text-neutral-900 relative overflow-hidden transition-all duration-500 flex flex-col md:flex-row",
        isMinimal ? "font-sans" : "font-serif"
      )}>
        {/* Subtle paper texture overlay */}
        <div className="absolute inset-0 opacity-[0.03] pointer-events-none bg-[url('https://www.transparenttextures.com/patterns/paper-fibers.png')]"></div>
        
        {/* Sidebar for Modern/Creative */}
        {!isMinimal && (
          <div className="w-full md:w-1/3 bg-neutral-50 border-b md:border-b-0 md:border-r border-neutral-100 p-8 md:p-12 space-y-8 md:space-y-12 relative z-10">
            {data.personalInfo.profilePhoto && (
              <div className={cn(
                "w-32 h-32 md:w-full md:aspect-square mx-auto md:mx-0 overflow-hidden border-4 border-white shadow-2xl transition-all duration-700",
                isCreative ? "rounded-[2rem] md:rounded-[3rem] -rotate-3 md:-rotate-6" : "rounded-xl md:rounded-2xl rotate-2 md:rotate-3"
              )}>
                <img src={data.personalInfo.profilePhoto} alt="Profile" className="w-full h-full object-cover" />
              </div>
            )}

            <div className="space-y-6 md:space-y-8">
              <div className="space-y-3 md:space-y-4">
                <h3 className="text-[9px] md:text-[10px] font-bold uppercase tracking-[0.3em] text-neutral-400">Contact</h3>
                <div className="space-y-2 md:space-y-3 text-[10px] md:text-[11px] font-medium text-neutral-600 leading-relaxed">
                  {data.personalInfo.email && <p className="flex items-center gap-2.5 break-all"><Mail className="w-3 h-3 md:w-3.5 md:h-3.5 text-neutral-900 shrink-0" /> {data.personalInfo.email}</p>}
                  {data.personalInfo.phone && <p className="flex items-center gap-2.5"><Phone className="w-3 h-3 md:w-3.5 md:h-3.5 text-neutral-900 shrink-0" /> {data.personalInfo.phone}</p>}
                  {data.personalInfo.address && <p className="flex items-center gap-2.5"><MapPin className="w-3 h-3 md:w-3.5 md:h-3.5 text-neutral-900 shrink-0" /> {data.personalInfo.address}</p>}
                </div>
              </div>

              {(data.personalInfo.linkedin || data.personalInfo.portfolio) && (
                <div className="space-y-3 md:space-y-4">
                  <h3 className="text-[9px] md:text-[10px] font-bold uppercase tracking-[0.3em] text-neutral-400">Social</h3>
                  <div className="space-y-2 md:space-y-3 text-[10px] md:text-[11px] font-medium text-neutral-600">
                    {data.personalInfo.linkedin && <p className="flex items-center gap-2.5"><Linkedin className="w-3 h-3 md:w-3.5 md:h-3.5 text-neutral-900 shrink-0" /> LinkedIn</p>}
                    {data.personalInfo.portfolio && <p className="flex items-center gap-2.5"><Globe className="w-3 h-3 md:w-3.5 md:h-3.5 text-neutral-900 shrink-0" /> Portfolio</p>}
                  </div>
                </div>
              )}

              {data.skills.length > 0 && data.skills[0] && (
                <div className="space-y-3 md:space-y-4">
                  <h3 className="text-[9px] md:text-[10px] font-bold uppercase tracking-[0.3em] text-neutral-400">Expertise</h3>
                  <div className="flex flex-wrap gap-1.5 md:gap-2">
                    {data.skills.map((skill, i) => (
                      <span key={i} className="text-[8px] md:text-[9px] font-bold uppercase tracking-widest bg-white px-2 py-1 md:px-2.5 md:py-1 rounded-lg border border-neutral-100 shadow-sm">
                        {skill}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {data.personalInfo.digitalProfileLink && (
              <div className="pt-6 md:pt-8 border-t border-neutral-100 text-center md:text-left">
                <div className="bg-white p-2 md:p-3 rounded-xl border border-neutral-100 inline-block shadow-sm">
                  {qrCodeDataUrl ? (
                    <img src={qrCodeDataUrl} alt="Digital Profile QR" className="w-10 h-10 md:w-12 md:h-12" />
                  ) : (
                    <QrCode className="w-10 h-10 md:w-12 md:h-12 text-neutral-900" />
                  )}
                </div>
                <p className="text-[7px] md:text-[8px] uppercase font-bold mt-2 md:mt-3 tracking-[0.3em] text-neutral-400">Digital ID</p>
              </div>
            )}
          </div>
        )}

        <div className={cn(
          "relative z-10 p-8 md:p-16",
          isMinimal ? "w-full" : "w-full md:w-2/3"
        )}>
          {/* Header for Minimal */}
          {isMinimal && (
            <div className="flex flex-col md:flex-row justify-between items-center md:items-start mb-8 md:mb-12 border-b border-neutral-100 pb-8 gap-6">
              <div className="flex-1 text-center md:text-left">
                <h1 className="text-xl md:text-3xl lg:text-4xl font-bold uppercase tracking-tight text-neutral-900 mb-4 leading-tight">
                  {data.personalInfo.fullName || 'Your Name'}
                </h1>
                <div className="flex flex-wrap justify-center md:justify-start gap-x-4 md:gap-x-6 gap-y-2 text-[8px] md:text-[10px] font-bold text-neutral-400 uppercase tracking-[0.2em]">
                  {data.personalInfo.email && <span className="flex items-center gap-2"><Mail className="w-3 h-3 text-neutral-900" /> {data.personalInfo.email}</span>}
                  {data.personalInfo.phone && <span className="flex items-center gap-2"><Phone className="w-3 h-3 text-neutral-900" /> {data.personalInfo.phone}</span>}
                </div>
              </div>
              {data.personalInfo.profilePhoto && (
                <div className="w-24 h-24 md:w-32 md:h-32 rounded-full overflow-hidden border-4 border-white shadow-2xl shrink-0">
                  <img src={data.personalInfo.profilePhoto} alt="Profile" className="w-full h-full object-cover" />
                </div>
              )}
            </div>
          )}

          {/* Name for Non-Minimal */}
          {!isMinimal && (
            <div className="mb-8 md:mb-12 text-center md:text-left">
              <h1 className="text-2xl md:text-4xl lg:text-5xl font-bold uppercase tracking-tighter leading-none text-neutral-900 mb-3">
                {data.personalInfo.fullName || 'Your Name'}
              </h1>
              <p className="text-[8px] md:text-[10px] font-bold text-neutral-400 uppercase tracking-[0.4em]">Professional Profile</p>
            </div>
          )}

          {/* Summary */}
          {data.personalInfo.summary && (
            <section className="mb-8 md:mb-12">
              <div className="flex items-center gap-4 mb-4 md:mb-6">
                <h2 className="text-[8px] md:text-[10px] font-bold uppercase tracking-[0.4em] text-neutral-300">Profile</h2>
                <div className="flex-1 h-px bg-neutral-100"></div>
              </div>
              <p className="text-xs md:text-base leading-relaxed text-neutral-800 font-medium">
                {data.personalInfo.summary}
              </p>
            </section>
          )}

          {/* Experience */}
          {data.experience.length > 0 && data.experience[0].company && (
            <section className="mb-8 md:mb-12">
              <div className="flex items-center gap-4 mb-6 md:mb-8">
                <h2 className="text-[8px] md:text-[10px] font-bold uppercase tracking-[0.4em] text-neutral-300">Experience</h2>
                <div className="flex-1 h-px bg-neutral-100"></div>
              </div>
              <div className="space-y-8 md:space-y-12">
                {data.experience.map((exp, i) => (
                  <div key={i} className="relative pl-6 md:pl-8">
                    <div className="absolute left-0 top-0 bottom-0 w-px bg-neutral-100"></div>
                    <div className="absolute -left-[3.5px] md:-left-[4.5px] top-0 w-2 h-2 md:w-2.5 md:h-2.5 rounded-full bg-neutral-900 border border-white shadow-sm"></div>
                    
                    <div className="flex flex-col md:flex-row justify-between items-start mb-3 md:mb-4 gap-2">
                      <div>
                        <h3 className="font-bold text-sm md:text-xl tracking-tight text-neutral-900 mb-0.5">{exp.position || 'Position'}</h3>
                        <div className="flex items-center gap-2 text-[8px] md:text-[10px] font-bold text-neutral-400 uppercase tracking-widest">
                          <span>{exp.company || 'Company'}</span>
                          <span className="w-1 h-1 bg-neutral-200 rounded-full"></span>
                          <span>{exp.location}</span>
                        </div>
                      </div>
                      <span className="text-[7px] md:text-[9px] font-bold uppercase tracking-[0.2em] text-neutral-900 bg-neutral-50 px-3 py-1.5 rounded-full border border-neutral-100 whitespace-nowrap">
                        {exp.duration || 'Duration'}
                      </span>
                    </div>
                    <p className="text-[10px] md:text-sm leading-relaxed text-neutral-600 whitespace-pre-line font-medium max-w-2xl">
                      {exp.description}
                    </p>
                  </div>
                ))}
              </div>
            </section>
          )}

            {/* Education */}
            {data.education.length > 0 && data.education[0].school && (
              <section className="mb-12 md:mb-16">
                <div className="flex items-center gap-4 md:gap-6 mb-8 md:mb-10">
                  <h2 className="text-[8px] md:text-[10px] font-bold uppercase tracking-[0.4em] text-neutral-300">Education</h2>
                  <div className="flex-1 h-px bg-neutral-100"></div>
                </div>
                <div className="grid grid-cols-1 gap-8 md:gap-10">
                  {data.education.map((edu, i) => (
                    <div key={i} className="group">
                      <div className="flex justify-between items-start mb-2 md:mb-3">
                        <h3 className="font-bold text-sm md:text-xl tracking-tight leading-tight group-hover:text-neutral-600 transition-colors">{edu.degree || 'Degree'}</h3>
                        <span className="text-[6px] md:text-[8px] font-bold uppercase tracking-[0.2em] text-neutral-400 pt-1">{edu.year || 'Year'}</span>
                      </div>
                      <div className="text-[9px] md:text-xs font-bold text-neutral-400 uppercase tracking-[0.2em] mb-1">{edu.school || 'School'}</div>
                      {edu.location && <div className="text-[8px] md:text-[10px] font-bold text-neutral-300 uppercase tracking-widest">{edu.location}</div>}
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* References */}
            {data.references && data.references.length > 0 && data.references[0].name && (
              <section className="mb-12 md:mb-16">
                <div className="flex items-center gap-4 md:gap-6 mb-8 md:mb-10">
                  <h2 className="text-[8px] md:text-[10px] font-bold uppercase tracking-[0.4em] text-neutral-300">References</h2>
                  <div className="flex-1 h-px bg-neutral-100"></div>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8 md:gap-10">
                  {data.references.map((ref, i) => (
                    <div key={i} className="group">
                      <h3 className="font-bold text-sm md:text-lg tracking-tight leading-tight mb-1">{ref.name}</h3>
                      <div className="text-[9px] md:text-[10px] font-bold text-neutral-400 uppercase tracking-[0.2em] mb-2">
                        {ref.position} • {ref.company}
                      </div>
                      <div className="space-y-1 text-[9px] md:text-[10px] font-medium text-neutral-500">
                        <p className="flex items-center gap-2"><Mail className="w-3 h-3" /> {ref.email}</p>
                        <p className="flex items-center gap-2"><Phone className="w-3 h-3" /> {ref.phone}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            )}
        </div>
      </div>
    );
  };

  const handleSave = async () => {
    if (!auth.currentUser) {
      toast.error('Please login to save your CV');
      return;
    }
    setIsSaving(true);
    try {
      const cvData = {
        uid: auth.currentUser.uid,
        title,
        country,
        data,
        createdAt: new Date().toISOString()
      };
      await addDoc(collection(db, 'cvs'), cvData);
      toast.success('CV saved to your dashboard!');
      await incrementUsage('cv');
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'cvs');
    } finally {
      setIsSaving(false);
    }
  };

  const aiInsights = useMemo(() => {
    const insights = [];
    const { personalInfo, experience, skills } = data;

    if (!personalInfo.summary || personalInfo.summary.length < 100) {
      insights.push({ type: 'warning', text: 'Professional summary is too short. Aim for 2-3 impactful sentences.', icon: AlertCircle });
    } else {
      insights.push({ type: 'success', text: 'Strong professional summary detected.', icon: CheckCircle2 });
    }

    if (experience.length < 2) {
      insights.push({ type: 'info', text: 'Consider adding more work experience to showcase your career growth.', icon: Info });
    }

    if (skills.length < 5) {
      insights.push({ type: 'warning', text: 'Add more technical and soft skills to increase ATS compatibility.', icon: Target });
    }

    if (experience.some(exp => exp.description.length < 50)) {
      insights.push({ type: 'info', text: 'Quantify your achievements in work experience for better impact.', icon: Trophy });
    }

    return insights;
  }, [data]);

  return (
    <div className="max-w-[1600px] mx-auto min-h-[calc(100vh-120px)] flex flex-col px-4 pb-20 md:pb-32">
      {/* Premium Progress Bar (Now a simple indicator) */}
      <div className="w-full h-1 bg-neutral-100 rounded-full mb-6 md:mb-8 overflow-hidden">
        <motion.div 
          className="h-full bg-neutral-900"
          initial={{ width: "0%" }}
          animate={{ width: "100%" }}
          transition={{ duration: 0.5, ease: "circOut" }}
        />
      </div>

      {/* Premium Header Section */}
      <div className="relative mb-8 md:mb-12 rounded-[2rem] md:rounded-[3rem] overflow-hidden bg-neutral-900 p-8 md:p-16 border border-white/10 shadow-3xl">
        <div className="absolute inset-0 opacity-40">
          <img 
            src="https://images.unsplash.com/photo-1451187580459-43490279c0fa?auto=format&fit=crop&q=80&w=2000" 
            alt="Neural Network" 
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
                <Sparkles className="w-4 h-4 text-white" />
              </div>
              <span className="text-[10px] font-bold text-white/60 uppercase tracking-[0.4em]">Neural Synthesis v4.2</span>
            </motion.div>
            <h1 className="text-2xl md:text-5xl font-bold text-white uppercase tracking-tighter leading-tight md:leading-[1.1] mb-3">
              AI CV <span className="text-neutral-500">Synthesis.</span>
            </h1>
            <p className="text-[10px] md:text-base text-neutral-400 font-medium leading-relaxed max-w-lg">
              Synthesize your professional identity into a high-impact digital asset. 
              Powered by advanced neural formatting and precision layouts.
            </p>
          </div>

          <div className="flex flex-col gap-4">
            <div className="flex items-center gap-4">
              {/* Mobile View Toggle */}
              <div className="lg:hidden flex bg-white/10 backdrop-blur-md p-1 rounded-xl border border-white/10">
                <button 
                  onClick={() => setView('editor')}
                  className={cn(
                    "px-4 py-2 rounded-lg text-sm font-semibold flex items-center gap-2 transition-all",
                    view === 'editor' ? "bg-white text-neutral-900" : "text-white/60"
                  )}
                >
                  <LayoutIcon className="w-4 h-4" /> Edit
                </button>
                <button 
                  onClick={() => setView('preview')}
                  className={cn(
                    "px-4 py-2 rounded-lg text-sm font-semibold flex items-center gap-2 transition-all",
                    view === 'preview' ? "bg-white text-neutral-900" : "text-white/60"
                  )}
                >
                  <Eye className="w-4 h-4" /> Preview
                </button>
              </div>

              <div className="hidden md:flex items-center gap-3 bg-white/10 backdrop-blur-md p-2 rounded-2xl border border-white/10">
                <span className="text-[10px] font-bold text-white/60 uppercase tracking-[0.4em] px-4">All-in-One Editor</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Split Layout Container */}
      <div className="flex-1 flex flex-col lg:flex-row overflow-hidden bg-white rounded-2xl md:rounded-[3rem] border border-neutral-200 shadow-2xl relative">
        <div className="absolute inset-0 bg-[url('https://images.unsplash.com/photo-1497215728101-856f4ea42174?q=80&w=2070&auto=format&fit=crop')] bg-cover bg-center opacity-[0.02] pointer-events-none" />
        
        {/* Editor Column */}
        <div className={cn(
          "flex-1 overflow-y-auto p-6 md:p-12 border-r border-neutral-100 custom-scrollbar bg-white/80 backdrop-blur-sm relative z-10",
          view === 'preview' ? 'hidden lg:block' : 'block'
        )}>
          <div className="max-w-3xl mx-auto space-y-16">
            {/* 1. Personal Identity */}
            <section className="space-y-10">
              <div className="flex items-center gap-4">
                <div className="w-10 h-10 bg-neutral-900 rounded-xl flex items-center justify-center text-white">
                  <UserCircle className="w-6 h-6" />
                </div>
                <h2 className="text-2xl font-bold tracking-tight text-neutral-900">Personal Identity</h2>
              </div>

              <div className="relative h-48 rounded-[3rem] overflow-hidden mb-12 group">
                <img 
                  src="https://images.unsplash.com/photo-1586281380349-632531db7ed4?q=80&w=2070&auto=format&fit=crop" 
                  alt="Professional Resume" 
                  className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700 opacity-80"
                  referrerPolicy="no-referrer"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-neutral-900 via-neutral-900/40 to-transparent" />
                <div className="absolute bottom-8 left-8">
                  <h2 className="text-lg md:text-xl font-bold text-white uppercase tracking-tight">Identity Synthesis</h2>
                  <p className="text-white/60 text-[8px] md:text-[10px] font-semibold uppercase tracking-widest mt-1">Foundational Professional Data</p>
                </div>
              </div>

              <div className="flex flex-col md:flex-row gap-10">
                <div className="flex-shrink-0">
                  <div className="space-y-4">
                    <label className="text-[8px] md:text-[9px] font-bold uppercase tracking-[0.2em] text-neutral-400">Profile Photo</label>
                    <div className="relative group w-40 h-40">
                      <div className="w-40 h-40 bg-neutral-50 rounded-[2.5rem] border-2 border-dashed border-neutral-200 overflow-hidden flex items-center justify-center transition-all group-hover:border-neutral-900 group-hover:bg-white shadow-sm">
                        {isUploading ? (
                          <Loader2 className="w-8 h-8 animate-spin text-neutral-900" />
                        ) : data.personalInfo.profilePhoto ? (
                          <img src={data.personalInfo.profilePhoto} alt="Profile" className="w-full h-full object-cover transition-transform group-hover:scale-105" />
                        ) : (
                          <UserCircle className="w-16 h-16 text-neutral-200" />
                        )}
                      </div>
                      <label className="absolute inset-0 flex items-center justify-center bg-neutral-900/80 text-white opacity-0 group-hover:opacity-100 rounded-[2.5rem] transition-all cursor-pointer backdrop-blur-sm">
                        <div className="flex flex-col items-center gap-2">
                          <Upload className="w-6 h-6" />
                          <span className="text-[9px] font-bold uppercase tracking-widest">Upload Photo</span>
                        </div>
                        <input type="file" accept="image/*" onChange={handlePhotoUpload} className="hidden" />
                      </label>
                    </div>
                  </div>
                </div>

                <div className="flex-1 grid grid-cols-1 md:grid-cols-2 gap-8">
                  <div className="space-y-3">
                    <label className="text-[8px] md:text-[9px] font-bold uppercase tracking-[0.2em] text-neutral-400">Full Name</label>
                    <input 
                      name="fullName" value={data.personalInfo.fullName} onChange={handlePersonalInfo}
                      placeholder="e.g. Chinedu Okoro"
                      className="w-full px-5 py-3.5 rounded-2xl bg-neutral-50 border border-neutral-100 focus:bg-white focus:ring-4 focus:ring-neutral-900/5 focus:border-neutral-900 outline-none transition-all font-bold text-neutral-900 placeholder:text-neutral-300 text-[10px] md:text-xs"
                    />
                  </div>
                  <div className="space-y-3">
                    <label className="text-[8px] md:text-[9px] font-bold uppercase tracking-[0.2em] text-neutral-400">Email Address</label>
                    <input 
                      name="email" value={data.personalInfo.email} onChange={handlePersonalInfo}
                      placeholder="chinedu@example.ng"
                      className="w-full px-5 py-3.5 rounded-2xl bg-neutral-50 border border-neutral-100 focus:bg-white focus:ring-4 focus:ring-neutral-900/5 focus:border-neutral-900 outline-none transition-all font-bold text-neutral-900 placeholder:text-neutral-300 text-[10px] md:text-xs"
                    />
                  </div>
                  <div className="space-y-3">
                    <label className="text-[8px] md:text-[9px] font-bold uppercase tracking-[0.2em] text-neutral-400">Phone Number</label>
                    <input 
                      name="phone" value={data.personalInfo.phone} onChange={handlePersonalInfo}
                      placeholder="+234 800 000 0000"
                      className="w-full px-5 py-3.5 rounded-2xl bg-neutral-50 border border-neutral-100 focus:bg-white focus:ring-4 focus:ring-neutral-900/5 focus:border-neutral-900 outline-none transition-all font-bold text-neutral-900 placeholder:text-neutral-300 text-[10px] md:text-xs"
                    />
                  </div>
                  <div className="space-y-3">
                    <label className="text-[8px] md:text-[9px] font-bold uppercase tracking-[0.2em] text-neutral-400">Location</label>
                    <input 
                      name="address" value={data.personalInfo.address} onChange={handlePersonalInfo}
                      placeholder="Lagos, Nigeria"
                      className="w-full px-5 py-3.5 rounded-2xl bg-neutral-50 border border-neutral-100 focus:bg-white focus:ring-4 focus:ring-neutral-900/5 focus:border-neutral-900 outline-none transition-all font-bold text-neutral-900 placeholder:text-neutral-300 text-[10px] md:text-xs"
                    />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <div className="space-y-3">
                  <label className="text-[8px] md:text-[10px] font-bold uppercase tracking-[0.2em] text-neutral-400 flex items-center gap-2">
                    <Linkedin className="w-3.5 h-3.5" /> LinkedIn URL
                  </label>
                  <input 
                    name="linkedin" value={data.personalInfo.linkedin} onChange={handlePersonalInfo}
                    placeholder="linkedin.com/in/username"
                    className="w-full px-6 py-4 rounded-2xl bg-neutral-50 border border-neutral-100 focus:bg-white focus:ring-4 focus:ring-neutral-900/5 focus:border-neutral-900 outline-none transition-all font-bold text-neutral-900 placeholder:text-neutral-300 text-[10px] md:text-sm"
                  />
                </div>
                <div className="space-y-3">
                  <label className="text-[8px] md:text-[10px] font-bold uppercase tracking-[0.2em] text-neutral-400 flex items-center gap-2">
                    <Globe className="w-3.5 h-3.5" /> Portfolio URL
                  </label>
                  <input 
                    name="portfolio" value={data.personalInfo.portfolio} onChange={handlePersonalInfo}
                    placeholder="yourportfolio.com"
                    className="w-full px-6 py-4 rounded-2xl bg-neutral-50 border border-neutral-100 focus:bg-white focus:ring-4 focus:ring-neutral-900/5 focus:border-neutral-900 outline-none transition-all font-bold text-neutral-900 placeholder:text-neutral-300 text-[10px] md:text-sm"
                  />
                </div>
                <div className="md:col-span-2 space-y-3">
                  <label className="text-[10px] font-bold uppercase tracking-[0.2em] text-neutral-400 flex items-center gap-2">
                    <LinkIcon className="w-3.5 h-3.5" /> Digital Profile Link
                  </label>
                  <div className="relative group">
                    <input 
                      name="digitalProfileLink" value={data.personalInfo.digitalProfileLink} 
                      onChange={(e) => setData(prev => ({ ...prev, personalInfo: { ...prev.personalInfo, digitalProfileLink: e.target.value } }))}
                      placeholder="https://emygen.pro/p/username"
                      className="w-full pl-6 pr-14 py-4 rounded-2xl bg-neutral-50 border border-neutral-100 focus:bg-white focus:ring-4 focus:ring-neutral-900/5 focus:border-neutral-900 outline-none transition-all font-bold text-neutral-900 placeholder:text-neutral-300"
                    />
                    <div className="absolute right-5 top-1/2 -translate-y-1/2 text-neutral-300 group-focus-within:text-neutral-900 transition-colors">
                      <QrCode className="w-6 h-6" />
                    </div>
                  </div>
                </div>
                <div className="md:col-span-2 space-y-3">
                  <label className="text-[10px] font-bold uppercase tracking-[0.2em] text-neutral-400">Professional Summary</label>
                  <textarea 
                    name="summary" value={data.personalInfo.summary} 
                    onChange={(e) => setData(prev => ({ ...prev, personalInfo: { ...prev.personalInfo, summary: e.target.value } }))}
                    placeholder="A visionary leader with 10+ years of experience in..."
                    className="w-full px-6 py-5 rounded-3xl bg-neutral-50 border border-neutral-100 focus:bg-white focus:ring-4 focus:ring-neutral-900/5 focus:border-neutral-900 outline-none transition-all font-medium text-neutral-900 h-44 resize-none custom-scrollbar leading-relaxed placeholder:text-neutral-300"
                  />
                </div>
              </div>
            </section>

            {/* 2. Experience */}
            <section className="space-y-10">
              <div className="flex items-center justify-between">
                <div className="flex flex-col gap-1">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 bg-neutral-900 rounded-xl flex items-center justify-center">
                      <Briefcase className="w-4 h-4 text-white" />
                    </div>
                    <h2 className="text-lg md:text-xl font-bold text-neutral-900 uppercase tracking-tight">Experience</h2>
                  </div>
                  <p className="text-neutral-500 text-[10px] md:text-xs font-medium">List your professional journey.</p>
                </div>
                <button 
                  onClick={() => addArrayItem('experience', { company: '', position: '', duration: '', description: '', location: '' })}
                  className="flex items-center gap-2 px-5 py-2.5 bg-neutral-900 text-white rounded-2xl text-[10px] font-bold uppercase tracking-widest hover:bg-neutral-800 transition-all shadow-xl shadow-neutral-200 hover:scale-105 active:scale-95"
                >
                  <Plus className="w-3.5 h-3.5" /> Add Role
                </button>
              </div>
              <div className="space-y-8">
                {data.experience.map((exp, i) => (
                  <motion.div 
                    key={i}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="p-8 bg-neutral-50 rounded-[3rem] border border-neutral-100 space-y-6 relative group hover:bg-white hover:shadow-2xl hover:shadow-neutral-200/50 transition-all duration-500"
                  >
                    <button 
                      onClick={() => removeArrayItem('experience', i)}
                      className="absolute top-8 right-8 text-neutral-200 hover:text-red-500 transition-colors p-2 hover:bg-red-50 rounded-xl"
                    >
                      <Trash2 className="w-5 h-5" />
                    </button>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div className="space-y-2">
                        <label className="text-[8px] md:text-[10px] font-bold uppercase tracking-[0.2em] text-neutral-400">Company</label>
                        <input 
                          placeholder="e.g. Flutterwave" value={exp.company} 
                          onChange={(e) => handleArrayChange(i, 'experience', 'company', e.target.value)}
                          className="w-full px-6 py-4 rounded-2xl bg-white border border-neutral-100 focus:ring-4 focus:ring-neutral-900/5 focus:border-neutral-900 outline-none font-bold text-neutral-900 text-[10px] md:text-sm"
                        />
                      </div>
                      <div className="space-y-2">
                        <label className="text-[8px] md:text-[10px] font-bold uppercase tracking-[0.2em] text-neutral-400">Position</label>
                        <input 
                          placeholder="e.g. Senior Software Engineer" value={exp.position} 
                          onChange={(e) => handleArrayChange(i, 'experience', 'position', e.target.value)}
                          className="w-full px-6 py-4 rounded-2xl bg-white border border-neutral-100 focus:ring-4 focus:ring-neutral-900/5 focus:border-neutral-900 outline-none font-bold text-neutral-900 text-[10px] md:text-sm"
                        />
                      </div>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div className="space-y-2">
                        <label className="text-[8px] md:text-[10px] font-bold uppercase tracking-[0.2em] text-neutral-400">Duration</label>
                        <input 
                          placeholder="e.g. Jan 2020 — Present" value={exp.duration} 
                          onChange={(e) => handleArrayChange(i, 'experience', 'duration', e.target.value)}
                          className="w-full px-6 py-4 rounded-2xl bg-white border border-neutral-100 focus:ring-4 focus:ring-neutral-900/5 focus:border-neutral-900 outline-none font-bold text-neutral-900 text-[10px] md:text-sm"
                        />
                      </div>
                      <div className="space-y-2">
                        <label className="text-[8px] md:text-[10px] font-black uppercase tracking-[0.2em] text-neutral-400">Location</label>
                        <input 
                          placeholder="e.g. Victoria Island, Lagos" value={exp.location} 
                          onChange={(e) => handleArrayChange(i, 'experience', 'location', e.target.value)}
                          className="w-full px-6 py-4 rounded-2xl bg-white border border-neutral-100 focus:ring-4 focus:ring-neutral-900/5 focus:border-neutral-900 outline-none font-bold text-neutral-900 text-[10px] md:text-sm"
                        />
                      </div>
                    </div>
                    <div className="space-y-2">
                      <label className="text-[8px] md:text-[10px] font-bold uppercase tracking-[0.2em] text-neutral-400">Impact & Achievements</label>
                      <textarea 
                        placeholder="Detail your impact and specific results achieved..." value={exp.description} 
                        onChange={(e) => handleArrayChange(i, 'experience', 'description', e.target.value)}
                        className="w-full px-6 py-5 rounded-3xl bg-white border border-neutral-100 focus:ring-4 focus:ring-neutral-900/5 focus:border-neutral-900 outline-none font-medium text-neutral-900 h-44 resize-none custom-scrollbar leading-relaxed text-[10px] md:text-sm"
                      />
                    </div>
                  </motion.div>
                ))}
              </div>
            </section>

            {/* 3. Education */}
            <section className="space-y-10">
              <div className="flex items-center justify-between">
                <div className="flex flex-col gap-1">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-neutral-900 rounded-2xl flex items-center justify-center">
                      <GraduationCap className="w-5 h-5 text-white" />
                    </div>
                    <h2 className="text-lg md:text-2xl font-bold text-neutral-900 uppercase tracking-tight">Education</h2>
                  </div>
                  <p className="text-neutral-500 text-[10px] md:text-sm font-medium">Your academic background.</p>
                </div>
                <button 
                  onClick={() => addArrayItem('education', { school: '', degree: '', year: '', location: '' })} 
                  className="flex items-center gap-2 px-6 py-3 bg-neutral-900 text-white rounded-2xl text-xs font-bold uppercase tracking-widest hover:bg-neutral-800 transition-all shadow-xl shadow-neutral-200"
                >
                  <Plus className="w-4 h-4" /> Add Degree
                </button>
              </div>
              <div className="space-y-6">
                {data.education.map((edu, i) => (
                  <div key={i} className="p-8 bg-neutral-50 rounded-[3rem] border border-neutral-100 space-y-6 relative hover:bg-white hover:shadow-xl transition-all duration-500">
                    <button 
                      onClick={() => removeArrayItem('education', i)}
                      className="absolute top-8 right-8 text-neutral-200 hover:text-red-500 transition-colors p-2 hover:bg-red-50 rounded-xl"
                    >
                      <Trash2 className="w-5 h-5" />
                    </button>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div className="space-y-2">
                        <label className="text-[8px] md:text-[10px] font-bold uppercase tracking-[0.2em] text-neutral-400">Institution</label>
                        <input placeholder="e.g. University of Lagos" value={edu.school} onChange={(e) => handleArrayChange(i, 'education', 'school', e.target.value)} className="w-full px-6 py-4 rounded-2xl bg-white border border-neutral-100 outline-none font-bold text-neutral-900 focus:ring-4 focus:ring-neutral-900/5 focus:border-neutral-900 transition-all text-[10px] md:text-sm" />
                      </div>
                      <div className="space-y-2">
                        <label className="text-[8px] md:text-[10px] font-bold uppercase tracking-[0.2em] text-neutral-400">Degree</label>
                        <input placeholder="e.g. B.Sc. Computer Science" value={edu.degree} onChange={(e) => handleArrayChange(i, 'education', 'degree', e.target.value)} className="w-full px-6 py-4 rounded-2xl bg-white border border-neutral-100 outline-none font-bold text-neutral-900 focus:ring-4 focus:ring-neutral-900/5 focus:border-neutral-900 transition-all text-[10px] md:text-sm" />
                      </div>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div className="space-y-2">
                        <label className="text-[8px] md:text-[10px] font-bold uppercase tracking-[0.2em] text-neutral-400">Graduation Year</label>
                        <input placeholder="e.g. 2018" value={edu.year} onChange={(e) => handleArrayChange(i, 'education', 'year', e.target.value)} className="w-full px-6 py-4 rounded-2xl bg-white border border-neutral-100 outline-none font-bold text-neutral-900 focus:ring-4 focus:ring-neutral-900/5 focus:border-neutral-900 transition-all text-[10px] md:text-sm" />
                      </div>
                      <div className="space-y-2">
                        <label className="text-[8px] md:text-[10px] font-bold uppercase tracking-[0.2em] text-neutral-400">Location</label>
                        <input placeholder="e.g. Akoka, Lagos" value={edu.location} onChange={(e) => handleArrayChange(i, 'education', 'location', e.target.value)} className="w-full px-6 py-4 rounded-2xl bg-white border border-neutral-100 outline-none font-bold text-neutral-900 focus:ring-4 focus:ring-neutral-900/5 focus:border-neutral-900 transition-all text-[10px] md:text-sm" />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </section>

            {/* 4. Skills & Synthesis */}
            <section className="space-y-10">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-neutral-900 rounded-2xl flex items-center justify-center">
                  <Zap className="w-5 h-5 text-white" />
                </div>
                <h2 className="text-lg md:text-2xl font-bold text-neutral-900 uppercase tracking-tight">Expertise</h2>
              </div>
              <div className="space-y-4">
                <p className="text-[10px] md:text-sm text-neutral-500 font-medium italic">Separate skills with commas for a clean layout.</p>
                <textarea 
                  value={data.skills.join(', ')} 
                  onChange={(e) => setData(prev => ({ ...prev, skills: e.target.value.split(',').map(s => s.trim()) }))}
                  className="w-full px-8 py-6 rounded-[2.5rem] bg-neutral-50 border border-neutral-100 focus:bg-white focus:ring-4 focus:ring-neutral-900/5 focus:border-neutral-900 outline-none transition-all font-bold text-neutral-900 h-40 resize-none custom-scrollbar leading-relaxed text-sm md:text-lg"
                  placeholder="React, TypeScript, UI/UX Design, Strategy..."
                />
              </div>
            </section>

            {/* 5. References */}
            <section className="space-y-10">
              <div className="flex items-center justify-between">
                <div className="flex flex-col gap-1">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-neutral-900 rounded-2xl flex items-center justify-center">
                      <Users className="w-5 h-5 text-white" />
                    </div>
                    <h2 className="text-lg md:text-2xl font-bold text-neutral-900 uppercase tracking-tight">References</h2>
                  </div>
                  <p className="text-neutral-500 text-[10px] md:text-sm font-medium">Professional contacts who can vouch for you.</p>
                </div>
                <button 
                  onClick={() => addArrayItem('references', { name: '', position: '', company: '', email: '', phone: '' })} 
                  className="flex items-center gap-2 px-6 py-3 bg-neutral-900 text-white rounded-2xl text-xs font-bold uppercase tracking-widest hover:bg-neutral-800 transition-all shadow-xl shadow-neutral-200"
                >
                  <Plus className="w-4 h-4" /> Add Reference
                </button>
              </div>
              <div className="space-y-6">
                {data.references?.map((ref, i) => (
                  <div key={i} className="p-8 bg-neutral-50 rounded-[3rem] border border-neutral-100 space-y-6 relative hover:bg-white hover:shadow-xl transition-all duration-500">
                    <button 
                      onClick={() => removeArrayItem('references', i)}
                      className="absolute top-8 right-8 text-neutral-200 hover:text-red-500 transition-colors p-2 hover:bg-red-50 rounded-xl"
                    >
                      <Trash2 className="w-5 h-5" />
                    </button>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div className="space-y-2">
                        <label className="text-[8px] md:text-[10px] font-bold uppercase tracking-[0.2em] text-neutral-400">Name</label>
                        <input placeholder="e.g. Dr. Sarah Johnson" value={ref.name} onChange={(e) => handleArrayChange(i, 'references', 'name', e.target.value)} className="w-full px-6 py-4 rounded-2xl bg-white border border-neutral-100 outline-none font-bold text-neutral-900 focus:ring-4 focus:ring-neutral-900/5 focus:border-neutral-900 transition-all text-[10px] md:text-sm" />
                      </div>
                      <div className="space-y-2">
                        <label className="text-[8px] md:text-[10px] font-bold uppercase tracking-[0.2em] text-neutral-400">Position</label>
                        <input placeholder="e.g. CTO" value={ref.position} onChange={(e) => handleArrayChange(i, 'references', 'position', e.target.value)} className="w-full px-6 py-4 rounded-2xl bg-white border border-neutral-100 outline-none font-bold text-neutral-900 focus:ring-4 focus:ring-neutral-900/5 focus:border-neutral-900 transition-all text-[10px] md:text-sm" />
                      </div>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                      <div className="space-y-2">
                        <label className="text-[8px] md:text-[10px] font-bold uppercase tracking-[0.2em] text-neutral-400">Company</label>
                        <input placeholder="e.g. Google" value={ref.company} onChange={(e) => handleArrayChange(i, 'references', 'company', e.target.value)} className="w-full px-6 py-4 rounded-2xl bg-white border border-neutral-100 outline-none font-bold text-neutral-900 focus:ring-4 focus:ring-neutral-900/5 focus:border-neutral-900 transition-all text-[10px] md:text-sm" />
                      </div>
                      <div className="space-y-2">
                        <label className="text-[8px] md:text-[10px] font-bold uppercase tracking-[0.2em] text-neutral-400">Email</label>
                        <input placeholder="sarah@example.com" value={ref.email} onChange={(e) => handleArrayChange(i, 'references', 'email', e.target.value)} className="w-full px-6 py-4 rounded-2xl bg-white border border-neutral-100 outline-none font-bold text-neutral-900 focus:ring-4 focus:ring-neutral-900/5 focus:border-neutral-900 transition-all text-[10px] md:text-sm" />
                      </div>
                      <div className="space-y-2">
                        <label className="text-[8px] md:text-[10px] font-bold uppercase tracking-[0.2em] text-neutral-400">Phone</label>
                        <input placeholder="+1 234 567 890" value={ref.phone} onChange={(e) => handleArrayChange(i, 'references', 'phone', e.target.value)} className="w-full px-6 py-4 rounded-2xl bg-white border border-neutral-100 outline-none font-bold text-neutral-900 focus:ring-4 focus:ring-neutral-900/5 focus:border-neutral-900 transition-all text-[10px] md:text-sm" />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </section>

            {/* AI Synthesis Engine Section (Moved down) */}
            <section className="space-y-10">
              <div className="p-8 bg-neutral-900 rounded-[2.5rem] text-white space-y-8 relative overflow-hidden">
                <div className="absolute top-0 right-0 w-64 h-64 bg-white/5 rounded-full -mr-32 -mt-32 blur-3xl" />
                <div className="relative z-10">
                  <div className="flex items-center gap-4 mb-6">
                    <div className="w-12 h-12 bg-white/10 rounded-2xl flex items-center justify-center">
                      <Wand2 className="w-6 h-6 text-white" />
                    </div>
                    <div>
                      <h3 className="text-xl font-bold tracking-tight">AI Synthesis Engine</h3>
                      <p className="text-xs text-neutral-400 font-bold uppercase tracking-widest">Global ATS Optimization</p>
                    </div>
                  </div>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
                    <div className="space-y-2">
                      <label className="text-[10px] font-bold text-neutral-500 uppercase tracking-widest">Target Market</label>
                      <select 
                        value={country}
                        onChange={(e) => setCountry(e.target.value)}
                        className="w-full px-5 py-3 bg-white/5 rounded-xl border border-white/10 outline-none focus:ring-2 focus:ring-white/20 transition-all text-sm font-bold"
                      >
                        {countries.map(c => <option key={c} value={c} className="bg-neutral-900">{c}</option>)}
                      </select>
                    </div>
                    <div className="space-y-2">
                      <label className="text-[10px] font-bold text-neutral-500 uppercase tracking-widest">CV Title</label>
                      <input 
                        value={title}
                        onChange={(e) => setTitle(e.target.value)}
                        className="w-full px-5 py-3 bg-white/5 rounded-xl border border-white/10 outline-none focus:ring-2 focus:ring-white/20 transition-all text-sm font-bold"
                        placeholder="e.g. Tech CV 2024"
                      />
                    </div>
                  </div>

                  <div className="flex flex-col sm:flex-row gap-4">
                    <SubscriptionGate profile={profile} loading={loading} feature="AI Optimization" minPlan="basic" service="cv">
                      <button 
                        onClick={handleOptimize}
                        disabled={isOptimizing}
                        className="flex-1 py-4 bg-white text-neutral-900 rounded-2xl font-bold uppercase tracking-widest text-[10px] hover:bg-neutral-200 transition-all flex items-center justify-center gap-2 disabled:opacity-50"
                      >
                        {isOptimizing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                        Optimize with AI
                      </button>
                    </SubscriptionGate>
                    <SubscriptionGate profile={profile} loading={loading} feature="Save to Dashboard" minPlan="basic" service="cv">
                      <button 
                        onClick={handleSave}
                        disabled={isSaving}
                        className="flex-1 py-4 bg-white/10 text-white rounded-2xl font-bold uppercase tracking-widest text-[10px] hover:bg-white/20 transition-all flex items-center justify-center gap-2 disabled:opacity-50 border border-white/10"
                      >
                        {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                        Save to Dashboard
                      </button>
                    </SubscriptionGate>
                  </div>
                </div>
              </div>
            </section>
          </div>
        </div>

        {/* Preview Column */}
        <div className={cn(
          "flex-1 bg-neutral-50 overflow-y-auto p-8 lg:p-12 custom-scrollbar relative",
          view === 'editor' ? 'hidden lg:block' : 'block',
          isPreviewZoomed && "fixed inset-0 z-[100] bg-neutral-900/95 backdrop-blur-xl p-4 lg:p-20"
        )}>
          <div className="sticky top-0 z-20 mb-8 flex justify-between items-center bg-neutral-50/80 backdrop-blur-md py-2 px-4 rounded-2xl border border-neutral-100 shadow-sm">
            <div className="flex items-center gap-6">
              <div className="flex items-center gap-3">
                <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
                <h3 className="text-[10px] font-bold uppercase tracking-[0.3em] text-neutral-400">Live Sync</h3>
              </div>
              <div className="h-4 w-px bg-neutral-200" />
              <div className="flex items-center gap-2">
                <Palette className="w-3.5 h-3.5 text-neutral-400" />
                <select 
                  value={selectedTemplate}
                  onChange={(e) => setSelectedTemplate(e.target.value)}
                  className="bg-transparent text-[10px] font-bold uppercase tracking-widest text-neutral-900 outline-none cursor-pointer"
                >
                  <option value="modern">Modern Professional</option>
                  <option value="minimal">Minimalist Executive</option>
                  <option value="creative">Creative Portfolio</option>
                </select>
              </div>
            </div>
            <div className="flex gap-2">
              <button 
                onClick={() => setIsPreviewZoomed(!isPreviewZoomed)}
                className="p-2 hover:bg-neutral-100 rounded-xl transition-colors text-neutral-500"
                title={isPreviewZoomed ? "Exit Fullscreen" : "Fullscreen Preview"}
              >
                {isPreviewZoomed ? <Minimize2 className="w-5 h-5" /> : <Maximize2 className="w-5 h-5" />}
              </button>
              <SubscriptionGate profile={profile} loading={loading} feature="PDF Download" minPlan="basic" service="cv">
                <button 
                  onClick={generatePDF} 
                  className="group flex items-center gap-2 px-4 py-2 bg-neutral-900 text-white rounded-xl hover:bg-neutral-800 transition-all shadow-xl shadow-neutral-200 font-bold text-xs uppercase tracking-widest"
                >
                  <Download className="w-4 h-4 group-hover:translate-y-0.5 transition-transform" />
                  Download PDF
                </button>
              </SubscriptionGate>
            </div>
          </div>
          
          <div className={cn(
            "transition-all duration-700 ease-in-out origin-top transform-gpu",
            isPreviewZoomed 
              ? "scale-100 max-w-4xl mx-auto" 
              : "scale-[0.5] sm:scale-[0.7] md:scale-[0.8] lg:scale-[0.9] xl:scale-100"
          )}>
            <CVPreview />
          </div>

          {/* AI Insights Sidebar */}
          {!isPreviewZoomed && (
            <div className="mt-12 space-y-6">
              <div className="bg-white p-8 rounded-[2.5rem] border border-neutral-100 shadow-sm">
                <div className="flex items-center gap-3 mb-6">
                  <div className="w-10 h-10 bg-neutral-900 rounded-2xl flex items-center justify-center">
                    <Sparkles className="w-5 h-5 text-white" />
                  </div>
                  <h4 className="font-bold uppercase tracking-widest text-sm text-neutral-900">Optimization Insights</h4>
                </div>
                <ul className="space-y-4">
                  {aiInsights.map((item, i) => (
                    <li key={i} className="flex gap-4 items-start group">
                      <div className={cn(
                        "w-8 h-8 rounded-xl flex items-center justify-center shrink-0 transition-colors",
                        item.type === 'success' ? "bg-green-50 text-green-500" : 
                        item.type === 'warning' ? "bg-amber-50 text-amber-500" : "bg-blue-50 text-blue-500"
                      )}>
                        <item.icon className="w-4 h-4" />
                      </div>
                      <p className="text-xs font-bold text-neutral-500 uppercase tracking-wider leading-relaxed pt-1.5">{item.text}</p>
                    </li>
                  ))}
                  {aiInsights.length === 0 && (
                    <p className="text-xs font-bold text-neutral-400 uppercase tracking-widest text-center py-4">Start typing to see AI insights...</p>
                  )}
                </ul>
              </div>

              <div className="bg-neutral-900 p-8 rounded-[2.5rem] text-white relative overflow-hidden group">
                <div className="absolute top-0 right-0 w-32 h-32 bg-white/5 rounded-full -mr-16 -mt-16 group-hover:scale-110 transition-transform duration-700" />
                <div className="relative z-10">
                  <h4 className="font-bold uppercase tracking-widest text-sm mb-2">ATS Compatibility</h4>
                  <p className="text-[10px] text-neutral-400 font-semibold uppercase tracking-widest mb-6 leading-relaxed">Our templates are engineered to bypass complex filtering systems.</p>
                  <div className="inline-flex items-center gap-2 px-4 py-2 bg-white/10 rounded-full text-[10px] font-bold uppercase tracking-[0.2em] text-green-400 border border-white/5">
                    <ShieldCheck className="w-3 h-3" />
                    Verified Standard
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
