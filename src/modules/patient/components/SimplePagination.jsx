import React, { useMemo } from 'react';

export default function SimplePagination({
  currentPage,
  totalItems,
  pageSize = 5,
  onPageChange,
}) {
  const totalPages = useMemo(() => {
    const safeTotal = Math.max(0, Number(totalItems) || 0);
    const safeSize = Math.max(1, Number(pageSize) || 1);
    return Math.max(1, Math.ceil(safeTotal / safeSize));
  }, [pageSize, totalItems]);

  const pageNumbers = useMemo(
    () => Array.from({ length: totalPages }, (_, index) => index + 1),
    [totalPages]
  );

  const startItem = totalItems === 0 ? 0 : ((currentPage - 1) * pageSize) + 1;
  const endItem = Math.min(currentPage * pageSize, totalItems);

  return (
    <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
      <p className="text-xs font-medium text-slate-500">
        Showing {startItem}-{endItem} of {totalItems}
      </p>
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          disabled={currentPage <= 1}
          onClick={() => onPageChange(currentPage - 1)}
          className="rounded-md border border-slate-300 px-3 py-1 text-xs font-medium text-slate-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          Prev
        </button>

        {pageNumbers.map((page) => (
          <button
            key={page}
            type="button"
            onClick={() => onPageChange(page)}
            className={`rounded-md border px-3 py-1 text-xs font-medium ${
              currentPage === page
                ? 'border-teal-600 bg-teal-50 text-teal-700'
                : 'border-slate-300 text-slate-700'
            }`}
          >
            {page}
          </button>
        ))}

        <button
          type="button"
          disabled={currentPage >= totalPages}
          onClick={() => onPageChange(currentPage + 1)}
          className="rounded-md border border-slate-300 px-3 py-1 text-xs font-medium text-slate-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          Next
        </button>
      </div>
    </div>
  );
}
