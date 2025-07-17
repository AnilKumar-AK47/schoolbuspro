import React, { useState, useMemo } from 'react';
import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";
import { ArrowUpDown, ArrowUp, ArrowDown } from 'lucide-react';
import { cn } from '@/lib/utils';
import DownloadButton from '@/components/ui/DownloadButton';
import { Table, TableHeader, TableRow, TableHead, TableBody, TableCell } from '@/components/ui/table';

interface Column<T> {
  key: keyof T | string;
  header: string;
  render?: (value: unknown, row: T, index: number) => React.ReactNode;
  sortable?: boolean;
  className?: string;
}

interface DataTableProps<T> {
  data: T[];
  columns: Column<T>[];
  loading?: boolean;
  emptyMessage?: string;
  className?: string;
  onRowClick?: (row: T, index: number) => void;
  pageSize?: number;
  showPagination?: boolean;
  downloadFilename?: string;
  showDownload?: boolean;
  maxHeight?: string;
}

function DataTable<T extends object>({
  data,
  columns,
  loading = false,
  emptyMessage = 'No data available',
  className,
  onRowClick,
  pageSize = 50,
  showPagination = true,
  downloadFilename = 'data',
  showDownload = true,
  maxHeight = 'max-h-[270px]',
}: DataTableProps<T>) {
  const [currentPage, setCurrentPage] = useState(1);
  const [sortConfig, setSortConfig] = useState<{
    key: string;
    direction: 'asc' | 'desc';
  } | null>(null);

  // Sort data
  const sortedData = useMemo(() => {
    if (!sortConfig) return data;

    return [...data].sort((a, b) => {
      const aValue = sortConfig.key.includes('.') 
        ? sortConfig.key.split('.').reduce((obj, key) => obj?.[key], a)
        : a[sortConfig.key];
      const bValue = sortConfig.key.includes('.') 
        ? sortConfig.key.split('.').reduce((obj, key) => obj?.[key], b)
        : b[sortConfig.key];

      if (aValue < bValue) {
        return sortConfig.direction === 'asc' ? -1 : 1;
      }
      if (aValue > bValue) {
        return sortConfig.direction === 'asc' ? 1 : -1;
      }
      return 0;
    });
  }, [data, sortConfig]);

  // Paginate data
  const totalPages = Math.ceil(sortedData.length / pageSize);
  const startIndex = (currentPage - 1) * pageSize;
  const paginatedData = sortedData.slice(startIndex, startIndex + pageSize);

  const handleSort = (key: string) => {
    setSortConfig(current => {
      if (!current || current.key !== key) {
        return { key, direction: 'asc' };
      }
      if (current.direction === 'asc') {
        return { key, direction: 'desc' };
      }
      return null;
    });
  };

  const handlePageChange = (page: number) => {
    setCurrentPage(page);
  };

  const generatePageNumbers = () => {
    const pages = [];
    const maxVisiblePages = 5;
    
    if (totalPages <= maxVisiblePages) {
      for (let i = 1; i <= totalPages; i++) {
        pages.push(i);
      }
    } else {
      const startPage = Math.max(1, currentPage - 2);
      const endPage = Math.min(totalPages, startPage + maxVisiblePages - 1);
      
      for (let i = startPage; i <= endPage; i++) {
        pages.push(i);
      }
    }
    
    return pages;
  };

  const getSortIcon = (columnKey: string) => {
    if (!sortConfig || sortConfig.key !== columnKey) {
      return <ArrowUpDown className="h-4 w-4 text-gray-400" />;
    }
    return sortConfig.direction === 'asc' 
      ? <ArrowUp className="h-4 w-4 text-blue-600" />
      : <ArrowDown className="h-4 w-4 text-blue-600" />;
  };

  if (loading) {
    return (
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
        <div className="p-12 text-center">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-blue-100 rounded-full mb-4">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
          </div>
          <p className="text-lg font-medium text-gray-900 mb-2">Loading data...</p>
          <p className="text-gray-500">Please wait while we fetch your information</p>
        </div>
      </div>
    );
  }

  if (data.length === 0) {
    return (
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
        <div className="p-12 text-center">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-gray-100 rounded-full mb-4">
            <svg className="w-8 h-8 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2M4 13h2m-4 0l2 2m0 0l2-2m-2 2V9m16 4l-2 2m0 0l-2-2m2 2V9" />
            </svg>
          </div>
          <p className="text-lg font-medium text-gray-900 mb-2">No data found</p>
          <p className="text-gray-500">{emptyMessage}</p>
        </div>
      </div>
    );
  }

  return (
    <div className={cn("bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden", className)}>
      {/* Table Header with Download Button */}
      {showDownload && (
        <div className="px-6 py-4 border-b border-gray-200 bg-gray-50">
          <div className="flex justify-between items-center">
            <div className="text-sm text-gray-600">
              <span className="font-medium">{data.length}</span> total records
            </div>
            <DownloadButton 
              data={data} 
              filename={downloadFilename}
              headers={columns.filter(col => col.key !== 'actions').map(col => col.key as string)}
            />
          </div>
        </div>
      )}

      <div className="bg-white shadow-sm">
        <div className={`${maxHeight} overflow-y-auto`}>
        {/* <div className=" h-full"> */}
          <Table>
            <TableHeader className="bg-gradient-to-r from-gray-50 to-gray-100 sticky top-0 z-10">
              <TableRow className="border-b border-gray-200">
                {columns.map((column, index) => (
                  <TableHead
                    key={index}
                    className={cn(
                      "px-6 py-4 text-left text-sm font-semibold text-gray-900 border-r border-gray-200 last:border-r-0",
                      column.sortable && "cursor-pointer hover:bg-gray-100 select-none transition-colors",
                      column.className
                    )}
                    onClick={() => column.sortable && handleSort(column.key as string)}
                  >
                    <div className="flex items-center justify-between">
                      <span>{column.header}</span>
                      {column.sortable && (
                        <div className="ml-2">
                          {getSortIcon(column.key as string)}
                        </div>
                      )}
                    </div>
                  </TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {paginatedData.map((row, rowIndex) => (
                 <TableRow
                key={startIndex + rowIndex}
                className={cn(
                  "border-b border-gray-100 hover:bg-gradient-to-r hover:from-blue-25 hover:to-purple-25 transition-all duration-200",
                  onRowClick && "cursor-pointer",
                  rowIndex % 2 === 0 ? "bg-white" : "bg-gray-25"
                )}
                onClick={() => onRowClick?.(row, startIndex + rowIndex)}
              >
                  {columns.map((column, colIndex) => {
                    const value = typeof column.key === 'string' && column.key.includes('.')
                      ? column.key.split('.').reduce((obj, key) => obj?.[key], row)
                      : row[column.key as keyof T];

                    return (
                      <TableCell
                        key={colIndex}
                        className={cn(
                          "px-6 py-4 text-sm border-r border-gray-100 last:border-r-0",
                          column.className
                        )}
                      >
                        {column.render ? column.render(value, row, startIndex + rowIndex) : (
                          <span className="text-gray-700">{value}</span>
                        )}
                      </TableCell>
                    );
                  })}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </div>
      {/* </div> */}

      {showPagination && totalPages > 1 && (
        <div className="border-t border-gray-200 bg-gray-50 px-3 py-4">
          <div className="flex items-center justify-between">
            <div className="text-sm whitespace-nowrap text-gray-600">
              <span className="font-medium">
                Showing {startIndex + 1} to {Math.min(startIndex + pageSize, data.length)} of {data.length} results
              </span>
            </div>
            <Pagination>
              <PaginationContent>
                <PaginationItem>
                  <PaginationPrevious 
                    onClick={() => handlePageChange(Math.max(1, currentPage - 1))}
                    className={cn(
                      "transition-all duration-200",
                      currentPage === 1 
                        ? "pointer-events-none opacity-50" 
                        : "cursor-pointer hover:bg-blue-50 hover:text-blue-600 hover:border-blue-300"
                    )}
                  />
                </PaginationItem>
                
                {generatePageNumbers().map((page) => (
                  <PaginationItem key={page}>
                    <PaginationLink
                      onClick={() => handlePageChange(page)}
                      isActive={currentPage === page}
                      className={cn(
                        "cursor-pointer transition-all duration-200",
                        currentPage === page 
                          ? "bg-blue-600 text-white border-blue-600 hover:bg-blue-700" 
                          : "hover:bg-blue-50 hover:text-blue-600 hover:border-blue-300"
                      )}
                    >
                      {page}
                    </PaginationLink>
                  </PaginationItem>
                ))}
                
                {totalPages > 5 && currentPage < totalPages - 2 && (
                  <PaginationItem>
                    <PaginationEllipsis />
                  </PaginationItem>
                )}
                
                <PaginationItem>
                  <PaginationNext 
                    onClick={() => handlePageChange(Math.min(totalPages, currentPage + 1))}
                    className={cn(
                      "transition-all duration-200",
                      currentPage === totalPages 
                        ? "pointer-events-none opacity-50" 
                        : "cursor-pointer hover:bg-blue-50 hover:text-blue-600 hover:border-blue-300"
                    )}
                  />
                </PaginationItem>
              </PaginationContent>
            </Pagination>
          </div>
        </div>
      )}
    </div>
  );
}

export default DataTable;
