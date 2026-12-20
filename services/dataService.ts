import type {AppData,Member} from '../types'
export const calculateFinancials = (member: Member) => {
  const now = new Date();
  const joinDate = new Date(member.joinDate);
  
  // Calculate months active
  let monthsActive = (now.getFullYear() - joinDate.getFullYear()) * 12;
  monthsActive -= joinDate.getMonth();
  monthsActive += now.getMonth();
  monthsActive += 1; // Include current month

  if (monthsActive < 0) monthsActive = 0;

  const totalExpected = monthsActive * member.monthlyFee;
  const totalContributed = member.payments.reduce((sum, p) => sum + p.amount, 0);
  const due = Math.max(0, totalExpected - totalContributed);

  return {
    totalContributed,
    due,
    totalExpected
  };
};

export const formatCurrency = (amount: number) => {
  return new Intl.NumberFormat('en-BD', { style: 'currency', currency: 'BDT' }).format(amount);
};

// ------------------------------------------------------------------
// Temporary sample data
// ------------------------------------------------------------------


let sample:AppData={organizationName:'Sample Savings Club',members:[
 {id:'m1',name:'Alex',phone:'01000000001',pin:'1234',monthlyFee:100,joinDate:'2026-01-01',payments:[{id:'p1',month:0,year:2026,amount:100,date:'2026-01-07'}]}]}
const observers=new Set<(members:Member[])=>void>()
export function subscribeToMembers(cb:(members:Member[])=>void){observers.add(cb);cb(sample.members);return ()=>{observers.delete(cb)}}
export function saveData(next:AppData){sample=next;observers.forEach(cb=>cb(sample.members))}
export const getData=()=>sample
export const addMember=async(m:Member)=>saveData({...sample,members:[...sample.members,m]})
export const updateMember=async(m:Member)=>saveData({...sample,members:sample.members.map(x=>x.id===m.id?m:x)})
export const deleteMember=async(id:string)=>saveData({...sample,members:sample.members.filter(x=>x.id!==id)})
