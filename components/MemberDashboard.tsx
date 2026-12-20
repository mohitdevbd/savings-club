import React, { useState, useEffect, useRef, useMemo } from 'react';
import { DollarSign, CreditCard, LogOut, CheckCircle, XCircle, Bell, AlertTriangle, CalendarOff, History, X, Calendar, Wallet, ChevronDown } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import { Member } from '../types';
import { calculateFinancials, formatCurrency } from '../services/dataService';

interface Props {
  member: Member;
  onLogout: () => void;
}

export const MemberDashboard: React.FC<Props> = ({ member, onLogout }) => {
  const [showNotifications, setShowNotifications] = useState(false);
  const [showHistoryModal, setShowHistoryModal] = useState(false);
  
  // Track last read time to manage notification red dot
  const [lastReadTime, setLastReadTime] = useState(() => {
    try {
        const saved = localStorage.getItem('portfolio-sample:'+`notification_read_${member.id}`);
        return saved ? parseInt(saved) : 0;
    } catch {
        return 0;
    }
  });
  
  const currentYear = new Date().getFullYear();
  const [selectedYear, setSelectedYear] = useState(currentYear);
  
  const scrollRef = useRef<HTMLDivElement>(null);
  const stats = calculateFinancials(member);

  const joinDate = new Date(member.joinDate);
  const joinYear = joinDate.getFullYear();
  const joinMonth = joinDate.getMonth();

  // Logic for recent payments (last 10 days)
  const recentPayments = useMemo(() => {
      const now = new Date();
      const recentWindow = 10 * 24 * 60 * 60 * 1000; // 10 days
      
      return [...member.payments]
          .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
          .filter(p => {
              const pDate = new Date(p.date);
              const diff = now.getTime() - pDate.getTime();
              // Include payments from last 10 days. Also include today/future slightly to handle timezone diffs.
              return diff <= recentWindow && diff >= -86400000; 
          });
  }, [member.payments]);

  const hasDues = stats.due > 0;
  
  // Calculate unread notifications based on lastReadTime
  const unreadCount = useMemo(() => {
      // Count payments that were created AFTER the last read time
      // Assuming ID starts with timestamp (from AdminDashboard creation logic)
      const newPaymentsCount = recentPayments.filter(p => {
          const timestamp = parseInt(p.id);
          return !isNaN(timestamp) && timestamp > lastReadTime;
      }).length;

      // Only show dot for Dues if notifications have NEVER been checked (lastReadTime is 0)
      // Once checked, the dot goes away, but the message remains in the list.
      const newDuesCount = (hasDues && lastReadTime === 0) ? 1 : 0;

      return newPaymentsCount + newDuesCount;
  }, [recentPayments, hasDues, lastReadTime]);

  const handleToggleNotifications = () => {
      if (!showNotifications) {
          // User is opening the menu, mark all current items as read
          const now = Date.now();
          setLastReadTime(now);
          localStorage.setItem('portfolio-sample:'+`notification_read_${member.id}`, now.toString());
      }
      setShowNotifications(!showNotifications);
  };
  
  // Calculate available years based on Join Date and Payment History
  const availableYears = useMemo(() => {
      const paymentYears = member.payments.map(p => p.year);
      const maxPaymentYear = Math.max(...paymentYears, currentYear);
      const years = [];
      // Start from join year, go up to max payment year or current year + 1
      for (let y = joinYear; y <= maxPaymentYear + 1; y++) {
          years.push(y);
      }
      return years.sort((a, b) => b - a); // Descending order
  }, [member.payments, joinYear, currentYear]);

  // Ensure selected year is valid if data changes
  useEffect(() => {
      if (!availableYears.includes(selectedYear)) {
          setSelectedYear(availableYears[0]);
      }
  }, [availableYears, selectedYear]);

  // Generate Data for Selected Year
  const yearData = useMemo(() => {
      return Array.from({ length: 12 }).map((_, monthIndex) => {
          const dateObj = new Date(selectedYear, monthIndex);
          const monthName = dateObj.toLocaleString('default', { month: 'short' });
          const fullMonthName = dateObj.toLocaleString('default', { month: 'long' });
          
          const payment = member.payments.find(p => p.month === monthIndex && p.year === selectedYear);
          
          // Logic to determine if this month is "Before Join Date"
          const isBeforeJoin = selectedYear < joinYear || (selectedYear === joinYear && monthIndex < joinMonth);
          
          // Logic to determine if this month is in the future relative to real-time
          const now = new Date();
          const isFuture = selectedYear > now.getFullYear() || (selectedYear === now.getFullYear() && monthIndex > now.getMonth());

          return {
              monthIndex,
              name: monthName,
              fullName: `${fullMonthName} ${selectedYear}`,
              amount: payment ? payment.amount : 0,
              paid: !!payment,
              isBeforeJoin,
              isFuture
          };
      });
  }, [selectedYear, member.payments, joinYear, joinMonth]);

  return (
    <div className="min-h-screen bg-gray-50 pb-12 font-sans text-gray-900">
      {/* Header */}
      <header className="bg-white/80 backdrop-blur-md border-b border-gray-200 sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 py-4 flex justify-between items-center">
          <div className="flex items-center gap-3">
             <div className="w-10 h-10 rounded-full bg-emerald-100 flex items-center justify-center text-emerald-700 font-bold text-lg">
                {member.name.charAt(0)}
             </div>
             <div>
                <h1 className="text-lg font-bold text-gray-900 leading-tight">Hi, {member.name.split(' ')[0]}</h1>
                <p className="text-emerald-600 text-xs font-medium">Member Portal</p>
             </div>
          </div>
          
          <div className="flex items-center gap-3">
            <button 
              onClick={() => setShowHistoryModal(true)}
              className="p-2.5 bg-gray-100 hover:bg-emerald-50 text-gray-600 hover:text-emerald-600 rounded-xl transition-all"
              title="Payment History"
            >
              <History className="w-5 h-5" />
            </button>

            {/* Notification Bell */}
            <div className="relative">
              <button 
                onClick={handleToggleNotifications}
                className="p-2.5 bg-gray-100 hover:bg-emerald-50 text-gray-600 hover:text-emerald-600 rounded-xl transition-all relative"
              >
                <Bell className="w-5 h-5" />
                {unreadCount > 0 && (
                  <span className="absolute top-2 right-2.5 w-2 h-2 bg-red-500 rounded-full ring-2 ring-white"></span>
                )}
              </button>

              {/* Notification Dropdown */}
              {showNotifications && (
                <>
                  <div className="fixed inset-0 z-10" onClick={() => setShowNotifications(false)}></div>
                  <div className="absolute right-0 top-full mt-3 w-80 md:w-96 bg-white rounded-2xl shadow-xl shadow-gray-200/50 border border-gray-100 z-20 overflow-hidden animate-in fade-in zoom-in-95 duration-200 origin-top-right">
                    <div className="p-4 bg-gray-50/50 border-b border-gray-100 flex justify-between items-center">
                      <h3 className="text-sm font-bold text-gray-900">Notifications</h3>
                      {unreadCount > 0 && <span className="text-xs font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full">{unreadCount} New</span>}
                    </div>
                    <div className="max-h-96 overflow-y-auto">
                      {(recentPayments.length === 0 && !hasDues) ? (
                         <div className="p-10 text-center text-gray-400">
                          <Bell className="w-10 h-10 mx-auto mb-3 opacity-20" />
                          <p className="text-sm font-medium">All caught up!</p>
                        </div>
                      ) : (
                          <div className="divide-y divide-gray-50">
                              {/* Due Notification */}
                              {hasDues && (
                                <div className="p-4 hover:bg-gray-50 transition-colors border-l-4 border-red-500 bg-red-50/20">
                                  <div className="flex items-start gap-3">
                                    <div className="p-1.5 bg-red-100 rounded-full text-red-500 shrink-0">
                                        <AlertTriangle className="w-4 h-4" />
                                    </div>
                                    <div>
                                      <p className="text-sm font-bold text-gray-900">Payment Due</p>
                                      <p className="text-xs text-gray-600 mt-1 leading-relaxed">
                                        You have outstanding dues of <span className="font-bold text-red-600">{formatCurrency(stats.due)}</span>.
                                      </p>
                                    </div>
                                  </div>
                                </div>
                              )}

                              {/* Recent Payment Notifications */}
                              {recentPayments.map(payment => {
                                const isUnread = parseInt(payment.id) > lastReadTime;
                                return (
                                  <div key={payment.id} className={`p-4 transition-colors border-l-4 ${isUnread ? 'border-emerald-500 bg-emerald-50/30' : 'border-gray-200 bg-white hover:bg-gray-50'}`}>
                                    <div className="flex items-start gap-3">
                                      <div className={`p-1.5 rounded-full shrink-0 ${isUnread ? 'bg-emerald-100 text-emerald-600' : 'bg-gray-100 text-gray-400'}`}>
                                          <CheckCircle className="w-4 h-4" />
                                      </div>
                                      <div>
                                        <div className="flex justify-between items-start">
                                            <p className={`text-sm font-bold ${isUnread ? 'text-gray-900' : 'text-gray-600'}`}>Payment Received</p>
                                            {isUnread && <span className="w-2 h-2 bg-emerald-500 rounded-full"></span>}
                                        </div>
                                        <p className="text-xs text-gray-600 mt-1 leading-relaxed">
                                          We received <span className={`font-bold ${isUnread ? 'text-emerald-600' : 'text-gray-700'}`}>{formatCurrency(payment.amount)}</span> for {new Date(0, payment.month).toLocaleString('default', { month: 'long' })} {payment.year}.
                                        </p>
                                        <p className="text-[10px] text-gray-400 font-medium mt-1 uppercase tracking-wide">
                                          Recorded on {payment.date}
                                        </p>
                                      </div>
                                    </div>
                                  </div>
                                );
                              })}
                          </div>
                      )}
                    </div>
                  </div>
                </>
              )}
            </div>

            <button 
                onClick={onLogout} 
                className="p-2.5 bg-gray-900 text-white hover:bg-black rounded-xl transition-all shadow-md shadow-gray-900/10"
                title="Logout"
            >
              <LogOut className="w-5 h-5" />
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 py-8 space-y-8">
        
        {/* Global Dues Banner (Mobile) */}
        {hasDues && (
            <div className="md:hidden bg-red-50 border border-red-100 p-5 rounded-2xl flex items-center gap-4 shadow-sm">
                <div className="p-2 bg-red-100 rounded-full text-red-600">
                     <AlertTriangle className="w-5 h-5" />
                </div>
                <div>
                    <h4 className="font-bold text-red-900 text-sm">Action Required</h4>
                    <p className="text-xs text-red-700 mt-0.5">
                        Please settle your dues of <span className="font-bold">{formatCurrency(stats.due)}</span>.
                    </p>
                </div>
            </div>
        )}

        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-white p-6 rounded-3xl shadow-sm border border-gray-100 hover:shadow-lg transition-all group relative overflow-hidden">
                <div className="absolute top-0 right-0 p-32 bg-emerald-50 rounded-full -mr-16 -mt-16 opacity-50 group-hover:scale-110 transition-transform duration-500"></div>
                <div className="relative z-10 flex justify-between items-start">
                    <div>
                        <p className="text-gray-500 text-sm font-bold uppercase tracking-wide">Total Balance</p>
                        <h2 className="text-4xl font-bold text-gray-900 mt-4 tracking-tight">{formatCurrency(stats.totalContributed)}</h2>
                    </div>
                    <div className="bg-emerald-100 p-4 rounded-2xl text-emerald-600">
                        <Wallet className="w-6 h-6" />
                    </div>
                </div>
            </div>

            <div className={`bg-white p-6 rounded-3xl shadow-sm border hover:shadow-lg transition-all group relative overflow-hidden ${hasDues ? 'border-red-100' : 'border-gray-100'}`}>
                <div className={`absolute top-0 right-0 p-32 rounded-full -mr-16 -mt-16 opacity-50 group-hover:scale-110 transition-transform duration-500 ${hasDues ? 'bg-red-50' : 'bg-gray-50'}`}></div>
                <div className="relative z-10 flex justify-between items-start">
                    <div>
                        <p className="text-gray-500 text-sm font-bold uppercase tracking-wide">Due Amount</p>
                        <h2 className={`text-4xl font-bold mt-4 tracking-tight ${hasDues ? 'text-red-600' : 'text-gray-900'}`}>
                            {formatCurrency(stats.due)}
                        </h2>
                    </div>
                    <div className={`p-4 rounded-2xl ${hasDues ? 'bg-red-100 text-red-600' : 'bg-gray-100 text-gray-600'}`}>
                        <CreditCard className="w-6 h-6" />
                    </div>
                </div>
            </div>
        </div>

        {/* Year Filter Control */}
        <div className="flex justify-end">
             <div className="relative">
                 <select 
                    value={selectedYear}
                    onChange={(e) => setSelectedYear(Number(e.target.value))}
                    className="appearance-none bg-white border border-gray-200 pl-4 pr-10 py-2.5 rounded-xl text-sm font-bold text-gray-700 focus:ring-4 focus:ring-emerald-500/10 focus:border-emerald-500 outline-none shadow-sm cursor-pointer hover:bg-gray-50 transition-colors"
                 >
                    {availableYears.map(year => (
                        <option key={year} value={year}>{year}</option>
                    ))}
                 </select>
                 <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
             </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Chart */}
            <div className="bg-white p-6 rounded-3xl shadow-sm border border-gray-100 lg:col-span-2 flex flex-col">
                <div className="flex items-center justify-between mb-8">
                    <h3 className="text-lg font-bold text-gray-900">Payment Overview</h3>
                    <div className="px-3 py-1 bg-gray-100 rounded-full text-xs font-bold text-gray-600">
                        {selectedYear}
                    </div>
                </div>
                <div className="h-72 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={yearData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f3f4f6" />
                            <XAxis 
                                dataKey="name" 
                                axisLine={false} 
                                tickLine={false} 
                                tick={{fontSize: 12, fill: '#6b7280', fontWeight: 500}} 
                                dy={10} 
                            />
                            <YAxis 
                                axisLine={false} 
                                tickLine={false} 
                                tick={{fontSize: 11, fill: '#9ca3af'}} 
                                tickFormatter={(val) => `৳${val}`} 
                            />
                            <Tooltip 
                                cursor={{fill: '#ecfdf5', radius: 8}}
                                formatter={(value: number, name: string, props: any) => {
                                    if (props.payload.isBeforeJoin) return [null, 'Not Joined'];
                                    return [formatCurrency(value), 'Paid'];
                                }}
                                contentStyle={{ 
                                    borderRadius: '16px', 
                                    border: 'none', 
                                    boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1), 0 4px 6px -2px rgb(0 0 0 / 0.05)',
                                    padding: '12px 16px'
                                }}
                                itemStyle={{ color: '#059669', fontWeight: 'bold' }}
                                labelStyle={{ color: '#6b7280', marginBottom: '4px', fontSize: '12px' }}
                            />
                            <Bar dataKey="amount" radius={[6, 6, 6, 6]} barSize={32}>
                                {yearData.map((entry, index) => (
                                    <Cell 
                                        key={`cell-${index}`} 
                                        fill={entry.isBeforeJoin ? '#f3f4f6' : entry.paid ? '#10b981' : '#e5e7eb'} 
                                        className="transition-all duration-300 hover:opacity-80"
                                    />
                                ))}
                            </Bar>
                        </BarChart>
                    </ResponsiveContainer>
                </div>
            </div>

            {/* Monthly Status List */}
            <div className="bg-white p-6 rounded-3xl shadow-sm border border-gray-100 flex flex-col h-[450px]">
                <div className="flex items-center justify-between mb-6 flex-shrink-0">
                     <div className="flex items-center gap-2">
                        <div className="w-1.5 h-6 bg-emerald-500 rounded-full"></div>
                        <h3 className="text-lg font-bold text-gray-900">Monthly Status</h3>
                     </div>
                     <span className="text-xs font-semibold text-gray-400">{selectedYear}</span>
                </div>
                <div ref={scrollRef} className="space-y-3 overflow-y-auto pr-2 flex-1 scroll-smooth custom-scrollbar">
                    {yearData.filter(m => !m.isBeforeJoin).length === 0 ? (
                        <div className="h-full flex flex-col items-center justify-center text-gray-400 text-center">
                             <CalendarOff className="w-10 h-10 mb-3 opacity-20" />
                             <p className="text-sm font-medium">No active months for this year</p>
                        </div>
                    ) : (
                        yearData.map((item) => {
                            if (item.isBeforeJoin) return null; // Don't show months before joining

                            return (
                                <div key={item.monthIndex} className={`flex items-center justify-between p-4 rounded-2xl transition-all border ${
                                    item.paid 
                                        ? 'bg-emerald-50 border-emerald-100' 
                                        : item.isFuture 
                                            ? 'bg-gray-50 border-transparent opacity-60' 
                                            : 'bg-red-50/30 border-red-100/50 hover:bg-red-50'
                                }`}>
                                    <span className={`font-semibold text-sm ${item.isFuture && !item.paid ? 'text-gray-400' : 'text-gray-700'}`}>{item.fullName}</span>
                                    {item.paid ? (
                                        <span className="flex items-center gap-1.5 text-xs font-bold px-3 py-1 bg-emerald-100 text-emerald-700 rounded-full">
                                            <CheckCircle className="w-3.5 h-3.5" /> Paid
                                        </span>
                                    ) : (
                                        <span className={`flex items-center gap-1.5 text-xs font-bold px-3 py-1 rounded-full ${item.isFuture ? 'bg-gray-100 text-gray-400' : 'bg-red-100 text-red-600'}`}>
                                            {item.isFuture ? (
                                                <span>Upcoming</span>
                                            ) : (
                                                <>
                                                    <XCircle className="w-3.5 h-3.5" /> Unpaid
                                                </>
                                            )}
                                        </span>
                                    )}
                                </div>
                            );
                        })
                    )}
                </div>
            </div>
        </div>
      </main>

      {/* Payment History Modal */}
      {showHistoryModal && (
        <div className="fixed inset-0 bg-gray-900/40 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-in fade-in duration-200">
            <div className="bg-white rounded-3xl shadow-2xl w-full max-w-lg overflow-hidden flex flex-col max-h-[85vh]">
                <div className="p-6 border-b border-gray-100 flex justify-between items-center bg-gray-50/50">
                    <div>
                        <h3 className="text-lg font-bold text-gray-900">Payment History</h3>
                        <p className="text-sm text-gray-500 font-medium">Detailed Transaction Log</p>
                    </div>
                    <button onClick={() => setShowHistoryModal(false)} className="text-gray-400 hover:text-gray-900 bg-white p-2 rounded-full hover:bg-gray-100 transition-colors border border-gray-200">
                        <X className="w-5 h-5" />
                    </button>
                </div>
                
                <div className="overflow-y-auto p-6 flex-1 bg-white">
                    {member.payments.length === 0 ? (
                        <div className="text-center py-12 flex flex-col items-center text-gray-400">
                            <History className="w-12 h-12 mb-3 opacity-20" />
                            <p className="font-medium">No payment records found</p>
                        </div>
                    ) : (
                        <div className="space-y-4">
                            {member.payments.slice().sort((a,b) => new Date(b.date).getTime() - new Date(a.date).getTime()).map(payment => (
                                <div key={payment.id} className="flex items-center justify-between p-4 bg-gray-50 rounded-2xl border border-gray-100 hover:border-emerald-200 transition-colors group">
                                    <div className="flex items-center gap-4">
                                        <div className="p-3 bg-white rounded-xl text-emerald-600 border border-gray-100 shadow-sm group-hover:scale-110 transition-transform">
                                            <Calendar className="w-5 h-5" />
                                        </div>
                                        <div>
                                            <p className="font-bold text-gray-900 text-lg">{formatCurrency(payment.amount)}</p>
                                            <p className="text-xs text-gray-500 flex items-center gap-1.5 mt-1">
                                                <span className="font-medium text-gray-700 bg-gray-200/50 px-1.5 py-0.5 rounded">
                                                    {new Date(0, payment.month).toLocaleString('default', { month: 'long' })} {payment.year}
                                                </span>
                                                <span className="w-1 h-1 bg-gray-300 rounded-full"></span>
                                                Paid {payment.date}
                                            </p>
                                        </div>
                                    </div>
                                    <div className="w-8 h-8 rounded-full bg-emerald-100 flex items-center justify-center text-emerald-600">
                                        <CheckCircle className="w-5 h-5" />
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
                             {formatCurrency(member.payments.reduce((sum, p) => sum + p.amount, 0))}
                         </span>
                     </div>
                </div>
            </div>
        </div>
      )}
    </div>
  );
};