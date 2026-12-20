import React, { useState, useMemo } from 'react';
import { Plus, DollarSign, Users, AlertCircle, TrendingUp, X, Save, Bell, CheckCircle, Search, Trash2, History, AlertTriangle, Calendar, Edit, ChevronDown, User, Phone, Lock } from 'lucide-react';
import { AppData, Member, PaymentRecord } from '../types';
import { calculateFinancials, formatCurrency, addMember, updateMember, deleteMember } from '../services/dataService';

interface Props {
  data: AppData;
  onLogout: () => void;
}

interface DeleteConfirmation {
  isOpen: boolean;
  type: 'member' | 'payment';
  title: string;
  message: string;
  onConfirm: () => void;
}

interface EditMemberState {
  isOpen: boolean;
  memberId: string | null;
  name: string;
  phone: string;
  monthlyFee: string;
  joinDate: string;
  pin: string;
}

export const AdminDashboard: React.FC<Props> = ({ data, onLogout }) => {
  const [showAddMember, setShowAddMember] = useState(false);
  const [showPaymentModal, setShowPaymentModal] = useState<string | null>(null);
  const [viewHistoryMember, setViewHistoryMember] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [showYearlyReport, setShowYearlyReport] = useState(true);
  
  // Helper to get today's date string YYYY-MM-DD
  const getTodayString = () => {
    const now = new Date();
    return now.getFullYear() + '-' + String(now.getMonth() + 1).padStart(2, '0') + '-' + String(now.getDate()).padStart(2, '0');
  };

  // Delete Confirmation State
  const [deleteState, setDeleteState] = useState<DeleteConfirmation>({
    isOpen: false,
    type: 'member',
    title: '',
    message: '',
    onConfirm: () => {},
  });

  // Edit Member State
  const [editMemberState, setEditMemberState] = useState<EditMemberState>({
    isOpen: false,
    memberId: null,
    name: '',
    phone: '',
    monthlyFee: '',
    joinDate: '',
    pin: '',
  });

  // Stats
  const stats = data.members.reduce((acc, member) => {
    const fin = calculateFinancials(member);
    acc.collected += fin.totalContributed;
    acc.due += fin.due;
    return acc;
  }, { collected: 0, due: 0 });

  // Yearly Summary Calculation
  const yearlySummary = useMemo(() => {
    const summary: Record<number, { expected: number, collected: number }> = {};
    const now = new Date();
    const currentYear = now.getFullYear();
    const currentMonth = now.getMonth();

    data.members.forEach(member => {
        const joinDate = new Date(member.joinDate);
        const joinYear = joinDate.getFullYear();
        
        const memberMaxPaymentYear = member.payments.length > 0 
            ? Math.max(...member.payments.map(p => p.year)) 
            : currentYear;
        const maxYear = Math.max(currentYear, memberMaxPaymentYear);

        for (let y = joinYear; y <= maxYear; y++) {
            if (!summary[y]) summary[y] = { expected: 0, collected: 0 };
            
            let startMonth = 0;
            let endMonth = 11;

            if (y === joinYear) startMonth = joinDate.getMonth();
            if (y === currentYear) endMonth = currentMonth;
            
            if (y <= currentYear) {
                const activeMonths = Math.max(0, endMonth - startMonth + 1);
                summary[y].expected += activeMonths * member.monthlyFee;
            }
        }

        member.payments.forEach(p => {
             if (!summary[p.year]) summary[p.year] = { expected: 0, collected: 0 };
             summary[p.year].collected += p.amount;
        });
    });

    return Object.entries(summary)
        .map(([year, data]) => ({
            year: Number(year),
            collected: data.collected,
            expected: data.expected,
            due: Math.max(0, data.expected - data.collected),
            percent: data.expected > 0 ? Math.min(100, Math.round((data.collected / data.expected) * 100)) : (data.collected > 0 ? 100 : 0)
        }))
        .sort((a, b) => b.year - a.year);
  }, [data.members]);

  const summaryTotals = yearlySummary.reduce((acc, curr) => ({
      expected: acc.expected + curr.expected,
      collected: acc.collected + curr.collected,
      due: acc.due + curr.due
  }), { expected: 0, collected: 0, due: 0 });

  // Add Member Form State
  const [newMember, setNewMember] = useState({
    name: '',
    phone: '',
    monthlyFee: 500,
    pin: '',
    joinDate: getTodayString()
  });

  // Payment Form State
  const [paymentForm, setPaymentForm] = useState<{
    amount: number;
    selectedMonths: number[];
    year: number;
    date: string;
  }>({
    amount: 0,
    selectedMonths: [],
    year: new Date().getFullYear(),
    date: getTodayString()
  });

  // Form Validation State
  const [formErrors, setFormErrors] = useState<{ phone?: string }>({});

  const handleAddMember = async (e: React.FormEvent) => {
    e.preventDefault();

    // Reset errors
    setFormErrors({});

    // Phone Validation: 10-11 digits, numbers only
    const phoneRegex = /^\d{10,11}$/;
    if (!phoneRegex.test(newMember.phone.trim())) {
        setFormErrors({ phone: "Phone number must be 10-11 digits (numbers only)." });
        return;
    }

    const finalJoinDate = newMember.joinDate;
    
    // Creating date at Noon UTC to prevent timezone fallback issues
    const safeJoinDate = new Date(finalJoinDate + 'T12:00:00');

    const member: Member = {
      id: Date.now().toString(),
      name: newMember.name.trim(),
      phone: newMember.phone.trim(),
      pin: newMember.pin.trim() || '1234',
      monthlyFee: newMember.monthlyFee,
      joinDate: safeJoinDate.toISOString(),
      payments: []
    };
    
    try {
        await addMember(member);
        setShowAddMember(false);
        setNewMember({ name: '', phone: '', monthlyFee: 500, pin: '', joinDate: getTodayString() });
    } catch (err) {
        alert("Failed to add member. Please try again.");
    }
  };

  const handleAddPayment = async (memberId: string) => {
    const member = data.members.find(m => m.id === memberId);
    if (!member) return;

    if (paymentForm.selectedMonths.length === 0) {
        alert("Please select at least one month.");
        return;
    }

    // Create unique ID for each record
    const newPayments: PaymentRecord[] = paymentForm.selectedMonths.map(month => ({
      id: Date.now().toString() + Math.random().toString(36).substring(2, 9),
      amount: paymentForm.amount,
      month: month,
      year: paymentForm.year,
      date: paymentForm.date
    }));

    const updatedMember = {
      ...member,
      payments: [...member.payments, ...newPayments]
    };

    try {
        await updateMember(updatedMember);
        setShowPaymentModal(null);
    } catch (err) {
        alert("Failed to record payment.");
    }
  };

  const handleSendReminder = (member: Member) => {
    alert(`Reminder sent to ${member.name} (${member.phone}) for dues.`);
  };

  const handleEditMember = (member: Member) => {
      setEditMemberState({
          isOpen: true,
          memberId: member.id,
          name: member.name,
          phone: member.phone,
          monthlyFee: member.monthlyFee.toString(),
          joinDate: member.joinDate.split('T')[0],
          pin: member.pin
      });
  };

  const handleUpdateMember = async () => {
      if (!editMemberState.memberId) return;
      
      const member = data.members.find(m => m.id === editMemberState.memberId);
      if (!member) return;

      const finalJoinDate = editMemberState.joinDate;

      const safeJoinDate = new Date(finalJoinDate + 'T12:00:00');

      const updatedMember = {
          ...member,
          name: editMemberState.name.trim(),
          phone: editMemberState.phone.trim(),
          monthlyFee: Number(editMemberState.monthlyFee),
          joinDate: safeJoinDate.toISOString(),
          pin: editMemberState.pin.trim()
      };

      try {
          await updateMember(updatedMember);
          setEditMemberState({ isOpen: false, memberId: null, name: '', phone: '', monthlyFee: '', joinDate: '', pin: '' });
      } catch (err) {
          alert("Failed to update member.");
      }
  };

  // Delete Handlers
  const requestDeleteMember = (member: Member) => {
    setDeleteState({
      isOpen: true,
      type: 'member',
      title: 'Delete Member',
      message: `Are you sure you want to remove ${member.name}? This action cannot be undone and all payment history will be lost.`,
      onConfirm: async () => {
        try {
            await deleteMember(member.id);
            setDeleteState(prev => ({ ...prev, isOpen: false }));
        } catch (err) {
            alert("Failed to delete member.");
        }
      }
    });
  };

  const requestDeletePayment = (memberId: string, payment: PaymentRecord) => {
    setDeleteState({
      isOpen: true,
      type: 'payment',
      title: 'Delete Payment Record',
      message: `Are you sure you want to delete the payment of ${formatCurrency(payment.amount)}? This will affect the member's total contribution.`,
      onConfirm: async () => {
        const member = data.members.find(m => m.id === memberId);
        if (!member) return;

        const updatedMember = {
            ...member,
            payments: member.payments.filter(p => p.id !== payment.id)
        };

        try {
            await updateMember(updatedMember);
            setDeleteState(prev => ({ ...prev, isOpen: false }));
        } catch (err) {
            alert("Failed to delete payment.");
        }
      }
    });
  };

  const filteredMembers = data.members.filter(m => 
    m.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
    m.phone.includes(searchTerm)
  );

  const historyMember = viewHistoryMember ? data.members.find(m => m.id === viewHistoryMember) : null;
  const paymentModalMember = showPaymentModal ? data.members.find(m => m.id === showPaymentModal) : null;
  const paidMonthsForSelectedYear = useMemo(() => {
      if (!paymentModalMember) return [];
      return paymentModalMember.payments
          .filter(p => p.year === paymentForm.year)
          .map(p => p.month);
  }, [paymentModalMember, paymentForm.year]);

  return (
    <div className="min-h-screen bg-gray-50 pb-20 font-sans text-gray-900">
      {/* Header */}
      <header className="bg-white/80 backdrop-blur-md border-b border-gray-200 sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 py-4 flex justify-between items-center">
          <div className="flex items-center gap-3">
            <div className="bg-emerald-600 p-2.5 rounded-xl shadow-lg shadow-emerald-600/20 text-white">
                <TrendingUp className="w-6 h-6" />
            </div>
            <div>
                <h1 className="text-xl font-bold tracking-tight text-gray-900">{data.organizationName}</h1>
                <p className="text-emerald-600 text-xs font-semibold uppercase tracking-wider">Admin Dashboard</p>
            </div>
          </div>
          <button 
            onClick={onLogout} 
            className="text-sm font-medium text-gray-500 hover:text-gray-900 bg-gray-100 hover:bg-gray-200 px-5 py-2.5 rounded-xl transition-all"
          >
            Sign Out
          </button>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 py-10 space-y-10">
        
        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-white p-6 rounded-3xl shadow-sm border border-gray-100 hover:shadow-lg hover:border-emerald-100 transition-all group">
            <div className="flex justify-between items-start">
              <div>
                <p className="text-sm font-semibold text-gray-500 uppercase tracking-wide">Total Collected</p>
                <h3 className="text-3xl font-bold text-gray-900 mt-3">{formatCurrency(stats.collected)}</h3>
              </div>
              <div className="p-3 bg-emerald-50 rounded-2xl text-emerald-600 group-hover:scale-110 transition-transform duration-300">
                <DollarSign className="w-7 h-7" />
              </div>
            </div>
          </div>
          
          <div className="bg-white p-6 rounded-3xl shadow-sm border border-gray-100 hover:shadow-lg hover:border-red-100 transition-all group">
            <div className="flex justify-between items-start">
              <div>
                <p className="text-sm font-semibold text-gray-500 uppercase tracking-wide">Outstanding Dues</p>
                <h3 className="text-3xl font-bold text-gray-900 mt-3">{formatCurrency(stats.due)}</h3>
              </div>
              <div className="p-3 bg-red-50 rounded-2xl text-red-500 group-hover:scale-110 transition-transform duration-300">
                <AlertCircle className="w-7 h-7" />
              </div>
            </div>
          </div>

          <div className="bg-white p-6 rounded-3xl shadow-sm border border-gray-100 hover:shadow-lg hover:border-blue-100 transition-all group">
            <div className="flex justify-between items-start">
              <div>
                <p className="text-sm font-semibold text-gray-500 uppercase tracking-wide">Active Members</p>
                <h3 className="text-3xl font-bold text-gray-900 mt-3">{data.members.length}</h3>
              </div>
              <div className="p-3 bg-blue-50 rounded-2xl text-blue-600 group-hover:scale-110 transition-transform duration-300">
                <Users className="w-7 h-7" />
              </div>
            </div>
          </div>
        </div>

        {/* Yearly Summary */}
        <div className="bg-white rounded-3xl shadow-sm border border-gray-200 overflow-hidden">
            <div className="p-6 border-b border-gray-100 bg-gray-50/50 flex items-center justify-between">
                <div className="flex items-center gap-2">
                    <div className="w-1.5 h-1.5 rounded-full bg-emerald-500"></div>
                    <h3 className="text-lg font-bold text-gray-900">Yearly Financial Report</h3>
                </div>
                <button
                    onClick={() => setShowYearlyReport(!showYearlyReport)}
                    className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:ring-offset-2 ${
                        showYearlyReport ? 'bg-emerald-600' : 'bg-gray-200'
                    }`}
                >
                    <span
                        className={`${
                            showYearlyReport ? 'translate-x-6' : 'translate-x-1'
                        } inline-block h-4 w-4 transform rounded-full bg-white transition-transform`}
                    />
                </button>
            </div>
            {showYearlyReport && (
                <div className="overflow-x-auto animate-in slide-in-from-top-2 duration-200">
                    <table className="w-full text-left">
                        <thead className="bg-gray-50 text-gray-500 text-xs uppercase font-bold tracking-wider">
                            <tr>
                                <th className="px-8 py-5">Year</th>
                                <th className="px-8 py-5 text-right">Collected</th>
                                <th className="px-8 py-5 text-right">Outstanding</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100">
                            {yearlySummary.map((yearStat) => (
                                <tr key={yearStat.year} className="hover:bg-gray-50/80 transition-colors">
                                    <td className="px-8 py-5 font-bold text-gray-700">{yearStat.year}</td>
                                    <td className="px-8 py-5 text-right text-emerald-600 font-bold">{formatCurrency(yearStat.collected)}</td>
                                    <td className="px-8 py-5 text-right text-red-500 font-medium">{formatCurrency(yearStat.due)}</td>
                                </tr>
                            ))}
                            {yearlySummary.length > 0 && (
                                <tr className="bg-emerald-50/30 border-t-2 border-emerald-100">
                                    <td className="px-8 py-5 font-bold text-emerald-900 uppercase text-xs tracking-wider">Total Summary</td>
                                    <td className="px-8 py-5 text-right font-bold text-emerald-700">{formatCurrency(summaryTotals.collected)}</td>
                                    <td className="px-8 py-5 text-right font-bold text-red-600">{formatCurrency(summaryTotals.due)}</td>
                                </tr>
                            )}
                            {yearlySummary.length === 0 && (
                                <tr>
                                    <td colSpan={3} className="px-8 py-10 text-center text-gray-400">
                                        No financial records available.
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            )}
        </div>

        {/* Member List */}
        <div className="space-y-4">
          <div className="flex flex-col md:flex-row justify-between md:items-center gap-4">
              <div className="relative w-full md:w-96 group">
                  <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400 group-focus-within:text-emerald-500 transition-colors" />
                  <input 
                      type="text" 
                      placeholder="Search members by name or phone..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="w-full pl-12 pr-4 py-3 border border-gray-200 rounded-2xl text-sm focus:ring-4 focus:ring-emerald-500/10 focus:border-emerald-500 outline-none shadow-sm transition-all text-gray-900 placeholder-gray-400 bg-white"
                  />
              </div>
              <button 
                onClick={() => setShowAddMember(true)}
                className="flex items-center justify-center gap-2 bg-gray-900 hover:bg-black text-white px-6 py-3 rounded-2xl font-semibold transition-all shadow-lg shadow-gray-900/20 active:scale-95 whitespace-nowrap"
              >
                <Plus className="w-5 h-5" />
                Add New Member
              </button>
          </div>

          <div className="bg-white rounded-3xl shadow-sm border border-gray-200 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead className="bg-gray-50 border-b border-gray-100 text-gray-500 text-xs uppercase font-bold tracking-wider">
                  <tr>
                    <th className="px-8 py-6">Member Details</th>
                    <th className="px-8 py-6">Contact</th>
                    <th className="px-8 py-6">Monthly Fee</th>
                    <th className="px-8 py-6 text-right">Contributed</th>
                    <th className="px-8 py-6 text-right">Status</th>
                    <th className="px-8 py-6 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {filteredMembers.map(member => {
                    const fin = calculateFinancials(member);
                    const hasDue = fin.due > 0;
                    return (
                      <tr key={member.id} className="hover:bg-gray-50/60 transition-colors group">
                        <td className="px-8 py-5" title={`Member ID: ${member.id}`}>
                          <div className="flex items-center gap-3">
                              <div className="w-10 h-10 rounded-full bg-gradient-to-br from-gray-100 to-gray-200 flex items-center justify-center text-gray-500 font-bold text-sm">
                                  {member.name.charAt(0)}
                              </div>
                              <div>
                                <div className="font-bold text-gray-900">{member.name}</div>
                                <div className="text-xs text-gray-400 font-mono mt-0.5 opacity-80">ID: {member.id}</div>
                              </div>
                          </div>
                        </td>
                        <td className="px-8 py-5 text-gray-500 font-medium">{member.phone}</td>
                        <td className="px-8 py-5 text-gray-600 font-medium">{formatCurrency(member.monthlyFee)}</td>
                        <td className="px-8 py-5 text-right">
                            <span className="font-bold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-lg">
                                {formatCurrency(fin.totalContributed)}
                            </span>
                        </td>
                        <td className="px-8 py-5 text-right">
                           {hasDue ? (
                               <div className="flex flex-col items-end">
                                   <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-red-50 text-red-600 border border-red-100">
                                       <div className="w-1.5 h-1.5 rounded-full bg-red-500 animate-pulse"></div>
                                       Defaulter
                                   </span>
                                   <span className="text-xs font-bold text-red-500 mt-1">Due: {formatCurrency(fin.due)}</span>
                               </div>
                           ) : (
                               <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-100">
                                   <CheckCircle className="w-3.5 h-3.5" />
                                   Active
                               </span>
                           )}
                        </td>
                        <td className="px-8 py-5">
                          <div className="flex items-center justify-end gap-1 opacity-60 group-hover:opacity-100 transition-opacity">
                              <button
                                  onClick={() => {
                                      setPaymentForm({
                                          amount: member.monthlyFee,
                                          selectedMonths: [],
                                          year: new Date().getFullYear(),
                                          date: getTodayString()
                                      });
                                      setShowPaymentModal(member.id);
                                  }}
                                  className="p-2.5 rounded-xl bg-gray-50 text-emerald-600 hover:bg-emerald-600 hover:text-white transition-all border border-gray-100 shadow-sm"
                                  title="Add Payment"
                              >
                                  <Plus className="w-4 h-4" />
                              </button>
                              
                              <button
                                  onClick={() => handleEditMember(member)}
                                  className="p-2.5 rounded-xl bg-gray-50 text-violet-600 hover:bg-violet-600 hover:text-white transition-all border border-gray-100 shadow-sm"
                                  title="Edit Member Details"
                              >
                                  <Edit className="w-4 h-4" />
                              </button>

                              <button
                                  onClick={() => setViewHistoryMember(member.id)}
                                  className="p-2.5 rounded-xl bg-gray-50 text-blue-600 hover:bg-blue-600 hover:text-white transition-all border border-gray-100 shadow-sm"
                                  title="History"
                              >
                                  <History className="w-4 h-4" />
                              </button>

                              {hasDue && (
                                  <button
                                      onClick={() => handleSendReminder(member)}
                                      className="p-2.5 rounded-xl bg-gray-50 text-amber-600 hover:bg-amber-500 hover:text-white transition-all border border-gray-100 shadow-sm"
                                      title="Send Reminder"
                                  >
                                      <Bell className="w-4 h-4" />
                                  </button>
                              )}

                              <button 
                                  onClick={() => requestDeleteMember(member)}
                                  className="p-2.5 rounded-xl bg-gray-50 text-gray-400 hover:bg-red-500 hover:text-white transition-all border border-gray-100 shadow-sm hover:border-red-500"
                                  title="Delete"
                              >
                                  <Trash2 className="w-4 h-4" />
                              </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              {filteredMembers.length === 0 && (
                  <div className="p-12 text-center flex flex-col items-center justify-center text-gray-400">
                      <Search className="w-12 h-12 mb-4 opacity-20" />
                      <p className="font-medium">No members found matching your search.</p>
                  </div>
              )}
            </div>
          </div>
        </div>
      </main>

      {/* Confirmation Modal */}
      {deleteState.isOpen && (
        <div className="fixed inset-0 bg-gray-900/40 backdrop-blur-sm flex items-center justify-center z-[60] p-4 animate-in fade-in duration-200">
            <div className="bg-white rounded-3xl shadow-2xl w-full max-w-md p-8 transform transition-all scale-100">
                <div className="flex flex-col items-center text-center mb-6">
                    <div className="p-3 bg-red-50 rounded-full mb-4">
                        <AlertTriangle className="w-8 h-8 text-red-500" />
                    </div>
                    <h3 className="text-xl font-bold text-gray-900">{deleteState.title}</h3>
                    <p className="text-gray-500 mt-2 leading-relaxed">
                        {deleteState.message}
                    </p>
                </div>
                <div className="grid grid-cols-2 gap-3">
                    <button 
                        onClick={() => setDeleteState(prev => ({ ...prev, isOpen: false }))}
                        className="px-4 py-3 text-gray-700 font-semibold hover:bg-gray-50 rounded-xl transition-colors border border-gray-200"
                    >
                        Cancel
                    </button>
                    <button 
                        onClick={deleteState.onConfirm}
                        className="px-4 py-3 bg-red-600 text-white font-semibold rounded-xl hover:bg-red-700 transition-colors shadow-lg shadow-red-600/20"
                    >
                        Delete Permanently
                    </button>
                </div>
            </div>
        </div>
      )}

      {/* Edit Member Modal */}
      {editMemberState.isOpen && (
          <div className="fixed inset-0 bg-gray-900/40 backdrop-blur-sm flex items-center justify-center z-[60] p-4 animate-in fade-in duration-200">
              <div className="bg-white rounded-3xl shadow-2xl w-full max-w-md p-8 transform transition-all scale-100">
                  <div className="flex justify-between items-start mb-6">
                      <div>
                        <h3 className="text-xl font-bold text-gray-900">Edit Member Details</h3>
                        <p className="text-sm text-gray-500 mt-1">Update information for this member</p>
                      </div>
                      <div className="p-2 bg-violet-50 rounded-full text-violet-600">
                          <Edit className="w-5 h-5" />
                      </div>
                  </div>
                  
                  <div className="space-y-4 mb-8">
                        <div>
                           <label className="block text-xs font-bold text-gray-500 uppercase tracking-wide mb-2">Name</label>
                           <div className="relative">
                                <User className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 w-4 h-4" />
                                <input
                                     type="text"
                                     className="w-full pl-10 pr-4 py-3 rounded-xl border border-gray-200 focus:ring-4 focus:ring-violet-500/10 focus:border-violet-500 outline-none transition-all bg-gray-50 focus:bg-white font-medium text-gray-900"
                                     value={editMemberState.name}
                                     onChange={(e) => setEditMemberState(prev => ({ ...prev, name: e.target.value }))}
                                />
                           </div>
                        </div>

                        <div>
                           <label className="block text-xs font-bold text-gray-500 uppercase tracking-wide mb-2">Phone</label>
                           <div className="relative">
                                <Phone className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 w-4 h-4" />
                                <input
                                     type="text"
                                     className="w-full pl-10 pr-4 py-3 rounded-xl border border-gray-200 focus:ring-4 focus:ring-violet-500/10 focus:border-violet-500 outline-none transition-all bg-gray-50 focus:bg-white font-medium text-gray-900"
                                     value={editMemberState.phone}
                                     onChange={(e) => setEditMemberState(prev => ({ ...prev, phone: e.target.value }))}
                                />
                           </div>
                        </div>

                       <div className="grid grid-cols-2 gap-4">
                           <div>
                               <label className="block text-xs font-bold text-gray-500 uppercase tracking-wide mb-2">Monthly Fee</label>
                               <div className="relative">
                                   <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 font-bold">৳</span>
                                   <input
                                        type="number"
                                        className="w-full pl-10 pr-4 py-3 rounded-xl border border-gray-200 focus:ring-4 focus:ring-violet-500/10 focus:border-violet-500 outline-none transition-all bg-gray-50 focus:bg-white font-bold text-gray-900"
                                        value={editMemberState.monthlyFee}
                                        onChange={(e) => setEditMemberState(prev => ({ ...prev, monthlyFee: e.target.value }))}
                                   />
                               </div>
                           </div>
                           <div>
                               <label className="block text-xs font-bold text-gray-500 uppercase tracking-wide mb-2">PIN Code</label>
                               <div className="relative">
                                   <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 w-4 h-4" />
                                   <input
                                        type="text"
                                        className="w-full pl-10 pr-4 py-3 rounded-xl border border-gray-200 focus:ring-4 focus:ring-violet-500/10 focus:border-violet-500 outline-none transition-all bg-gray-50 focus:bg-white font-medium text-gray-900 tracking-wider"
                                        value={editMemberState.pin}
                                        onChange={(e) => setEditMemberState(prev => ({ ...prev, pin: e.target.value }))}
                                   />
                               </div>
                           </div>
                       </div>
                       
                       <div>
                            <label className="block text-xs font-bold text-gray-500 uppercase tracking-wide mb-2">Join Date</label>
                            <div className="relative">
                                <Calendar className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5 pointer-events-none" />
                                <input
                                    type="date"
                                    value={editMemberState.joinDate}
                                    onChange={e => setEditMemberState(prev => ({...prev, joinDate: e.target.value}))}
                                    className="w-full pl-12 pr-4 py-3 rounded-xl border border-gray-200 focus:ring-4 focus:ring-violet-500/10 focus:border-violet-500 outline-none transition-all bg-gray-50 focus:bg-white font-medium text-gray-900"
                                />
                            </div>
                       </div>

                       <div className="bg-amber-50 border border-amber-100 p-3 rounded-xl flex gap-2 items-start">
                           <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                           <p className="text-xs text-amber-800 leading-relaxed font-medium">
                               Modifying the Fee or Join Date will automatically recalculate all past dues and financial reports.
                           </p>
                       </div>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                      <button 
                          onClick={() => setEditMemberState(prev => ({ ...prev, isOpen: false }))}
                          className="px-4 py-3 text-gray-700 font-semibold hover:bg-gray-50 rounded-xl transition-colors border border-gray-200"
                      >
                          Cancel
                      </button>
                      <button 
                          onClick={handleUpdateMember}
                          className="px-4 py-3 bg-violet-600 text-white font-semibold rounded-xl hover:bg-violet-700 transition-colors shadow-lg shadow-violet-600/20"
                      >
                          Save Changes
                      </button>
                  </div>
              </div>
          </div>
      )}

      {/* Payment History Modal */}
      {viewHistoryMember && historyMember && (
          <div className="fixed inset-0 bg-gray-900/40 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-in fade-in duration-200">
              <div className="bg-white rounded-3xl shadow-2xl w-full max-w-lg overflow-hidden flex flex-col max-h-[85vh]">
                  <div className="p-6 border-b border-gray-100 flex justify-between items-center bg-gray-50/50">
                      <div>
                          <h3 className="text-lg font-bold text-gray-900">Payment History</h3>
                          <p className="text-sm text-gray-500 mt-0.5">{historyMember.name}</p>
                      </div>
                      <button onClick={() => setViewHistoryMember(null)} className="text-gray-400 hover:text-gray-900 bg-white p-2 rounded-full hover:bg-gray-100 transition-colors border border-gray-200">
                          <X className="w-5 h-5" />
                      </button>
                  </div>
                  
                  <div className="overflow-y-auto p-6 flex-1 bg-white">
                      {historyMember.payments.length === 0 ? (
                          <div className="text-center py-12 flex flex-col items-center justify-center text-gray-400">
                              <History className="w-12 h-12 mb-3 opacity-20" />
                              <p className="font-medium">No payment records found</p>
                          </div>
                      ) : (
                          <div className="relative border-l-2 border-gray-100 ml-3 space-y-8 py-2">
                              {historyMember.payments.sort((a,b) => new Date(b.date).getTime() - new Date(a.date).getTime()).map(payment => (
                                  <div key={payment.id} className="relative pl-8 group">
                                      <div className="absolute -left-[9px] top-1 w-4 h-4 rounded-full bg-emerald-100 border-2 border-emerald-500 group-hover:scale-110 transition-transform"></div>
                                      <div className="flex justify-between items-start bg-gray-50 rounded-xl p-4 border border-gray-100 group-hover:border-emerald-200 transition-colors">
                                          <div>
                                              <p className="font-bold text-emerald-700 text-lg">{formatCurrency(payment.amount)}</p>
                                              <p className="text-sm font-semibold text-gray-700 mt-0.5">
                                                  {new Date(0, payment.month).toLocaleString('default', { month: 'long' })} {payment.year}
                                              </p>
                                              <p className="text-xs text-gray-400 mt-1">Recorded on {payment.date}</p>
                                          </div>
                                          <button 
                                              onClick={() => requestDeletePayment(historyMember.id, payment)}
                                              className="p-2 text-gray-300 hover:text-red-500 hover:bg-red-50 rounded-lg transition-all"
                                              title="Delete Record"
                                          >
                                              <Trash2 className="w-4 h-4" />
                                          </button>
                                      </div>
                                  </div>
                              ))}
                          </div>
                      )}
                  </div>
                  
                  <div className="p-6 border-t border-gray-100 bg-gray-50">
                       <div className="flex justify-between items-center bg-emerald-600 text-white p-4 rounded-2xl shadow-lg shadow-emerald-600/20">
                           <span className="font-medium opacity-90">Total Balance</span>
                           <span className="font-bold text-xl">
                               {formatCurrency(historyMember.payments.reduce((sum, p) => sum + p.amount, 0))}
                           </span>
                       </div>
                  </div>
              </div>
          </div>
      )}

      {/* Add Member Modal */}
      {showAddMember && (
        <div className="fixed inset-0 bg-gray-900/40 backdrop-blur-sm flex items-center justify-center z-50 p-4 transition-opacity">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-md overflow-hidden animate-fade-in-up">
            <div className="p-6 border-b border-gray-100 flex justify-between items-center bg-gray-50/50">
              <h3 className="text-lg font-bold text-gray-900">Add New Member</h3>
              <button onClick={() => setShowAddMember(false)} className="text-gray-400 hover:text-gray-900 bg-white p-2 rounded-full hover:bg-gray-100 transition-colors border border-gray-200">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleAddMember} className="p-8 space-y-6">
              <div className="space-y-4">
                  <div>
                    <label className="block text-xs font-bold text-gray-500 uppercase tracking-wide mb-2">Full Name</label>
                    <div className="relative">
                        <User className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5 group-focus-within:text-emerald-500 transition-colors" />
                        <input
                            type="text"
                            required
                            value={newMember.name}
                            onChange={e => setNewMember({...newMember, name: e.target.value})}
                            className="w-full pl-12 pr-4 py-3 rounded-2xl border border-gray-200 focus:ring-4 focus:ring-emerald-500/10 focus:border-emerald-500 outline-none transition-all bg-gray-50 focus:bg-white text-gray-900 placeholder-gray-400 font-medium"
                            placeholder="e.g. Alex"
                        />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-gray-500 uppercase tracking-wide mb-2">Phone Number</label>
                    <div className="relative">
                        <Phone className={`absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 transition-colors ${formErrors.phone ? 'text-red-400' : 'text-gray-400 group-focus-within:text-emerald-500'}`} />
                        <input
                            type="tel"
                            required
                            value={newMember.phone}
                            onChange={e => {
                                setNewMember({...newMember, phone: e.target.value});
                                if (formErrors.phone) setFormErrors(prev => ({ ...prev, phone: undefined }));
                            }}
                            className={`w-full pl-12 pr-4 py-3 rounded-2xl border focus:ring-4 outline-none transition-all bg-gray-50 focus:bg-white text-gray-900 placeholder-gray-400 font-medium ${
                                formErrors.phone 
                                ? 'border-red-300 focus:border-red-500 focus:ring-red-500/10' 
                                : 'border-gray-200 focus:border-emerald-500 focus:ring-emerald-500/10'
                            }`}
                            placeholder="e.g. 017xxxxxxxx"
                        />
                    </div>
                    {formErrors.phone && (
                        <p className="text-xs text-red-500 font-medium mt-1.5 ml-1 animate-pulse">
                            {formErrors.phone}
                        </p>
                    )}
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                     <div>
                      <label className="block text-xs font-bold text-gray-500 uppercase tracking-wide mb-2">Monthly Fee</label>
                      <div className="relative">
                        <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 text-sm font-bold">৳</span>
                        <input
                            type="number"
                            required
                            value={newMember.monthlyFee}
                            onChange={e => setNewMember({...newMember, monthlyFee: Number(e.target.value)})}
                            className="w-full pl-10 pr-4 py-3 rounded-2xl border border-gray-200 focus:ring-4 focus:ring-emerald-500/10 focus:border-emerald-500 outline-none transition-all bg-gray-50 focus:bg-white text-gray-900 placeholder-gray-400 font-medium"
                        />
                      </div>
                    </div>
                     <div>
                      <label className="block text-xs font-bold text-gray-500 uppercase tracking-wide mb-2">PIN Code</label>
                      <div className="relative">
                          <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 w-4 h-4 group-focus-within:text-emerald-500 transition-colors" />
                          <input
                            type="password"
                            placeholder="****"
                            value={newMember.pin}
                            onChange={e => setNewMember({...newMember, pin: e.target.value})}
                            className="w-full pl-10 pr-4 py-3 rounded-2xl border border-gray-200 focus:ring-4 focus:ring-emerald-500/10 focus:border-emerald-500 outline-none transition-all bg-gray-50 focus:bg-white text-gray-900 placeholder-gray-400 font-medium"
                          />
                      </div>
                    </div>
                  </div>
                  <div>
                     <label className="block text-xs font-bold text-gray-500 uppercase tracking-wide mb-2">Join Date</label>
                     <div className="relative">
                         <Calendar className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5 pointer-events-none" />
                         <input
                             type="date"
                             required
                             value={newMember.joinDate}
                             onChange={e => setNewMember({...newMember, joinDate: e.target.value})}
                             className="w-full pl-12 pr-4 py-3 rounded-2xl border border-gray-200 focus:ring-4 focus:ring-emerald-500/10 focus:border-emerald-500 outline-none transition-all bg-gray-50 focus:bg-white text-gray-900 placeholder-gray-400 font-medium appearance-none"
                         />
                     </div>
                  </div>
              </div>
              <button type="submit" className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-4 rounded-2xl transition-all active:scale-[0.98] shadow-lg shadow-emerald-600/30 flex items-center justify-center gap-2">
                  <CheckCircle className="w-5 h-5" />
                  Create Member
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Add Payment Modal */}
      {showPaymentModal && paymentModalMember && (
        <div className="fixed inset-0 bg-gray-900/40 backdrop-blur-sm flex items-center justify-center z-50 p-4 transition-opacity">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-sm overflow-hidden animate-fade-in-up">
            <div className="p-6 border-b border-gray-100 flex justify-between items-center bg-gray-50/50">
              <h3 className="text-lg font-bold text-gray-900">Record Payment</h3>
              <button onClick={() => setShowPaymentModal(null)} className="text-gray-400 hover:text-gray-900 bg-white p-2 rounded-full hover:bg-gray-100 transition-colors border border-gray-200">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-8 space-y-6">
                <div>
                    <label className="block text-xs font-bold text-gray-500 uppercase tracking-wide mb-2">Payment Year</label>
                    <div className="relative">
                        <select 
                            className="w-full px-4 py-3 border border-gray-200 rounded-2xl bg-gray-50 focus:bg-white focus:ring-4 focus:ring-emerald-500/10 focus:border-emerald-500 outline-none text-gray-900 appearance-none font-medium"
                            value={paymentForm.year}
                            onChange={e => setPaymentForm({...paymentForm, year: Number(e.target.value)})}
                        >
                            <option value={2023}>2023</option>
                            <option value={2024}>2024</option>
                            <option value={2025}>2025</option>
                            <option value={2026}>2026</option>
                        </select>
                        <ChevronDown className="absolute right-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
                    </div>
                </div>

                <div>
                    <label className="block text-xs font-bold text-gray-500 uppercase tracking-wide mb-2">Select Months</label>
                    <div className="grid grid-cols-3 gap-2">
                        {Array.from({ length: 12 }).map((_, i) => {
                            const isPaid = paidMonthsForSelectedYear.includes(i);
                            const isSelected = paymentForm.selectedMonths.includes(i);
                            return (
                                <button
                                    key={i}
                                    type="button"
                                    disabled={isPaid}
                                    onClick={() => {
                                        setPaymentForm(prev => {
                                            if (prev.selectedMonths.includes(i)) {
                                                return { ...prev, selectedMonths: prev.selectedMonths.filter(m => m !== i) };
                                            } else {
                                                return { ...prev, selectedMonths: [...prev.selectedMonths, i] };
                                            }
                                        });
                                    }}
                                    className={`
                                        py-2.5 rounded-xl text-xs font-bold transition-all relative
                                        ${isPaid 
                                            ? 'bg-gray-100 text-gray-400 cursor-not-allowed border border-transparent' 
                                            : isSelected
                                                ? 'bg-emerald-600 text-white shadow-md shadow-emerald-600/30 border border-transparent transform scale-105 z-10'
                                                : 'bg-white border border-gray-200 text-gray-600 hover:border-emerald-500 hover:text-emerald-600'
                                        }
                                    `}
                                >
                                    {new Date(0, i).toLocaleString('default', { month: 'short' })}
                                    {isPaid && <span className="absolute top-0.5 right-1 text-[8px]">✓</span>}
                                </button>
                            );
                        })}
                    </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-500 uppercase tracking-wide mb-2">Amount per Month</label>
                  <div className="relative">
                    <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 font-bold">৳</span>
                    <input
                        type="number"
                        required
                        value={paymentForm.amount}
                        onChange={e => setPaymentForm({...paymentForm, amount: Number(e.target.value)})}
                        className="w-full pl-10 pr-4 py-3 rounded-2xl border border-gray-200 focus:ring-4 focus:ring-emerald-500/10 focus:border-emerald-500 outline-none transition-all bg-gray-50 focus:bg-white text-gray-900 placeholder-gray-400 font-bold text-lg"
                    />
                  </div>
                </div>

                <div>
                     <label className="block text-xs font-bold text-gray-500 uppercase tracking-wide mb-2">Payment Date</label>
                     <div className="relative">
                         <Calendar className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5 pointer-events-none" />
                         <input
                             type="date"
                             required
                             max={getTodayString()}
                             value={paymentForm.date}
                             onChange={e => setPaymentForm({...paymentForm, date: e.target.value})}
                             className="w-full pl-12 pr-4 py-3 rounded-2xl border border-gray-200 focus:ring-4 focus:ring-emerald-500/10 focus:border-emerald-500 outline-none transition-all bg-gray-50 focus:bg-white text-gray-900 placeholder-gray-400 font-medium appearance-none"
                         />
                     </div>
                </div>

                {paymentForm.selectedMonths.length > 0 && (
                    <div className="bg-emerald-50/50 p-4 rounded-xl border border-emerald-100/50 flex justify-between items-center">
                         <span className="text-sm font-semibold text-emerald-800">Total Payable</span>
                         <span className="text-xl font-bold text-emerald-700">
                             {formatCurrency(paymentForm.amount * paymentForm.selectedMonths.length)}
                         </span>
                    </div>
                )}

                <button 
                    onClick={() => handleAddPayment(showPaymentModal)}
                    className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-4 rounded-2xl flex items-center justify-center gap-2 transition-all active:scale-[0.98] shadow-lg shadow-emerald-600/30"
                >
                    <Save className="w-5 h-5" />
                    Save Payment ({paymentForm.selectedMonths.length})
                </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};