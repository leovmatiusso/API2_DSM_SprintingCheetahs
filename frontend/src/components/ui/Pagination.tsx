type PaginationProps = {
  page: number;
  pageSize: number;
  totalItems: number;
  onPageChange: (page: number) => void;
  itemLabel: string;
};

export default function Pagination({
  page,
  pageSize,
  totalItems,
  onPageChange,
  itemLabel,
}: PaginationProps) {
  const totalPages = Math.ceil(totalItems / pageSize);
  if (totalItems === 0) return null;

  const firstItem = page * pageSize + 1;
  const lastItem = Math.min((page + 1) * pageSize, totalItems);

  return (
    <div className="mt-4 flex flex-col items-center gap-1">
      <p className="text-text-muted m-0 text-xs" aria-live="polite">
        Exibindo {firstItem}–{lastItem} de {totalItems} {itemLabel}
      </p>
      {totalPages > 1 && (
        <nav
          aria-label={`Paginação de ${itemLabel}`}
          className="text-text-muted flex items-center justify-center gap-4 text-sm"
        >
          <button
            type="button"
            onClick={() => onPageChange(page - 1)}
            disabled={page === 0}
            aria-label="Página anterior"
            className="text-primary rounded bg-transparent px-2 py-1 text-base font-semibold disabled:cursor-not-allowed disabled:opacity-40"
          >
            &lt;
          </button>
          <span aria-live="polite">
            Página {page + 1} de {totalPages}
          </span>
          <button
            type="button"
            onClick={() => onPageChange(page + 1)}
            disabled={page >= totalPages - 1}
            aria-label="Próxima página"
            className="text-primary rounded bg-transparent px-2 py-1 text-base font-semibold disabled:cursor-not-allowed disabled:opacity-40"
          >
            &gt;
          </button>
        </nav>
      )}
    </div>
  );
}
