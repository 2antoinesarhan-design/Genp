import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { doc, getDoc, collection, query, where, getDocs } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { Loader2, User, Mail, Phone, Globe, Linkedin, Github, Twitter, Instagram, Briefcase, MapPin, Calendar, Sparkles, Zap, Info, Code, Trophy } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from '../lib/utils';

export function PublicProfile() {
  const { id } = useParams<{ id: string }>();
  const [loading, setLoading] = useState(true);
  const [profileData, setProfileData] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchData = async () => {
      if (!id) return;
      try {
        // Try fetching by username first
        const q = query(collection(db, 'profiles'), where('username', '==', id));
        const querySnapshot = await getDocs(q);
        
        if (!querySnapshot.empty) {
          setProfileData({ type: 'profile', ...querySnapshot.docs[0].data() });
        } else {
          // Try fetching by UID or document ID
          const docSnap = await getDoc(doc(db, 'profiles', id));
          if (docSnap.exists()) {
            setProfileData({ type: 'profile', ...docSnap.data() });
          } else {
            // Try fetching from codes collection if it's a saved AI profile
            const codeSnap = await getDoc(doc(db, 'codes', id));
            if (codeSnap.exists()) {
              const data = codeSnap.data();
              if (data.metadata?.profileData || data.metadata?.cvData) {
                setProfileData({ 
                  type: data.metadata?.cvData ? 'cv' : 'profile',
                  ...data.metadata?.profileData,
                  ...data.metadata?.cvData,
                  title: data.label,
                  content: data.content
                });
              } else {
                setError("Profile not found");
              }
            } else {
              setError("Profile not found");
            }
          }
        }
      } catch (err) {
        console.error("Error fetching profile:", err);
        setError("Failed to load profile");
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [id]);

  if (loading) {
    return (
      <div className="min-h-screen bg-neutral-50 flex flex-col items-center justify-center p-6">
        <Loader2 className="w-12 h-12 text-neutral-900 animate-spin mb-4" />
        <p className="text-neutral-500 font-bold uppercase tracking-widest text-xs">Loading Digital Profile...</p>
      </div>
    );
  }

  if (error || !profileData) {
    return (
      <div className="min-h-screen bg-neutral-50 flex flex-col items-center justify-center p-6 text-center">
        <div className="w-20 h-20 bg-red-50 rounded-full flex items-center justify-center mb-6">
          <User className="w-10 h-10 text-red-500" />
        </div>
        <h1 className="text-2xl font-black text-neutral-900 mb-2">Profile Not Found</h1>
        <p className="text-neutral-500 mb-8 max-w-md">The digital profile you're looking for doesn't exist or has been moved.</p>
        <button 
          onClick={() => window.location.href = '/'}
          className="px-8 py-3 bg-neutral-900 text-white rounded-2xl font-bold"
        >
          Go to Homepage
        </button>
      </div>
    );
  }

  const data = profileData;
  const qrCode = `https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(window.location.href)}`;

  const primaryColor = data.theme?.primaryColor || '#ffffff';
  const backgroundColor = data.theme?.backgroundColor || '#000000';

  return (
    <div className="min-h-screen text-white font-sans selection:bg-white selection:text-black overflow-x-hidden" style={{ backgroundColor }}>
      {/* Dynamic Background */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden opacity-20">
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[1000px] h-[1000px] rounded-full blur-[120px] -translate-y-1/2" style={{ backgroundColor: primaryColor + '20' }} />
      </div>

      <div className="relative z-10">
        {/* Navigation / Header */}
        <nav className="p-8 flex justify-between items-center max-w-7xl mx-auto">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full flex items-center justify-center" style={{ backgroundColor: primaryColor }}>
              <Zap className="w-6 h-6 text-black fill-black" />
            </div>
            <span className="font-display font-black tracking-tighter text-xl uppercase">AI.Identity</span>
          </div>
          <div className="flex items-center gap-6">
            <a href={`mailto:${data.email}`} className="text-xs font-black uppercase tracking-[0.2em] hover:text-neutral-400 transition-colors">Contact</a>
            <button onClick={() => window.print()} className="px-6 py-2 bg-white text-black rounded-full text-xs font-black uppercase tracking-widest hover:scale-105 transition-all">
              Download CV
            </button>
          </div>
        </nav>

        <main className="max-w-7xl mx-auto px-8 py-12 md:py-24 space-y-32">
          {/* Hero Section - Editorial Style */}
          <section className="grid grid-cols-1 lg:grid-cols-12 gap-16 items-center">
            <div className="lg:col-span-7 space-y-12">
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="space-y-6"
              >
                <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/5 border border-white/10 text-white text-[10px] font-black uppercase tracking-[0.2em]">
                  <Sparkles className="w-3 h-3 text-yellow-400" />
                  Verified Digital Identity
                </div>
                <h1 className="text-4xl md:text-9xl font-black tracking-tighter leading-[0.85] font-display">
                  {data.displayName || data.name || data.title || 'Professional'}
                </h1>
                <div className="flex flex-col gap-2">
                  <p className="text-lg md:text-3xl text-neutral-400 font-medium max-w-2xl leading-tight">
                    {data.title || data.bio || data.summary?.substring(0, 100) || 'Professional Identity'}
                  </p>
                  {data.location && (
                    <div className="flex items-center gap-2 text-xs md:text-sm font-black uppercase tracking-[0.2em] text-neutral-500">
                      <MapPin className="w-3 h-3 md:w-4 md:h-4" />
                      {data.location}
                    </div>
                  )}
                </div>
              </motion.div>

              <motion.div 
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2 }}
                className="flex flex-wrap gap-8"
              >
                {data.email && (
                  <div className="space-y-1">
                    <p className="label-micro !text-neutral-600 !ml-0 text-[8px] md:text-[10px]">Email</p>
                    <p className="text-sm md:text-lg font-bold">{data.email}</p>
                  </div>
                )}
                {data.phone && (
                  <div className="space-y-1">
                    <p className="label-micro !text-neutral-600 !ml-0 text-[8px] md:text-[10px]">Phone</p>
                    <p className="text-sm md:text-lg font-bold">{data.phone}</p>
                  </div>
                )}
                {data.socialLinks?.whatsapp && (
                  <div className="space-y-1">
                    <p className="label-micro !text-neutral-600 !ml-0 text-[8px] md:text-[10px]">WhatsApp</p>
                    <p className="text-sm md:text-lg font-bold">{data.socialLinks.whatsapp}</p>
                  </div>
                )}
                {data.workAddress && (
                  <div className="space-y-1">
                    <p className="label-micro !text-neutral-600 !ml-0 text-[8px] md:text-[10px]">Work Address</p>
                    <p className="text-sm md:text-lg font-bold max-w-xs">{data.workAddress}</p>
                  </div>
                )}
              </motion.div>
            </div>

            <motion.div 
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.3 }}
              className="lg:col-span-5 relative"
            >
              <div className="aspect-[4/5] rounded-[4rem] overflow-hidden bg-neutral-900 border border-white/10 shadow-2xl relative group">
                {data.photoURL || data.photoUrl ? (
                  <img 
                    src={data.photoURL || data.photoUrl} 
                    alt={data.name} 
                    className="w-full h-full object-cover grayscale hover:grayscale-0 transition-all duration-700"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-neutral-800">
                    <User className="w-32 h-32" />
                  </div>
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
              </div>
              
              {/* Floating QR Code */}
              <div className="absolute -bottom-10 -right-10 w-40 h-40 bg-white p-4 rounded-3xl shadow-2xl rotate-12 hover:rotate-0 transition-transform duration-500">
                <img src={qrCode} alt="Profile QR" className="w-full h-full" />
              </div>
            </motion.div>
          </section>

          {/* About / Experience Section */}
          <section className="grid grid-cols-1 lg:grid-cols-12 gap-20">
            <div className="lg:col-span-4 space-y-12">
              <div className="sticky top-12 space-y-8">
                <h2 className="text-2xl md:text-4xl font-black font-display tracking-tight">The Narrative</h2>
                <div className="h-1 w-20 bg-white" />
                <div className="prose prose-invert max-w-none">
                  <p className="text-base md:text-xl text-neutral-400 leading-relaxed font-medium whitespace-pre-wrap">
                    {data.content || data.bio || data.summary || 'A professional journey defined by innovation and strategic excellence.'}
                  </p>
                </div>
              </div>
            </div>

            <div className="lg:col-span-8 space-y-24">
              {/* Experience */}
              {data.experience && data.experience.length > 0 && (
                <div className="space-y-12">
                  <h3 className="label-micro !text-neutral-500 text-[10px] md:text-sm">Professional Trajectory</h3>
                  <div className="space-y-16">
                    {data.experience.map((exp: any, i: number) => (
                      <div key={i} className="group relative pl-12 border-l border-white/10">
                        <div className="absolute left-0 top-0 w-4 h-4 bg-white rounded-full -translate-x-1/2 scale-0 group-hover:scale-100 transition-transform" />
                        <div className="space-y-4">
                          <div className="flex flex-col md:flex-row md:items-center justify-between gap-2">
                            <h4 className="text-xl md:text-3xl font-black font-display tracking-tight">{exp.role || exp.title}</h4>
                            <span className="text-[8px] md:text-xs font-black uppercase tracking-[0.2em] text-neutral-500">{exp.period || exp.dates}</span>
                          </div>
                          <p className="text-base md:text-xl font-bold text-neutral-400">{exp.company}</p>
                          <p className="text-xs md:text-base text-neutral-500 leading-relaxed max-w-2xl">{exp.description}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Skills - Brutalist Grid */}
              {data.skills && data.skills.length > 0 && (
                <div className="space-y-12">
                  <h3 className="label-micro !text-neutral-500 text-[10px] md:text-sm">Core Competencies</h3>
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                    {data.skills.map((skill: string, i: number) => (
                      <div key={i} className="p-4 md:p-6 bg-white/5 border border-white/10 rounded-2xl hover:bg-white hover:text-black transition-all group">
                        <p className="text-[10px] md:text-sm font-black uppercase tracking-widest">{skill}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Social Ecosystem */}
              {data.socialLinks && Object.values(data.socialLinks).some(v => v) && (
                <div className="space-y-12">
                  <h3 className="label-micro !text-neutral-500 text-[10px] md:text-sm">Digital Ecosystem</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {Object.entries(data.socialLinks).map(([platform, url]: [string, any]) => url && (
                      <a 
                        key={platform} 
                        href={url.startsWith('http') ? url : `https://${url}`} 
                        target="_blank" 
                        rel="noopener noreferrer"
                        className="flex items-center justify-between px-6 py-5 bg-white/5 border border-white/10 rounded-2xl hover:bg-white hover:text-black transition-all group"
                      >
                        <div className="flex items-center gap-4">
                          {platform === 'linkedin' && <Linkedin className="w-5 h-5" />}
                          {platform === 'github' && <Github className="w-5 h-5" />}
                          {platform === 'twitter' && <Twitter className="w-5 h-5" />}
                          {platform === 'instagram' && <Instagram className="w-5 h-5" />}
                          {platform === 'website' && <Globe className="w-5 h-5" />}
                          <span className="text-[10px] md:text-sm font-black uppercase tracking-widest">{platform}</span>
                        </div>
                        <Zap className="w-4 h-4 opacity-0 group-hover:opacity-100 transition-opacity" />
                      </a>
                    ))}
                  </div>
                </div>
              )}

              {/* Education */}
              {data.education && data.education.length > 0 && (
                <div className="space-y-12">
                  <h3 className="label-micro !text-neutral-500 text-[10px] md:text-sm">Academic Foundation</h3>
                  <div className="space-y-12">
                    {data.education.map((edu: any, i: number) => (
                      <div key={i} className="space-y-2">
                        <h4 className="text-xl md:text-2xl font-black font-display tracking-tight">{edu.degree}</h4>
                        <p className="text-base md:text-lg font-bold text-neutral-400">{edu.school}</p>
                        <p className="text-[10px] md:text-xs font-black uppercase tracking-[0.2em] text-neutral-600">{edu.year || edu.period}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* References */}
              {data.references && data.references.length > 0 && data.references[0].name && (
                <div className="space-y-12">
                  <h3 className="label-micro !text-neutral-500 text-[10px] md:text-sm">Professional References</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                    {data.references.map((ref: any, i: number) => (
                      <div key={i} className="p-6 bg-white/5 border border-white/10 rounded-2xl hover:bg-white hover:text-black transition-all group">
                        <h4 className="text-xl font-black font-display tracking-tight mb-1">{ref.name}</h4>
                        <p className="text-xs font-bold text-neutral-400 uppercase tracking-widest mb-4 group-hover:text-neutral-600 transition-colors">{ref.position} • {ref.company}</p>
                        <div className="space-y-1 text-[10px] font-black uppercase tracking-[0.2em] text-neutral-500 group-hover:text-neutral-400 transition-colors">
                          <p className="flex items-center gap-2"><Mail className="w-3 h-3" /> {ref.email}</p>
                          <p className="flex items-center gap-2"><Phone className="w-3 h-3" /> {ref.phone}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Work Details */}
              {data.workDetails && (
                <div className="space-y-12 pt-12 border-t border-white/5">
                  <h3 className="label-micro !text-neutral-500 text-[10px] md:text-sm">Work Context</h3>
                  <div className="p-8 bg-white/5 border border-white/10 rounded-[2rem] flex items-start gap-6">
                    <div className="w-12 h-12 rounded-2xl flex items-center justify-center shrink-0" style={{ backgroundColor: primaryColor }}>
                      <Info className="w-6 h-6 text-black" />
                    </div>
                    <div className="space-y-2">
                      <p className="text-lg md:text-2xl font-bold text-neutral-200 leading-relaxed">
                        {data.workDetails}
                      </p>
                      <p className="text-[10px] font-black uppercase tracking-[0.3em] text-neutral-600">Additional Professional Context</p>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </section>

          {/* Footer - Minimal Luxury */}
          <footer className="pt-32 border-t border-white/10 flex flex-col md:flex-row justify-between items-end gap-12">
            <div className="space-y-8">
              <h2 className="text-4xl md:text-8xl font-black font-display tracking-tighter leading-none">
                Let's <br /> Connect.
              </h2>
              <div className="flex gap-6">
                {data.socialLinks && Object.entries(data.socialLinks).map(([platform, url]: [string, any]) => (
                  <a key={platform} href={url} target="_blank" rel="noopener noreferrer" className="text-xs font-black uppercase tracking-[0.2em] hover:text-neutral-400 transition-colors">
                    {platform}
                  </a>
                ))}
              </div>
            </div>
            <div className="text-right space-y-2">
              <p className="label-micro !text-neutral-600">Generated by AI.Identity</p>
              <p className="text-[10px] font-medium text-neutral-800 uppercase tracking-[0.3em]">© 2026 Professional Ecosystem</p>
            </div>
          </footer>
        </main>
      </div>
    </div>
  );
}
