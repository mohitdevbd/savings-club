export enum PaymentStatus {
  PAID = 'Paid',
  UNPAID = 'Unpaid',
  PARTIAL = 'Partial'
}

export interface PaymentRecord {
  id: string;
  month: number; // 0-11
  year: number;
  amount: number;
  date: string;
}

export interface Member {
  id: string;
  name: string;
  phone: string;
  pin: string;
  monthlyFee: number;
  joinDate: string; // ISO string
  payments: PaymentRecord[];
}

export interface AppData {
  members: Member[];
  organizationName: string;
}

export type ViewState = 'LOGIN' | 'ADMIN_DASHBOARD' | 'MEMBER_DASHBOARD';

export interface UserSession {
  role: 'ADMIN' | 'MEMBER';
  memberId?: string; // Only if role is MEMBER
}
