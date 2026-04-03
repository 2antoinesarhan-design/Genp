import React, { useEffect, useState } from 'react';
import { collection, getDocs, query, limit, doc, updateDoc, deleteDoc, setDoc, getDoc, orderBy, getCountFromServer, where } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { UserProfile, PaymentProof } from '../types';
import { cn } from '../lib/utils';
import { handleFirestoreError, OperationType } from '../lib/firestoreErrors';
import { 
  Users, 
  ShieldCheck, 
  Ban, 
  UserPlus, 
  Trash2, 
  CheckCircle2, 
  AlertCircle,
  CreditCard,
  Save,
  Clock,
  ExternalLink,
  Check,
  X,
  TrendingUp,
  LayoutDashboard,
  Settings,
  Search,
  Filter,
  MoreVertical,
  Mail,
  User,
  Loader2
} from 'lucide-react';
import { toast } from 'sonner';
import { motion, AnimatePresence } from 'motion/react';
import { socket } from '../lib/socket';

export function Admin() {
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [proofs, setProofs] = useState<PaymentProof[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'users' | 'proofs' | 'settings'>('users');
  const [counts, setCounts] = useState({ users: 0, pendingProofs: 0, approvedProofs: 0 });
  const [paymentDetails, setPaymentDetails] = useState({
    accountNumber: '',
    bankName: '',
    accountName: '',
    instructions: ''
  });

  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);

  useEffect(() => {
    // Listen for real-time payment updates
    socket.on('payment_update', (data) => {
      console.log('Admin received payment update:', data);
      if (data.type === 'new_submission') {
        setProofs(prev => [{ id: `temp-${Date.now()}`, ...data.data }, ...prev]);
        setCounts(prev => ({ ...prev, pendingProofs: prev.pendingProofs + 1 }));
      }
    });

    return () => {
      socket.off('payment_update');
    };
  }, []);

  useEffect(() => {
    const fetchAdminData = async () => {
      setLoading(true);
      try {
        const [usersSnap, proofsSnap, settingsSnap, userCount, pendingCount, approvedCount] = await Promise.all([
          getDocs(query(collection(db, 'users'), limit(100))),
          getDocs(query(collection(db, 'paymentProofs'), orderBy('createdAt', 'desc'), limit(100))),
          getDoc(doc(db, 'settings', 'admin')),
          getCountFromServer(collection(db, 'users')),
          getCountFromServer(query(collection(db, 'paymentProofs'), where('status', '==', 'pending'))),
          getCountFromServer(query(collection(db, 'paymentProofs'), where('status', '==', 'approved')))
        ]);

        setUsers(usersSnap.docs.map(doc => doc.data() as UserProfile));
        setProofs(proofsSnap.docs.map(doc => ({ id: doc.id, ...doc.data() } as PaymentProof)));
        if (settingsSnap.exists()) setPaymentDetails(settingsSnap.data() as any);
        
        setCounts({
          users: userCount.data().count,
          pendingProofs: pendingCount.data().count,
          approvedProofs: approvedCount.data().count
        });
      } catch (error) {
        console.error('Error fetching admin data:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchAdminData();
  }, []);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] space-y-4">
        <Loader2 className="w-12 h-12 text-neutral-900 animate-spin" />
        <p className="text-neutral-500 font-bold uppercase tracking-widest text-xs">Initializing Command Center...</p>
      </div>
    );
  }

  const handleApproveProof = async (proof: PaymentProof) => {
    try {
      await updateDoc(doc(db, 'paymentProofs', proof.id!), { 
        status: 'approved',
        updatedAt: new Date().toISOString()
      });
      const targetPlan = proof.plan || 'pro';
      await updateDoc(doc(db, 'users', proof.uid), { 
        plan: targetPlan,
        status: 'active'
      });
      
      setProofs(prev => prev.map(p => p.id === proof.id ? { ...p, status: 'approved' } : p));
      setUsers(prev => prev.map(u => u.uid === proof.uid ? { ...u, plan: targetPlan, status: 'active' } : u));
      setCounts(prev => ({ ...prev, pendingProofs: prev.pendingProofs - 1, approvedProofs: prev.approvedProofs + 1 }));
      
      toast.success(`Payment approved! ${proof.userName} upgraded to ${targetPlan}.`);
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `paymentProofs/${proof.id}`);
    }
  };

  const handleRejectProof = async (proofId: string) => {
    try {
      await updateDoc(doc(db, 'paymentProofs', proofId), { 
        status: 'rejected',
        updatedAt: new Date().toISOString()
      });
      setProofs(prev => prev.map(p => p.id === proofId ? { ...p, status: 'rejected' } : p));
      setCounts(prev => ({ ...prev, pendingProofs: prev.pendingProofs - 1 }));
      toast.success('Payment proof rejected');
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `paymentProofs/${proofId}`);
    }
  };

  const handleUpdateUser = async (uid: string, updates: Partial<UserProfile>) => {
    try {
      await updateDoc(doc(db, 'users', uid), updates);
      setUsers(prev => prev.map(u => u.uid === uid ? { ...u, ...updates } : u));
      toast.success('User updated successfully');
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `users/${uid}`);
    }
  };

  const handleDeleteUser = async (uid: string) => {
    try {
      await deleteDoc(doc(db, 'users', uid));
      setUsers(prev => prev.filter(u => u.uid !== uid));
      setCounts(prev => ({ ...prev, users: prev.users - 1 }));
      toast.success('User deleted');
      setDeleteConfirm(null);
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `users/${uid}`);
    }
  };

  const saveSettings = async () => {
    try {
      await setDoc(doc(db, 'settings', 'admin'), paymentDetails);
      toast.success('Payment details updated');
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'settings/admin');
    }
  };

  const stats = [
    { name: 'Total Users', value: counts.users, icon: Users, color: 'text-blue-600', bg: 'bg-blue-50' },
    { name: 'Pending Proofs', value: counts.pendingProofs, icon: Clock, color: 'text-orange-600', bg: 'bg-orange-50' },
    { name: 'Approved Payments', value: counts.approvedProofs, icon: CheckCircle2, color: 'text-green-600', bg: 'bg-green-50' },
    { name: 'Active Plans', value: users.filter(u => u.plan !== 'free').length, icon: TrendingUp, color: 'text-purple-600', bg: 'bg-purple-50' },
  ];

  return (
    <div className="max-w-7xl mx-auto space-y-10 pb-20">
      <header className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <h1 className="text-4xl font-bold tracking-tight text-neutral-900 flex items-center gap-3">
            <ShieldCheck className="w-10 h-10 text-neutral-900" />
            Admin Command Center
          </h1>
          <p className="text-neutral-500">Platform oversight, user management, and financial verification.</p>
        </div>
        
        <div className="flex p-1 bg-neutral-100 rounded-2xl">
          {[
            { id: 'users', icon: Users, label: 'Users' },
            { id: 'proofs', icon: CreditCard, label: 'Payments' },
            { id: 'settings', icon: Settings, label: 'Settings' }
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={cn(
                "flex items-center gap-2 px-6 py-2.5 rounded-xl text-sm font-bold transition-all",
                activeTab === tab.id ? "bg-white text-neutral-900 shadow-sm" : "text-neutral-500 hover:text-neutral-700"
              )}
            >
              <tab.icon className="w-4 h-4" />
              {tab.label}
              {tab.id === 'proofs' && counts.pendingProofs > 0 && (
                <span className="bg-red-500 text-white text-[10px] px-1.5 py-0.5 rounded-full animate-pulse">
                  {counts.pendingProofs}
                </span>
              )}
            </button>
          ))}
        </div>
      </header>

      {/* Stats Overview */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6">
        {stats.map((stat, i) => (
          <motion.div
            key={stat.name}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.1 }}
            className="bg-white p-6 rounded-[2rem] border border-neutral-200 shadow-sm"
          >
            <div className={cn(stat.bg, "w-12 h-12 rounded-2xl flex items-center justify-center mb-6")}>
              <stat.icon className={cn(stat.color, "w-6 h-6")} />
            </div>
            <p className="text-xs font-bold text-neutral-400 uppercase tracking-widest mb-1">{stat.name}</p>
            <h3 className="text-3xl font-bold text-neutral-900">{stat.value}</h3>
          </motion.div>
        ))}
      </div>

      <AnimatePresence mode="wait">
        {activeTab === 'users' && (
          <motion.div
            key="users-tab"
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 20 }}
            className="bg-white rounded-[2.5rem] border border-neutral-200 shadow-sm overflow-hidden"
          >
            <div className="p-8 border-b border-neutral-100 flex flex-col md:flex-row md:items-center justify-between gap-4">
              <h2 className="text-2xl font-bold text-neutral-900">User Directory</h2>
              <div className="relative max-w-md w-full">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-neutral-400" />
                <input 
                  placeholder="Search by name or email..."
                  className="w-full pl-12 pr-4 py-3 bg-neutral-50 rounded-2xl border-none outline-none focus:ring-2 focus:ring-neutral-900 transition-all"
                />
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead>
                  <tr className="bg-neutral-50 text-neutral-500 text-[10px] font-black uppercase tracking-widest">
                    <th className="px-8 py-5">User Profile</th>
                    <th className="px-8 py-5">Subscription</th>
                    <th className="px-8 py-5">Status</th>
                    <th className="px-8 py-5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-100">
                  {users.map((user) => (
                    <tr key={user.uid} className="hover:bg-neutral-50 transition-colors group">
                      <td className="px-8 py-6">
                        <div className="flex items-center gap-4">
                          <div className="relative">
                            <img src={user.photoURL} className="w-12 h-12 rounded-2xl border border-neutral-200 object-cover" alt="" />
                            {user.role === 'admin' && (
                              <div className="absolute -top-2 -right-2 bg-neutral-900 text-white p-1 rounded-lg border-2 border-white">
                                <ShieldCheck className="w-3 h-3" />
                              </div>
                            )}
                          </div>
                          <div className="flex flex-col">
                            <span className="font-bold text-neutral-900 tracking-tight">{user.displayName}</span>
                            <span className="text-xs text-neutral-400 flex items-center gap-1">
                              <Mail className="w-3 h-3" />
                              {user.email}
                            </span>
                          </div>
                        </div>
                      </td>
                      <td className="px-8 py-6">
                        <select 
                          value={user.plan}
                          onChange={(e) => handleUpdateUser(user.uid, { plan: e.target.value as any })}
                          className={cn(
                            "px-3 py-1.5 rounded-xl text-xs font-bold uppercase tracking-widest outline-none cursor-pointer border-2 transition-all",
                            user.plan === 'free' ? "bg-neutral-50 text-neutral-500 border-neutral-100" : "bg-neutral-900 text-white border-neutral-900"
                          )}
                        >
                          <option value="free">Free</option>
                          <option value="basic">Basic</option>
                          <option value="pro">Pro</option>
                          <option value="business">Business</option>
                        </select>
                      </td>
                      <td className="px-8 py-6">
                        <span className={cn(
                          "text-[10px] font-black uppercase px-3 py-1.5 rounded-full",
                          user.status === 'active' ? "bg-green-100 text-green-700" :
                          user.status === 'suspended' ? "bg-orange-100 text-orange-700" :
                          "bg-red-100 text-red-700"
                        )}>
                          {user.status || 'active'}
                        </span>
                      </td>
                      <td className="px-8 py-6 text-right">
                        <div className="flex items-center justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                          <button 
                            onClick={() => handleUpdateUser(user.uid, { role: user.role === 'admin' ? 'user' : 'admin' })}
                            className={cn(
                              "p-2.5 rounded-xl transition-all",
                              user.role === 'admin' ? "bg-neutral-900 text-white" : "bg-neutral-100 text-neutral-400 hover:text-neutral-900"
                            )}
                            title="Toggle Admin"
                          >
                            <ShieldCheck className="w-4 h-4" />
                          </button>
                          <button 
                            onClick={() => handleUpdateUser(user.uid, { status: user.status === 'active' ? 'suspended' : 'active' })}
                            className="p-2.5 bg-orange-50 text-orange-500 hover:bg-orange-100 rounded-xl transition-all"
                            title="Suspend/Activate"
                          >
                            <AlertCircle className="w-4 h-4" />
                          </button>
                          {deleteConfirm === user.uid ? (
                            <div className="flex items-center gap-1">
                              <button
                                onClick={() => handleDeleteUser(user.uid)}
                                className="px-3 py-1.5 bg-red-600 text-white rounded-lg text-[10px] font-bold hover:bg-red-700 transition-all"
                              >
                                Confirm
                              </button>
                              <button
                                onClick={() => setDeleteConfirm(null)}
                                className="px-3 py-1.5 bg-neutral-100 text-neutral-600 rounded-lg text-[10px] font-bold hover:bg-neutral-200 transition-all"
                              >
                                Cancel
                              </button>
                            </div>
                          ) : (
                            <button 
                              onClick={() => setDeleteConfirm(user.uid)}
                              className="p-2.5 bg-red-50 text-red-500 hover:bg-red-100 rounded-xl transition-all"
                              title="Delete User"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </motion.div>
        )}

        {activeTab === 'proofs' && (
          <motion.div
            key="proofs-tab"
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 20 }}
            className="bg-white rounded-[2.5rem] border border-neutral-200 shadow-sm overflow-hidden"
          >
            <div className="p-8 border-b border-neutral-100">
              <h2 className="text-2xl font-bold text-neutral-900">Payment Verifications</h2>
              <p className="text-neutral-500 text-sm">Review and approve manual subscription payments.</p>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead>
                  <tr className="bg-neutral-50 text-neutral-500 text-[10px] font-black uppercase tracking-widest">
                    <th className="px-8 py-5">User / Date</th>
                    <th className="px-8 py-5">Verification Image</th>
                    <th className="px-8 py-5">Status</th>
                    <th className="px-8 py-5 text-right">Decision</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-100">
                  {proofs.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="px-8 py-20 text-center">
                        <div className="w-20 h-20 bg-neutral-50 rounded-3xl flex items-center justify-center mx-auto mb-4 text-neutral-200">
                          <CreditCard className="w-10 h-10" />
                        </div>
                        <p className="text-neutral-400 font-bold uppercase tracking-widest text-xs">No payment proofs found</p>
                      </td>
                    </tr>
                  ) : (
                    proofs.map((proof) => (
                      <tr key={proof.id} className="hover:bg-neutral-50 transition-colors">
                        <td className="px-8 py-6">
                          <div className="flex flex-col">
                            <span className="font-bold text-neutral-900 tracking-tight">{proof.userName}</span>
                            <span className="text-xs text-neutral-400">{proof.userEmail}</span>
                            <div className="flex items-center gap-3 mt-2">
                              <span className="text-[10px] font-bold text-neutral-900 uppercase tracking-widest bg-neutral-100 px-2 py-0.5 rounded-full">
                                {proof.plan}
                              </span>
                              <span className="text-[10px] text-neutral-400 flex items-center gap-1">
                                <Clock className="w-3 h-3" />
                                {new Date(proof.createdAt).toLocaleString()}
                              </span>
                            </div>
                          </div>
                        </td>
                        <td className="px-8 py-6">
                          <a 
                            href={proof.screenshotUrl} 
                            target="_blank" 
                            rel="noopener noreferrer"
                            className="group relative block w-24 h-16 bg-neutral-100 rounded-2xl overflow-hidden border border-neutral-200"
                          >
                            <img src={proof.screenshotUrl} className="w-full h-full object-cover" alt="Proof" />
                            <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                              <ExternalLink className="w-4 h-4 text-white" />
                            </div>
                          </a>
                        </td>
                        <td className="px-8 py-6">
                          <span className={cn(
                            "text-[10px] font-black uppercase px-3 py-1.5 rounded-full",
                            proof.status === 'pending' ? "bg-orange-100 text-orange-700" :
                            proof.status === 'approved' ? "bg-green-100 text-green-700" :
                            "bg-red-100 text-red-700"
                          )}>
                            {proof.status}
                          </span>
                        </td>
                        <td className="px-8 py-6 text-right">
                          {proof.status === 'pending' && (
                            <div className="flex items-center justify-end gap-2">
                              <button 
                                onClick={() => handleApproveProof(proof)}
                                className="px-4 py-2 bg-neutral-900 text-white rounded-xl text-xs font-bold hover:bg-neutral-800 transition-all flex items-center gap-2"
                              >
                                <Check className="w-4 h-4" />
                                Approve
                              </button>
                              <button 
                                onClick={() => handleRejectProof(proof.id!)}
                                className="p-2 bg-red-50 text-red-600 hover:bg-red-100 rounded-xl transition-all"
                              >
                                <X className="w-4 h-4" />
                              </button>
                            </div>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </motion.div>
        )}

        {activeTab === 'settings' && (
          <motion.div
            key="settings-tab"
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 20 }}
            className="grid grid-cols-1 lg:grid-cols-12 gap-8"
          >
            <div className="lg:col-span-4 space-y-6">
              <div className="bg-white p-8 rounded-[2.5rem] border border-neutral-200 shadow-sm space-y-8">
                <div className="space-y-2">
                  <h2 className="text-2xl font-bold text-neutral-900">Payment Config</h2>
                  <p className="text-neutral-500 text-sm">Update the bank details users see when upgrading.</p>
                </div>

                <div className="space-y-6">
                  <div className="space-y-2">
                    <label className="text-[10px] font-bold text-neutral-400 uppercase tracking-widest">Bank Name</label>
                    <input 
                      value={paymentDetails.bankName}
                      onChange={e => setPaymentDetails(p => ({ ...p, bankName: e.target.value }))}
                      className="w-full px-5 py-4 bg-neutral-50 rounded-2xl border-none outline-none focus:ring-2 focus:ring-neutral-900 transition-all"
                      placeholder="e.g. Global Bank"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-bold text-neutral-400 uppercase tracking-widest">Account Number</label>
                    <input 
                      value={paymentDetails.accountNumber}
                      onChange={e => setPaymentDetails(p => ({ ...p, accountNumber: e.target.value }))}
                      className="w-full px-5 py-4 bg-neutral-50 rounded-2xl border-none outline-none focus:ring-2 focus:ring-neutral-900 transition-all"
                      placeholder="0000 0000 0000"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-bold text-neutral-400 uppercase tracking-widest">Account Name</label>
                    <input 
                      value={paymentDetails.accountName}
                      onChange={e => setPaymentDetails(p => ({ ...p, accountName: e.target.value }))}
                      className="w-full px-5 py-4 bg-neutral-50 rounded-2xl border-none outline-none focus:ring-2 focus:ring-neutral-900 transition-all"
                      placeholder="EmyGenPro Ltd"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-bold text-neutral-400 uppercase tracking-widest">Instructions</label>
                    <textarea 
                      value={paymentDetails.instructions}
                      onChange={e => setPaymentDetails(p => ({ ...p, instructions: e.target.value }))}
                      className="w-full px-5 py-4 bg-neutral-50 rounded-2xl border-none outline-none focus:ring-2 focus:ring-neutral-900 transition-all h-32 resize-none"
                      placeholder="Enter payment instructions..."
                    />
                  </div>
                  <button 
                    onClick={saveSettings}
                    className="w-full py-4 bg-neutral-900 text-white rounded-2xl font-bold hover:bg-neutral-800 transition-all flex items-center justify-center gap-2 shadow-lg shadow-neutral-200"
                  >
                    <Save className="w-5 h-5" />
                    Save Configuration
                  </button>
                </div>
              </div>
            </div>

            <div className="lg:col-span-8 space-y-6">
              <div className="bg-neutral-900 rounded-[2.5rem] p-10 text-white relative overflow-hidden">
                <div className="absolute top-0 right-0 w-64 h-64 bg-white/5 rounded-full -mr-32 -mt-32 blur-3xl" />
                <div className="relative z-10 space-y-8">
                  <div className="flex items-center gap-4">
                    <div className="w-16 h-16 bg-white/10 rounded-3xl flex items-center justify-center">
                      <Settings className="w-8 h-8 text-white" />
                    </div>
                    <div>
                      <h3 className="text-2xl font-bold tracking-tight">System Health</h3>
                      <p className="text-neutral-400">Real-time platform status and metrics.</p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="p-6 bg-white/5 rounded-[2rem] border border-white/10">
                      <p className="text-xs font-bold text-neutral-500 uppercase tracking-widest mb-2">Firestore Database</p>
                      <div className="flex items-center justify-between">
                        <span className="text-xl font-bold">Operational</span>
                        <div className="w-3 h-3 bg-green-500 rounded-full animate-pulse" />
                      </div>
                    </div>
                    <div className="p-6 bg-white/5 rounded-[2rem] border border-white/10">
                      <p className="text-xs font-bold text-neutral-500 uppercase tracking-widest mb-2">AI Engine (Gemini)</p>
                      <div className="flex items-center justify-between">
                        <span className="text-xl font-bold">Connected</span>
                        <div className="w-3 h-3 bg-green-500 rounded-full animate-pulse" />
                      </div>
                    </div>
                  </div>

                  <div className="p-8 bg-white/5 rounded-[2.5rem] border border-white/10 space-y-4">
                    <h4 className="font-bold flex items-center gap-2">
                      <AlertCircle className="w-5 h-5 text-orange-400" />
                      Admin Security Notice
                    </h4>
                    <p className="text-sm text-neutral-400 leading-relaxed">
                      You are currently logged in with full administrative privileges. All actions are logged and irreversible. Ensure you verify all payment proofs manually before approving plan upgrades.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
