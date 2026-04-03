import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  FileText, 
  UserCircle, 
  Receipt, 
  QrCode, 
  ArrowRight,
  TrendingUp,
  Users,
  CreditCard,
  Sparkles,
  Zap,
  Clock,
  ChevronRight,
  LayoutGrid,
  Search,
  Bell
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { UserProfile } from '../types';
import { formatCurrency, cn } from '../lib/utils';
import { doc, getDoc, collection, query, where, getCountFromServer, limit, orderBy, getDocs } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { toast } from 'sonner';
import { gemini } from '../lib/gemini';

interface DashboardProps {
  profile: UserProfile | null;
}

export function Dashboard({ profile }: DashboardProps) {
  const [counts, setCounts] = useState({ cvs: 0, profiles: 0, invoices: 0, codes: 0 });
  const [recentActivity, setRecentActivity] = useState<any[]>([]);
  const [aiSuggestion, setAiSuggestion] = useState<string>('');
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchDashboardData = async () => {
      if (!profile?.uid) return;
      setIsLoading(true);
      try {
        const [cvsSnap, profilesSnap, invoicesSnap, codesSnap] = await Promise.all([
          getCountFromServer(query(collection(db, 'cvs'), where('uid', '==', profile.uid))),
          getCountFromServer(query(collection(db, 'profiles'), where('uid', '==', profile.uid))),
          getCountFromServer(query(collection(db, 'invoices'), where('uid', '==', profile.uid))),
          getCountFromServer(query(collection(db, 'codes'), where('uid', '==', profile.uid)))
        ]);

        setCounts({
          cvs: cvsSnap.data().count,
          profiles: profilesSnap.data().count,
          invoices: invoicesSnap.data().count,
          codes: codesSnap.data().count
        });

        // Fetch recent codes as activity
        const recentCodesQuery = query(
          collection(db, 'codes'),
          where('uid', '==', profile.uid),
          orderBy('createdAt', 'desc'),
          limit(3)
        );
        const codesDocs = await getDocs(recentCodesQuery);
        setRecentActivity(codesDocs.docs.map(doc => ({ id: doc.id, ...doc.data(), type: 'code' })));

        // Get AI suggestion
        const suggestion = await gemini.suggestImprovements({
          plan: profile.plan,
          counts: {
            cvs: cvsSnap.data().count,
            profiles: profilesSnap.data().count,
            codes: codesSnap.data().count
          }
        });
        setAiSuggestion(suggestion);

      } catch (error) {
        console.error('Error fetching dashboard data:', error);
      } finally {
        setIsLoading(false);
      }
    };
    fetchDashboardData();
  }, [profile?.uid]);

  const stats = [
    { name: 'Generated CVs', value: counts.cvs, icon: FileText, color: 'text-blue-600', bg: 'bg-blue-50' },
    { name: 'Digital Profiles', value: counts.profiles, icon: UserCircle, color: 'text-purple-600', bg: 'bg-purple-50' },
    { name: 'Invoices Created', value: counts.invoices, icon: Receipt, color: 'text-green-600', bg: 'bg-green-50' },
    { name: 'Codes Created', value: counts.codes, icon: QrCode, color: 'text-orange-600', bg: 'bg-orange-50' },
  ];

  const quickActions = [
    { 
      name: 'Create New CV', 
      path: '/cv', 
      icon: FileText, 
      desc: 'AI-powered professional resumes', 
      color: 'bg-blue-500',
      image: 'https://images.unsplash.com/photo-1586281380349-632531db7ed4?auto=format&fit=crop&q=80&w=1000'
    },
    { 
      name: 'Update Profile', 
      path: '/profile', 
      icon: UserCircle, 
      desc: 'Manage your digital presence', 
      color: 'bg-purple-500',
      image: 'https://images.unsplash.com/photo-1517245386807-bb43f82c33c4?auto=format&fit=crop&q=80&w=1000'
    },
    { 
      name: 'New Invoice', 
      path: '/invoice', 
      icon: Receipt, 
      desc: 'Generate professional invoices', 
      color: 'bg-green-500',
      image: 'https://images.unsplash.com/photo-1554224155-6726b3ff858f?auto=format&fit=crop&q=80&w=1000'
    },
    { 
      name: 'Generate Code', 
      path: '/codes', 
      icon: QrCode, 
      desc: 'Barcodes and QR codes', 
      color: 'bg-orange-500',
      image: 'https://images.unsplash.com/photo-1550751827-4bd374c3f58b?auto=format&fit=crop&q=80&w=1000'
    },
  ];

  return (
    <div className="max-w-7xl mx-auto space-y-6 md:space-y-12 pb-16 md:pb-24 px-4">
      {/* Hero Section - Editorial Style */}
      <section className="relative overflow-hidden bg-neutral-900 rounded-3xl md:rounded-[3rem] p-6 md:p-16 text-white shadow-xl shadow-neutral-900/40">
        <div className="absolute top-0 right-0 w-full h-full bg-[url('https://images.unsplash.com/photo-1497366216548-37526070297c?q=80&w=2069&auto=format&fit=crop')] bg-cover bg-center opacity-10 mix-blend-overlay pointer-events-none" />
        <div className="absolute top-0 right-0 w-full h-full bg-[radial-gradient(circle_at_80%_20%,rgba(255,255,255,0.1),transparent_50%)] pointer-events-none" />
        <div className="absolute -bottom-32 -left-32 w-96 h-96 bg-white/5 rounded-full blur-[120px]" />
        
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-12 md:gap-16">
          <div className="space-y-8 md:space-y-10 max-w-3xl">
              <motion.div 
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="inline-flex items-center gap-3 px-4 py-1.5 rounded-full bg-white/10 border border-white/10 text-white text-[9px] font-bold uppercase tracking-[0.25em] backdrop-blur-md"
              >
                <Zap className="w-3 h-3 text-yellow-400 fill-yellow-400" />
                Intelligence Protocol Active
              </motion.div>
            
            <div className="space-y-3 md:space-y-4">
              <motion.h1 
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 }}
                className="text-xl md:text-4xl font-semibold tracking-tighter leading-tight md:leading-[1.1] font-display uppercase"
              >
                Welcome back, <br />
                <span className="text-neutral-500 italic lowercase font-medium">{profile?.displayName?.split(' ')[0] || 'User'}</span>
              </motion.h1>
              <motion.p 
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2 }}
                className="text-neutral-400 text-xs md:text-base max-w-xl font-medium leading-relaxed md:leading-snug tracking-tight"
              >
                Your digital ecosystem is thriving. You've orchestrated <span className="text-white font-bold">{counts.cvs + counts.profiles + counts.codes}</span> professional assets this cycle.
              </motion.p>
            </div>

            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 }}
              className="flex flex-wrap gap-4 md:gap-6"
            >
              <Link to="/codes" className="px-5 py-2.5 md:px-7 md:py-3.5 bg-white text-neutral-900 rounded-xl md:rounded-2xl font-bold text-[9px] md:text-xs uppercase tracking-widest hover:scale-[1.02] transition-all flex items-center gap-3 shadow-xl shadow-white/10">
                <Sparkles className="w-4 h-4" />
                New Synthesis
              </Link>
              <Link to="/billing" className="px-5 py-2.5 md:px-7 md:py-3.5 bg-white/5 border border-white/10 text-white rounded-xl md:rounded-2xl font-bold text-[9px] md:text-xs uppercase tracking-widest hover:bg-white/10 transition-all flex items-center gap-3 backdrop-blur-sm">
                Analytics
              </Link>
            </motion.div>
          </div>
          
          <motion.div 
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.4 }}
            className="flex flex-col gap-4 w-full lg:min-w-[320px]"
          >
            <div className="bg-white/5 backdrop-blur-3xl rounded-3xl md:rounded-[2.5rem] p-6 md:p-8 border border-white/10 shadow-xl relative group overflow-hidden">
              <div className="absolute top-0 right-0 w-32 h-32 bg-white/5 rounded-full -mr-16 -mt-16 blur-2xl group-hover:bg-white/10 transition-colors" />
              
              <div className="flex items-center justify-between mb-6 md:mb-8">
                <div className="space-y-1">
                  <p className="label-micro !text-neutral-500 !ml-0 text-[8px] md:text-[10px]">Current Protocol</p>
                  <h3 className="text-lg md:text-2xl font-bold capitalize tracking-tighter font-display">{profile?.plan}</h3>
                </div>
                <div className="w-10 h-10 md:w-12 md:h-12 rounded-xl md:rounded-2xl bg-white/10 flex items-center justify-center border border-white/10">
                  <CreditCard className="w-5 h-5 md:w-6 md:h-6 text-neutral-400" />
                </div>
              </div>
              
              <div className="space-y-4 md:space-y-6">
                <div className="flex items-center justify-between text-[9px] font-bold">
                  <span className="text-neutral-500 uppercase tracking-[0.2em]">Resource Allocation</span>
                  <span className="text-white">84%</span>
                </div>
                <div className="h-2 bg-white/10 rounded-full overflow-hidden p-0.5">
                  <motion.div 
                    initial={{ width: 0 }}
                    animate={{ width: '84%' }}
                    transition={{ duration: 1.5, delay: 0.6, ease: "circOut" }}
                    className="h-full bg-gradient-to-r from-blue-400 via-purple-500 to-pink-500 rounded-full" 
                  />
                </div>
                <p className="text-[8px] text-neutral-500 font-bold uppercase tracking-[0.3em] text-center pt-1">Next reset in 12 days</p>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Quick Start Protocol - Brutalist Style */}
      <section className="space-y-6 md:space-y-8">
        <div className="flex items-center justify-between px-4">
          <h2 className="text-xl md:text-3xl font-bold text-neutral-900 tracking-tighter font-display uppercase">Quick Start Protocol</h2>
          <span className="text-[8px] md:text-[9px] font-bold text-neutral-400 uppercase tracking-[0.2em]">v4.2.0-stable</span>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 md:gap-6">
          <Link to="/cv" className="group bg-blue-600 p-8 md:p-12 rounded-3xl md:rounded-[3rem] text-white relative overflow-hidden shadow-xl shadow-blue-600/20 transition-all hover:scale-[1.02]">
            <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full -mr-16 -mt-16 blur-2xl group-hover:bg-white/20 transition-colors" />
            <FileText className="w-10 h-10 md:w-14 md:h-14 mb-6 md:mb-8 text-blue-200" />
            <h3 className="text-xl md:text-3xl font-bold font-display tracking-tighter mb-2">Synthesize CV</h3>
            <p className="text-blue-100 text-[10px] md:text-sm font-medium leading-relaxed opacity-80">Generate a professional Nigerian-optimized CV in seconds.</p>
            <div className="mt-8 md:mt-12 flex items-center gap-3 text-[9px] md:text-xs font-bold uppercase tracking-widest">
              Initiate <ArrowRight className="w-4 h-4 group-hover:translate-x-2 transition-transform" />
            </div>
          </Link>
          <Link to="/profile" className="group bg-purple-600 p-8 md:p-12 rounded-3xl md:rounded-[3rem] text-white relative overflow-hidden shadow-xl shadow-purple-600/20 transition-all hover:scale-[1.02]">
            <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full -mr-16 -mt-16 blur-2xl group-hover:bg-white/20 transition-colors" />
            <UserCircle className="w-10 h-10 md:w-14 md:h-14 mb-6 md:mb-8 text-purple-200" />
            <h3 className="text-xl md:text-3xl font-bold font-display tracking-tighter mb-2">Digital Identity</h3>
            <p className="text-purple-100 text-[10px] md:text-sm font-medium leading-relaxed opacity-80">Orchestrate your online presence with a custom profile.</p>
            <div className="mt-8 md:mt-12 flex items-center gap-3 text-[9px] md:text-xs font-bold uppercase tracking-widest">
              Deploy <ArrowRight className="w-4 h-4 group-hover:translate-x-2 transition-transform" />
            </div>
          </Link>
          <Link to="/codes" className="group bg-neutral-900 p-8 md:p-12 rounded-3xl md:rounded-[3rem] text-white relative overflow-hidden shadow-xl shadow-neutral-900/20 transition-all hover:scale-[1.02]">
            <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full -mr-16 -mt-16 blur-2xl group-hover:bg-white/20 transition-colors" />
            <Sparkles className="w-10 h-10 md:w-14 md:h-14 mb-6 md:mb-8 text-yellow-500" />
            <h3 className="text-xl md:text-3xl font-bold font-display tracking-tighter mb-2">AI Synthesis</h3>
            <p className="text-neutral-400 text-[10px] md:text-sm font-medium leading-relaxed opacity-80">Leverage neural models for advanced asset generation.</p>
            <div className="mt-8 md:mt-12 flex items-center gap-3 text-[9px] md:text-xs font-bold uppercase tracking-widest">
              Generate <ArrowRight className="w-4 h-4 group-hover:translate-x-2 transition-transform" />
            </div>
          </Link>
        </div>
      </section>

      {/* Stats Grid - Minimal Utility Style */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6">
        {stats.map((stat, i) => (
          <motion.div
            key={stat.name}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.1 + 0.5 }}
            className="bg-white p-6 md:p-8 rounded-2xl md:rounded-3xl border border-neutral-100 shadow-sm hover:shadow-lg hover:shadow-neutral-200/50 transition-all group relative overflow-hidden"
          >
            <div className="absolute top-0 right-0 w-24 h-24 bg-neutral-50 rounded-full -mr-12 -mt-12 group-hover:bg-neutral-100 transition-colors" />
            <div className={cn(stat.bg, "w-10 h-10 md:w-12 md:h-12 rounded-xl md:rounded-2xl flex items-center justify-center mb-4 md:mb-6 transition-transform group-hover:scale-105 relative z-10 shadow-sm")}>
              <stat.icon className={cn(stat.color, "w-5 h-5 md:w-6 md:h-6")} />
            </div>
            <div className="relative z-10">
              <p className="label-micro mb-1 md:mb-2 text-[8px] md:text-[10px]">{stat.name}</p>
              <h3 className="text-xl md:text-3xl font-bold text-neutral-900 font-display tracking-tighter">{stat.value}</h3>
            </div>
          </motion.div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 md:gap-12">
        {/* Main Content Area */}
        <div className="lg:col-span-8 space-y-12 md:space-y-16">
          {/* Quick Actions - Split Layout Style */}
          <section className="space-y-6 md:space-y-8">
            <div className="flex items-center justify-between px-4">
              <h2 className="text-xl md:text-3xl font-bold text-neutral-900 tracking-tighter font-display">Orchestrate</h2>
              <Link to="/codes" className="text-[8px] md:text-[9px] font-bold text-neutral-400 hover:text-neutral-900 flex items-center gap-2 uppercase tracking-[0.2em] transition-colors">
                All Protocols <ChevronRight className="w-3 h-3" />
              </Link>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 md:gap-6">
              {quickActions.map((action, i) => (
                <Link
                  key={action.name}
                  to={action.path}
                  className="group relative bg-white p-6 md:p-8 rounded-2xl md:rounded-3xl border border-neutral-100 shadow-sm hover:border-neutral-900 hover:shadow-xl hover:shadow-neutral-200/50 transition-all active:scale-[0.98] flex flex-col gap-6 md:gap-8 overflow-hidden"
                >
                  <div className="absolute inset-0 opacity-0 group-hover:opacity-5 transition-opacity">
                    <img 
                      src={action.image} 
                      alt={action.name} 
                      className="w-full h-full object-cover"
                      referrerPolicy="no-referrer"
                    />
                  </div>
                  <div className="flex items-start justify-between relative z-10">
                    <div className={cn(action.color, "w-12 h-12 md:w-16 md:h-16 rounded-xl md:rounded-2xl flex items-center justify-center text-white shadow-xl group-hover:scale-105 transition-transform")}>
                      <action.icon className="w-5 h-5 md:w-8 md:h-8" />
                    </div>
                    <div className="w-8 h-8 md:w-10 md:h-10 rounded-full border border-neutral-100 flex items-center justify-center group-hover:bg-neutral-900 group-hover:text-white transition-all shadow-sm">
                      <ArrowRight className="w-4 h-4 md:w-5 md:h-5" />
                    </div>
                  </div>
                  <div className="relative z-10">
                    <h3 className="text-base md:text-2xl font-bold text-neutral-900 tracking-tighter font-display mb-1 md:mb-2">{action.name}</h3>
                    <p className="text-neutral-500 text-[10px] md:text-sm leading-snug font-medium">{action.desc}</p>
                  </div>
                </Link>
              ))}
            </div>
          </section>

          {/* Recent Activity - Technical Dashboard Style */}
          <section className="space-y-6 md:space-y-8">
            <h2 className="text-xl md:text-3xl font-bold text-neutral-900 tracking-tighter font-display px-4">System Logs</h2>
            <div className="bg-white rounded-2xl md:rounded-3xl border border-neutral-100 overflow-hidden shadow-sm">
              {recentActivity.length > 0 ? (
                <div className="divide-y divide-neutral-50">
                  {recentActivity.map((activity) => (
                    <div key={activity.id} className="p-5 md:p-8 flex items-center justify-between hover:bg-neutral-50 transition-all group">
                      <div className="flex items-center gap-4 md:gap-6">
                        <div className="w-10 h-10 md:w-14 md:h-14 bg-neutral-50 rounded-xl md:rounded-2xl flex items-center justify-center border border-neutral-100 group-hover:bg-white transition-colors shadow-sm">
                          {activity.type === 'code' ? <QrCode className="w-5 h-5 md:w-7 md:h-7 text-neutral-400 group-hover:text-neutral-900" /> : <FileText className="w-5 h-5 md:w-7 md:h-7 text-neutral-400 group-hover:text-neutral-900" />}
                        </div>
                        <div>
                          <p className="text-xs md:text-base font-bold text-neutral-900 font-display tracking-tight">{activity.label || 'Untitled Asset'}</p>
                          <div className="flex items-center gap-2 md:gap-4 mt-1">
                            <p className="text-[7px] md:text-[9px] font-bold text-neutral-400 uppercase tracking-[0.2em] flex items-center gap-1.5">
                              <Clock className="w-2.5 h-2.5 md:w-3 md:h-3" />
                              {new Date(activity.createdAt).toLocaleDateString()}
                            </p>
                            <span className="w-1 h-1 bg-neutral-200 rounded-full" />
                            <p className="text-[7px] md:text-[9px] font-bold text-neutral-400 uppercase tracking-[0.2em]">{activity.type}</p>
                          </div>
                        </div>
                      </div>
                      <Link to="/codes" className="w-8 h-8 md:w-12 md:h-12 rounded-xl md:rounded-2xl border border-neutral-100 flex items-center justify-center hover:bg-neutral-900 hover:text-white transition-all shadow-sm">
                        <ArrowRight className="w-4 h-4 md:w-5 md:h-5" />
                      </Link>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="p-10 md:p-20 text-center space-y-6 md:space-y-8">
                  <div className="w-12 h-12 md:w-20 md:h-20 bg-neutral-50 rounded-xl md:rounded-[2rem] flex items-center justify-center mx-auto text-neutral-200 border border-neutral-100">
                    <LayoutGrid className="w-6 h-6 md:w-10 md:h-10" />
                  </div>
                  <p className="label-micro !text-neutral-400">No activity recorded in this cycle</p>
                </div>
              )}
            </div>
          </section>
        </div>

        {/* Sidebar Area */}
        <div className="lg:col-span-4 space-y-8 md:space-y-12">
          {/* AI Insights - Atmospheric Style */}
          <section className="space-y-6 md:space-y-8">
            <h2 className="text-xl md:text-2xl font-bold text-neutral-900 tracking-tighter font-display flex items-center gap-3 md:gap-4 px-4 uppercase">
              <Sparkles className="w-5 h-5 md:w-6 md:h-6 text-yellow-500" />
              AI Oracle
            </h2>
            <div className="bg-neutral-900 rounded-2xl md:rounded-3xl p-8 md:p-10 text-white relative overflow-hidden shadow-xl shadow-neutral-900/40 group">
              <div className="absolute inset-0 bg-[url('https://images.unsplash.com/photo-1620712943543-bcc4688e7485?q=80&w=1965&auto=format&fit=crop')] bg-cover bg-center opacity-5 mix-blend-luminosity pointer-events-none group-hover:scale-105 transition-transform duration-1000" />
              <div className="absolute top-0 right-0 w-full h-full bg-[radial-gradient(circle_at_100%_0%,rgba(255,255,255,0.1),transparent_50%)]" />
              <div className="relative z-10 space-y-6 md:space-y-8">
                <div className="space-y-4 md:space-y-6">
                  <p className="label-micro !text-neutral-500 !ml-0 text-[8px] md:text-[10px]">Strategic Insight</p>
                  <div className="p-6 md:p-8 bg-white/5 rounded-xl md:rounded-2xl border border-white/10 backdrop-blur-xl group-hover:bg-white/10 transition-colors">
                    <p className="text-xs md:text-base leading-relaxed text-neutral-300 font-medium italic tracking-tight">
                      "{aiSuggestion || 'Synthesizing your professional trajectory...'}"
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* Search/Filter Card - Clean Utility Style */}
          <section className="bg-white p-6 md:p-10 rounded-2xl md:rounded-3xl border border-neutral-100 space-y-6 md:space-y-8 shadow-sm">
            <h3 className="text-lg md:text-xl font-bold text-neutral-900 font-display tracking-tight">Asset Discovery</h3>
            <div className="relative">
              <Search className="absolute left-5 md:left-6 top-1/2 -translate-y-1/2 w-4 h-4 md:w-5 md:h-5 text-neutral-400" />
              <input 
                placeholder="Query ecosystem..."
                className="w-full pl-12 md:pl-14 pr-6 md:pr-8 py-3.5 md:py-5 bg-neutral-50 rounded-xl md:rounded-2xl border-none outline-none focus:ring-2 focus:ring-neutral-900 transition-all font-bold text-[10px] md:text-xs"
              />
            </div>
            <div className="space-y-4 md:space-y-6">
              <p className="label-micro text-[8px] md:text-[10px]">Active Classifiers</p>
              <div className="flex flex-wrap gap-2 md:gap-3">
                {['Resume', 'QR', 'Invoice', 'Business', 'Profile'].map(tag => (
                  <span key={tag} className="px-4 py-2 md:px-5 md:py-2.5 bg-neutral-50 rounded-xl md:rounded-2xl text-[7px] md:text-[9px] font-bold text-neutral-600 hover:bg-neutral-900 hover:text-white cursor-pointer transition-all border border-neutral-100 uppercase tracking-widest">
                    #{tag}
                  </span>
                ))}
              </div>
            </div>
          </section>

          {/* Notifications/Updates - Hardware Style */}
          <section className="bg-white p-6 md:p-10 rounded-2xl md:rounded-3xl border border-neutral-100 space-y-6 md:space-y-8 shadow-sm">
            <div className="flex items-center justify-between">
              <h3 className="text-base md:text-xl font-bold text-neutral-900 font-display tracking-tight">Feed</h3>
              <div className="w-8 h-8 md:w-10 md:h-10 rounded-xl md:rounded-2xl bg-neutral-50 flex items-center justify-center border border-neutral-100 shadow-sm">
                <Bell className="w-4 h-4 md:w-5 md:h-5 text-neutral-400" />
              </div>
            </div>
            <div className="space-y-6 md:space-y-8">
              <div className="flex gap-4 md:gap-6 group cursor-pointer">
                <div className="w-2 h-2 bg-blue-500 rounded-full mt-2 shrink-0 animate-pulse" />
                <div className="space-y-1 md:space-y-2">
                  <p className="text-xs md:text-base font-bold text-neutral-900 group-hover:text-blue-600 transition-colors tracking-tight">Neural Upgrade v4.2</p>
                  <p className="text-[9px] md:text-xs text-neutral-500 leading-relaxed font-medium">Gemini 3.1 Pro is now orchestrating your professional narrative.</p>
                </div>
              </div>
              <div className="flex gap-4 md:gap-6 group cursor-pointer">
                <div className="w-2 h-2 bg-green-500 rounded-full mt-2 shrink-0" />
                <div className="space-y-1 md:space-y-2">
                  <p className="text-xs md:text-base font-bold text-neutral-900 group-hover:text-green-600 transition-colors tracking-tight">Protocol Expansion</p>
                  <p className="text-[9px] md:text-xs text-neutral-500 leading-relaxed font-medium">Native support for EAN-13 and UPC-A industrial standards deployed.</p>
                </div>
              </div>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
