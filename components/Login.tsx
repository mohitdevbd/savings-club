import React, { useState } from 'react';
import { Smartphone, Lock, ArrowRight, ShieldCheck } from 'lucide-react';

interface Props {
  onLogin: (phone: string, pin: string) => void;
  error?: string;
}

export const Login: React.FC<Props> = ({ onLogin, error }) => {
  const [phone, setPhone] = useState('');
  const [pin, setPin] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onLogin(phone.trim(), pin.trim());
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 px-4 font-sans text-gray-900">
      <div className="bg-white w-full max-w-md rounded-3xl shadow-2xl shadow-emerald-900/10 overflow-hidden border border-gray-100">
        <div className="bg-gradient-to-br from-emerald-600 to-emerald-700 p-10 text-center relative overflow-hidden">
            <div className="absolute top-0 left-0 w-full h-full bg-white/5 opacity-30 pattern-grid"></div>
            <div className="inline-flex p-4 bg-white/10 backdrop-blur-md rounded-2xl mb-6 shadow-inner ring-1 ring-white/20">
                <ShieldCheck className="w-10 h-10 text-white" />
            </div>
            <h1 className="text-3xl font-bold text-white tracking-tight">YoYo Bank</h1>
            <p className="text-emerald-50 mt-2 text-sm font-medium opacity-90">Secure Family Banking Portal</p>
        </div>

        <div className="p-10">
            <form onSubmit={handleSubmit} className="space-y-6">
                {error && (
                    <div className="bg-red-50 border border-red-100 text-red-600 text-sm font-medium p-4 rounded-xl flex items-center justify-center animate-pulse">
                        {error}
                    </div>
                )}
                
                <div className="space-y-2">
                    <label className="text-xs font-bold text-gray-500 uppercase tracking-wider ml-1">Mobile Number</label>
                    <div className="relative group">
                        <Smartphone className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-emerald-600 transition-colors w-5 h-5" />
                        <input
                            type="tel"
                            placeholder="017xxxxxxxx"
                            className="w-full pl-12 pr-4 py-3.5 bg-gray-50 border border-gray-200 rounded-2xl focus:ring-4 focus:ring-emerald-500/20 focus:border-emerald-500 outline-none transition-all text-gray-900 placeholder-gray-400 font-medium"
                            value={phone}
                            onChange={(e) => setPhone(e.target.value)}
                        />
                    </div>
                </div>

                <div className="space-y-2">
                    <label className="text-xs font-bold text-gray-500 uppercase tracking-wider ml-1">Security PIN</label>
                    <div className="relative group">
                        <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-emerald-600 transition-colors w-5 h-5" />
                        <input
                            type="password"
                            placeholder="••••"
                            className="w-full pl-12 pr-4 py-3.5 bg-gray-50 border border-gray-200 rounded-2xl focus:ring-4 focus:ring-emerald-500/20 focus:border-emerald-500 outline-none transition-all text-gray-900 placeholder-gray-400 font-medium tracking-widest"
                            value={pin}
                            onChange={(e) => setPin(e.target.value)}
                        />
                    </div>
                </div>

                <button 
                    type="submit" 
                    className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-4 rounded-2xl transition-all flex items-center justify-center gap-2 group shadow-lg shadow-emerald-600/30 active:scale-[0.98]"
                >
                    Login to Portal
                    <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
                </button>
            </form>

            <div className="mt-8 pt-6 border-t border-gray-100 text-center">
                <p className="text-xs text-gray-400 font-medium leading-relaxed">
                    <span className="block mb-1">Sample Access:</span>
                    Admin sample · 01000000000 / 0000
                </p>
            </div>
        </div>
      </div>
    </div>
  );
};