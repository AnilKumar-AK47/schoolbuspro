import React, { createContext, useContext, useReducer, ReactNode, useEffect, useCallback, useRef } from 'react';
import { UserProfile } from '@/hooks/useAuth';
import { Student, Route, Bus, Payment, Branch, DashboardStats, MonthlyPlan, RouteChange } from '../types';
import { useAuthContext } from '@/components/Auth/AuthContext';
import { studentsService, routesService, busesService, paymentsService, branchesService } from '@/services/database';

interface AppState {
  user: UserProfile | null;
  students: Student[];
  routes: Route[];
  buses: Bus[];
  payments: Payment[];
  branches: Branch[];
  monthlyPlans: MonthlyPlan[];
  loading: boolean;
  error: string | null;
}

type AppAction =
  | { type: 'SET_USER'; payload: UserProfile | null }
  | { type: 'SET_LOADING'; payload: boolean }
  | { type: 'SET_ERROR'; payload: string | null }
  | { type: 'ADD_STUDENT'; payload: Student }
  | { type: 'UPDATE_STUDENT'; payload: Student }
  | { type: 'DELETE_STUDENT'; payload: string }
  | { type: 'ADD_ROUTE'; payload: Route }
  | { type: 'UPDATE_ROUTE'; payload: Route }
  | { type: 'DELETE_ROUTE'; payload: string }
  | { type: 'ADD_BUS'; payload: Bus }
  | { type: 'UPDATE_BUS'; payload: Bus }
  | { type: 'DELETE_BUS'; payload: string }
  | { type: 'ADD_BRANCH'; payload: Branch }
  | { type: 'UPDATE_BRANCH'; payload: Branch }
  | { type: 'DELETE_BRANCH'; payload: string }
  | { type: 'ADD_PAYMENT'; payload: Payment }
  | { type: 'UPDATE_STUDENT_ROUTE'; payload: { studentId: string; newRouteId: string | null; reason?: string } }
  | { type: 'LOAD_DATA'; payload: { students: Student[]; routes: Route[]; buses: Bus[]; payments: Payment[]; branches: Branch[] } };

const initialState: AppState = {
  user: null,
  students: [],
  routes: [],
  buses: [],
  payments: [],
  branches: [],
  monthlyPlans: [],
  loading: true,
  error: null,
};

const appReducer = (state: AppState, action: AppAction): AppState => {
  switch (action.type) {
    case 'SET_USER':
      return { ...state, user: action.payload };
    case 'SET_LOADING':
      return { ...state, loading: action.payload };
    case 'SET_ERROR':
      return { ...state, error: action.payload };
    case 'LOAD_DATA':
      return {
        ...state,
        students: action.payload.students,
        routes: action.payload.routes,
        buses: action.payload.buses,
        payments: action.payload.payments,
        branches: action.payload.branches,
      };
    case 'ADD_BRANCH':
      return { ...state, branches: [...state.branches, action.payload] };
    case 'UPDATE_BRANCH':
      return {
        ...state,
        branches: state.branches.map(branch =>
          branch.id === action.payload.id ? action.payload : branch
        )
      };
    case 'DELETE_BRANCH':
      return {
        ...state,
        branches: state.branches.filter(branch => branch.id !== action.payload)
      };
    case 'ADD_STUDENT':
      return { ...state, students: [...state.students, action.payload] };
    case 'UPDATE_STUDENT':
      return {
        ...state,
        students: state.students.map(student =>
          student.id === action.payload.id ? action.payload : student
        )
      };
    case 'DELETE_STUDENT':
      return {
        ...state,
        students: state.students.filter(student => student.id !== action.payload)
      };
    case 'ADD_ROUTE':
      return { ...state, routes: [...state.routes, action.payload] };
    case 'UPDATE_ROUTE':
      return {
        ...state,
        routes: state.routes.map(route =>
          route.id === action.payload.id ? action.payload : route
        )
      };
    case 'DELETE_ROUTE':
      return {
        ...state,
        routes: state.routes.filter(route => route.id !== action.payload)
      };
    case 'ADD_BUS':
      return { ...state, buses: [...state.buses, action.payload] };
    case 'UPDATE_BUS':
      return {
        ...state,
        buses: state.buses.map(bus =>
          bus.id === action.payload.id ? action.payload : bus
        )
      };
    case 'DELETE_BUS':
      return {
        ...state,
        buses: state.buses.filter(bus => bus.id !== action.payload)
      };
    case 'ADD_PAYMENT':
      return { ...state, payments: [...state.payments, action.payload] };
    case 'UPDATE_STUDENT_ROUTE':
      { const { studentId, newRouteId, reason } = action.payload;
      const student = state.students.find(s => s.id === studentId);
      const newRoute = state.routes.find(r => r.id === newRouteId);
      
      if (!student) return state;

      const currentMonth = new Date().toISOString().substring(0, 7);
      const oldRoute = state.routes.find(r => r.id === student.assignedRouteId);
      
      // Calculate fee based on student's distance
      const newFee = student.distanceFromEndpoint 
        ? Math.round((student.distanceFromEndpoint / 12) * 1000) // Assuming annual fee calculation
        : 0;
      
      const routeChange: RouteChange = {
        id: Date.now().toString(),
        fromRouteId: student.assignedRouteId,
        toRouteId: newRouteId,
        fromRouteName: oldRoute ? oldRoute.name : 'No Route',
        toRouteName: newRoute ? newRoute.name : 'No Route',
        fromFee: student.annualFee,
        toFee: newRoute ? newFee : 0,
        changeDate: new Date().toISOString(),
        effectiveMonth: currentMonth,
        reason,
      };

      const updatedStudent = {
        ...student,
        assignedRouteId: newRouteId,
        annualFee: newRoute ? newFee : 0,
        routeChangeHistory: [...(student.routeChangeHistory || []), routeChange],
        updatedAt: new Date().toISOString(),
      } as Student;

      return {
        ...state,
        students: state.students.map(s => s.id === studentId ? updatedStudent : s)
      }; }
    default:
      return state;
  }
};

const AppContext = createContext<{
  state: AppState;
  dispatch: React.Dispatch<AppAction>;
  getDashboardStats: () => DashboardStats;
  getStudentPaymentHistory: (studentId: string) => Payment[];
  updateStudentBalance: (studentId: string, payment: number) => void;
  getMonthlyPlansForStudent: (studentId: string) => MonthlyPlan[];
  changeStudentRoute: (studentId: string, newRouteId: string | null, reason?: string) => void;
} | null>(null);

export const AppProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [state, dispatch] = useReducer(appReducer, initialState);
  const { profile, isAuthenticated } = useAuthContext();
  const dataLoadedRef = useRef(false);
  const currentProfileIdRef = useRef<string | null>(null);
  const isSigningUpRef = useRef(false);

  // Memoized user update to prevent unnecessary re-renders
  const updateUser = useCallback((newProfile: UserProfile | null) => {
    const newProfileId = newProfile?.id || null;
    
    // Only update if the profile ID has actually changed
    if (currentProfileIdRef.current !== newProfileId) {
      currentProfileIdRef.current = newProfileId;
      dispatch({ type: 'SET_USER', payload: newProfile });
    }
  }, []);

  // Memoized data loading function
  const loadData = useCallback(async () => {
    if (dataLoadedRef.current) return;
    
    dispatch({ type: 'SET_LOADING', payload: true });
    try {
      const [students, routes, buses, payments, branches] = await Promise.all([
        studentsService.getAll(),
        routesService.getAll(),
        busesService.getAll(),
        paymentsService.getAll(),
        branchesService.getAll()
      ]);
      dispatch({ type: 'LOAD_DATA', payload: { students, routes, buses, payments, branches } });
      dataLoadedRef.current = true;
    } catch (err: unknown) {
      const errorMessage = err instanceof Error ? err.message : 'An unknown error occurred';
      dispatch({ type: 'SET_ERROR', payload: errorMessage });
    } finally {
      dispatch({ type: 'SET_LOADING', payload: false });
    }
  }, []);

  // Handle user profile changes
  useEffect(() => {
    // Skip profile updates during signup to prevent jerking
    if (isSigningUpRef.current) {
      console.log('Skipping profile update during signup');
      return;
    }
    updateUser(profile);
  }, [profile, updateUser]);

  // Handle authentication and data loading
  useEffect(() => {
    if (isAuthenticated && profile && !dataLoadedRef.current) {
      // Use requestAnimationFrame to defer data loading and prevent blocking
      requestAnimationFrame(() => {
        loadData();
      });
    } else if (!isAuthenticated) {
      // Reset state when not authenticated
      dataLoadedRef.current = false;
      currentProfileIdRef.current = null;
      dispatch({ type: 'LOAD_DATA', payload: { students: [], routes: [], buses: [], payments: [], branches: [] } });
      dispatch({ type: 'SET_LOADING', payload: false });
    }
  }, [isAuthenticated, profile, loadData]);

  const getDashboardStats = useCallback((): DashboardStats => {
    const totalStudents = state.students.length;
    const activeRoutes = state.routes.filter(route => route.status === 'active').length;
    const totalBuses = state.buses.length;
    const pendingPayments = state.students.reduce((sum, student) => sum + student.pendingBalance, 0);
    const totalRevenue = state.payments.reduce((sum, payment) => sum + payment.amount, 0);
    
    const currentMonth = new Date().getMonth();
    const currentYear = new Date().getFullYear();
    const monthlyRevenue = state.payments
      .filter(payment => {
        const paymentDate = new Date(payment.paymentDate);
        return paymentDate.getMonth() === currentMonth && paymentDate.getFullYear() === currentYear;
      })
      .reduce((sum, payment) => sum + payment.amount, 0);

    return {
      totalStudents,
      activeRoutes,
      totalBuses,
      pendingPayments,
      totalRevenue,
      monthlyRevenue,
    };
  }, [state.students, state.routes, state.buses, state.payments]);

  const getStudentPaymentHistory = useCallback((studentId: string): Payment[] => {
    return state.payments.filter(payment => payment.studentId === studentId);
  }, [state.payments]);

  const updateStudentBalance = useCallback((studentId: string, payment: number) => {
    const student = state.students.find(s => s.id === studentId);
    if (student) {
      const updatedStudent = {
        ...student,
        totalPaid: student.totalPaid + payment,
        pendingBalance: Math.max(0, student.pendingBalance - payment),
      } as Student;
      dispatch({ type: 'UPDATE_STUDENT', payload: updatedStudent });
    }
  }, [state.students]);

  const getMonthlyPlansForStudent = useCallback((studentId: string): MonthlyPlan[] => {
    const student = state.students.find(s => s.id === studentId);
    if (!student) return [];

    const plans: MonthlyPlan[] = [];
    const startDate = new Date(student.createdAt);
    const currentDate = new Date();
    
    for (let d = new Date(startDate); d <= currentDate; d.setMonth(d.getMonth() + 1)) {
      const monthStr = d.toISOString().substring(0, 7);
      
      let activeRoute = state.routes.find(r => r.id === student.assignedRouteId);
      let activeFee = student.annualFee;
      
      const changeInMonth = student.routeChangeHistory?.find(change => 
        change.effectiveMonth === monthStr
      );
      
      if (changeInMonth) {
        const routeForMonth = state.routes.find(r => r.id === changeInMonth.toRouteId);
        activeRoute = routeForMonth || null;
        activeFee = changeInMonth.toFee;
      }

      plans.push({
        id: `${studentId}-${monthStr}`,
        studentId,
        routeId: activeRoute?.id || null,
        routeName: activeRoute?.name || 'No Route',
        monthlyFee: student.status === 'active' ? activeFee : 0,
        month: monthStr,
        status: student.status === 'active' ? 'active' : 'cancelled',
        createdAt: new Date().toISOString(),
      });
    }

    return plans;
  }, [state.students, state.routes]);

  const changeStudentRoute = useCallback((studentId: string, newRouteId: string | null, reason?: string) => {
    dispatch({ 
      type: 'UPDATE_STUDENT_ROUTE', 
      payload: { studentId, newRouteId, reason } 
    });
  }, []);

  return (
    <AppContext.Provider value={{
      state,
      dispatch,
      getDashboardStats,
      getStudentPaymentHistory,
      updateStudentBalance,
      getMonthlyPlansForStudent,
      changeStudentRoute,
    }}>
      {children}
    </AppContext.Provider>
  );
};

// eslint-disable-next-line react-refresh/only-export-components
export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
};
