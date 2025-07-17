export interface Organization {
  id: string;
  name: string;
  slug: string;
  description?: string;
  address?: string;
  contactPerson?: string;
  contactEmail?: string;
  contactPhone?: string;
  city?: string;
  state?: string;
  pincode?: string;
  logoUrl?: string;
  website?: string;
  status: 'active' | 'inactive' | 'suspended';
  subscriptionPlan: 'basic' | 'premium' | 'enterprise';
  maxBranches: number;
  maxStudents: number;
  createdAt: string;
  updatedAt: string;
}

export interface Student {
  id: string;
  fullName: string;
  studentId: string;
  email: string;
  phone: string;
  address: string;
  pickupLocation?: string;
  distanceFromEndpoint?: number;
  class: 'play class' | 'lkg' | 'ukg' | 'class 1' | 'class 2' | 'class 3' | 'class 4' | 'class 5' | 'class 6' | 'class 7' | 'class 8' | 'class 9' | 'class 10' | 'junior inter' | 'senior inter';
  academicYear: string;
  emergencyContact: {
    name: string;
    phone: string;
    relationship: string;
  };
  assignedRouteId: string | null;
  feeSlabId?: string | null;
  assignedBusId: string | null;
  branchId?: string | null;
  organizationId: string; // ✅ NEW FIELD
  annualFee: number;
  totalPaid: number;
  pendingBalance: number;
  status: 'active' | 'inactive';
  routeChangeHistory: RouteChange[];
  createdAt: string;
  updatedAt: string;
}

export interface Route {
  id: string;
  name: string;
  routeId: string;
  startPoint: string;
  endPoint: string;
  // annualFee: number;
  distance?: number;
  branchId?: string | null;
  organizationId: string; // ✅ NEW FIELD
  status: 'active' | 'inactive';
  createdAt: string;
  updatedAt: string;
}

export interface Bus {
  id: string;
  busId: string;
  driverName: string;
  driverPhone: string;
  capacity: number;
  assignedRoutes: string[];
  branchId?: string | null;
  organizationId: string; // ✅ NEW FIELD
  maintenanceStatus: 'good' | 'needs_service' | 'in_service';
  lastMaintenance?: string;
  nextMaintenance?: string;
  status: 'active' | 'inactive';
  createdAt: string;
  updatedAt: string;
}

export interface Branch {
  id: string;
  name: string;
  branchId: string;
  address: string;
  contactPerson: string;
  contactPhone: string;
  contactEmail: string;
  city: string;
  state: string;
  pincode: string;
  organizationId: string; // ✅ NEW FIELD
  status: 'active' | 'inactive';
  createdAt: string;
  updatedAt: string;
}

export interface Payment {
  id: string;
  transactionId: string;
  receiptNumber: string;
  studentId: string;
  studentName: string;
  amount: number;
  paymentDate: string;
  paymentMethod: 'cash' | 'online' | 'bank_transfer' | 'check';
  routeId: string;
  annualFee: number;
  organizationId: string; // ✅ NEW FIELD
  status: 'completed' | 'pending' | 'failed';
  description?: string;
  createdAt: string;
}

export interface User {
  id: string;
  fullName: string;
  email: string;
  role: 'super_admin' | 'admin' | 'branch_manager' | 'parent_student';
  phone?: string;
  branchId?: string | null;
  organizationId: string; // ✅ NEW FIELD
  createdAt: string;
  updatedAt: string;
}

export interface DashboardStats {
  totalStudents: number;
  activeRoutes: number;
  totalBuses: number;
  pendingPayments: number;
  totalRevenue: number;
  monthlyRevenue: number;
}

export interface FilterOptions {
  search?: string;
  status?: string;
  route?: string;
  paymentStatus?: string;
  dateRange?: {
    from: string;
    to: string;
  };
}

export interface MonthlyPlan {
  id: string;
  studentId: string;
  routeId: string | null;
  routeName: string;
  monthlyFee: number;
  month: string; // Format: "YYYY-MM"
  status: 'active' | 'changed' | 'cancelled';
  changeDate?: string;
  createdAt: string;
}

export interface RouteChange {
  id: string;
  fromRouteId: string | null;
  toRouteId: string | null;
  fromRouteName: string;
  toRouteName: string;
  fromFee: number;
  toFee: number;
  changeDate: string;
  effectiveMonth: string; // Format: "YYYY-MM"
  reason?: string;
}

export interface InstallmentOption {
  id: string;
  month: string;
  amount: number;
  type: 'monthly' | 'partial';
  dueDate: Date;
  status: 'pending' | 'paid' | 'upcoming' | 'overdue';
}

export type FeeSlab = {
  id: string;
  minDistance: number;
  maxDistance: number;
  annualFee: number;
  organizationId: string; // ✅ NEW FIELD
  class?: string[] | null; // ✅ NEW FIELD - Array of class names this fee slab applies to
};


