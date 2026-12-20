import React, { useState, useEffect } from 'react';
import { subscribeToMembers } from './services/dataService';
import { AppData, UserSession } from './types';
import { Login } from './components/Login';
import { AdminDashboard } from './components/AdminDashboard';
import { MemberDashboard } from './components/MemberDashboard';

const App: React.FC = () => {
  // Initialize with default/empty data
  const [data, setData] = useState<AppData>({
    members: [],
    organizationName: 'YoYo Bank'
  });
  
  const [session, setSession] = useState<UserSession | null>(null);
  const [loginError, setLoginError] = useState<string | undefined>(undefined);
  const [loading, setLoading] = useState(true);

  // Observe changes in local sample data
  useEffect(() => {
    const unsubscribe = subscribeToMembers((members) => {
      setData(prev => ({
        ...prev,
        members: members
      }));
      setLoading(false);
    });

    // Cleanup subscription on unmount
    return () => unsubscribe();
  }, []);

  const handleLogin = (phone: string, pin: string) => {
    // Admin Login (Hardcoded for sample)
    if (phone === '01000000000' && pin === '0000') {
      setSession({ role: 'ADMIN' });
      setLoginError(undefined);
      return;
    }

    // Member Login
    const member = data.members.find(m => m.phone === phone && m.pin === pin);
    if (member) {
      setSession({ role: 'MEMBER', memberId: member.id });
      setLoginError(undefined);
    } else {
      setLoginError('Invalid credentials. Please try again.');
    }
  };

  const handleLogout = () => {
    setSession(null);
    setLoginError(undefined);
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="animate-pulse flex flex-col items-center">
          <div className="h-12 w-12 bg-emerald-200 rounded-full mb-4"></div>
          <div className="h-4 w-32 bg-gray-200 rounded"></div>
        </div>
      </div>
    );
  }

  // View Routing
  if (!session) {
    return <Login onLogin={handleLogin} error={loginError} />;
  }

  if (session.role === 'ADMIN') {
    return (
      <AdminDashboard 
        data={data} 
        onLogout={handleLogout} 
      />
    );
  }

  if (session.role === 'MEMBER' && session.memberId) {
    const member = data.members.find(m => m.id === session.memberId);
    if (!member) {
      setSession(null);
      return null;
    }
    return (
      <MemberDashboard 
        member={member} 
        onLogout={handleLogout} 
      />
    );
  }

  return null;
};

export default App;