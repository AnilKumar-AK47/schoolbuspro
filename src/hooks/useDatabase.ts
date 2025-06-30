import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  studentsService,
  routesService,
  busesService,
  branchesService,
  paymentsService,
  feeSlabsService,
} from '../services/database';
import { Student, Route, Bus, Branch, Payment, FeeSlab } from '../types';

export const useDatabase = () => {
  const queryClient = useQueryClient();

  // Students
  const studentsQuery = useQuery({
    queryKey: ['students'],
    queryFn: async () => {
      console.log('Fetching students...');
      try {
        const result = await studentsService.getAll();
        console.log('Students fetched successfully:', result.length, 'records');
        return result;
      } catch (error) {
        console.error('Error fetching students:', error);
        throw error;
      }
    },
    retry: 3,
    retryDelay: (attemptIndex) => Math.min(1000 * 2 ** attemptIndex, 30000),
  });

  const createStudentMutation = useMutation({
    mutationFn: studentsService.create,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['students'] }),
  });

  const updateStudentMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<Student> }) =>
      studentsService.update(id, data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['students'] }),
  });

  const deleteStudentMutation = useMutation({
    mutationFn: studentsService.delete,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['students'] }),
  });

  // Routes
  const routesQuery = useQuery({
    queryKey: ['routes'],
    queryFn: async () => {
      console.log('Fetching routes...');
      try {
        const result = await routesService.getAll();
        console.log('Routes fetched successfully:', result.length, 'records');
        return result;
      } catch (error) {
        console.error('Error fetching routes:', error);
        throw error;
      }
    },
    retry: 3,
    retryDelay: (attemptIndex) => Math.min(1000 * 2 ** attemptIndex, 30000),
  });

  const createRouteMutation = useMutation({
    mutationFn: routesService.create,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['routes'] }),
  });

  const updateRouteMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<Route> }) =>
      routesService.update(id, data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['routes'] }),
  });

  const deleteRouteMutation = useMutation({
    mutationFn: routesService.delete,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['routes'] }),
  });

  // Buses
  const busesQuery = useQuery({
    queryKey: ['buses'],
    queryFn: async () => {
      console.log('Fetching buses...');
      try {
        const result = await busesService.getAll();
        console.log('Buses fetched successfully:', result.length, 'records');
        return result;
      } catch (error) {
        console.error('Error fetching buses:', error);
        throw error;
      }
    },
    retry: 3,
    retryDelay: (attemptIndex) => Math.min(1000 * 2 ** attemptIndex, 30000),
  });

  const createBusMutation = useMutation({
    mutationFn: busesService.create,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['buses'] }),
  });

  const updateBusMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<Bus> }) =>
      busesService.update(id, data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['buses'] }),
  });

  const deleteBusMutation = useMutation({
    mutationFn: busesService.delete,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['buses'] }),
  });

  // Branches
  const branchesQuery = useQuery({
    queryKey: ['branches'],
    queryFn: async () => {
      console.log('Fetching branches...');
      try {
        const result = await branchesService.getAll();
        console.log('Branches fetched successfully:', result.length, 'records');
        return result;
      } catch (error) {
        console.error('Error fetching branches:', error);
        throw error;
      }
    },
    retry: 3,
    retryDelay: (attemptIndex) => Math.min(1000 * 2 ** attemptIndex, 30000),
  });

  const createBranchMutation = useMutation({
    mutationFn: branchesService.create,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['branches'] }),
  });

  const updateBranchMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<Branch> }) =>
      branchesService.update(id, data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['branches'] }),
  });

  const deleteBranchMutation = useMutation({
    mutationFn: branchesService.delete,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['branches'] }),
  });

  // Payments
  const paymentsQuery = useQuery({
    queryKey: ['payments'],
    queryFn: async () => {
      console.log('Fetching payments...');
      try {
        const result = await paymentsService.getAll();
        console.log('Payments fetched successfully:', result.length, 'records');
        return result;
      } catch (error) {
        console.error('Error fetching payments:', error);
        throw error;
      }
    },
    retry: 3,
    retryDelay: (attemptIndex) => Math.min(1000 * 2 ** attemptIndex, 30000),
  });

  const createPaymentMutation = useMutation({
    mutationFn: paymentsService.create,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['payments'] });
      queryClient.invalidateQueries({ queryKey: ['students'] });
    },
  });

  const searchPaymentsByReceipt = async (receiptNumber: string): Promise<Payment[]> => {
    return paymentsService.searchByReceiptNumber(receiptNumber);
  };

  // Fee Slabs
  const feeSlabsQuery = useQuery({
    queryKey: ['feeSlabs'],
    queryFn: async () => {
      console.log('Fetching fee slabs...');
      try {
        const result = await feeSlabsService.getAll();
        console.log('Fee slabs fetched successfully:', result.length, 'records');
        return result;
      } catch (error) {
        console.error('Error fetching fee slabs:', error);
        throw error;
      }
    },
    retry: 3,
    retryDelay: (attemptIndex) => Math.min(1000 * 2 ** attemptIndex, 30000),
  });

  const createFeeSlabMutation = useMutation({
    mutationFn: feeSlabsService.create,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['feeSlabs'] }),
  });

  const updateFeeSlabMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<FeeSlab> }) =>
      feeSlabsService.update(id, data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['feeSlabs'] }),
  });

  const deleteFeeSlabMutation = useMutation({
    mutationFn: feeSlabsService.delete,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['feeSlabs'] }),
  });

  return {
    // Students
    students: studentsQuery.data || [],
    studentsLoading: studentsQuery.isLoading,
    studentsError: studentsQuery.error,
    createStudent: createStudentMutation.mutateAsync,
    updateStudent: updateStudentMutation.mutateAsync,
    deleteStudent: deleteStudentMutation.mutateAsync,

    // Routes
    routes: routesQuery.data || [],
    routesLoading: routesQuery.isLoading,
    routesError: routesQuery.error,
    createRoute: createRouteMutation.mutateAsync,
    updateRoute: updateRouteMutation.mutateAsync,
    deleteRoute: deleteRouteMutation.mutateAsync,

    // Buses
    buses: busesQuery.data || [],
    busesLoading: busesQuery.isLoading,
    busesError: busesQuery.error,
    createBus: createBusMutation.mutateAsync,
    updateBus: updateBusMutation.mutateAsync,
    deleteBus: deleteBusMutation.mutateAsync,

    // Branches
    branches: branchesQuery.data || [],
    branchesLoading: branchesQuery.isLoading,
    branchesError: branchesQuery.error,
    createBranch: createBranchMutation.mutateAsync,
    updateBranch: updateBranchMutation.mutateAsync,
    deleteBranch: deleteBranchMutation.mutateAsync,

    // Payments
    payments: paymentsQuery.data || [],
    paymentsLoading: paymentsQuery.isLoading,
    paymentsError: paymentsQuery.error,
    createPayment: createPaymentMutation.mutateAsync,
    searchPaymentsByReceipt,

    // Fee Slabs
    feeSlabs: feeSlabsQuery.data || [],
    feeSlabsLoading: feeSlabsQuery.isLoading,
    feeSlabsError: feeSlabsQuery.error,
    createFeeSlab: createFeeSlabMutation.mutateAsync,
    updateFeeSlab: updateFeeSlabMutation.mutateAsync,
    deleteFeeSlab: deleteFeeSlabMutation.mutateAsync,
  };
};
