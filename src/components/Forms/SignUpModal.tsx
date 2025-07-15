import React, { useState, useEffect, useCallback, useRef } from 'react';
import { UserPlus, Eye, EyeOff, CheckIcon, X } from 'lucide-react';
import * as RadixSelect from '@radix-ui/react-select';
import { ChevronDownIcon } from '@radix-ui/react-icons';
import { useAuthContext } from '../Auth/AuthContext';
import { useApp } from '../../context/AppContext';
import { toast } from 'sonner';
import { branchesService } from '../../services/database';
import type { Branch } from '../../types';

interface SignUpModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const SignUpModal: React.FC<SignUpModalProps> = ({ isOpen, onClose }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [branchId, setBranchId] = useState('');
  const [role, setRole] = useState<'super_admin' | 'admin' | 'branch_manager' | 'parent_student'>('branch_manager');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [loadingBranches, setLoadingBranches] = useState(false);
  const [branches, setBranches] = useState<Branch[]>([]);
  const isSigningUpRef = useRef(false);

  const { signUp } = useAuthContext();
  const { state } = useApp();

  // Memoized branch fetching to prevent unnecessary re-fetches
  const fetchBranches = useCallback(async () => {
    if (branches.length > 0) return; // Don't refetch if we already have branches
    
    setLoadingBranches(true);
    try {
      const branchData = await branchesService.getAll();
      setBranches(branchData.filter(branch => branch.status === 'active'));
    } catch (error) {
      console.error('Error fetching branches:', error);
      toast.error('Failed to load branches');
    } finally {
      setLoadingBranches(false);
    }
  }, [branches.length]);

  useEffect(() => {
    if (isOpen) {
      fetchBranches();
    }
  }, [isOpen, fetchBranches]);

  // Reset form when modal closes
  useEffect(() => {
    if (!isOpen) {
      // Use setTimeout to prevent state updates during modal closing animation
      setTimeout(() => {
        setEmail('');
        setPassword('');
        setFullName('');
        setBranchId('');
        setRole('branch_manager');
        setShowPassword(false);
        setLoading(false);
        isSigningUpRef.current = false;
      }, 150);
    }
  }, [isOpen]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (loading) return; // Prevent double submission
    
    setLoading(true);
    isSigningUpRef.current = true;

    try {
      if (!branchId && (role === 'branch_manager' || role === 'parent_student')) {
        toast.error('Please select a branch for branch managers and parent/student accounts');
        setLoading(false);
        isSigningUpRef.current = false;
        return;
      }
      
      // For admin and super_admin roles, branchId can be empty
      const organizationId = state.user?.organizationId || '';
      if (!organizationId) {
        toast.error('Unable to determine organization. Please contact support.');
        setLoading(false);
        isSigningUpRef.current = false;
        return;
      }

      const { error } = await signUp(email, password, fullName, branchId || '', organizationId, role);
      if (error) {
        toast.error(error.message);
      } else {
        toast.success('Account created successfully! The user will receive an email to verify their account and can then log in.');
        // Close modal first, then reset form
        onClose();
      }
    } catch (error) {
      toast.error('An error occurred. Please try again.');
    } finally {
      setLoading(false);
      // Reset the signing up flag after a short delay to ensure all auth state changes are processed
      setTimeout(() => {
        isSigningUpRef.current = false;
      }, 200);
    }
  };

  const handleClose = useCallback(() => {
    if (!loading) {
      onClose();
    }
  }, [loading, onClose]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4 modal-overlay">
      <div className="bg-white rounded-xl shadow-lg max-w-md w-full max-h-[90vh] overflow-y-auto modal-content">
        <div className="p-6">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center space-x-3">
              <div className="h-10 w-10 bg-blue-600 rounded-full flex items-center justify-center">
                <UserPlus className="h-5 w-5 text-white" />
              </div>
              <div>
                <h2 className="text-xl font-bold text-gray-900">
                  Create New Account
                </h2>
                <p className="text-sm text-gray-600">
                  Create a new user account
                </p>
              </div>
            </div>
            <button
              onClick={handleClose}
              disabled={loading}
              className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <form className={`space-y-4 form-container ${loading ? 'loading' : ''}`} onSubmit={handleSubmit}>
            <div>
              <label htmlFor="fullName" className="block text-sm font-medium text-gray-700">
                Full Name
              </label>
              <input
                id="fullName"
                name="fullName"
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                disabled={loading}
                className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 disabled:opacity-50 disabled:cursor-not-allowed"
                placeholder="Enter full name"
              />
            </div>

            <div>
              <label htmlFor="role" className="block text-sm font-medium text-gray-700">
                Role
              </label>
              <RadixSelect.Root
                value={role}
                onValueChange={(value: 'super_admin' | 'admin' | 'branch_manager' | 'parent_student') => setRole(value)}
                disabled={loading}
              >
                <RadixSelect.Trigger
                  className="mt-1 block w-full px-3 py-2 border border-gray-300 bg-white rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 flex items-center justify-between disabled:opacity-50 disabled:cursor-not-allowed"
                  id="role"
                  aria-label="Role"
                >
                  <RadixSelect.Value placeholder="Select a role" />
                  <RadixSelect.Icon>
                    <ChevronDownIcon />
                  </RadixSelect.Icon>
                </RadixSelect.Trigger>
                <RadixSelect.Portal>
                  <RadixSelect.Content
                    className="z-50 bg-white rounded shadow-lg max-h-56 overflow-y-auto"
                    position="popper"
                    style={{ width: 'var(--radix-select-trigger-width)' }}
                  >
                    <RadixSelect.Viewport>
                      {state.user?.role === 'super_admin' && (
                        <RadixSelect.Item
                          value="super_admin"
                          className="px-4 py-2 cursor-pointer hover:bg-blue-100 data-[state=checked]:bg-blue-200 flex items-center"
                        >
                          <RadixSelect.ItemText>Super Admin</RadixSelect.ItemText>
                          <RadixSelect.ItemIndicator className="ml-auto">
                            <CheckIcon />
                          </RadixSelect.ItemIndicator>
                        </RadixSelect.Item>
                      )}
                      <RadixSelect.Item
                        value="admin"
                        className="px-4 py-2 cursor-pointer hover:bg-blue-100 data-[state=checked]:bg-blue-200 flex items-center"
                      >
                        <RadixSelect.ItemText>Admin</RadixSelect.ItemText>
                        <RadixSelect.ItemIndicator className="ml-auto">
                          <CheckIcon />
                        </RadixSelect.ItemIndicator>
                      </RadixSelect.Item>
                      <RadixSelect.Item
                        value="branch_manager"
                        className="px-4 py-2 cursor-pointer hover:bg-blue-100 data-[state=checked]:bg-blue-200 flex items-center"
                      >
                        <RadixSelect.ItemText>Branch Manager</RadixSelect.ItemText>
                        <RadixSelect.ItemIndicator className="ml-auto">
                          <CheckIcon />
                        </RadixSelect.ItemIndicator>
                      </RadixSelect.Item>
                      <RadixSelect.Item
                        value="parent_student"
                        className="px-4 py-2 cursor-pointer hover:bg-blue-100 data-[state=checked]:bg-blue-200 flex items-center"
                      >
                        <RadixSelect.ItemText>Parent/Student</RadixSelect.ItemText>
                        <RadixSelect.ItemIndicator className="ml-auto">
                          <CheckIcon />
                        </RadixSelect.ItemIndicator>
                      </RadixSelect.Item>
                    </RadixSelect.Viewport>
                  </RadixSelect.Content>
                </RadixSelect.Portal>
              </RadixSelect.Root>
            </div>

            {(role === 'branch_manager' || role === 'parent_student') && (
              <div>
                <label htmlFor="branch" className="block text-sm font-medium text-gray-700">
                  Branch <span className="text-red-500">*</span>
                </label>
                <RadixSelect.Root
                  value={branchId}
                  onValueChange={value => setBranchId(value)}
                  disabled={loadingBranches || loading}
                >
                  <RadixSelect.Trigger
                    className="mt-1 block w-full px-3 py-2 border border-gray-300 bg-white rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 flex items-center justify-between disabled:opacity-50 disabled:cursor-not-allowed"
                    id="branch"
                    aria-label="Branch"
                  >
                    <RadixSelect.Value placeholder={loadingBranches ? 'Loading branches...' : 'Select a branch'} />
                    <RadixSelect.Icon>
                      <ChevronDownIcon />
                    </RadixSelect.Icon>
                  </RadixSelect.Trigger>
                  <RadixSelect.Portal>
                    <RadixSelect.Content
                      className="z-50 bg-white rounded shadow-lg max-h-56 overflow-y-auto"
                      position="popper"
                      style={{ width: 'var(--radix-select-trigger-width)' }}
                    >
                      <RadixSelect.Viewport>
                        {branches.map(branch => (
                          <RadixSelect.Item
                            key={branch.id}
                            value={branch.id}
                            className="px-4 py-2 cursor-pointer hover:bg-blue-100 data-[state=checked]:bg-blue-200 flex items-center"
                          >
                            <RadixSelect.ItemText>
                              {branch.name} - {branch.city}
                            </RadixSelect.ItemText>
                            <RadixSelect.ItemIndicator className="ml-auto">
                              <CheckIcon />
                            </RadixSelect.ItemIndicator>
                          </RadixSelect.Item>
                        ))}
                      </RadixSelect.Viewport>
                    </RadixSelect.Content>
                  </RadixSelect.Portal>
                </RadixSelect.Root>
              </div>
            )}

            <div>
              <label htmlFor="email" className="block text-sm font-medium text-gray-700">
                Email address
              </label>
              <input
                id="email"
                name="email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                disabled={loading}
                className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 disabled:opacity-50 disabled:cursor-not-allowed"
                placeholder="Enter email address"
              />
            </div>

            <div>
              <label htmlFor="password" className="block text-sm font-medium text-gray-700">
                Password
              </label>
              <div className="mt-1 relative">
                <input
                  id="password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  disabled={loading}
                  className="block w-full px-3 py-2 pr-10 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 disabled:opacity-50 disabled:cursor-not-allowed"
                  placeholder="Enter password"
                />
                <button
                  type="button"
                  className="absolute inset-y-0 right-0 pr-3 flex items-center disabled:opacity-50"
                  onClick={() => setShowPassword(!showPassword)}
                  disabled={loading}
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4 text-gray-400" />
                  ) : (
                    <Eye className="h-4 w-4 text-gray-400" />
                  )}
                </button>
              </div>
            </div>

            <div className="flex space-x-3 pt-4">
              <button
                type="button"
                onClick={handleClose}
                disabled={loading}
                className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-md hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={loading}
                className="flex-1 px-4 py-2 border border-transparent text-white bg-blue-600 rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? (
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mx-auto"></div>
                ) : (
                  <>
                    <UserPlus className="h-4 w-4 mr-2 inline" />
                    Create Account
                  </>
                )}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default SignUpModal;