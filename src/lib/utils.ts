// import { FeeSlab } from "@/types";
import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

// Helper function to convert snake_case to camelCase
export const toCamelCase = (obj: unknown): unknown => {
  if (obj === null || obj === undefined || typeof obj !== 'object') {
    return obj;
  }
  
  if (Array.isArray(obj)) {
    return obj.map(toCamelCase);
  }
  
  const result: Record<string, unknown> = {};
  for (const key in obj) {
    if (Object.prototype.hasOwnProperty.call(obj, key)) {
      const camelKey = key.replace(/_([a-z])/g, (_, letter) => letter.toUpperCase());
      result[camelKey] = toCamelCase((obj as Record<string, unknown>)[key]);
    }
  }
  return result;
};

// Helper function to convert camelCase to snake_case
export const toSnakeCase = (obj: unknown): unknown => {
  if (obj === null || obj === undefined || typeof obj !== 'object') {
    return obj;
  }
  
  if (Array.isArray(obj)) {
    return obj.map(toSnakeCase);
  }
  
  const result: Record<string, unknown> = {};
  for (const key in obj) {
    if (Object.prototype.hasOwnProperty.call(obj, key)) {
      const snakeKey = key.replace(/[A-Z]/g, letter => `_${letter.toLowerCase()}`);
      result[snakeKey] = toSnakeCase((obj as Record<string, unknown>)[key]);
    }
  }
  return result;
};

// Type-safe versions for database operations
export const toCamelCaseTyped = <T>(obj: object): T => {
  return toCamelCase(obj) as T;
};

export const toSnakeCaseTyped = <T>(obj: T): object => {
  return toSnakeCase(obj) as object;
};

// Fee calculation based on distance from endpoint
export const calculateDistanceBasedFee = (distanceFromEndpoint: number): number => {
  if (distanceFromEndpoint <= 5) {
    return 11000; // 0-5km: ₹11,000 per year
  } else if (distanceFromEndpoint <= 10) {
    return 12500; // 5-10km: ₹12,500 per year
  } else if (distanceFromEndpoint <= 15) {
    return 13500; // 10-15km: ₹13,500 per year
  } else if (distanceFromEndpoint <= 20) {
    return 15000; // 15-20km: ₹15,000 per year
  } else if (distanceFromEndpoint <= 25) {
    return 16500; // 20-25km: ₹16,500 per year
  } else {
    return 16500; // Default for distances > 25km
  }
};
// Updated fee calculation function using fee slabs
// export const calculateDistanceBasedFee = (
//   distanceFromEndpoint: number, 
//   feeSlabs: FeeSlab[]
// ): number => {
//   // Sort fee slabs by min_distance to ensure proper order
//   const sortedSlabs = [...feeSlabs].sort((a, b) => a.min_distance - b.max_distance);
  
//   // Find the appropriate fee slab for the given distance
//   const applicableSlab = sortedSlabs.find(slab => 
//     distanceFromEndpoint >= slab.min_distance && 
//     distanceFromEndpoint <= slab.max_distance
//   );
  
//   // Return the annual fee from the matching slab, or 0 if no match found
//   return applicableSlab ? applicableSlab.annual_fee : 0;
// };

// Convert annual fee to monthly fee
export const getMonthlyFeeFromAnnual = (annualFee: number): number => {
  return Math.round(annualFee / 12);
};

// Format class name for display
export const formatClassName = (className: string): string => {
  if (className === 'junior inter') {
    return 'Jr. Inter';
  } else if (className === 'senior inter') {
    return 'Sr. Inter';
  } else {
    // For other classes like 'class 1', 'lkg', etc., capitalize first letter
    return className.charAt(0).toUpperCase() + className.slice(1);
  }
};
