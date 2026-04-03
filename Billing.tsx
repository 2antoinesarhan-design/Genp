import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  CreditCard, 
  Upload, 
  CheckCircle2, 
  Clock, 
  AlertCircle,
  ArrowLeft,
  Banknote,
  Send,
  ShieldCheck,
  Zap,
  Crown,
  Building2,
  ChevronRight,
  Info,
  Copy,
  ExternalLink,
  History,
  Check,
  Loader2
} from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { doc, getDoc, collection, addDoc, query, where, onSnapshot, orderBy } from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { db, storage } from '../lib/firebase';
import { useAuth } from '../hooks/useAuth';
import { toast } from 'sonner';
import { PaymentProof } from '../types';
import { cn } from '../lib/utils';
import { handleFirestoreError, OperationType } from '../lib/firestoreErrors';

const PLANS = [
  {
    id: 'basic',
    name: 'Basic',
    price: '₦5,000',
    icon: Zap,
    color: 'text-blue-600',
    bg: 'bg-blue-50',
    features: ['5 CVs per Month', '5 Invoices per Month', '5 QR/Barcodes per Month', '5 Profiles per Month', 'Email Support']
  },
  {
    id: 'pro',
    name: 'Professional',
    price: '₦15,000',
    icon: Crown,
    color: 'text-purple-600',
    bg: 'bg-purple-50',
    features: ['10 CVs per Month', '10 Invoices per Month', '10 QR/Barcodes per Month', '10 Profiles per Month', 'Priority Support']
  },
  {
    id: 'business',
    name: 'Business',
    price: '₦25,000',
    icon: Building2,
    color: 'text-orange-600',
    bg: 'bg-orange-50',
    features: ['Unlimited Generations', 'Unlimited Downloads', 'Team Collaboration', 'API Access', 'White-labeling']
  }
];

export function Billing() {
  const { profile, user } = useAuth();
  const navigate = useNavigate();
  const [adminSettings, setAdminSettings] = useState<any>(null);
  const [proofs, setProofs] = useState<PaymentProof[]>([]);
  const [uploading, setUploading] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [selectedPlan, setSelectedPlan] = useState<'basic' | 'pro' | 'business'>('pro');
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchSettings = async () => {
      try {
        const docSnap = await getDoc(doc(db, 'settings', 'admin'));
        if (docSnap.exists()) {
          setAdminSettings(docSnap.data());
        }
      } catch (error) {
        console.error('Error fetching settings:', error);
      }
    };
    fetchSettings();

    if (user) {
      const q = query(
        collection(db, 'paymentProofs'),
        where('uid', '==', user.uid),
        orderBy('createdAt', 'desc')
      );
      const unsubscribe = onSnapshot(q, (snapshot) => {
        setProofs(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as PaymentProof)));
        setLoading(false);
      }, (error) => {
        handleFirestoreError(error, OperationType.GET, 'paymentProofs');
      });
      return () => unsubscribe();
    }
  }, [user]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        toast.error("File size must be less than 5MB");
        return;
      }
      setSelectedFile(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setPreviewUrl(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const copyToClipboard = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    toast.success(`${label} copied to clipboard`);
  };

  const handleSubmitProof = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPlan) {
      toast.error("Please select a subscription plan first.");
      return;
    }

    if (!selectedFile) {
      toast.error("Please select a screenshot of your payment.");
      return;
    }

    if (!user) {
      toast.error("You must be logged in to submit payment proof.");
      return;
    }

    if (!profile) {
      toast.error("Your profile is still loading. Please wait a moment and try again.");
      return;
    }

    setUploading(true);
    const toastId = toast.loading("Uploading payment proof...");
    
    try {
      console.log("Starting payment proof upload for user:", user.uid);
      
      const formData = new FormData();
      formData.append('screenshot', selectedFile);
      formData.append('uid', user.uid);
      formData.append('userEmail', user.email || '');
      formData.append('userName', profile.displayName || 'User');
      formData.append('plan', selectedPlan);

      const response = await fetch('/api/upload-payment-proof', {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to upload file');
      }

      const result = await response.json();
      console.log("Upload successful:", result);

      // Also update Firestore so the Admin panel remains functional
      const docData = {
        uid: user.uid,
        userEmail: user.email,
        userName: profile.displayName || 'User',
        screenshotUrl: result.fileUrl,
        plan: selectedPlan,
        status: 'pending',
        createdAt: new Date().toISOString()
      };

      const docRef = await addDoc(collection(db, 'paymentProofs'), docData);
      console.log("Firestore document created successfully with ID:", docRef.id);
      
      toast.success("Payment proof submitted successfully! Admin will review it shortly.", { id: toastId });
      setSelectedFile(null);
      setPreviewUrl(null);
    } catch (error: any) {
      console.error("Payment proof submission error:", error);
      toast.error(error.message || "Failed to submit payment proof. Please try again.", { id: toastId });
    } finally {
      setUploading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] space-y-6">
        <div className="relative">
          <div className="w-16 h-16 border-4 border-neutral-100 rounded-full"></div>
          <div className="w-16 h-16 border-4 border-neutral-900 rounded-full border-t-transparent animate-spin absolute top-0"></div>
        </div>
        <p className="text-neutral-400 font-black uppercase tracking-[0.3em] text-[10px]">Synchronizing Billing Data</p>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto space-y-16 pb-32 px-4">
      <header className="flex flex-col md:flex-row md:items-end justify-between gap-8">
        <div className="space-y-4">
          <button 
            onClick={() => navigate(-1)}
            className="group flex items-center gap-2 text-xs font-black uppercase tracking-widest text-neutral-400 hover:text-neutral-900 transition-colors"
          >
            <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" />
            Back to Dashboard
          </button>
          <div>
            <h1 className="text-3xl md:text-5xl font-black tracking-tighter text-neutral-900 leading-tight">
              Premium <br /> <span className="text-neutral-400 text-2xl md:text-4xl">Ecosystem.</span>
            </h1>
            <p className="text-neutral-500 mt-4 max-w-md font-medium">Elevate your professional identity with our advanced AI-powered tools and global standards.</p>
            
            {profile && (
              <div className="mt-6 flex items-center gap-3">
                <span className="text-[10px] font-black uppercase tracking-widest text-neutral-400">Current Plan:</span>
                <span className={cn(
                  "px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest border-2",
                  profile.plan === 'free' ? "bg-neutral-50 text-neutral-400 border-neutral-100" : "bg-neutral-900 text-white border-neutral-900"
                )}>
                  {profile.plan}
                </span>
                {profile.status === 'suspended' && (
                  <span className="px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest bg-red-100 text-red-600 border-2 border-red-200">
                    Suspended
                  </span>
                )}
              </div>
            )}
          </div>
        </div>
        
        <div className="bg-white p-2 rounded-3xl border border-neutral-200 shadow-lg flex items-center gap-4 pr-6">
          <div className="w-12 h-12 bg-neutral-900 rounded-2xl flex items-center justify-center">
            <ShieldCheck className="w-6 h-6 text-white" />
          </div>
          <div>
            <p className="text-[9px] font-black text-neutral-400 uppercase tracking-widest">Secure Infrastructure</p>
            <p className="text-xs font-black text-neutral-900 uppercase">Bank-Grade Verification</p>
          </div>
        </div>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
        {/* Left Column: Plans & Instructions */}
        <div className="lg:col-span-7 space-y-12">
          {/* Plan Selection */}
          <section className="space-y-8">
            <div className="flex items-center justify-between">
              <h2 className="text-3xl font-black text-neutral-900 tracking-tight">Select Tier</h2>
              <div className="flex items-center gap-2 px-4 py-2 bg-blue-50 text-blue-600 rounded-full text-[10px] font-black uppercase tracking-widest">
                <Zap className="w-3 h-3" />
                Instant Activation
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 md:gap-6">
              {PLANS.map((plan) => (
                <button
                  key={plan.id}
                  onClick={() => setSelectedPlan(plan.id as any)}
                  className={cn(
                    "relative flex flex-col p-6 md:p-8 rounded-3xl border-2 transition-all text-left group overflow-hidden",
                    selectedPlan === plan.id 
                      ? "bg-neutral-900 text-white border-neutral-900 shadow-xl scale-[1.02] z-10" 
                      : "bg-white text-neutral-900 border-neutral-100 hover:border-neutral-300 hover:translate-y-[-2px]"
                  )}
                >
                  <div className={cn(
                    "w-10 h-10 rounded-xl flex items-center justify-center mb-4 md:mb-6 transition-colors",
                    selectedPlan === plan.id ? "bg-white/10" : plan.bg
                  )}>
                    <plan.icon className={cn("w-5 h-5", selectedPlan === plan.id ? "text-white" : plan.color)} />
                  </div>
                  <h3 className="font-black text-lg mb-1 uppercase tracking-tight">{plan.name}</h3>
                  <div className="flex items-baseline gap-1 mb-4 md:mb-6">
                    <span className="text-2xl font-black tracking-tighter">{plan.price}</span>
                    <span className="text-[9px] font-bold opacity-40 uppercase tracking-widest">/ Month</span>
                  </div>
                  
                  <ul className="space-y-3 mt-auto">
                    {plan.features.slice(0, 4).map((f, i) => (
                      <li key={i} className="flex items-start gap-3 text-[10px] font-bold uppercase tracking-wider opacity-60 leading-tight">
                        <CheckCircle2 className="w-3 h-3 flex-shrink-0 mt-0.5" />
                        {f}
                      </li>
                    ))}
                  </ul>

                  {selectedPlan === plan.id && (
                    <div className="absolute top-0 right-0 p-4">
                      <div className="w-2 h-2 bg-blue-500 rounded-full animate-ping" />
                    </div>
                  )}
                </button>
              ))}
            </div>
          </section>

          {/* Payment Instructions - Hardware Style */}
          <section className="bg-[#151619] text-white p-8 md:p-12 rounded-3xl md:rounded-[3rem] shadow-xl relative border border-white/5">
            <div className="absolute top-0 right-0 w-full h-full opacity-5 pointer-events-none">
              <div className="absolute top-10 right-10 w-48 h-48 border border-white rounded-full" />
              <div className="absolute top-20 right-20 w-48 h-48 border border-white rounded-full" />
            </div>
            
            <div className="relative z-10 space-y-8 md:space-y-12">
              <div className="flex items-center justify-between">
                <div className="space-y-1">
                  <h2 className="text-2xl md:text-3xl font-black tracking-tighter uppercase">Settlement <span className="text-neutral-600">Protocol.</span></h2>
                  <p className="text-neutral-500 text-[9px] md:text-xs font-bold uppercase tracking-[0.2em]">Direct Bank Transfer Instructions</p>
                </div>
                <div className="w-12 h-12 md:w-16 md:h-16 bg-white/5 rounded-2xl md:rounded-[2rem] border border-white/10 flex items-center justify-center">
                  <Banknote className="w-6 h-6 md:w-8 md:h-8 text-green-500" />
                </div>
              </div>

              {adminSettings ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8 md:gap-12">
                  <div className="space-y-6 md:space-y-8">
                    <div className="space-y-2 md:space-y-3">
                      <p className="text-neutral-600 text-[9px] font-black uppercase tracking-[0.3em]">Institutional Bank</p>
                      <div className="flex items-center justify-between bg-white/5 p-4 md:p-5 rounded-2xl md:rounded-3xl border border-white/10 hover:bg-white/10 transition-all group">
                        <p className="font-black text-lg md:text-xl tracking-tight">{adminSettings.bankName}</p>
                        <button onClick={() => copyToClipboard(adminSettings.bankName, 'Bank Name')} className="text-neutral-600 hover:text-white transition-colors">
                          <Copy className="w-4 h-4 md:w-5 md:h-5" />
                        </button>
                      </div>
                    </div>
                    <div className="space-y-2 md:space-y-3">
                      <p className="text-neutral-600 text-[9px] font-black uppercase tracking-[0.3em]">Account Identifier</p>
                      <div className="flex items-center justify-between bg-white/5 p-5 md:p-6 rounded-2xl md:rounded-3xl border border-white/10 hover:bg-white/10 transition-all group">
                        <p className="font-black text-2xl md:text-3xl tracking-tighter font-mono">{adminSettings.accountNumber}</p>
                        <button onClick={() => copyToClipboard(adminSettings.accountNumber, 'Account Number')} className="text-neutral-600 hover:text-white transition-colors">
                          <Copy className="w-5 h-5 md:w-6 md:h-6" />
                        </button>
                      </div>
                    </div>
                  </div>
                  <div className="space-y-6 md:space-y-8">
                    <div className="space-y-2 md:space-y-3">
                      <p className="text-neutral-600 text-[9px] font-black uppercase tracking-[0.3em]">Beneficiary Name</p>
                      <div className="flex items-center justify-between bg-white/5 p-4 md:p-5 rounded-2xl md:rounded-3xl border border-white/10 hover:bg-white/10 transition-all group">
                        <p className="font-black text-lg md:text-xl tracking-tight">{adminSettings.accountName}</p>
                        <button onClick={() => copyToClipboard(adminSettings.accountName, 'Account Name')} className="text-neutral-600 hover:text-white transition-colors">
                          <Copy className="w-4 h-4 md:w-5 md:h-5" />
                        </button>
                      </div>
                    </div>
                    <div className="p-6 md:p-8 bg-blue-600/10 rounded-2xl md:rounded-[2.5rem] border border-blue-500/20 space-y-3 md:space-y-4">
                      <div className="flex items-center gap-3">
                        <Info className="w-4 h-4 md:w-5 md:h-5 text-blue-400" />
                        <span className="text-[9px] font-black uppercase tracking-widest text-blue-400">Critical Note</span>
                      </div>
                      <p className="text-[11px] md:text-xs text-blue-100/60 leading-relaxed font-medium">
                        {adminSettings.instructions || "Please ensure the transfer description includes your registered email for faster verification. Processing typically takes 2-24 hours."}
                      </p>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="py-16 md:py-20 text-center bg-white/5 rounded-2xl md:rounded-[3rem] border border-white/10 border-dashed">
                  <AlertCircle className="w-10 h-10 md:w-12 md:h-12 text-neutral-700 mx-auto mb-4 md:mb-6" />
                  <p className="text-neutral-500 font-black uppercase tracking-[0.3em] text-[9px]">Awaiting Administrative Configuration</p>
                </div>
              )}
            </div>
          </section>
        </div>

        {/* Right Column: Submission & History */}
        <div className="lg:col-span-5 space-y-12">
          <form onSubmit={handleSubmitProof} className="bg-white p-8 md:p-12 rounded-3xl md:rounded-[3rem] border border-neutral-200 shadow-xl space-y-8 md:space-y-10 relative overflow-hidden">
            <div className="absolute top-0 right-0 w-24 h-24 bg-neutral-50 rounded-full -mr-12 -mt-12" />
            
            <div className="relative z-10 space-y-2">
              <div className="w-12 h-12 md:w-14 md:h-14 bg-neutral-900 rounded-2xl md:rounded-[2rem] flex items-center justify-center mb-4 md:mb-6">
                <Upload className="w-6 h-6 md:w-7 md:h-7 text-white" />
              </div>
              <h2 className="text-2xl md:text-3xl font-black text-neutral-900 tracking-tight uppercase">Verify <br /> <span className="text-neutral-400">Transaction.</span></h2>
              <p className="text-neutral-500 text-[9px] md:text-xs font-bold uppercase tracking-widest">Upload your digital receipt or screenshot.</p>
            </div>

            <div className="space-y-6 md:space-y-8">
              <div className="relative">
                <input 
                  type="file"
                  accept="image/*"
                  onChange={handleFileChange}
                  className="hidden"
                  id="proof-upload"
                />
                <label 
                  htmlFor="proof-upload"
                  className={cn(
                    "w-full flex flex-col items-center justify-center gap-4 md:gap-6 py-12 md:py-16 rounded-3xl md:rounded-[3rem] border-2 border-dashed transition-all cursor-pointer group relative overflow-hidden",
                    previewUrl ? "border-neutral-900 bg-neutral-50" : "border-neutral-200 hover:border-neutral-400 bg-neutral-50/50"
                  )}
                >
                  {previewUrl ? (
                    <div className="relative w-full px-8 md:px-12">
                      <motion.img 
                        initial={{ opacity: 0, scale: 0.9 }}
                        animate={{ opacity: 1, scale: 1 }}
                        src={previewUrl} 
                        alt="Preview" 
                        className="w-full h-48 md:h-64 object-contain rounded-2xl md:rounded-3xl shadow-lg" 
                      />
                      <div className="absolute -top-3 -right-3 bg-neutral-900 text-white p-2 rounded-full shadow-lg border-2 border-white">
                        <CheckCircle2 className="w-4 h-4" />
                      </div>
                      <p className="text-center text-[9px] text-neutral-400 mt-4 md:mt-6 font-black uppercase tracking-[0.2em]">Tap to replace image</p>
                    </div>
                  ) : (
                    <>
                      <div className="w-16 h-16 bg-white rounded-2xl shadow-md border border-neutral-100 flex items-center justify-center group-hover:scale-110 transition-transform duration-500">
                        <Upload className="w-8 h-8 text-neutral-300" />
                      </div>
                      <div className="text-center px-6 md:px-8">
                        <p className="text-lg md:text-xl font-black text-neutral-900 uppercase tracking-tight">Drop Receipt</p>
                        <p className="text-[9px] text-neutral-400 mt-1 md:mt-2 font-bold uppercase tracking-widest">PNG, JPG or PDF (MAX 5MB)</p>
                      </div>
                    </>
                  )}
                </label>
              </div>

              <button 
                type="submit"
                disabled={uploading}
                className={cn(
                  "w-full py-4 md:py-6 rounded-2xl md:rounded-[2rem] font-black uppercase tracking-widest transition-all flex items-center justify-center gap-3 md:gap-4 shadow-lg group",
                  (!selectedFile || !selectedPlan) 
                    ? "bg-neutral-100 text-neutral-400 cursor-not-allowed" 
                    : "bg-neutral-900 text-white hover:bg-neutral-800 shadow-neutral-200"
                )}
              >
                {uploading ? (
                  <Loader2 className="w-5 h-5 md:w-6 md:h-6 animate-spin" />
                ) : (
                  <>
                    <Send className="w-4 h-4 md:w-5 md:h-5 group-hover:translate-x-1 group-hover:-translate-y-1 transition-transform" />
                    Initiate Verification
                  </>
                )}
              </button>
              
              {(!selectedFile || !selectedPlan) && !uploading && (
                <p className="text-center text-[9px] text-red-500 font-bold uppercase tracking-widest animate-pulse">
                  {!selectedPlan ? "Select a plan above" : "Upload a screenshot"}
                </p>
              )}
            </div>
          </form>

          {/* Recent History - Minimalist List */}
          <section className="space-y-8">
            <div className="flex items-center justify-between px-4">
              <h3 className="text-xl font-black text-neutral-900 uppercase tracking-tight flex items-center gap-3">
                <History className="w-5 h-5 text-neutral-400" />
                Audit Log
              </h3>
              <span className="text-[10px] font-black text-neutral-400 uppercase tracking-[0.3em]">{proofs.length} Records</span>
            </div>
            
            <div className="space-y-4">
              {proofs.length === 0 ? (
                <div className="text-center py-20 bg-neutral-50 rounded-[3rem] border border-dashed border-neutral-200">
                  <p className="text-[10px] text-neutral-400 font-black uppercase tracking-[0.3em]">No historical data found</p>
                </div>
              ) : (
                proofs.map((proof, i) => (
                  <motion.div 
                    key={proof.id}
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: i * 0.1 }}
                    className="bg-white p-4 md:p-6 rounded-2xl md:rounded-[2rem] border border-neutral-100 shadow-sm flex items-center justify-between group hover:shadow-md transition-all"
                  >
                    <div className="flex items-center gap-4 md:gap-6">
                      <a 
                        href={proof.screenshotUrl} 
                        target="_blank" 
                        rel="noopener noreferrer"
                        className="w-12 h-12 md:w-16 md:h-16 bg-neutral-50 rounded-xl md:rounded-2xl overflow-hidden flex items-center justify-center hover:opacity-80 transition-opacity border border-neutral-100 shadow-inner"
                      >
                        <img src={proof.screenshotUrl} alt="Proof" className="w-full h-full object-cover" />
                      </a>
                      <div>
                        <div className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-3">
                          <p className="text-xs md:text-sm font-black text-neutral-900 uppercase tracking-tight">{proof.plan} Tier</p>
                          <div className="hidden sm:block w-1 h-1 bg-neutral-200 rounded-full" />
                          <p className="text-[9px] text-neutral-400 font-bold uppercase tracking-widest">ID: {proof.id?.slice(-6)}</p>
                        </div>
                        <p className="text-[9px] text-neutral-400 font-bold uppercase tracking-widest mt-0.5 opacity-60">
                          {new Date(proof.createdAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}
                        </p>
                      </div>
                    </div>
                    <div className={cn(
                      "flex items-center gap-1.5 md:gap-2 px-3 md:px-5 py-1.5 md:py-2.5 rounded-full text-[8px] md:text-[9px] font-black uppercase tracking-[0.2em] shadow-sm",
                      proof.status === 'pending' && "bg-orange-50 text-orange-600 border border-orange-100",
                      proof.status === 'approved' && "bg-green-50 text-green-600 border border-green-100",
                      proof.status === 'rejected' && "bg-red-50 text-red-600 border border-red-100"
                    )}>
                      {proof.status === 'pending' && <Clock className="w-2.5 h-2.5 md:w-3 md:h-3" />}
                      {proof.status === 'approved' && <CheckCircle2 className="w-2.5 h-2.5 md:w-3 md:h-3" />}
                      {proof.status === 'rejected' && <AlertCircle className="w-2.5 h-2.5 md:w-3 md:h-3" />}
                      {proof.status}
                    </div>
                  </motion.div>
                ))
              )}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
