import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  CreditCard, 
  Lock, 
  X, 
  CheckCircle2, 
  AlertCircle,
  MessageSquare,
  ArrowRight,
  Zap
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { UserProfile, Plan } from '../types';
import { useUsage } from '../hooks/useUsage';

const PLAN_LEVELS: Record<Plan, number> = {
  'free': 0,
  'basic': 1,
  'pro': 2,
  'business': 3
};

interface SubscriptionGateProps {
  profile: UserProfile | null;
  loading?: boolean;
  children: React.ReactNode;
  feature?: string;
  minPlan?: Plan;
  service?: 'cv' | 'invoice' | 'code' | 'profile';
}

export function SubscriptionGate({ 
  profile, 
  loading = false,
  children, 
  feature = "this feature",
  minPlan = 'basic',
  service
}: SubscriptionGateProps) {
  const [showModal, setShowModal] = useState(false);
  const { isLimitReached, getLimit, loading: usageLoading } = useUsage();
  
  const currentPlanLevel = profile?.plan ? PLAN_LEVELS[profile.plan] : 0;
  const requiredPlanLevel = PLAN_LEVELS[minPlan];
  
  const isAdmin = profile?.role === 'admin' || (profile?.email === 'mrscarolchilds70@gmail.com');
  const limitReached = service ? isLimitReached(service) : false;
  const limit = service ? getLimit(service) : 0;

  const isSubscribed = isAdmin || (
    currentPlanLevel >= requiredPlanLevel && 
    (profile?.status === 'active' || !profile?.status) && 
    !limitReached
  );

  if (loading || (service && usageLoading)) {
    return (
      <div className="animate-pulse opacity-50 pointer-events-none">
        {children}
      </div>
    );
  }

  if (isSubscribed) {
    return <>{children}</>;
  }

  const handleAction = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setShowModal(true);
  };

  return (
    <>
      <div onClickCapture={handleAction} className="relative group cursor-pointer">
        <div className="absolute inset-0 z-10 bg-white/5 backdrop-blur-[1px] group-hover:bg-white/10 transition-all rounded-xl" />
        <div className="pointer-events-none opacity-60 grayscale-[0.5]">
          {children}
        </div>
        <div className="absolute top-2 right-2 z-20 bg-neutral-900 text-white p-1.5 rounded-lg shadow-lg opacity-0 group-hover:opacity-100 transition-opacity">
          {limitReached ? <Zap className="w-4 h-4 text-yellow-400" /> : <Lock className="w-4 h-4" />}
        </div>
      </div>

      <AnimatePresence>
        {showModal && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
            <motion.div 
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="bg-white max-w-md w-full rounded-[2.5rem] p-8 shadow-2xl relative overflow-hidden"
            >
              <button 
                onClick={() => setShowModal(false)}
                className="absolute top-6 right-6 p-2 hover:bg-neutral-100 rounded-full transition-colors"
              >
                <X className="w-5 h-5" />
              </button>

              <div className="w-16 h-16 bg-neutral-900 rounded-2xl flex items-center justify-center mb-6">
                {limitReached ? <Zap className="w-8 h-8 text-yellow-400" /> : <Lock className="w-8 h-8 text-white" />}
              </div>

              <h2 className="text-2xl font-bold text-neutral-900 mb-2">
                {limitReached ? 'Usage Limit Reached' : `${minPlan.charAt(0).toUpperCase() + minPlan.slice(1)} Plan Required`}
              </h2>
              <p className="text-neutral-500 mb-8">
                {limitReached 
                  ? `You've reached your monthly limit of ${limit === Infinity ? 'unlimited' : limit} ${service}s for the ${profile?.plan} plan. Upgrade to a higher tier for more outputs.`
                  : profile?.plan !== 'free' 
                    ? `Your current ${profile?.plan} plan doesn't cover ${feature}. Upgrade to a higher tier to unlock this.`
                    : `You need a ${minPlan} subscription to use ${feature}. You can play around with the tools, but downloading and saving results requires a plan.`
                }
              </p>

              <div className="space-y-4 mb-8">
                <div className="flex items-start gap-3">
                  <CheckCircle2 className="w-5 h-5 text-green-500 mt-0.5" />
                  <p className="text-sm text-neutral-600">Unlimited downloads & exports (Business)</p>
                </div>
                <div className="flex items-start gap-3">
                  <CheckCircle2 className="w-5 h-5 text-green-500 mt-0.5" />
                  <p className="text-sm text-neutral-600">AI-powered content optimization</p>
                </div>
                <div className="flex items-start gap-3">
                  <CheckCircle2 className="w-5 h-5 text-green-500 mt-0.5" />
                  <p className="text-sm text-neutral-600">Custom branding & no watermarks</p>
                </div>
              </div>

              <div className="bg-neutral-50 p-6 rounded-3xl border border-neutral-200 mb-8">
                <h3 className="font-bold text-sm uppercase tracking-widest text-neutral-400 mb-4 flex items-center gap-2">
                  <CreditCard className="w-4 h-4" />
                  {profile?.plan === 'free' ? 'Upgrade Your Tier' : 'Plan Status'}
                </h3>
                <p className="text-sm text-neutral-700 mb-4">
                  {limitReached 
                    ? "Unlock more outputs by upgrading your subscription today."
                    : profile?.plan !== 'free'
                      ? "If you recently upgraded, please wait for administrative verification. This typically takes 2-24 hours."
                      : "Make payment to the account details provided in your dashboard, then send your proof of payment to the admin for activation."
                  }
                </p>
                <div className="flex items-center gap-2 text-neutral-900 font-bold">
                  <MessageSquare className="w-4 h-4" />
                  Contact Admin for Details
                </div>
              </div>

              <Link 
                to="/billing"
                onClick={() => setShowModal(false)}
                className="w-full py-4 bg-neutral-900 text-white rounded-2xl font-bold hover:bg-neutral-800 transition-all flex items-center justify-center gap-2"
              >
                <CreditCard className="w-5 h-5" />
                Go to Billing
              </Link>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
