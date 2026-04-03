import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { 
  UserCircle, 
  Globe, 
  Linkedin, 
  Github, 
  Twitter, 
  Instagram, 
  Link as LinkIcon,
  Palette,
  Eye,
  Save,
  QrCode,
  Share2,
  Sparkles,
  Upload,
  MapPin,
  Info,
  Briefcase,
  Code,
  Trophy,
  Plus,
  Trash2
} from 'lucide-react';
import { db, auth } from '../lib/firebase';
import { doc, getDoc, setDoc, query, collection, where, getDocs, updateDoc } from 'firebase/firestore';
import { updateProfile } from 'firebase/auth';
import { DigitalProfile } from '../types';
import { toast } from 'sonner';
import QRCode from 'qrcode';
import { handleFirestoreError, OperationType } from '../lib/firestoreErrors';
import { cn } from '../lib/utils';
import { SubscriptionGate } from '../components/SubscriptionGate';
import { useAuth } from '../hooks/useAuth';
import { useUsage } from '../hooks/useUsage';

export function ProfileGenerator() {
  const { profile: userProfile, loading: authLoading } = useAuth();
  const { incrementUsage } = useUsage();
  const [profile, setProfile] = useState<DigitalProfile>({
    uid: auth.currentUser?.uid || '',
    username: '',
    displayName: auth.currentUser?.displayName || '',
    bio: '',
    location: 'Lagos, Nigeria',
    socialLinks: {},
    workAddress: '',
    workDetails: '',
    skills: [],
    experience: [],
    theme: {
      primaryColor: '#000000',
      backgroundColor: '#f9fafb',
      fontFamily: 'Inter',
    },
    isPublic: true,
    createdAt: new Date().toISOString(),
  });
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [qrCodeUrl, setQrCodeUrl] = useState('');

  useEffect(() => {
    const fetchProfile = async () => {
      if (!auth.currentUser) return;
      
      // Ensure profile has the correct UID
      setProfile(prev => ({ ...prev, uid: auth.currentUser!.uid }));

      const q = query(collection(db, 'profiles'), where('uid', '==', auth.currentUser.uid));
      const querySnapshot = await getDocs(q);
      if (!querySnapshot.empty) {
        setProfile(querySnapshot.docs[0].data() as DigitalProfile);
      }
      setLoading(false);
    };
    fetchProfile();
  }, []);

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !auth.currentUser) return;

    if (file.size > 2 * 1024 * 1024) {
      toast.error("Image must be less than 2MB");
      return;
    }

    setUploading(true);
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

      // Update Auth Profile
      await updateProfile(auth.currentUser, { photoURL: downloadUrl });
      
      // Update Firestore User Profile
      await updateDoc(doc(db, 'users', auth.currentUser.uid), { photoURL: downloadUrl });
      
      toast.success("Profile photo updated!");
    } catch (error) {
      console.error("Error uploading photo:", error);
      toast.error("Failed to upload photo");
    } finally {
      setUploading(false);
    }
  };

  const handleSave = async () => {
    try {
      const docId = profile.id || `${auth.currentUser?.uid}_profile`;
      await setDoc(doc(db, 'profiles', docId), { ...profile, id: docId });
      toast.success('Profile saved successfully!');
      await incrementUsage('profile');
      
      const url = `${window.location.origin}/p/${profile.username}`;
      const qr = await QRCode.toDataURL(url);
      setQrCodeUrl(qr);
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `profiles/${profile.id || 'new'}`);
    }
  };

  const handleSocialChange = (key: keyof DigitalProfile['socialLinks'], value: string) => {
    setProfile(prev => ({
      ...prev,
      socialLinks: { ...prev.socialLinks, [key]: value }
    }));
  };

  if (loading) return <div>Loading...</div>;

  return (
    <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8 md:gap-12 px-4 pb-20">
      {/* Editor */}
      <div className="lg:col-span-7 space-y-8">
        <header className="space-y-4">
          <motion.div 
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-neutral-900 text-white text-[10px] font-bold uppercase tracking-[0.2em]"
          >
            <Sparkles className="w-3 h-3 text-yellow-400" />
            Digital Identity Synthesis
          </motion.div>
          <h1 className="text-xl md:text-5xl font-bold tracking-tighter text-neutral-900 font-display leading-tight">
            Refine Your <br className="hidden md:block" />Digital Presence
          </h1>
          <p className="text-[8px] md:text-base text-neutral-500 max-w-md leading-relaxed">
            Craft a beautiful, high-impact digital profile that resonates across all platforms.
          </p>
        </header>

        <div className="bg-white p-6 md:p-10 rounded-[2.5rem] border border-neutral-200 shadow-sm space-y-10">
          <div className="space-y-8">
            <div className="flex flex-col md:flex-row gap-8 items-start">
              <div className="relative group w-32 h-32 md:w-40 md:h-40 shrink-0">
                <div className="w-full h-full bg-neutral-50 rounded-[2rem] md:rounded-[3rem] border-2 border-dashed border-neutral-200 overflow-hidden flex items-center justify-center transition-all group-hover:border-neutral-900 group-hover:bg-white shadow-sm">
                  {uploading ? (
                    <div className="w-full h-full flex items-center justify-center bg-neutral-50">
                      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-neutral-900"></div>
                    </div>
                  ) : (
                    <img 
                      src={auth.currentUser?.photoURL || `https://ui-avatars.com/api/?name=${auth.currentUser?.displayName}`} 
                      alt="Profile" 
                      className="w-full h-full object-cover transition-transform group-hover:scale-105" 
                      referrerPolicy="no-referrer"
                    />
                  )}
                </div>
                <label 
                  htmlFor="photo-upload"
                  className="absolute inset-0 flex items-center justify-center bg-neutral-900/80 text-white opacity-0 group-hover:opacity-100 rounded-[2rem] md:rounded-[3rem] transition-all cursor-pointer backdrop-blur-sm"
                >
                  <div className="flex flex-col items-center gap-2">
                    <Upload className="w-6 h-6" />
                    <span className="text-[9px] font-bold uppercase tracking-widest">Update Photo</span>
                  </div>
                </label>
                <input 
                  type="file"
                  id="photo-upload"
                  accept="image/*"
                  onChange={handlePhotoUpload}
                  className="hidden"
                />
              </div>

              <div className="flex-1 space-y-6 w-full">
                <div className="space-y-2">
                  <label className="text-[8px] md:text-[10px] font-bold uppercase tracking-[0.2em] text-neutral-400 ml-1">Display Name</label>
                  <input 
                    value={profile.displayName}
                    onChange={(e) => setProfile(prev => ({ ...prev, displayName: e.target.value }))}
                    className="w-full px-4 py-3 md:px-6 md:py-4 rounded-2xl bg-neutral-50 border border-neutral-100 outline-none focus:ring-4 focus:ring-neutral-900/5 focus:border-neutral-900 transition-all font-bold text-neutral-900 text-[8px] md:text-sm"
                    placeholder="e.g. Olawale Adeyemi"
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-[8px] md:text-[10px] font-bold uppercase tracking-[0.2em] text-neutral-400 ml-1">Username</label>
                  <div className="flex items-center gap-2 px-4 py-3 md:px-6 md:py-4 bg-neutral-50 rounded-2xl border border-neutral-100 focus-within:ring-4 focus-within:ring-neutral-900/5 focus-within:border-neutral-900 transition-all">
                    <span className="text-neutral-400 font-medium text-[8px] md:text-sm">emygen.pro/p/</span>
                    <input 
                      value={profile.username}
                      onChange={(e) => setProfile(prev => ({ ...prev, username: e.target.value }))}
                      className="bg-transparent outline-none flex-1 font-bold text-neutral-900 text-[8px] md:text-sm"
                      placeholder="yourname"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-[8px] md:text-[10px] font-bold uppercase tracking-[0.2em] text-neutral-400 ml-1">Location</label>
                  <input 
                    value={profile.location}
                    onChange={(e) => setProfile(prev => ({ ...prev, location: e.target.value }))}
                    className="w-full px-4 py-3 md:px-6 md:py-4 rounded-2xl bg-neutral-50 border border-neutral-100 outline-none focus:ring-4 focus:ring-neutral-900/5 focus:border-neutral-900 transition-all font-medium text-neutral-900 text-[8px] md:text-sm"
                    placeholder="e.g. Lagos, Nigeria"
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-[8px] md:text-[10px] font-bold uppercase tracking-[0.2em] text-neutral-400 ml-1">Professional Narrative</label>
                  <textarea 
                    value={profile.bio}
                    onChange={(e) => setProfile(prev => ({ ...prev, bio: e.target.value }))}
                    className="w-full px-4 py-3 md:px-6 md:py-4 rounded-[1.5rem] bg-neutral-50 border border-neutral-100 outline-none focus:ring-4 focus:ring-neutral-900/5 focus:border-neutral-900 transition-all h-24 md:h-32 resize-none font-medium text-[8px] md:text-sm leading-relaxed"
                    placeholder="e.g. Senior Software Engineer with 5+ years of experience building scalable solutions in the Fintech sector..."
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <label className="text-[8px] md:text-[10px] font-bold uppercase tracking-[0.2em] text-neutral-400 ml-1">Work Address (Optional)</label>
                    <input 
                      value={profile.workAddress || ''}
                      onChange={(e) => setProfile(prev => ({ ...prev, workAddress: e.target.value }))}
                      className="w-full px-4 py-3 md:px-6 md:py-4 rounded-2xl bg-neutral-50 border border-neutral-100 outline-none focus:ring-4 focus:ring-neutral-900/5 focus:border-neutral-900 transition-all font-medium text-neutral-900 text-[8px] md:text-sm"
                      placeholder="Full physical or business address"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-[8px] md:text-[10px] font-bold uppercase tracking-[0.2em] text-neutral-400 ml-1">Other Work Details (Optional)</label>
                    <input 
                      value={profile.workDetails || ''}
                      onChange={(e) => setProfile(prev => ({ ...prev, workDetails: e.target.value }))}
                      className="w-full px-4 py-3 md:px-6 md:py-4 rounded-2xl bg-neutral-50 border border-neutral-100 outline-none focus:ring-4 focus:ring-neutral-900/5 focus:border-neutral-900 transition-all font-medium text-neutral-900 text-[8px] md:text-sm"
                      placeholder="Additional professional context"
                    />
                  </div>
                </div>

                {/* Skills */}
                <div className="space-y-4">
                  <label className="text-[8px] md:text-[10px] font-bold uppercase tracking-[0.2em] text-neutral-400 ml-1">Core Competencies</label>
                  <div className="flex flex-wrap gap-2">
                    {(profile.skills || []).map((skill, index) => (
                      <div key={index} className="flex items-center gap-2 px-3 py-1.5 bg-neutral-900 text-white rounded-full text-[10px] font-bold">
                        {skill}
                        <button onClick={() => setProfile(prev => ({ ...prev, skills: prev.skills?.filter((_, i) => i !== index) }))}>
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    ))}
                    <input 
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          const val = e.currentTarget.value.trim();
                          if (val) {
                            setProfile(prev => ({ ...prev, skills: [...(prev.skills || []), val] }));
                            e.currentTarget.value = '';
                          }
                        }
                      }}
                      className="px-4 py-1.5 rounded-full bg-neutral-50 border border-neutral-100 outline-none text-[10px] font-bold w-32"
                      placeholder="+ Add Skill"
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Professional Experience */}
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <h3 className="text-[8px] md:text-[10px] font-bold uppercase tracking-[0.3em] text-neutral-300 ml-1">Professional Trajectory</h3>
              <button 
                onClick={() => setProfile(prev => ({ 
                  ...prev, 
                  experience: [...(prev.experience || []), { company: '', role: '', period: '', description: '' }] 
                }))}
                className="flex items-center gap-2 text-[8px] md:text-[10px] font-bold text-neutral-900 uppercase tracking-widest"
              >
                <Plus className="w-3 h-3" /> Add Experience
              </button>
            </div>
            <div className="space-y-4">
              {(profile.experience || []).map((exp, index) => (
                <div key={index} className="p-6 bg-neutral-50 rounded-3xl border border-neutral-100 space-y-4 relative group">
                  <button 
                    onClick={() => setProfile(prev => ({ ...prev, experience: prev.experience?.filter((_, i) => i !== index) }))}
                    className="absolute top-4 right-4 p-2 text-neutral-400 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-all"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <input 
                      value={exp.company}
                      onChange={(e) => {
                        const newExp = [...(profile.experience || [])];
                        newExp[index].company = e.target.value;
                        setProfile(prev => ({ ...prev, experience: newExp }));
                      }}
                      placeholder="Company"
                      className="bg-white px-4 py-2 rounded-xl border border-neutral-200 text-xs font-bold"
                    />
                    <input 
                      value={exp.role}
                      onChange={(e) => {
                        const newExp = [...(profile.experience || [])];
                        newExp[index].role = e.target.value;
                        setProfile(prev => ({ ...prev, experience: newExp }));
                      }}
                      placeholder="Role"
                      className="bg-white px-4 py-2 rounded-xl border border-neutral-200 text-xs font-bold"
                    />
                    <input 
                      value={exp.period}
                      onChange={(e) => {
                        const newExp = [...(profile.experience || [])];
                        newExp[index].period = e.target.value;
                        setProfile(prev => ({ ...prev, experience: newExp }));
                      }}
                      placeholder="Period (e.g. 2020 - Present)"
                      className="bg-white px-4 py-2 rounded-xl border border-neutral-200 text-xs font-bold"
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-6">
            <h3 className="text-[8px] md:text-[10px] font-bold uppercase tracking-[0.3em] text-neutral-300 ml-1">Visual Protocol</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <label className="text-[8px] md:text-[10px] font-bold uppercase tracking-[0.2em] text-neutral-400 ml-1">Signature Color</label>
                <div className="flex items-center gap-4 p-4 bg-neutral-50 rounded-2xl border border-neutral-100">
                  <input 
                    type="color" 
                    value={profile.theme.primaryColor}
                    onChange={(e) => setProfile(prev => ({ ...prev, theme: { ...prev.theme, primaryColor: e.target.value } }))}
                    className="w-12 h-12 rounded-xl cursor-pointer border-none bg-transparent"
                  />
                  <input 
                    value={profile.theme.primaryColor}
                    onChange={(e) => setProfile(prev => ({ ...prev, theme: { ...prev.theme, primaryColor: e.target.value } }))}
                    className="flex-1 bg-transparent text-xs font-bold uppercase tracking-widest outline-none"
                  />
                </div>
              </div>
              <div className="space-y-2">
                <label className="text-[8px] md:text-[10px] font-bold uppercase tracking-[0.2em] text-neutral-400 ml-1">Canvas Background</label>
                <div className="flex items-center gap-4 p-4 bg-neutral-50 rounded-2xl border border-neutral-100">
                  <input 
                    type="color" 
                    value={profile.theme.backgroundColor}
                    onChange={(e) => setProfile(prev => ({ ...prev, theme: { ...prev.theme, backgroundColor: e.target.value } }))}
                    className="w-12 h-12 rounded-xl cursor-pointer border-none bg-transparent"
                  />
                  <input 
                    value={profile.theme.backgroundColor}
                    onChange={(e) => setProfile(prev => ({ ...prev, theme: { ...prev.theme, backgroundColor: e.target.value } }))}
                    className="flex-1 bg-transparent text-xs font-bold uppercase tracking-widest outline-none"
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="space-y-6">
            <h3 className="text-[8px] md:text-[10px] font-bold uppercase tracking-[0.3em] text-neutral-300 ml-1">Social Ecosystem</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {[
                { key: 'linkedin', icon: Linkedin, placeholder: 'LinkedIn URL' },
                { key: 'github', icon: Github, placeholder: 'GitHub URL' },
                { key: 'twitter', icon: Twitter, placeholder: 'Twitter/X URL' },
                { key: 'instagram', icon: Instagram, placeholder: 'Instagram URL' },
                { key: 'whatsapp', icon: LinkIcon, placeholder: 'WhatsApp Number' },
                { key: 'tiktok', icon: LinkIcon, placeholder: 'TikTok URL' },
                { key: 'youtube', icon: LinkIcon, placeholder: 'YouTube Channel' },
                { key: 'website', icon: LinkIcon, placeholder: 'Portfolio Website' },
              ].map((social) => (
                <div key={social.key} className="flex items-center gap-4 px-4 py-3 md:px-5 md:py-3.5 bg-neutral-50 rounded-2xl border border-neutral-100 focus-within:ring-4 focus-within:ring-neutral-900/5 focus-within:border-neutral-900 transition-all">
                  <social.icon className="w-3 h-3 md:w-4 md:h-4 text-neutral-400" />
                  <input 
                    value={profile.socialLinks[social.key as keyof DigitalProfile['socialLinks']] || ''}
                    onChange={(e) => handleSocialChange(social.key as any, e.target.value)}
                    className="bg-transparent outline-none flex-1 text-[8px] md:text-xs font-bold text-neutral-900"
                    placeholder={social.placeholder}
                  />
                </div>
              ))}
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6 pt-8 border-t border-neutral-100">
            <div className="flex items-center gap-4">
              <div className={cn(
                "w-12 h-12 rounded-2xl flex items-center justify-center transition-all shadow-sm",
                profile.isPublic ? "bg-green-50 text-green-600" : "bg-neutral-50 text-neutral-400"
              )}>
                <Globe className="w-6 h-6" />
              </div>
              <div className="space-y-0.5">
                <p className="text-xs md:text-sm font-bold text-neutral-900">Visibility Protocol</p>
                <p className="text-[7px] md:text-[9px] uppercase tracking-[0.2em] font-bold text-neutral-400">
                  {profile.isPublic ? 'Public Access' : 'Private Access'}
                </p>
              </div>
              <button 
                onClick={() => setProfile(prev => ({ ...prev, isPublic: !prev.isPublic }))}
                className={cn(
                  "w-12 h-6 rounded-full transition-all relative ml-2 shadow-inner",
                  profile.isPublic ? "bg-neutral-900" : "bg-neutral-200"
                )}
              >
                <div className={cn(
                  "absolute top-1 w-4 h-4 bg-white rounded-full transition-all shadow-md",
                  profile.isPublic ? "left-7" : "left-1"
                )} />
              </button>
            </div>
            <SubscriptionGate profile={userProfile} loading={authLoading} feature="Profile Saving" minPlan="basic" service="profile">
              <button 
                onClick={handleSave}
                className="w-full sm:w-auto flex items-center justify-center gap-3 px-6 py-3 md:px-10 md:py-4 bg-neutral-900 text-white rounded-[1.5rem] text-[8px] md:text-[10px] font-bold uppercase tracking-[0.2em] hover:bg-neutral-800 transition-all shadow-xl shadow-neutral-900/10"
              >
                <Save className="w-4 h-4 md:w-5 md:h-5" />
                Synchronize Profile
              </button>
            </SubscriptionGate>
          </div>
        </div>
      </div>

      {/* Preview */}
      <div className="lg:col-span-5">
        <div className="sticky top-8 space-y-8">
          <div className="flex items-center justify-between px-6">
            <h2 className="text-[10px] font-bold uppercase tracking-[0.3em] text-neutral-400">Live Synthesis Preview</h2>
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
              <span className="text-[10px] font-bold uppercase tracking-widest text-neutral-400">Active</span>
            </div>
          </div>

          <div className="bg-neutral-950 rounded-[3rem] md:rounded-[4rem] p-1 overflow-hidden shadow-3xl shadow-neutral-900/40 relative group">
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_0%,rgba(255,255,255,0.05),transparent_50%)] pointer-events-none" />
            
            <div className="h-[600px] md:h-[750px] overflow-y-auto custom-scrollbar bg-neutral-900/50 backdrop-blur-xl p-6 md:p-10 space-y-10 md:space-y-12 relative">
              <div className="absolute top-6 right-6">
                <div className={cn(
                  "px-3 py-1 rounded-full text-[8px] font-bold uppercase tracking-widest shadow-2xl border border-white/10",
                  profile.isPublic ? "bg-green-500/20 text-green-400" : "bg-neutral-800 text-neutral-500"
                )}>
                  {profile.isPublic ? 'Public' : 'Private'}
                </div>
              </div>

              <div className="text-center space-y-6 md:space-y-8 pt-4">
                <div className="relative group w-32 h-32 md:w-40 md:h-40 mx-auto">
                  <div className="w-full h-full bg-neutral-800 rounded-[2.5rem] md:rounded-[3.5rem] border-4 border-white/5 shadow-2xl overflow-hidden relative">
                    {uploading ? (
                      <div className="w-full h-full flex items-center justify-center bg-neutral-800">
                        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-white"></div>
                      </div>
                    ) : (
                      <img 
                        src={auth.currentUser?.photoURL || `https://ui-avatars.com/api/?name=${auth.currentUser?.displayName}`} 
                        alt="" 
                        className="w-full h-full object-cover grayscale hover:grayscale-0 transition-all duration-700" 
                        referrerPolicy="no-referrer"
                      />
                    )}
                  </div>
                </div>

                <div className="space-y-2">
                  <h3 className="text-lg md:text-3xl font-bold text-white font-display tracking-tighter leading-none">
                    {profile.displayName || auth.currentUser?.displayName || 'Identity Name'}
                  </h3>
                  <div className="flex flex-col items-center gap-1">
                    <p className="text-[10px] md:text-base text-neutral-500 font-medium">@{profile.username || 'username'}</p>
                    {profile.location && (
                      <div className="flex items-center gap-1 text-[8px] md:text-[10px] text-neutral-600 font-bold uppercase tracking-widest">
                        <Globe className="w-2 h-2 md:w-3 md:h-3" />
                        {profile.location}
                      </div>
                    )}
                  </div>
                </div>

                <div className="space-y-4">
                  <div className="h-px w-12 bg-neutral-800 mx-auto" />
                  <p className="text-[10px] md:text-sm text-neutral-400 leading-relaxed font-medium italic max-w-[280px] mx-auto">
                    "{profile.bio || 'Your professional narrative will manifest here...'}"
                  </p>
                  <div className="h-px w-12 bg-neutral-800 mx-auto" />
                </div>

                {/* Professional Sections in Preview */}
                <div className="space-y-8 text-left">
                  {profile.skills && profile.skills.length > 0 && (
                    <div className="space-y-3">
                      <h4 className="text-[8px] font-bold uppercase tracking-[0.3em] text-neutral-600">Expertise</h4>
                      <div className="flex flex-wrap gap-2">
                        {profile.skills.map((skill, i) => (
                          <span key={i} className="px-3 py-1 bg-white/5 border border-white/10 rounded-full text-[9px] font-bold text-neutral-300">
                            {skill}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {profile.experience && profile.experience.length > 0 && (
                    <div className="space-y-4">
                      <h4 className="text-[8px] font-bold uppercase tracking-[0.3em] text-neutral-600">Trajectory</h4>
                      <div className="space-y-4">
                        {profile.experience.map((exp, i) => (
                          <div key={i} className="space-y-1">
                            <p className="text-xs font-bold text-white">{exp.role}</p>
                            <p className="text-[10px] text-neutral-400">{exp.company} • {exp.period}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {(profile.workAddress || profile.workDetails) && (
                    <div className="space-y-4 pt-4 border-t border-white/5">
                      <h4 className="text-[8px] font-bold uppercase tracking-[0.3em] text-neutral-600">Work Context</h4>
                      <div className="space-y-2">
                        {profile.workAddress && (
                          <div className="flex items-start gap-2 text-[10px] text-neutral-400">
                            <MapPin className="w-3 h-3 shrink-0 mt-0.5" />
                            <span>{profile.workAddress}</span>
                          </div>
                        )}
                        {profile.workDetails && (
                          <div className="flex items-start gap-2 text-[10px] text-neutral-400">
                            <Info className="w-3 h-3 shrink-0 mt-0.5" />
                            <span>{profile.workDetails}</span>
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              </div>

              <div className="space-y-3 md:space-y-4">
                {Object.entries(profile.socialLinks).map(([key, value]) => value && (
                  <a 
                    key={key} 
                    href={value} 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="flex items-center justify-between px-5 py-4 md:px-6 md:py-5 bg-white/5 hover:bg-white/10 rounded-2xl md:rounded-[1.5rem] border border-white/5 shadow-xl text-[10px] md:text-sm font-bold text-white uppercase tracking-widest transition-all group"
                  >
                    <span className="flex items-center gap-3">
                      {key === 'linkedin' && <Linkedin className="w-4 h-4 text-neutral-400 group-hover:text-white" />}
                      {key === 'github' && <Github className="w-4 h-4 text-neutral-400 group-hover:text-white" />}
                      {key === 'twitter' && <Twitter className="w-4 h-4 text-neutral-400 group-hover:text-white" />}
                      {key === 'instagram' && <Instagram className="w-4 h-4 text-neutral-400 group-hover:text-white" />}
                      {key === 'website' && <Globe className="w-4 h-4 text-neutral-400 group-hover:text-white" />}
                      {key}
                    </span>
                    <Share2 className="w-3.5 h-3.5 text-neutral-600 group-hover:text-white transition-colors" />
                  </a>
                ))}
              </div>

              <div className="pt-12 text-center space-y-4">
                <div className="w-10 h-10 bg-white/5 rounded-xl flex items-center justify-center mx-auto border border-white/5">
                  <Sparkles className="w-5 h-5 text-white/40" />
                </div>
                <p className="text-[9px] uppercase tracking-[0.4em] font-bold text-neutral-600">Neural Identity Engine</p>
              </div>
            </div>
          </div>

          {qrCodeUrl && (
            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-white p-6 md:p-8 rounded-[2.5rem] border border-neutral-200 shadow-xl flex items-center gap-6 md:gap-8"
            >
              <div className="bg-neutral-50 p-3 rounded-2xl border border-neutral-100 shadow-inner">
                <img src={qrCodeUrl} alt="QR Code" className="w-20 h-20 md:w-24 md:h-24 mix-blend-multiply" />
              </div>
              <div className="flex-1 space-y-3">
                <div className="space-y-1">
                  <h4 className="text-sm font-bold text-neutral-900 uppercase tracking-tight">Share Identity</h4>
                  <p className="text-[10px] text-neutral-500 font-medium leading-relaxed">Scan to access your digital profile ecosystem instantly.</p>
                </div>
                <button 
                  onClick={() => {
                    navigator.clipboard.writeText(`${window.location.origin}/p/${profile.username}`);
                    toast.success('Link copied to clipboard!');
                  }}
                  className="flex items-center gap-2 text-[10px] font-bold text-neutral-900 uppercase tracking-widest hover:text-neutral-600 transition-colors"
                >
                  <Share2 className="w-3.5 h-3.5" />
                  Copy Protocol Link
                </button>
              </div>
            </motion.div>
          )}
        </div>
      </div>
    </div>
  );
}
