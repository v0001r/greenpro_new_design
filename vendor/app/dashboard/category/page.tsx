'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { Home, Download, Plus, SlidersHorizontal, Search } from 'lucide-react';
import toast from 'react-hot-toast';
import MainLayout from '@/components/layout/MainLayout';
import { productService, type Category } from '@/services/product.service';
import { DataTable, type DataTableColumn } from '@/components/ui/DataTable';
import RightDrawer from '@/components/ui/RightDrawer';

type PageState = 'loading' | 'error' | 'ready';

export default function AdminCategoryPage() {
  const [state, setState] = useState<PageState>('loading');
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [categories, setCategories] = useState<Category[]>([]);

  const [search, setSearch] = useState('');
  const [filtersOpen, setFiltersOpen] = useState(false);

  const [page, setPage] = useState(1);
  const [pageSize] = useState(10);
  const [selectedCategory, setSelectedCategory] = useState<Category | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);

  const fetchCategories = async () => {
    try {
      setState('loading');
      setErrorMsg('');
      const data = await productService.getCategories();
      setCategories(data || []);
      setState('ready');
    } catch (e: any) {
      setState('error');
      setErrorMsg(e?.response?.data?.message || e?.message || 'Failed to load categories');
    }
  };

  useEffect(() => {
    void fetchCategories();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return categories;
    return categories.filter((c) => {
      const name = String(c.name || c.categoryName || '').toLowerCase();
      const desc = String((c as any).description || '').toLowerCase();
      return name.includes(q) || desc.includes(q);
    });
  }, [categories, search]);

  const total = filtered.length;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const safePage = Math.min(Math.max(1, page), totalPages);

  useEffect(() => {
    if (page !== safePage) setPage(safePage);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [safePage]);

  const pageRows = useMemo(() => {
    const start = (safePage - 1) * pageSize;
    return filtered.slice(start, start + pageSize);
  }, [filtered, safePage, pageSize]);

  const columns: DataTableColumn<Category & { __idx: number }>[] = [
    { header: '#', accessor: '__idx', widthClassName: 'w-12', cellClassName: 'text-gray-500' },
    {
      header: 'Category name',
      accessor: 'name',
      widthClassName: 'w-[360px]',
      sortable: true,
      render: (value, row) => (
        <span className="block truncate font-semibold text-gray-800">
          {String(value || row.categoryName || '')}
        </span>
      ),
    },
    {
      header: 'Description',
      accessor: 'description',
      render: (value) => <span className="block truncate">{String(value ?? '—')}</span>,
    },
  ];

  const tableData = pageRows.map((c, i) => ({
    ...c,
    __idx: (safePage - 1) * pageSize + i + 1,
  }));

  const showingFrom = total === 0 ? 0 : (safePage - 1) * pageSize + 1;
  const showingTo = Math.min(safePage * pageSize, total);

  const pageButtons = useMemo(() => {
    const pages = Array.from({ length: totalPages }, (_, i) => i + 1);
    // show first, last, current +/- 1
    return pages.filter((p) => p === 1 || p === totalPages || (p >= safePage - 1 && p <= safePage + 1));
  }, [safePage, totalPages]);

  return (
    <MainLayout>
      <div className="min-w-0 space-y-6 [font-family:Arial,Helvetica,sans-serif]">
        {/* Top bar */}
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="min-w-0">
            <h1 className="text-2xl font-semibold text-[#15803D]">Category</h1>
            <div className="mt-2 flex items-center gap-2 text-sm text-gray-500">
              <Link href="/dashboard" className="inline-flex items-center gap-1.5 hover:text-gray-700">
                <Home size={16} className="text-gray-400" />
                Dashboard
              </Link>
              <span className="text-gray-300">/</span>
              <span className="text-gray-700">Category</span>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 w-full lg:w-auto">
            {/* Search */}
            <div className="relative w-full max-w-md">
              <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Search categories"
                className="w-full h-10 pl-10 pr-4 text-sm rounded-xl border border-gray-300 bg-white text-gray-700 focus:outline-none focus:ring-2 focus:ring-[#15803D]/20 focus:border-[#15803D] transition"
              />
            </div>

            {/* More Filters */}
            <button
              type="button"
              onClick={() => setFiltersOpen((v) => !v)}
              className={`h-10 inline-flex items-center justify-center gap-2 px-4 rounded-xl border text-sm font-medium transition ${
                filtersOpen
                  ? 'border-[#15803D]/40 text-[#15803D] bg-[#15803D]/10'
                  : 'border-gray-300 text-gray-700 bg-white hover:bg-gray-50'
              }`}
            >
              <SlidersHorizontal size={16} />
              More Filters
            </button>

            {/* Export */}
            <button
              type="button"
              onClick={() => toast('Export coming soon')}
              className="h-10 inline-flex items-center justify-center gap-2 px-4 rounded-xl border border-gray-300 bg-white text-gray-700 hover:bg-gray-50 text-sm font-medium transition"
            >
              <Download size={16} />
              Export
            </button>

            {/* Add Category */}
            <button
              type="button"
              onClick={() => toast('Add Category coming soon')}
              className="h-10 inline-flex items-center justify-center gap-2 px-4 rounded-xl bg-[#15803D] hover:bg-[#166534] text-white text-sm font-semibold transition"
            >
              <Plus size={16} />
              Add Category
            </button>
          </div>
        </div>

        {/* Filters panel */}
        {filtersOpen && (
          <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <div>
                <label className="text-xs font-semibold text-gray-700 uppercase tracking-wide">Status</label>
                <select className="mt-2 w-full h-10 px-4 text-sm border border-gray-300 rounded-xl bg-white text-gray-700 focus:outline-none focus:ring-2 focus:ring-[#15803D]/20 focus:border-[#15803D] transition">
                  <option value="">All</option>
                  <option value="active">Active</option>
                  <option value="inactive">Inactive</option>
                </select>
              </div>
              <div>
                <label className="text-xs font-semibold text-gray-700 uppercase tracking-wide">Sector</label>
                <select className="mt-2 w-full h-10 px-4 text-sm border border-gray-300 rounded-xl bg-white text-gray-700 focus:outline-none focus:ring-2 focus:ring-[#15803D]/20 focus:border-[#15803D] transition">
                  <option value="">All</option>
                </select>
              </div>
            </div>
          </div>
        )}

        {/* Content area */}
        {state === 'loading' ? (
          <div className="flex items-center justify-center min-h-[240px]">
            <p className="text-gray-600">Loading...</p>
          </div>
        ) : state === 'error' ? (
          <div className="rounded-xl border border-red-200 bg-red-50 p-4">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div className="text-sm text-red-800">
                <div className="font-semibold">Something went wrong</div>
                <div className="mt-1">{errorMsg}</div>
              </div>
              <button
                type="button"
                onClick={() => void fetchCategories()}
                className="h-10 inline-flex items-center justify-center px-4 rounded-xl bg-red-600 hover:bg-red-700 text-white text-sm font-semibold transition"
              >
                Retry
              </button>
            </div>
          </div>
        ) : (
          <div className="text-[14px] [&_*]:!text-[14px]">
            <DataTable
              columns={columns as any}
              data={tableData as any}
              getRowKey={(r) => (r as any)._id || (r as any).categoryId || (r as any).name}
              emptyLabel="No categories found matching your search."
              tableClassName="min-w-[980px]"
              actions={[
                {
                  label: 'View',
                  onClick: (row: any) => {
                    setSelectedCategory(row as Category);
                    setDrawerOpen(true);
                  },
                  icon: <span className="text-gray-600">View</span>,
                },
              ]}
            />

            {/* Bottom pagination row */}
            <div className="mt-3 flex flex-col md:flex-row md:items-center md:justify-between gap-3">
              <div className="text-sm text-gray-600">
                Showing {showingFrom} to {showingTo} of {total} entries
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setPage(1)}
                  disabled={safePage === 1}
                  className="h-9 w-9 rounded-lg bg-gray-100 text-gray-700 hover:bg-gray-200 disabled:opacity-50 disabled:cursor-not-allowed transition"
                  aria-label="First page"
                >
                  «
                </button>
                <button
                  type="button"
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={safePage === 1}
                  className="h-9 w-9 rounded-lg bg-gray-100 text-gray-700 hover:bg-gray-200 disabled:opacity-50 disabled:cursor-not-allowed transition"
                  aria-label="Previous page"
                >
                  ‹
                </button>

                <div className="flex items-center gap-1">
                  {pageButtons.map((p, idx, arr) => {
                    const prev = arr[idx - 1];
                    const showDots = idx > 0 && prev !== undefined && p !== prev + 1;
                    return (
                      <div key={p} className="flex items-center gap-1">
                        {showDots && <span className="px-1 text-gray-400">…</span>}
                        <button
                          type="button"
                          onClick={() => setPage(p)}
                          className={`h-9 w-9 rounded-lg transition ${
                            p === safePage
                              ? 'bg-[#15803D] text-white'
                              : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                          }`}
                        >
                          {p}
                        </button>
                      </div>
                    );
                  })}
                </div>

                <button
                  type="button"
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  disabled={safePage === totalPages}
                  className="h-9 w-9 rounded-lg bg-gray-100 text-gray-700 hover:bg-gray-200 disabled:opacity-50 disabled:cursor-not-allowed transition"
                  aria-label="Next page"
                >
                  ›
                </button>
                <button
                  type="button"
                  onClick={() => setPage(totalPages)}
                  disabled={safePage === totalPages}
                  className="h-9 w-9 rounded-lg bg-gray-100 text-gray-700 hover:bg-gray-200 disabled:opacity-50 disabled:cursor-not-allowed transition"
                  aria-label="Last page"
                >
                  »
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      <RightDrawer
        open={drawerOpen}
        title="View Category"
        onClose={() => {
          setDrawerOpen(false);
          setSelectedCategory(null);
        }}
      >
        {selectedCategory ? (
          <>
            <div className="mx-auto h-[220px] w-[220px] overflow-hidden rounded-xl border border-gray-200 bg-gray-100" />

            <div className="text-[13px] font-semibold text-gray-900">
              {String((selectedCategory as any).name || (selectedCategory as any).categoryName || '')}
            </div>

            <div className="flex flex-wrap gap-3">
              <div className="min-w-[125px] text-sm text-gray-600">
                <span className="font-semibold">Category Id:</span>{' '}
                {String((selectedCategory as any)._id || (selectedCategory as any).categoryId || '—')}
              </div>
              <div className="min-w-[125px] text-sm text-gray-600">
                <span className="font-semibold">Status:</span>{' '}
                {(selectedCategory as any).status ? 'Active' : 'Inactive'}
              </div>
            </div>

            <div className="text-[13px] font-semibold text-gray-900">Raw Materials</div>
            <ul className="list-disc pl-5 space-y-1 text-sm text-gray-600">
              {Array.isArray((selectedCategory as any).rawMaterials) && (selectedCategory as any).rawMaterials.length > 0 ? (
                (selectedCategory as any).rawMaterials.map((rm: any, i: number) => (
                  <li key={String(rm?._id || rm?.id || rm?.name || i)}>{String(rm?.name ?? rm)}</li>
                ))
              ) : (
                <li>—</li>
              )}
            </ul>
          </>
        ) : null}
      </RightDrawer>
    </MainLayout>
  );
}

