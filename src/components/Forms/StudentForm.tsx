import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { useDatabase } from '../../hooks/useDatabase';
import { Student } from '../../types';
import CustomButton from '../ui/CustomButton';
import { useToast } from '../../hooks/use-toast';
import { calculateDistanceBasedFee } from '../../lib/utils';
import { useAuthContext } from '../Auth/AuthContext';
import * as RadixSelect from '@radix-ui/react-select';
import { ChevronDownIcon, CheckIcon } from '@radix-ui/react-icons';

interface StudentFormProps {
  student?: Student | null;
  onClose: () => void;
}

const StudentForm: React.FC<StudentFormProps> = ({ student, onClose }) => {
  const {
    routes,
    buses,
    branches,
    feeSlabs,
    createStudent,
    updateStudent,
    checkStudentIdExists,
    generateUniqueStudentId
  } = useDatabase();
  const { toast } = useToast();
  const { profile } = useAuthContext();

  const [formData, setFormData] = useState({
    fullName: '',
    studentId: '',
    class: 'play class' as Student['class'],
    email: '',
    phone: '',
    address: '',
    pickupLocation: '',
    feeSlabId: '',
    distanceFromEndpoint: 0,
    academicYear: '2025-2026',
    emergencyContactName: '',
    emergencyContactPhone: '',
    emergencyContactRelationship: '',
    assignedRouteId: '',
    assignedBusId: '',
    branchId: '',
    status: 'active' as 'active' | 'inactive',
  });

  const [loading, setLoading] = useState(false);
  const [studentIdError, setStudentIdError] = useState('');
  const [isCheckingStudentId, setIsCheckingStudentId] = useState(false);

  useEffect(() => {
    if (student) {
      setFormData({
        fullName: student.fullName,
        studentId: student.studentId,
        class: student.class,
        email: student.email,
        phone: student.phone,
        address: student.address,
        pickupLocation: student.pickupLocation || '',
        feeSlabId: student.feeSlabId || '',
        distanceFromEndpoint: student.distanceFromEndpoint || 0,
        academicYear: student.academicYear || '2025-2026',
        emergencyContactName: student.emergencyContact.name,
        emergencyContactPhone: student.emergencyContact.phone,
        emergencyContactRelationship: student.emergencyContact.relationship,
        assignedRouteId: student.assignedRouteId || '',
        assignedBusId: student.assignedBusId || '',
        branchId: student.branchId || '',
        status: student.status,
      });
    } else {
      // For new students, auto-set branch for branch managers
      if (profile?.role === 'branch_manager' && profile.branchId) {
        setFormData(prev => ({ ...prev, branchId: profile.branchId }));
      }
    }
  }, [student, profile]);

  const getSelectedFeeSlab = () => {
    if (formData.feeSlabId) {
      return feeSlabs.find(fs => fs.id === formData.feeSlabId);
    }
    return null;
  };


  const getAnnualFee = () => {
    // Priority: feeSlabId > distanceFromEndpoint > 0
    if (formData.feeSlabId) {
      const feeSlab = feeSlabs.find(fs => fs.id === formData.feeSlabId);
      return feeSlab ? feeSlab.annualFee : 0;
    }

    if (formData.distanceFromEndpoint && formData.distanceFromEndpoint > 0) {
      return calculateDistanceBasedFee(formData.distanceFromEndpoint);
    }

    return 0;
  };
  const [formReady, setFormReady] = useState(false);

  // Real-time validation for student ID
  const validateStudentIdRealTime = useCallback(async (studentId: string, branchId: string) => {
    if (!studentId.trim() || !branchId || student) {
      setStudentIdError('');
      return;
    }

    setIsCheckingStudentId(true);
    try {
      const exists = await checkStudentIdExists(studentId.trim(), branchId);
      if (exists) {
        setStudentIdError('Student ID already exists in this branch');
      } else {
        setStudentIdError('');
      }
    } catch (error) {
      console.error('Error checking student ID:', error);
      setStudentIdError('');
    } finally {
      setIsCheckingStudentId(false);
    }
  }, [checkStudentIdExists, student]);

  // Effect for real-time student ID validation
  useEffect(() => {
    const timeoutId = setTimeout(() => {
      if (formData.studentId && formData.branchId && !student) {
        validateStudentIdRealTime(formData.studentId, formData.branchId);
      }
    }, 500); // Debounce for 500ms

    return () => clearTimeout(timeoutId);
  }, [formData.studentId, formData.branchId, student, validateStudentIdRealTime]);

  useEffect(() => {
    if (student) {
      setFormData({
        fullName: student.fullName,
        studentId: student.studentId,
        class: student.class,
        email: student.email,
        phone: student.phone,
        address: student.address,
        pickupLocation: student.pickupLocation || '',
        feeSlabId: student.feeSlabId || '',
        distanceFromEndpoint: student.distanceFromEndpoint || 0,
        academicYear: student.academicYear || '2025-2026',
        emergencyContactName: student.emergencyContact.name,
        emergencyContactPhone: student.emergencyContact.phone,
        emergencyContactRelationship: student.emergencyContact.relationship,
        assignedRouteId: student.assignedRouteId || '',
        assignedBusId: student.assignedBusId || '',
        branchId: student.branchId || '',
        status: student.status,
      });

      setFormReady(true); // ✅ once full form is ready
    } else {
      if (profile?.role === 'branch_manager' && profile.branchId) {
        setFormData(prev => ({
          ...prev,
          branchId: profile.branchId
        }));
      }

      setFormReady(true);
    }
  }, [student, profile]);

  const validateStudentId = async () => {
    if (!student && formData.branchId && formData.studentId.trim()) {
      const exists = await checkStudentIdExists(formData.studentId.trim(), formData.branchId);
      if (exists) {
        toast({
          title: "Duplicate Student ID",
          description: `Student ID "${formData.studentId}" already exists in this branch. Please use a different Student ID.`,
          variant: "destructive",
        });
        return false;
      }
    }
    return true;
  };

  const handleGenerateUniqueId = async () => {
    if (!formData.branchId) {
      toast({
        title: "Branch Required",
        description: "Please select a branch first to generate a unique Student ID.",
        variant: "destructive",
      });
      return;
    }

    try {
      const uniqueId = await generateUniqueStudentId(formData.branchId, formData.studentId.trim() || undefined);
      setFormData(prev => ({ ...prev, studentId: uniqueId }));
      setStudentIdError(''); // Clear any existing error
      toast({
        title: "Success",
        description: `Generated unique Student ID: ${uniqueId}`,
      });
    } catch (error) {
      console.error('Error generating unique ID:', error);
      toast({
        title: "Error",
        description: "Failed to generate unique Student ID",
        variant: "destructive",
      });
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (profile?.role === 'admin') {
      toast({
        title: 'Permission Denied',
        description: 'Admins are not allowed to add or update students.',
        variant: 'destructive',
      });
      return;
    }

    // Check for student ID error
    if (studentIdError) {
      toast({
        title: "Invalid Student ID",
        description: studentIdError,
        variant: "destructive",
      });
      return;
    }

    // Validate student ID for new students
    if (!student && !(await validateStudentId())) {
      return;
    }

    setLoading(true);

    try {
      // const annualFee = formData.assignedRouteId ? getAnnualFee(formData.assignedRouteId, formData.distanceFromEndpoint) : 0;
      const annualFee = getAnnualFee();

      const studentData = {
        fullName: formData.fullName,
        studentId: formData.studentId.trim(),
        class: formData.class,
        email: formData.email,
        phone: formData.phone,
        address: formData.address,
        pickupLocation: formData.pickupLocation || undefined,
        feeSlabId: formData.feeSlabId || null,
        distanceFromEndpoint: formData.distanceFromEndpoint || undefined,
        academicYear: formData.academicYear,
        emergencyContact: {
          name: formData.emergencyContactName,
          phone: formData.emergencyContactPhone,
          relationship: formData.emergencyContactRelationship,
        },
        assignedRouteId: formData.assignedRouteId || null,
        assignedBusId: formData.assignedBusId || null,
        branchId: formData.branchId || null,
        organizationId: profile?.organizationId || '',
        annualFee,
        totalPaid: student?.totalPaid || 0,
        pendingBalance: student?.pendingBalance || annualFee,
        status: formData.status,
        routeChangeHistory: student?.routeChangeHistory || [], // Add this property back
      };

      if (student) {
        await updateStudent({ id: student.id, data: studentData });
        toast({
          title: "Success",
          description: "Student updated successfully",
        });
      } else {
        await createStudent(studentData);
        toast({
          title: "Success",
          description: "Student created successfully",
        });
      }

      onClose();
    } catch (error: unknown) {
      console.error('Error saving student:', error);

      // Handle specific error cases
      let errorMessage = "Failed to save student";

      if (error && typeof error === 'object' && 'code' in error && error.code === '23505') {
        if ('message' in error && typeof error.message === 'string') {
          if (error.message.includes('students_branch_id_student_id_key') ||
              error.message.includes('students_student_id_branch_id_unique')) {
            errorMessage = `Student ID "${formData.studentId}" already exists in this branch. Please use a different Student ID.`;
          } else {
            errorMessage = "A student with this information already exists.";
          }
        }
      } else if (error && typeof error === 'object' && 'message' in error && typeof error.message === 'string') {
        errorMessage = error.message;
      }

      toast({
        title: "Error",
        description: errorMessage,
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData(prev => {
      const newData = {
        ...prev,
        [name]: name === 'distanceFromEndpoint' ? parseFloat(value) || 0 : value
      };
      // Clear bus assignment if route changes
      if (name === 'assignedRouteId') {
        newData.assignedBusId = '';
      }
      return newData;
    });
  };

  const handleTextareaChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };
  const availableBuses = useMemo(() => {
    if (!formData.assignedRouteId) return [];

    const normalizedRouteId = formData.assignedRouteId.trim().toLowerCase();

    // Filter buses assigned to the selected route and active
    let filtered = buses.filter(
      (bus) =>
        Array.isArray(bus.assignedRoutes) &&
        bus.assignedRoutes.map((id) => id.trim().toLowerCase()).includes(normalizedRouteId) &&
        bus.status === 'active'
    );

    // Ensure selected bus is shown even if inactive (important for edit)
    const assignedBus = buses.find((bus) => bus.id === formData.assignedBusId);
    if (assignedBus && !filtered.some((bus) => bus.id === assignedBus.id)) {
      filtered = [...filtered, assignedBus];
    }

    return filtered;
  }, [buses, formData.assignedRouteId, formData.assignedBusId]);  // const availableBuses = getAvailableBuses();
  const selectedFeeSlab = getSelectedFeeSlab();

  // Filter fee slabs based on selected class
  const getFilteredFeeSlabs = () => {
    const selectedClass = formData.class;
    const isInterClass = selectedClass === 'junior inter' || selectedClass === 'senior inter';

    if (isInterClass) {
      // For Junior Inter and Senior Inter, show only slabs that include these classes
      // This should be the 0-20km fee slab with ₹16,000 annual fee
      return feeSlabs.filter(slab => {
        // If class array is null, it applies to all classes (legacy slabs)
        if (!slab.class) {
          // For legacy slabs without class restrictions, use the old logic
          return slab.minDistance === 0 && slab.maxDistance === 20;
        }
        // For new slabs with class restrictions, check if the selected class is included
        return slab.class.includes(selectedClass);
      });
    } else {
      // For Play class to Class 10, show slabs that include these classes
      return feeSlabs.filter(slab => {
        // If class array is null, it applies to all classes (legacy slabs)
        if (!slab.class) {
          // For legacy slabs without class restrictions, exclude the 0-20km one for inter classes
          return !(slab.minDistance === 0 && slab.maxDistance === 20);
        }
        // For new slabs with class restrictions, check if the selected class is included
        return slab.class.includes(selectedClass);
      });
    }
  };

  const filteredFeeSlabs = getFilteredFeeSlabs();

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label htmlFor="fullName" className="block text-sm font-medium text-claude-700 mb-1">
            Full Name *
          </label>
          <input
            type="text"
            id="fullName"
            name="fullName"
            required
            className="input-field"
            value={formData.fullName}
            onChange={handleChange}
            placeholder="Enter full name"
          />
        </div>

        <div>
          <label htmlFor="studentId" className="block text-sm font-medium text-claude-700 mb-1">
            Student ID *
          </label>
          <div className="relative">
            <input
              type="text"
              id="studentId"
              name="studentId"
              required
              className={`input-field ${studentIdError ? 'border-red-500 focus:border-red-500' : ''} ${isCheckingStudentId ? 'pr-8' : ''}`}
              value={formData.studentId}
              onChange={handleChange}
              placeholder="Enter student ID"
            />
            {isCheckingStudentId && (
              <div className="absolute right-2 top-1/2 transform -translate-y-1/2">
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-500"></div>
              </div>
            )}
          </div>
          {studentIdError && (
            <p className="text-red-500 text-xs mt-1">{studentIdError}</p>
          )}
          {!student && (
            <p className="text-xs text-gray-500 mt-1">
              Student ID must be unique within a branch
            </p>
          )}
        </div>

        <div>
          <label htmlFor="class" className="block text-sm font-medium text-claude-700 mb-1">
            Class *
          </label>
          <RadixSelect.Root
            value={formData.class}
            onValueChange={value => {
              const newClass = value as Student['class'];
              const isNewClassInter = newClass === 'junior inter' || newClass === 'senior inter';
              const isCurrentClassInter = formData.class === 'junior inter' || formData.class === 'senior inter';

              // Clear fee slab if switching between inter and non-inter classes
              const shouldClearFeeSlab = isNewClassInter !== isCurrentClassInter;

              setFormData(prev => ({
                ...prev,
                class: newClass,
                feeSlabId: shouldClearFeeSlab ? '' : prev.feeSlabId
              }));
            }}
          >
            <RadixSelect.Trigger
              className="input-field flex items-center justify-between"
              id="class"
              aria-label="Class"
            >
              <RadixSelect.Value placeholder="Select class" />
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
                  <RadixSelect.Item
                    value="play class"
                    className="px-4 py-2 cursor-pointer hover:bg-blue-100 data-[state=checked]:bg-blue-200 flex items-center"
                  >
                    <RadixSelect.ItemText>Play Class</RadixSelect.ItemText>
                    <RadixSelect.ItemIndicator className="ml-auto">
                      <CheckIcon />
                    </RadixSelect.ItemIndicator>
                  </RadixSelect.Item>
                  <RadixSelect.Item
                    value="lkg"
                    className="px-4 py-2 cursor-pointer hover:bg-blue-100 data-[state=checked]:bg-blue-200 flex items-center"
                  >
                    <RadixSelect.ItemText>LKG</RadixSelect.ItemText>
                    <RadixSelect.ItemIndicator className="ml-auto">
                      <CheckIcon />
                    </RadixSelect.ItemIndicator>
                  </RadixSelect.Item>
                  <RadixSelect.Item
                    value="ukg"
                    className="px-4 py-2 cursor-pointer hover:bg-blue-100 data-[state=checked]:bg-blue-200 flex items-center"
                  >
                    <RadixSelect.ItemText>UKG</RadixSelect.ItemText>
                    <RadixSelect.ItemIndicator className="ml-auto">
                      <CheckIcon />
                    </RadixSelect.ItemIndicator>
                  </RadixSelect.Item>
                  <RadixSelect.Item
                    value="class 1"
                    className="px-4 py-2 cursor-pointer hover:bg-blue-100 data-[state=checked]:bg-blue-200 flex items-center"
                  >
                    <RadixSelect.ItemText>Class 1</RadixSelect.ItemText>
                    <RadixSelect.ItemIndicator className="ml-auto">
                      <CheckIcon />
                    </RadixSelect.ItemIndicator>
                  </RadixSelect.Item>
                  <RadixSelect.Item
                    value="class 2"
                    className="px-4 py-2 cursor-pointer hover:bg-blue-100 data-[state=checked]:bg-blue-200 flex items-center"
                  >
                    <RadixSelect.ItemText>Class 2</RadixSelect.ItemText>
                    <RadixSelect.ItemIndicator className="ml-auto">
                      <CheckIcon />
                    </RadixSelect.ItemIndicator>
                  </RadixSelect.Item>
                  <RadixSelect.Item
                    value="class 3"
                    className="px-4 py-2 cursor-pointer hover:bg-blue-100 data-[state=checked]:bg-blue-200 flex items-center"
                  >
                    <RadixSelect.ItemText>Class 3</RadixSelect.ItemText>
                    <RadixSelect.ItemIndicator className="ml-auto">
                      <CheckIcon />
                    </RadixSelect.ItemIndicator>
                  </RadixSelect.Item>
                  <RadixSelect.Item
                    value="class 4"
                    className="px-4 py-2 cursor-pointer hover:bg-blue-100 data-[state=checked]:bg-blue-200 flex items-center"
                  >
                    <RadixSelect.ItemText>Class 4</RadixSelect.ItemText>
                    <RadixSelect.ItemIndicator className="ml-auto">
                      <CheckIcon />
                    </RadixSelect.ItemIndicator>
                  </RadixSelect.Item>
                  <RadixSelect.Item
                    value="class 5"
                    className="px-4 py-2 cursor-pointer hover:bg-blue-100 data-[state=checked]:bg-blue-200 flex items-center"
                  >
                    <RadixSelect.ItemText>Class 5</RadixSelect.ItemText>
                    <RadixSelect.ItemIndicator className="ml-auto">
                      <CheckIcon />
                    </RadixSelect.ItemIndicator>
                  </RadixSelect.Item>
                  <RadixSelect.Item
                    value="class 6"
                    className="px-4 py-2 cursor-pointer hover:bg-blue-100 data-[state=checked]:bg-blue-200 flex items-center"
                  >
                    <RadixSelect.ItemText>Class 6</RadixSelect.ItemText>
                    <RadixSelect.ItemIndicator className="ml-auto">
                      <CheckIcon />
                    </RadixSelect.ItemIndicator>
                  </RadixSelect.Item>
                  <RadixSelect.Item
                    value="class 7"
                    className="px-4 py-2 cursor-pointer hover:bg-blue-100 data-[state=checked]:bg-blue-200 flex items-center"
                  >
                    <RadixSelect.ItemText>Class 7</RadixSelect.ItemText>
                    <RadixSelect.ItemIndicator className="ml-auto">
                      <CheckIcon />
                    </RadixSelect.ItemIndicator>
                  </RadixSelect.Item>
                  <RadixSelect.Item
                    value="class 8"
                    className="px-4 py-2 cursor-pointer hover:bg-blue-100 data-[state=checked]:bg-blue-200 flex items-center"
                  >
                    <RadixSelect.ItemText>Class 8</RadixSelect.ItemText>
                    <RadixSelect.ItemIndicator className="ml-auto">
                      <CheckIcon />
                    </RadixSelect.ItemIndicator>
                  </RadixSelect.Item>
                  <RadixSelect.Item
                    value="class 9"
                    className="px-4 py-2 cursor-pointer hover:bg-blue-100 data-[state=checked]:bg-blue-200 flex items-center"
                  >
                    <RadixSelect.ItemText>Class 9</RadixSelect.ItemText>
                    <RadixSelect.ItemIndicator className="ml-auto">
                      <CheckIcon />
                    </RadixSelect.ItemIndicator>
                  </RadixSelect.Item>
                  <RadixSelect.Item
                    value="class 10"
                    className="px-4 py-2 cursor-pointer hover:bg-blue-100 data-[state=checked]:bg-blue-200 flex items-center"
                  >
                    <RadixSelect.ItemText>Class 10</RadixSelect.ItemText>
                    <RadixSelect.ItemIndicator className="ml-auto">
                      <CheckIcon />
                    </RadixSelect.ItemIndicator>
                  </RadixSelect.Item>
                  <RadixSelect.Item
                    value="junior inter"
                    className="px-4 py-2 cursor-pointer hover:bg-blue-100 data-[state=checked]:bg-blue-200 flex items-center"
                  >
                    <RadixSelect.ItemText>Jr. Inter</RadixSelect.ItemText>
                    <RadixSelect.ItemIndicator className="ml-auto">
                      <CheckIcon />
                    </RadixSelect.ItemIndicator>
                  </RadixSelect.Item>
                  <RadixSelect.Item
                    value="senior inter"
                    className="px-4 py-2 cursor-pointer hover:bg-blue-100 data-[state=checked]:bg-blue-200 flex items-center"
                  >
                    <RadixSelect.ItemText>Sr. Inter</RadixSelect.ItemText>
                    <RadixSelect.ItemIndicator className="ml-auto">
                      <CheckIcon />
                    </RadixSelect.ItemIndicator>
                  </RadixSelect.Item>
                </RadixSelect.Viewport>
              </RadixSelect.Content>
            </RadixSelect.Portal>
          </RadixSelect.Root>
        </div>

        <div>
          <label htmlFor="academicYear" className="block text-sm font-medium text-claude-700 mb-1">
            Academic Year *
          </label>
          <input
            type="text"
            id="academicYear"
            name="academicYear"
            required
            className="input-field"
            value={formData.academicYear}
            onChange={handleChange}
            placeholder="e.g., 2025-2026"
            pattern="^\d{4}-\d{4}$"
            title="Please enter academic year in format YYYY-YYYY (e.g., 2025-2026)"
          />
        </div>

        <div>
          <label htmlFor="branchId" className="block text-sm font-medium text-claude-700 mb-1">
            Branch *
          </label>
          <RadixSelect.Root
            value={formData.branchId}
            onValueChange={value =>
              setFormData(prev => ({
                ...prev,
                branchId: value
              }))
            }
            disabled={profile?.role === 'branch_manager'}
          >
            <RadixSelect.Trigger
              className="input-field flex items-center justify-between"
              id="branchId"
              aria-label="Branch"
            >
              <RadixSelect.Value placeholder="Select a branch" />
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
          {profile?.role === 'branch_manager' && (
            <p className="text-xs text-gray-500 mt-1">
              Students will be assigned to your branch
            </p>
          )}
        </div>

        <div>
          <label htmlFor="email" className="block text-sm font-medium text-claude-700 mb-1">
            Email
          </label>
          <input
            type="email"
            id="email"
            name="email"
            className="input-field"
            value={formData.email}
            onChange={handleChange}
            placeholder="Enter email address"
          />
        </div>

        <div>
          <label htmlFor="phone" className="block text-sm font-medium text-claude-700 mb-1">
            Phone *
          </label>
          <input
            type="tel"
            id="phone"
            name="phone"
            required
            className="input-field"
            value={formData.phone}
            onChange={handleChange}
            placeholder="Enter phone number"
          />
        </div>
      </div>

      <div>
        <label htmlFor="address" className="block text-sm font-medium text-claude-700 mb-1">
          Address *
        </label>
        <textarea
          id="address"
          name="address"
          required
          rows={3}
          className="input-field"
          value={formData.address}
          onChange={handleTextareaChange}
          placeholder="Enter full address"
        />
      </div>





      <div className="border-t border-claude-200 pt-6">
        <h3 className="text-lg font-medium text-claude-900 mb-4">Emergency Contact</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label htmlFor="emergencyContactName" className="block text-sm font-medium text-claude-700 mb-1">
              Contact Name *
            </label>
            <input
              type="text"
              id="emergencyContactName"
              name="emergencyContactName"
              required
              className="input-field"
              value={formData.emergencyContactName}
              onChange={handleChange}
              placeholder="Enter contact name"
            />
          </div>

          <div>
            <label htmlFor="emergencyContactPhone" className="block text-sm font-medium text-claude-700 mb-1">
              Contact Phone *
            </label>
            <input
              type="tel"
              id="emergencyContactPhone"
              name="emergencyContactPhone"
              required
              className="input-field"
              value={formData.emergencyContactPhone}
              onChange={handleChange}
              placeholder="Enter contact phone"
            />
          </div>

          <div>
            <label htmlFor="emergencyContactRelationship" className="block text-sm font-medium text-claude-700 mb-1">
              Relationship *
            </label>
            <RadixSelect.Root
              value={formData.emergencyContactRelationship}
              onValueChange={value =>
                setFormData(prev => ({
                  ...prev,
                  emergencyContactRelationship: value
                }))
              }
            >
              <RadixSelect.Trigger
                className="input-field flex items-center justify-between"
                id="emergencyContactRelationship"
                aria-label="Relationship"
              >
                <RadixSelect.Value placeholder="Select relationship" />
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
                    <RadixSelect.Item
                      value="parent"
                      className="px-4 py-2 cursor-pointer hover:bg-blue-100 data-[state=checked]:bg-blue-200 flex items-center"
                    >
                      <RadixSelect.ItemText>Parent</RadixSelect.ItemText>
                      <RadixSelect.ItemIndicator className="ml-auto">
                        <CheckIcon />
                      </RadixSelect.ItemIndicator>
                    </RadixSelect.Item>
                    <RadixSelect.Item
                      value="guardian"
                      className="px-4 py-2 cursor-pointer hover:bg-blue-100 data-[state=checked]:bg-blue-200 flex items-center"
                    >
                      <RadixSelect.ItemText>Guardian</RadixSelect.ItemText>
                      <RadixSelect.ItemIndicator className="ml-auto">
                        <CheckIcon />
                      </RadixSelect.ItemIndicator>
                    </RadixSelect.Item>
                    <RadixSelect.Item
                      value="sibling"
                      className="px-4 py-2 cursor-pointer hover:bg-blue-100 data-[state=checked]:bg-blue-200 flex items-center"
                    >
                      <RadixSelect.ItemText>Sibling</RadixSelect.ItemText>
                      <RadixSelect.ItemIndicator className="ml-auto">
                        <CheckIcon />
                      </RadixSelect.ItemIndicator>
                    </RadixSelect.Item>
                    <RadixSelect.Item
                      value="relative"
                      className="px-4 py-2 cursor-pointer hover:bg-blue-100 data-[state=checked]:bg-blue-200 flex items-center"
                    >
                      <RadixSelect.ItemText>Relative</RadixSelect.ItemText>
                      <RadixSelect.ItemIndicator className="ml-auto">
                        <CheckIcon />
                      </RadixSelect.ItemIndicator>
                    </RadixSelect.Item>
                    <RadixSelect.Item
                      value="friend"
                      className="px-4 py-2 cursor-pointer hover:bg-blue-100 data-[state=checked]:bg-blue-200 flex items-center"
                    >
                      <RadixSelect.ItemText>Friend</RadixSelect.ItemText>
                      <RadixSelect.ItemIndicator className="ml-auto">
                        <CheckIcon />
                      </RadixSelect.ItemIndicator>
                    </RadixSelect.Item>
                    <RadixSelect.Item
                      value="other"
                      className="px-4 py-2 cursor-pointer hover:bg-blue-100 data-[state=checked]:bg-blue-200 flex items-center"
                    >
                      <RadixSelect.ItemText>Other</RadixSelect.ItemText>
                      <RadixSelect.ItemIndicator className="ml-auto">
                        <CheckIcon />
                      </RadixSelect.ItemIndicator>
                    </RadixSelect.Item>
                  </RadixSelect.Viewport>
                </RadixSelect.Content>
              </RadixSelect.Portal>
            </RadixSelect.Root>
          </div>
        </div>
      </div>

      <div className="border-t border-claude-200 pt-6">
        <h3 className="text-lg font-medium text-claude-900 mb-4">Route & Bus Assignment</h3>
        {/* <div className="grid grid-cols-1 md:grid-cols-3 gap-4"> */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4 ">
          <div>
            <label htmlFor="pickupLocation" className="block text-sm font-medium text-claude-700 mb-1">
              Pickup Location
            </label>
            <input
              type="text"
              id="pickupLocation"
              name="pickupLocation"
              className="input-field"
              value={formData.pickupLocation}
              onChange={handleChange}
              placeholder="Enter pickup point/stop name"
            />
          </div>

          <div>
            <label htmlFor="feeSlabId" className="block text-sm font-medium text-claude-700 mb-1">
              Fee Slab (Distance Range) *
            </label>
            <RadixSelect.Root
              value={formData.feeSlabId}
              onValueChange={value =>
                setFormData(prev => ({
                  ...prev,
                  feeSlabId: value
                }))
              }
              disabled={profile?.role === 'branch_manager' && student?.totalPaid && student.totalPaid > 0}
            >
              <RadixSelect.Trigger
                className={`input-field flex items-center justify-between ${
                  profile?.role === 'branch_manager' && student?.totalPaid && student.totalPaid > 0 
                    ? 'bg-gray-100 cursor-not-allowed opacity-60' 
                    : ''
                }`}
                id="feeSlabId"
                aria-label="Fee Slab"
              >
                <RadixSelect.Value placeholder="Select distance range" />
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
                    {filteredFeeSlabs
                      .sort((a, b) => a.minDistance - b.minDistance)
                      .map(slab => (
                        <RadixSelect.Item
                          key={slab.id}
                          value={slab.id}
                          className="px-4 py-2 cursor-pointer hover:bg-blue-100 data-[state=checked]:bg-blue-200 flex items-center"
                        >
                          <RadixSelect.ItemText>
                            {slab.minDistance} - {slab.maxDistance} km (₹{slab.annualFee.toLocaleString()})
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
            {(profile?.role === 'branch_manager' || profile?.role === 'admin') && student && (
              <p className={`text-xs mt-1 ${
                student.totalPaid && student.totalPaid > 0
                  ? 'text-orange-600'
                  : 'text-gray-500'
              }`}>
                {student.totalPaid && student.totalPaid > 0
                  ? 'Fee slab cannot be changed once payments have been made'
                  : 'No payments made yet'
                }
              </p>
            )}
            {/* {!student && (
              <p className="text-xs text-blue-600 mt-1">
                {formData.class === 'junior inter' || formData.class === 'senior inter'
                  ? 'Only 0-20km fee slab (₹16,000) is available for Inter classes'
                  : 'Distance-based fee slabs available for this class'
                }
              </p>
            )} */}
          </div>

        </div>


        {selectedFeeSlab && (
          <div className="p-4 bg-green-50 border border-green-200 mb-4 rounded-lg">
            <h4 className="text-sm font-medium text-green-800 mb-2">Fee Calculation</h4>
            <div className="text-sm text-green-700">
              <p><strong>Distance Range:</strong> {selectedFeeSlab.minDistance}-{selectedFeeSlab.maxDistance} km</p>
              <p><strong>Annual Fee:</strong> ₹{selectedFeeSlab.annualFee.toLocaleString()}</p>
              {/* <p><strong>Monthly Fee:</strong> ₹{getMonthlyFeeFromAnnual(selectedFeeSlab.annualFee).toLocaleString()}</p> */}
            </div>
          </div>
        )}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">

          <div>
            <label htmlFor="assignedRouteId" className="block text-sm font-medium text-claude-700 mb-1">
              Assigned Route
            </label>
            <RadixSelect.Root
              value={formData.assignedRouteId}
              onValueChange={value =>
                setFormData(prev => ({
                  ...prev,
                  assignedRouteId: value,
                  assignedBusId: '' // Clear bus assignment when route changes
                }))
              }
            >
              <RadixSelect.Trigger
                className="input-field flex items-center justify-between w-full overflow-hidden whitespace-nowrap text-ellipsis"
                id="assignedRouteId"
                aria-label="Assigned Route"
              >
                <RadixSelect.Value
                  placeholder="No route assigned"
                  className="w-0 min-w-0 flex-1 "
                />
                <RadixSelect.Icon>
                  <ChevronDownIcon />
                </RadixSelect.Icon>
              </RadixSelect.Trigger>
              <RadixSelect.Portal>
                <RadixSelect.Content
                  className="z-50 bg-white rounded shadow-lg max-h-56  overflow-y-auto min-w-[400px] w-[450px]"
                  position="popper"
                >
                  <RadixSelect.Viewport>
                    {routes.map(route => (
                      <RadixSelect.Item
                        key={route.id}
                        value={route.id}
                        className="px-4 py-2 cursor-pointer w-full hover:bg-blue-100 data-[state=checked]:bg-blue-200 flex items-center"
                      >
                        <RadixSelect.ItemText>
                          {route.startPoint}-{route.endPoint} ({route.name})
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

          <div>
            <label
              htmlFor="assignedBusId"
              className="block text-sm font-medium text-claude-700 mb-1"
            >
              Assigned Bus
            </label>
            {formReady && (
              <RadixSelect.Root
                value={formData.assignedBusId}
                onValueChange={(value) =>
                  setFormData((prev) => ({
                    ...prev,
                    assignedBusId: value,
                  }))
                }
              >
                <RadixSelect.Trigger
                  className="input-field flex items-center justify-between w-full overflow-hidden whitespace-nowrap text-ellipsis"
                  id="assignedBusId"
                  aria-label="Assigned Bus"
                >
                  <RadixSelect.Value
                    placeholder="No bus assigned"
                    className="w-0 min-w-0 flex-1"
                  />
                  <RadixSelect.Icon>
                    <ChevronDownIcon />
                  </RadixSelect.Icon>
                </RadixSelect.Trigger>

                <RadixSelect.Portal>
                  <RadixSelect.Content
                    className="z-50 bg-white rounded shadow-lg max-h-56 overflow-y-auto min-w-[250px] w-[280px] border border-gray-200"
                    position="popper"
                  >
                    <RadixSelect.Viewport>
                      {availableBuses.length > 0 ? (
                        availableBuses.map((bus) => (
                          <RadixSelect.Item
                            key={bus.id}
                            value={bus.id}
                            className="px-4 py-2 text-sm cursor-pointer hover:bg-blue-100 data-[state=checked]:bg-blue-200 flex items-center"
                          >
                            <RadixSelect.ItemText className="truncate">
                              {bus.busId} - {bus.driverName} (Capacity: {bus.capacity})
                            </RadixSelect.ItemText>
                            <RadixSelect.ItemIndicator className="ml-auto">
                              <CheckIcon/>
                            </RadixSelect.ItemIndicator>
                          </RadixSelect.Item>
                        ))
                      ) : (
                        <RadixSelect.Item
                          disabled
                          value='assignedBusId'
                          className="px-4 py-2 text-sm text-gray-400 cursor-not-allowed"
                        >
                          No buses available
                        </RadixSelect.Item>
                      )}
                    </RadixSelect.Viewport>
                  </RadixSelect.Content>
                </RadixSelect.Portal>
              </RadixSelect.Root>
            )}
          </div>

          <div>
            <label htmlFor="status" className="block text-sm font-medium text-claude-700 mb-1">
              Status
            </label>
            {['super_admin', 'admin'].includes(profile?.role) ? (
              <RadixSelect.Root
                value={formData.status}
                onValueChange={value =>
                  setFormData(prev => ({
                    ...prev,
                    status: value as 'active' | 'inactive'
                  }))
                }
              >
                <RadixSelect.Trigger
                  className="input-field flex items-center justify-between"
                  id="status"
                  aria-label="Status"
                >
                  <RadixSelect.Value placeholder="Select status" />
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
                      <RadixSelect.Item
                        value="active"
                        className="px-4 py-2 cursor-pointer hover:bg-blue-100 data-[state=checked]:bg-blue-200 flex items-center"
                      >
                        <RadixSelect.ItemText>Active</RadixSelect.ItemText>
                        <RadixSelect.ItemIndicator className="ml-auto">
                          <CheckIcon />
                        </RadixSelect.ItemIndicator>
                      </RadixSelect.Item>
                      <RadixSelect.Item
                        value="inactive"
                        className="px-4 py-2 cursor-pointer hover:bg-blue-100 data-[state=checked]:bg-blue-200 flex items-center"
                      >
                        <RadixSelect.ItemText>Inactive</RadixSelect.ItemText>
                        <RadixSelect.ItemIndicator className="ml-auto">
                          <CheckIcon />
                        </RadixSelect.ItemIndicator>
                      </RadixSelect.Item>
                    </RadixSelect.Viewport>
                  </RadixSelect.Content>
                </RadixSelect.Portal>
              </RadixSelect.Root>
            ) : (
              <input
                type="text"
                id="status"
                name="status"
                className="input-field bg-gray-100 cursor-not-allowed"
                value={formData.status.charAt(0).toUpperCase() + formData.status.slice(1)}
                readOnly
                tabIndex={-1}
              />
            )}
          </div>
        </div>


        {formData.assignedRouteId && (
          <div className="mt-4 p-4 bg-blue-50 rounded-lg">
            <p className="text-sm text-blue-700">
              <strong>Pick Up Point:</strong>  {formData.pickupLocation}

            </p>
            {formData.assignedBusId && (
              <p className="text-sm text-blue-700 mt-1">
                <strong>Bus:</strong> {buses.find(b => b.id === formData.assignedBusId)?.busId} -
                Driver: {buses.find(b => b.id === formData.assignedBusId)?.driverName}
              </p>
            )}
          </div>
        )}
      </div>

      <div className="flex justify-end space-x-3 pt-4 border-t border-claude-200">
        <CustomButton
          type="button"
          variant="outline"
          onClick={onClose}
        >
          Cancel
        </CustomButton>
        <CustomButton
          type="submit"
          loading={loading}
        >
          {student ? 'Update Student' : 'Add Student'}
        </CustomButton>
      </div>
    </form>
  );
};

export default StudentForm;
