
import React, { createContext, useContext, useReducer, ReactNode, useEffect } from 'react';
import { Student, Route, Bus, Payment, User, DashboardStats } from '../types';
import { mockStudents, mockRoutes, mockBuses, mockPayments } from '../data/mockData';

interface AppState {
  user: User | null;
  students: Student[];
  routes: Route[];
  buses: Bus[];
  payments: Payment[];
  loading: boolean;
  error: string | null;
}

type AppAction =
  | { type: 'SET_USER'; payload: User | null }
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
  | { type: 'ADD_PAYMENT'; payload: Payment }
  | { type: 'LOAD_DATA'; payload: { students: Student[]; routes: Route[]; buses: Bus[]; payments: Payment[] } };

const initialState: AppState = {
  user: {
    id: '1',
    name: 'Admin User',
    email: 'admin@school.com',
    role: 'admin',
    createdAt: new Date().toISOString(),
  },
  students: [],
  routes: [],
  buses: [],
  payments: [],
  loading: false,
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
} | null>(null);

export const AppProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [state, dispatch] = useReducer(appReducer, initialState);

  useEffect(() => {
    // Load mock data on initialization
    dispatch({
      type: 'LOAD_DATA',
      payload: {
        students: mockStudents,
        routes: mockRoutes,
        buses: mockBuses,
        payments: mockPayments,
      }
    });
  }, []);

  const getDashboardStats = (): DashboardStats => {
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
  };

  const getStudentPaymentHistory = (studentId: string): Payment[] => {
    return state.payments.filter(payment => payment.studentId === studentId);
  };

  const updateStudentBalance = (studentId: string, payment: number) => {
    const student = state.students.find(s => s.id === studentId);
    if (student) {
      const updatedStudent = {
        ...student,
        totalPaid: student.totalPaid + payment,
        pendingBalance: Math.max(0, student.pendingBalance - payment),
      };
      dispatch({ type: 'UPDATE_STUDENT', payload: updatedStudent });
    }
  };

  return (
    <AppContext.Provider value={{
      state,
      dispatch,
      getDashboardStats,
      getStudentPaymentHistory,
      updateStudentBalance,
    }}>
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
};
