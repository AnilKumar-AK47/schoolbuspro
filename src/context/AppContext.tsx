import React, { createContext, useContext, useReducer, ReactNode, useEffect } from 'react';
import { Student, Route, Bus, Payment, User, DashboardStats, MonthlyPlan, RouteChange } from '../types';
import { mockStudents, mockRoutes, mockBuses, mockPayments } from '../data/mockData';

interface AppState {
  user: User | null;
  students: Student[];
  routes: Route[];
  buses: Bus[];
  payments: Payment[];
  monthlyPlans: MonthlyPlan[];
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
  | { type: 'UPDATE_STUDENT_ROUTE'; payload: { studentId: string; newRouteId: string | null; reason?: string } }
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
  monthlyPlans: [],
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
    case 'UPDATE_STUDENT_ROUTE':
      const { studentId, newRouteId, reason } = action.payload;
      const student = state.students.find(s => s.id === studentId);
      const newRoute = state.routes.find(r => r.id === newRouteId);
      
      if (!student) return state;

      const currentMonth = new Date().toISOString().substring(0, 7); // YYYY-MM format
      const oldRoute = state.routes.find(r => r.id === student.assignedRouteId);
      
      const routeChange: RouteChange = {
        id: Date.now().toString(),
        fromRouteId: student.assignedRouteId,
        toRouteId: newRouteId,
        fromRouteName: oldRoute ? oldRoute.name : 'No Route',
        toRouteName: newRoute ? newRoute.name : 'No Route',
        fromFee: student.routeFee,
        toFee: newRoute ? newRoute.monthlyFee : 0,
        changeDate: new Date().toISOString(),
        effectiveMonth: currentMonth,
        reason,
      };

      // Update student with new route and add to change history
      const updatedStudent = {
        ...student,
        assignedRouteId: newRouteId,
        routeFee: newRoute ? newRoute.monthlyFee : 0,
        routeChangeHistory: [...(student.routeChangeHistory || []), routeChange],
        updatedAt: new Date().toISOString(),
      };

      return {
        ...state,
        students: state.students.map(s => s.id === studentId ? updatedStudent : s)
      };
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

  useEffect(() => {
    // Load mock data on initialization and generate monthly plans
    const studentsWithHistory = mockStudents.map(student => ({
      ...student,
      routeChangeHistory: student.routeChangeHistory || []
    }));
    
    dispatch({
      type: 'LOAD_DATA',
      payload: {
        students: studentsWithHistory,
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

  const getMonthlyPlansForStudent = (studentId: string): MonthlyPlan[] => {
    const student = state.students.find(s => s.id === studentId);
    if (!student) return [];

    const plans: MonthlyPlan[] = [];
    const startDate = new Date(student.createdAt);
    const currentDate = new Date();
    
    // Generate plans from student creation to current month
    for (let d = new Date(startDate); d <= currentDate; d.setMonth(d.getMonth() + 1)) {
      const monthStr = d.toISOString().substring(0, 7);
      
      // Find the route active during this month
      let activeRoute = state.routes.find(r => r.id === student.assignedRouteId);
      let activeFee = student.routeFee;
      
      // Check if there was a route change during this month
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
  };

  const changeStudentRoute = (studentId: string, newRouteId: string | null, reason?: string) => {
    dispatch({ 
      type: 'UPDATE_STUDENT_ROUTE', 
      payload: { studentId, newRouteId, reason } 
    });
  };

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

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
};
