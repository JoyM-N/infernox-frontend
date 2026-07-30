"use client";

type PaginationBarProps = {
  page: number;
  totalPages: number;
  totalItems: number;
  from: number;
  to: number;
  onPageChange: (page: number) => void;
  label?: string;
};

export function PaginationBar({
  page,
  totalPages,
  totalItems,
  from,
  to,
  onPageChange,
  label = "results",
}: PaginationBarProps) {
  if (totalItems === 0) return null;

  return (
    <div className="flex flex-col gap-3 border-t border-void-800 px-5 py-3 sm:flex-row sm:items-center sm:justify-between">
      <p className="text-xs text-void-500">
        Showing {from}–{to} of {totalItems} {label}
      </p>
      <div className="flex items-center gap-2">
        <button
          type="button"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
          className="btn-ghost disabled:cursor-not-allowed disabled:opacity-40"
        >
          Previous
        </button>
        <span className="min-w-[5.5rem] text-center text-xs text-void-400">
          Page {page} / {totalPages}
        </span>
        <button
          type="button"
          disabled={page >= totalPages}
          onClick={() => onPageChange(page + 1)}
          className="btn-ghost disabled:cursor-not-allowed disabled:opacity-40"
        >
          Next
        </button>
      </div>
    </div>
  );
}
