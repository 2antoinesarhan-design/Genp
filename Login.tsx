import React from 'react';
import { signInWithPopup } from 'firebase/auth';
import { auth, googleProvider } from '../lib/firebase';
import { Sparkles, Zap, ShieldCheck, Globe, ArrowRight, CheckCircle2, Star, Users, ZapIcon, FileText, QrCode, CreditCard } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { toast } from 'sonner';

export function Login() {
  const handleGoogleLogin = async () => {
    try {
      await signInWithPopup(auth, googleProvider);
      toast.success('Successfully signed in!');
    } catch (error: any) {
      console.error('Login failed:', error);
      toast.error(`Login failed: ${error.message || 'Unknown error'}`);
    }
  };

  const features = [
    { icon: Zap, title: "AI-Powered Synthesis", desc: "Generate professional assets in seconds using advanced neural protocols." },
    { icon: ShieldCheck, title: "Enterprise Security", desc: "Your data is protected by industry-leading encryption and privacy standards." },
    { icon: Globe, title: "Global Reach", desc: "Localized templates for every market, from Silicon Valley to Singapore." }
  ];

  return (
    <div className="min-h-screen bg-white text-neutral-900 font-sans selection:bg-neutral-900 selection:text-white overflow-x-hidden">
      {/* Navigation */}
      <nav className="fixed top-0 left-0 right-0 z-50 bg-white/80 backdrop-blur-xl border-b border-neutral-100">
        <div className="max-w-7xl mx-auto px-6 h-20 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-neutral-900 rounded-xl flex items-center justify-center shadow-xl shadow-neutral-900/20">
              <Sparkles className="w-6 h-6 text-white" />
            </div>
            <span className="text-2xl font-bold tracking-tighter uppercase">EmyGenPro</span>
          </div>
          <div className="hidden md:flex items-center gap-10">
            <a href="#features" className="text-xs font-bold uppercase tracking-widest text-neutral-500 hover:text-neutral-900 transition-colors">Features</a>
            <a href="#templates" className="text-xs font-bold uppercase tracking-widest text-neutral-500 hover:text-neutral-900 transition-colors">Templates</a>
            <button 
              onClick={handleGoogleLogin}
              className="px-8 py-3 bg-neutral-900 text-white rounded-full text-xs font-bold uppercase tracking-widest hover:scale-[1.05] transition-all active:scale-[0.98] shadow-2xl shadow-neutral-900/20"
            >
              Get Started
            </button>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <main className="pt-32">
        <section className="relative px-6 py-20 lg:py-32 overflow-hidden">
          <div className="max-w-7xl mx-auto grid lg:grid-cols-2 gap-20 items-center">
            <div className="space-y-12 relative z-10">
              <motion.div 
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                className="inline-flex items-center gap-3 px-5 py-2 rounded-full bg-neutral-100 border border-neutral-200 text-neutral-500 text-[10px] font-bold uppercase tracking-[0.25em]"
              >
                <Zap className="w-3.5 h-3.5 text-neutral-900 fill-neutral-900" />
                Intelligence Protocol v4.2 Active
              </motion.div>
              
              <div className="space-y-4 md:space-y-6">
                <motion.h1 
                  initial={{ opacity: 0, y: 30 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.1 }}
                className="text-3xl md:text-5xl font-semibold tracking-tighter leading-tight md:leading-[1.1] font-display"
              >
                Orchestrate <br />
                <span className="text-neutral-300 italic font-medium">Your Future</span>
              </motion.h1>
                <motion.p 
                  initial={{ opacity: 0, y: 30 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.2 }}
                className="text-neutral-400 text-sm md:text-base max-w-xl font-medium leading-relaxed md:leading-snug tracking-tight"
              >
                The all-in-one neural ecosystem for elite professionals. Generate world-class CVs, digital profiles, and industrial codes with surgical precision.
              </motion.p>
              </div>

              <motion.div 
                initial={{ opacity: 0, y: 30 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.3 }}
                className="flex flex-wrap gap-6"
              >
                <button 
                  onClick={handleGoogleLogin}
                  className="px-8 py-4 bg-neutral-900 text-white rounded-[1.25rem] font-semibold text-[10px] uppercase tracking-widest hover:scale-[1.05] transition-all flex items-center gap-4 shadow-2xl shadow-neutral-900/20"
                >
                  <img src="https://www.google.com/favicon.ico" className="w-4 h-4 invert" alt="Google" />
                  Continue with Google
                  <ArrowRight className="w-4 h-4" />
                </button>
                <div className="flex items-center -space-x-4">
                  {[1, 2, 3, 4].map(i => (
                    <img 
                      key={i}
                      src={`https://picsum.photos/seed/user${i}/100/100`} 
                      className="w-12 h-12 rounded-full border-4 border-white shadow-lg"
                      alt="User"
                    />
                  ))}
                  <div className="w-12 h-12 rounded-full bg-neutral-100 border-4 border-white flex items-center justify-center text-[10px] font-bold text-neutral-500">
                    +2k
                  </div>
                </div>
              </motion.div>

              <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.5 }}
                className="flex items-center gap-8 pt-8 border-t border-neutral-100"
              >
                <div className="flex items-center gap-2">
                  <Star className="w-4 h-4 text-yellow-500 fill-yellow-500" />
                  <span className="text-xs font-bold uppercase tracking-widest">4.9/5 Rating</span>
                </div>
                <div className="flex items-center gap-2">
                  <Users className="w-4 h-4 text-neutral-400" />
                  <span className="text-xs font-bold uppercase tracking-widest text-neutral-400">12k+ Professionals</span>
                </div>
              </motion.div>
            </div>

              <div className="relative">
                <motion.div 
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: 0.4, type: "spring", damping: 20 }}
                  className="relative z-10"
                >
                  <div className="aspect-[4/5] rounded-3xl md:rounded-[3rem] overflow-hidden shadow-xl shadow-neutral-900/20 border-4 md:border-8 border-white relative group">
                    <img 
                      src="https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?q=80&w=2070&auto=format&fit=crop" 
                      className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-1000"
                      alt="Professional Architecture"
                      referrerPolicy="no-referrer"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-neutral-900/60 via-transparent to-transparent opacity-60" />
                    
                    <div className="absolute bottom-8 md:bottom-12 left-8 md:left-12 right-8 md:right-12 text-white space-y-1 md:space-y-2">
                      <p className="text-[8px] md:text-[10px] font-black uppercase tracking-[0.3em] opacity-60">Global Headquarters</p>
                      <h4 className="text-xl md:text-3xl font-black tracking-tighter uppercase">Silicon Valley Protocol</h4>
                    </div>
                  </div>

                  {/* Floating UI Elements */}
                  <motion.div 
                    animate={{ y: [0, -20, 0] }}
                    transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
                    className="absolute -top-10 -right-10 bg-white p-8 rounded-[2.5rem] shadow-2xl border border-neutral-100 space-y-4 max-w-[240px] z-20"
                  >
                    <div className="w-12 h-12 bg-blue-500 rounded-2xl flex items-center justify-center text-white shadow-xl shadow-blue-500/20">
                      <CheckCircle2 className="w-6 h-6" />
                    </div>
                    <h3 className="text-xl font-black tracking-tighter">CV Optimized</h3>
                    <p className="text-xs text-neutral-500 font-medium leading-relaxed">Your resume is now ATS-ready with a 98% match score.</p>
                  </motion.div>

                  <motion.div 
                    animate={{ y: [0, 20, 0] }}
                    transition={{ duration: 5, repeat: Infinity, ease: "easeInOut", delay: 1 }}
                    className="absolute -bottom-10 -left-10 bg-neutral-900 p-8 rounded-[2.5rem] shadow-2xl text-white space-y-4 max-w-[240px] z-20"
                  >
                    <div className="w-12 h-12 bg-white/10 rounded-2xl flex items-center justify-center text-white border border-white/10">
                      <ZapIcon className="w-6 h-6 text-yellow-400 fill-yellow-400" />
                    </div>
                    <h3 className="text-xl font-black tracking-tighter">Neural Sync</h3>
                    <p className="text-xs text-neutral-400 font-medium leading-relaxed">Real-time profile synchronization across all professional networks.</p>
                  </motion.div>
                </motion.div>

                {/* Background Accents */}
                <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[140%] h-[140%] bg-neutral-50 rounded-full -z-10 blur-3xl opacity-50" />
              </div>
          </div>
        </section>

        {/* Features Section */}
        <section id="features" className="px-6 py-32 bg-neutral-50 relative overflow-hidden">
          <div className="absolute top-0 left-0 w-full h-full bg-[radial-gradient(circle_at_0%_0%,rgba(0,0,0,0.02),transparent_50%)] pointer-events-none" />
          <div className="max-w-7xl mx-auto space-y-24 relative z-10">
            <div className="text-center space-y-4 md:space-y-6 max-w-3xl mx-auto">
              <p className="label-micro !text-neutral-400">The Ecosystem</p>
              <h2 className="text-3xl md:text-6xl font-black tracking-tighter font-display uppercase">Engineered for <span className="text-neutral-400 italic">Success</span></h2>
              <p className="text-base md:text-xl text-neutral-500 font-medium leading-relaxed">Everything you need to orchestrate your career in the modern digital landscape with surgical precision.</p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8 md:gap-12">
              {[
                {
                  title: "CV Synthesis",
                  desc: "AI-powered resume generation that adapts to your career trajectory with surgical precision.",
                  icon: FileText,
                  img: "https://images.unsplash.com/photo-1586281380349-632531db7ed4?q=80&w=2070&auto=format&fit=crop"
                },
                {
                  title: "Digital Identity",
                  desc: "Dynamic QR-enabled profiles that bridge the gap between physical networking and digital presence.",
                  icon: QrCode,
                  img: "https://images.unsplash.com/photo-1557200134-90327ee9fafa?q=80&w=2070&auto=format&fit=crop"
                },
                {
                  title: "Financial Protocol",
                  desc: "Automated invoice generation with industrial-grade barcode integration for seamless transactions.",
                  icon: CreditCard,
                  img: "https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?q=80&w=2070&auto=format&fit=crop"
                }
              ].map((f, i) => (
                <motion.div 
                  key={i}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: i * 0.1 }}
                  className="bg-white p-8 md:p-12 rounded-3xl md:rounded-[3rem] border border-neutral-100 shadow-sm hover:shadow-xl hover:shadow-neutral-200/50 transition-all group overflow-hidden relative flex flex-col gap-6 md:gap-10"
                >
                  <div className="aspect-square rounded-2xl md:rounded-[2rem] overflow-hidden bg-neutral-100 relative">
                    <img 
                      src={f.img} 
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700 opacity-80 group-hover:opacity-100"
                      alt={f.title}
                      referrerPolicy="no-referrer"
                    />
                    <div className="absolute inset-0 bg-neutral-900/20 group-hover:bg-transparent transition-colors" />
                    <div className="absolute top-6 md:top-8 left-6 md:left-8 w-12 h-12 md:w-16 md:h-16 bg-white rounded-xl md:rounded-2xl flex items-center justify-center shadow-lg group-hover:bg-neutral-900 group-hover:text-white transition-all">
                      <f.icon className="w-6 h-6 md:w-8 md:h-8" />
                    </div>
                  </div>
                  <div className="space-y-2 md:space-y-4">
                    <h3 className="text-xl md:text-3xl font-black tracking-tighter font-display uppercase">{f.title}</h3>
                    <p className="text-neutral-500 text-sm md:text-lg leading-relaxed font-medium">{f.desc}</p>
                  </div>
                </motion.div>
              ))}
            </div>
          </div>
        </section>

        {/* Process Section */}
        <section className="px-6 py-32 bg-white overflow-hidden relative">
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[120%] h-[120%] bg-neutral-50 rounded-full -z-10 blur-[120px] opacity-30" />
          <div className="max-w-7xl mx-auto">
            <div className="grid lg:grid-cols-2 gap-24 items-center">
              <div className="space-y-16">
                <div className="space-y-6">
                  <p className="label-micro !text-neutral-400">The Workflow</p>
                  <h2 className="text-5xl md:text-8xl font-black tracking-tighter font-display leading-[0.85] uppercase">How We <br /><span className="text-neutral-400 italic">Synthesize</span></h2>
                  <p className="text-xl text-neutral-500 font-medium max-w-md leading-relaxed">Our neural engine processes your professional trajectory into high-impact assets through a three-stage protocol.</p>
                </div>
                
                <div className="space-y-12">
                  {[
                    { step: "01", title: "Neural Input", desc: "Provide your raw career data or let our AI scan your existing profiles for deep analysis." },
                    { step: "02", title: "Optimization", desc: "Our models restructure your content for maximum impact and ATS compatibility across all sectors." },
                    { step: "03", title: "Deployment", desc: "Export world-class PDFs, digital profiles, and industrial identifiers instantly to your ecosystem." }
                  ].map((s, i) => (
                    <div key={i} className="flex gap-8 group">
                      <span className="text-4xl font-black text-neutral-100 group-hover:text-neutral-900 transition-colors font-display">{s.step}</span>
                      <div className="space-y-2">
                        <h4 className="text-2xl font-black tracking-tight uppercase">{s.title}</h4>
                        <p className="text-neutral-500 font-medium leading-relaxed">{s.desc}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="relative">
                <div className="grid grid-cols-2 gap-6">
                  <motion.div 
                    whileHover={{ y: -20 }}
                    className="aspect-[3/4] rounded-[4rem] overflow-hidden shadow-2xl border-8 border-white relative group"
                  >
                    <img 
                      src="https://images.unsplash.com/photo-1522071823991-b1ae5720386c?q=80&w=2070&auto=format&fit=crop" 
                      className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-1000" 
                      alt="Collaboration" 
                      referrerPolicy="no-referrer" 
                    />
                    <div className="absolute inset-0 bg-neutral-900/20 group-hover:bg-transparent transition-colors" />
                  </motion.div>
                  <motion.div 
                    whileHover={{ y: 20 }}
                    className="aspect-[3/4] rounded-[4rem] overflow-hidden shadow-2xl border-8 border-white mt-12 relative group"
                  >
                    <img 
                      src="https://images.unsplash.com/photo-1552664730-d307ca884978?q=80&w=2070&auto=format&fit=crop" 
                      className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-1000" 
                      alt="Strategy" 
                      referrerPolicy="no-referrer" 
                    />
                    <div className="absolute inset-0 bg-neutral-900/20 group-hover:bg-transparent transition-colors" />
                  </motion.div>
                </div>
                {/* Decorative Elements */}
                <div className="absolute -top-10 -left-10 w-40 h-40 bg-neutral-900 rounded-full blur-3xl opacity-10 animate-pulse" />
                <div className="absolute -bottom-10 -right-10 w-40 h-40 bg-blue-500 rounded-full blur-3xl opacity-10 animate-pulse" />
              </div>
            </div>
          </div>
        </section>

        {/* Showcase Section */}
        <section id="templates" className="px-6 py-32 bg-neutral-900 text-white overflow-hidden relative">
          <div className="absolute top-0 right-0 w-full h-full bg-[url('https://images.unsplash.com/photo-1497366216548-37526070297c?q=80&w=2069&auto=format&fit=crop')] bg-cover bg-center opacity-10 mix-blend-overlay pointer-events-none" />
          <div className="max-w-7xl mx-auto grid lg:grid-cols-2 gap-24 items-center relative z-10">
            <div className="aspect-square rounded-[4rem] overflow-hidden shadow-2xl border-8 border-white/10 relative group">
              <img 
                src="https://images.unsplash.com/photo-1497215728101-856f4ea42174?q=80&w=2070&auto=format&fit=crop" 
                className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-1000"
                alt="Templates"
                referrerPolicy="no-referrer"
              />
              <div className="absolute inset-0 bg-neutral-900/40 group-hover:bg-transparent transition-colors" />
              
              <div className="absolute bottom-12 left-12 right-12 p-8 bg-white/5 backdrop-blur-2xl rounded-[2.5rem] border border-white/10">
                <p className="label-micro !text-neutral-400 !ml-0">Design Standard</p>
                <h4 className="text-3xl font-black tracking-tighter uppercase mt-2">Executive Series v2.0</h4>
              </div>
            </div>
            <div className="space-y-12">
              <div className="space-y-6">
                <p className="label-micro !text-neutral-500 !ml-0">The Output</p>
                <h2 className="text-5xl md:text-7xl font-black tracking-tighter font-display leading-[0.9] uppercase">World-Class <br /><span className="text-neutral-400 italic">Templates</span></h2>
                <p className="text-xl text-neutral-400 font-medium leading-relaxed">Our design library is curated by industry experts to ensure your profile stands out in any competitive landscape.</p>
              </div>
              <div className="space-y-8">
                {[
                  { title: "Modern Professional", desc: "Clean, high-contrast layouts for tech and creative sectors with dynamic QR integration." },
                  { title: "Executive Minimal", desc: "Sophisticated, understated designs for leadership roles and high-stakes networking." },
                  { title: "Creative Portfolio", desc: "Bold typography and visual-first structures for artists and disruptive industry leaders." }
                ].map((item, i) => (
                  <div key={i} className="flex gap-6 group">
                    <div className="w-14 h-14 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-center shrink-0 group-hover:bg-white group-hover:text-neutral-900 transition-all">
                      <CheckCircle2 className="w-7 h-7" />
                    </div>
                    <div className="space-y-2">
                      <h4 className="text-2xl font-black tracking-tight uppercase">{item.title}</h4>
                      <p className="text-neutral-500 font-medium leading-relaxed">{item.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
              <button 
                onClick={handleGoogleLogin}
                className="px-12 py-6 bg-white text-neutral-900 rounded-[2rem] font-black text-xs uppercase tracking-widest hover:scale-[1.05] transition-all flex items-center gap-4 shadow-2xl shadow-white/10"
              >
                Explore All Templates
                <ArrowRight className="w-5 h-5" />
              </button>
            </div>
          </div>
        </section>

        {/* CTA Section */}
        <section className="px-6 py-32">
          <div className="max-w-7xl mx-auto bg-neutral-900 rounded-[3rem] md:rounded-[5rem] p-12 md:p-24 text-center text-white relative overflow-hidden shadow-xl shadow-neutral-900/40">
            <div className="absolute top-0 right-0 w-full h-full bg-[radial-gradient(circle_at_50%_50%,rgba(255,255,255,0.1),transparent_70%)]" />
            <div className="relative z-10 space-y-8 md:space-y-12">
              <h2 className="text-4xl md:text-7xl font-black tracking-tighter font-display leading-tight md:leading-[0.85] uppercase">Ready to <br /><span className="text-neutral-500 italic">Synthesize?</span></h2>
              <p className="text-base md:text-2xl text-neutral-400 max-w-2xl mx-auto font-medium leading-tight tracking-tight">Join 12,000+ professionals who have already upgraded their digital presence.</p>
              <button 
                onClick={handleGoogleLogin}
                className="px-12 py-6 md:px-16 md:py-8 bg-white text-neutral-900 rounded-2xl md:rounded-[2.5rem] font-black text-xs md:text-sm uppercase tracking-[0.2em] hover:scale-[1.02] transition-all active:scale-[0.98] shadow-xl shadow-white/10"
              >
                Get Started Now
              </button>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="px-6 py-20 border-t border-neutral-100">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-12">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-neutral-900 rounded-lg flex items-center justify-center">
              <Sparkles className="w-5 h-5 text-white" />
            </div>
            <span className="text-xl font-black tracking-tighter uppercase">EmyGenPro</span>
          </div>
          <div className="flex items-center gap-12">
            <a href="#" className="text-[10px] font-black uppercase tracking-widest text-neutral-400 hover:text-neutral-900 transition-colors">Privacy</a>
            <a href="#" className="text-[10px] font-black uppercase tracking-widest text-neutral-400 hover:text-neutral-900 transition-colors">Terms</a>
            <a href="#" className="text-[10px] font-black uppercase tracking-widest text-neutral-400 hover:text-neutral-900 transition-colors">Support</a>
          </div>
          <p className="text-[10px] font-black uppercase tracking-widest text-neutral-300">© 2026 EmyGenPro Neural Systems</p>
        </div>
      </footer>
    </div>
  );
}
