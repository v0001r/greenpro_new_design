import { useState, useRef, useMemo } from "react";
import {
  Plus,
  Pencil,
  Trash2,
  X,
  Image as ImageIcon,
  Eye,
  FolderTree,
  CheckCircle2,
  XCircle,
  Layers,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { ConfirmDeleteDialog } from "@/components/admin/confirm-delete-dialog";
import { useConfirmDelete } from "@/hooks/use-confirm-delete";
import { useToast } from "@/hooks/use-toast";
import { CategoryStatCard } from "@/components/admin/category-stat-card";
import { CategoryImageCell } from "@/components/admin/category-image-cell";
import { CategoryStatusSwitch } from "@/components/admin/category-status-switch";
import { TableIconButton } from "@/components/admin/table-icon-button";
import {
  PortalPage,
  PortalStatsGrid,
  PortalDataCard,
  PortalToolbar,
  ACTIVE_STATUS_SEGMENTED,
  HAS_IMAGE_OPTIONS,
  HAS_MATERIALS_OPTIONS,
  buildRawMaterialOptions,
  PortalTableWrap,
  PortalTableHead,
  PortalTableTh,
  PortalTableFooter,
} from "@/components/portal";
import { portalIos } from "@/lib/portal-ui-classes";
import { cn } from "@/lib/utils";
import { useListFilters, matchesActiveFilter } from "@/hooks/use-list-filters";

const allRawMaterials = [
  "Elimination of Hazardous Substances",
  "Recycled Content",
  "Regional Materials",
  "Rapidly Renewable Materials",
  "Green Supply Chain Management",
  "Elimination of Formaldehyde",
  "Recovery of Broken Solar Cells / Modules",
  "Elimination of Ozone Depleting and Global Warming Substances",
  "Elimination of Prohibited Flame Retardants",
  "Elimination of Prohibited Solvents",
  "Reduce Environmental Impact due to Quarrying",
  "Utilization of Alternative Raw Materials",
  "Optimization of Raw Mix",
  "Additives",
  "Utilization of Alternative Raw Materials (RMC)",
];

import { SEED_CATEGORIES, type Category } from "@/lib/domain-data";

const initialCategories: Category[] = [...SEED_CATEGORIES];

type SortDir = "asc" | "desc" | null;

const CATEGORY_FILTER_DEFAULTS = {
  status: "all",
  rawMaterial: "all",
  hasImage: "all",
  hasMaterials: "all",
} as const;

export const AdminCategories = () => {
  const { toast } = useToast();
  const deleteConfirm = useConfirmDelete<Category>();
  const [categories, setCategories] = useState(initialCategories);
  const [search, setSearch] = useState("");
  const [showAdd, setShowAdd] = useState(false);
  const [newName, setNewName] = useState("");
  const [selectedMaterials, setSelectedMaterials] = useState<string[]>([]);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [sortDir, setSortDir] = useState<SortDir>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const {
    filters,
    setFilter,
    clearFilters,
    activeFilterCount,
  } = useListFilters(CATEGORY_FILTER_DEFAULTS);

  const activeCount = categories.filter((c) => c.active).length;
  const inactiveCount = categories.length - activeCount;

  const filtered = useMemo(() => {
    let list = categories.filter((c) => {
      if (!c.name.toLowerCase().includes(search.toLowerCase())) return false;
      if (!matchesActiveFilter(c.active, filters.status)) return false;
      if (filters.rawMaterial !== "all" && !c.rawMaterials.includes(filters.rawMaterial)) {
        return false;
      }
      if (filters.hasImage === "yes" && !c.image) return false;
      if (filters.hasImage === "no" && c.image) return false;
      if (filters.hasMaterials === "yes" && c.rawMaterials.length === 0) return false;
      if (filters.hasMaterials === "no" && c.rawMaterials.length > 0) return false;
      return true;
    });
    if (sortDir) {
      list = [...list].sort((a, b) => {
        const cmp = a.name.localeCompare(b.name);
        return sortDir === "asc" ? cmp : -cmp;
      });
    }
    return list;
  }, [categories, search, sortDir, filters.status, filters.rawMaterial, filters.hasImage, filters.hasMaterials]);

  const toggleSort = () => {
    setSortDir((d) => (d === null ? "asc" : d === "asc" ? "desc" : null));
  };

  const toggleStatus = (id: number) => {
    setCategories((prev) => prev.map((c) => (c.id === id ? { ...c, active: !c.active } : c)));
    toast({ title: "Status updated" });
  };

  const toggleMaterial = (mat: string) => {
    setSelectedMaterials((prev) =>
      prev.includes(mat) ? prev.filter((m) => m !== mat) : [...prev, mat]
    );
  };

  const handleAdd = () => {
    if (!newName.trim()) {
      toast({ title: "Please enter a category name", variant: "destructive" });
      return;
    }
    const newCat: Category = {
      id: categories.length + 1,
      categoryId: Math.max(...categories.map((c) => c.categoryId)) + 1,
      name: newName,
      image: selectedFile ? URL.createObjectURL(selectedFile) : null,
      rawMaterials: selectedMaterials,
      active: true,
    };
    setCategories((prev) => [...prev, newCat]);
    handleReset();
    setShowAdd(false);
    toast({ title: "Category added successfully" });
  };

  const handleReset = () => {
    setNewName("");
    setSelectedMaterials([]);
    setSelectedFile(null);
  };

  const stats = [
    {
      label: "Total Categories",
      value: categories.length,
      change: "+4",
      icon: FolderTree,
      iconWrapperClassName: "bg-[#DCFCE7]",
      iconClassName: "text-[#15803D]",
    },
    {
      label: "Active",
      value: activeCount,
      change: `${Math.round((activeCount / categories.length) * 100) || 0}%`,
      icon: CheckCircle2,
      iconWrapperClassName: "bg-blue-50",
      iconClassName: "text-blue-600",
    },
    {
      label: "Inactive",
      value: inactiveCount,
      change: inactiveCount > 0 ? `-${inactiveCount}` : "0",
      changePositive: false,
      icon: XCircle,
      iconWrapperClassName: "bg-red-50",
      iconClassName: "text-red-500",
    },
    {
      label: "Raw Material Forms",
      value: allRawMaterials.length,
      change: "Types",
      icon: Layers,
      iconWrapperClassName: "bg-amber-50",
      iconClassName: "text-amber-600",
    },
  ];

  return (
    <PortalPage>
      <PortalStatsGrid>
        {stats.map((stat) => (
          <CategoryStatCard key={stat.label} {...stat} />
        ))}
      </PortalStatsGrid>

      <PortalDataCard>
        <PortalToolbar
          title="Categories"
          subtitle="Manage product categories"
          searchValue={search}
          onSearchChange={setSearch}
          searchPlaceholder="Search categories..."
          activeFilterCount={activeFilterCount}
          onClearFilters={clearFilters}
          filtersTitle="Filter categories"
          filterFields={[
                {
                  id: "status",
                  label: "Status",
                  section: "General",
                  type: "segmented",
                  value: filters.status,
                  onChange: (v) => setFilter("status", v),
                  options: ACTIVE_STATUS_SEGMENTED,
                },
                {
                  id: "rawMaterial",
                  label: "Raw material form",
                  section: "Materials",
                  value: filters.rawMaterial,
                  onChange: (v) => setFilter("rawMaterial", v),
                  options: buildRawMaterialOptions(allRawMaterials),
                  className: "sm:col-span-2",
                },
                {
                  id: "hasMaterials",
                  label: "Linked materials",
                  value: filters.hasMaterials,
                  onChange: (v) => setFilter("hasMaterials", v),
                  options: HAS_MATERIALS_OPTIONS,
                },
                {
                  id: "hasImage",
                  label: "Category image",
                  section: "Media",
                  value: filters.hasImage,
                  onChange: (v) => setFilter("hasImage", v),
                  options: HAS_IMAGE_OPTIONS,
                },
              ]}
          addLabel="Add New"
          onAdd={() => setShowAdd(true)}
        />

        <PortalTableWrap minWidth="800px">
          <PortalTableHead>
            <PortalTableTh className="w-14">#</PortalTableTh>
            <PortalTableTh className="w-20">Image</PortalTableTh>
            <PortalTableTh>
              <button
                type="button"
                onClick={toggleSort}
                className="inline-flex items-center gap-1 text-[13px] font-semibold text-[#1C1C1E] transition-colors hover:text-[#15803D]"
              >
                Category name
                {sortDir === null && <ArrowUpDown className="h-3.5 w-3.5" />}
                {sortDir === "asc" && <ArrowUp className="h-3.5 w-3.5 text-[#15803D]" />}
                {sortDir === "desc" && <ArrowDown className="h-3.5 w-3.5 text-[#15803D]" />}
              </button>
            </PortalTableTh>
            <PortalTableTh>Raw material forms</PortalTableTh>
            <PortalTableTh align="center">Status</PortalTableTh>
            <PortalTableTh align="center">Actions</PortalTableTh>
          </PortalTableHead>
            <tbody>
                {filtered.map((cat, i) => (
                  <tr
                    key={cat.id}
                    className="category-table-row group isolate border-b border-black/[0.04] last:border-0"
                  >
                    <td className="text-[13px] font-semibold tabular-nums text-[#1C1C1E]">
                      {String(i + 1).padStart(2, "0")}
                    </td>
                    <td>
                      <CategoryImageCell
                        name={cat.name}
                        imageUrl={cat.image}
                        toneIndex={i}
                      />
                    </td>
                    <td className="font-medium text-[#1C1C1E]">{cat.name}</td>
                    <td className={cn("max-w-md text-[#8E8E93] line-clamp-2")}>
                      {cat.rawMaterials.join(", ")}
                    </td>
                    <td className="text-center">
                      <CategoryStatusSwitch
                        checked={cat.active}
                        onCheckedChange={() => toggleStatus(cat.id)}
                      />
                    </td>
                    <td>
                      <div className="flex items-center justify-center gap-1">
                        <TableIconButton
                          icon={Eye}
                          label="View category"
                          className="bg-[#E5E5EA]/80 text-[#007AFF] hover:bg-[#D1D1D6]"
                          onClick={() => toast({ title: `Viewing ${cat.name}` })}
                        />
                        <TableIconButton
                          icon={Pencil}
                          label="Edit category"
                          className="bg-[#E8F5E9] text-[#15803D] hover:bg-[#DCFCE7]"
                          onClick={() => toast({ title: `Edit ${cat.name}` })}
                        />
                        <TableIconButton
                          icon={Trash2}
                          label="Delete category"
                          className="bg-[#FFEBEE] text-[#FF3B30] hover:bg-[#FFCDD2]"
                          onClick={() => deleteConfirm.requestDelete(cat)}
                        />
                      </div>
                    </td>
                  </tr>
                ))}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={6} className={cn("py-14 text-center", portalIos.footnote)}>
                    No categories found matching your search.
                  </td>
                </tr>
              )}
            </tbody>
        </PortalTableWrap>

        <PortalTableFooter
          summary={`Showing ${filtered.length} of ${categories.length} categories`}
        />
      </PortalDataCard>

      {/* Add Category Modal */}
      <Dialog open={showAdd} onOpenChange={setShowAdd}>
        <DialogContent className="sm:max-w-2xl max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-xl font-heading text-foreground">Add Category Form</DialogTitle>
          </DialogHeader>

          <div className="space-y-6 py-2">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Name:</Label>
                <Input
                  placeholder="Category Name"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  className="border-black/[0.08] focus:border-[#15803D]"
                />
              </div>
              <div className="space-y-2">
                <Label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Image:</Label>
                <div className="flex items-center gap-2">
                  <div
                    className="flex-1 flex items-center gap-2 h-10 px-3 rounded-md border border-black/[0.08] bg-white text-sm text-muted-foreground cursor-pointer hover:border-[#15803D]/40 transition-colors"
                    onClick={() => fileRef.current?.click()}
                  >
                    <ImageIcon className="h-4 w-4 shrink-0" />
                    <span className="truncate">{selectedFile ? selectedFile.name : "Choose File"}</span>
                    {selectedFile && (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedFile(null);
                        }}
                        className="ml-auto"
                      >
                        <X className="h-3.5 w-3.5 text-muted-foreground hover:text-destructive" />
                      </button>
                    )}
                  </div>
                  <Button variant="outline" size="sm" className="shrink-0 font-semibold rounded-full" onClick={() => fileRef.current?.click()}>
                    Browse
                  </Button>
                  <input
                    ref={fileRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
                  />
                </div>
              </div>
            </div>

            <div className="space-y-3">
              <Label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Raw Materials:</Label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-3">
                {allRawMaterials.map((mat) => (
                  <label
                    key={mat}
                    className="flex items-center gap-3 cursor-pointer group/item py-1"
                    onClick={() => toggleMaterial(mat)}
                  >
                    <div
                      className={cn(
                        "w-5 h-5 rounded flex items-center justify-center shrink-0 transition-all duration-200",
                        selectedMaterials.includes(mat)
                          ? "bg-[#15803D] shadow-sm scale-105"
                          : "bg-[#DCFCE7] group-hover/item:bg-[#BBF7D0]"
                      )}
                    >
                      {selectedMaterials.includes(mat) && (
                        <svg className="w-3 h-3 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                          <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                        </svg>
                      )}
                    </div>
                    <span
                      className={cn(
                        "text-sm transition-colors",
                        selectedMaterials.includes(mat) ? "text-foreground font-medium" : "text-muted-foreground"
                      )}
                    >
                      {mat}
                    </span>
                  </label>
                ))}
              </div>
            </div>
          </div>

          <div className="flex items-center justify-center gap-4 pt-4 border-t">
            <Button className="px-8 rounded-full" onClick={handleAdd}>
              Add Category
            </Button>
            <Button variant="link" className="text-destructive hover:text-destructive/80 font-semibold" onClick={handleReset}>
              Reset
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <ConfirmDeleteDialog
        open={deleteConfirm.isOpen}
        onOpenChange={deleteConfirm.setOpen}
        title={
          deleteConfirm.target
            ? `Delete category "${deleteConfirm.target.name}"?`
            : "Delete category?"
        }
        description="This will permanently remove the category and its linked raw materials from the platform. Products using this category may be affected. This action cannot be undone."
        loading={deleteConfirm.loading}
        error={deleteConfirm.error}
        onConfirm={() =>
          deleteConfirm.executeDelete(() => {
            const cat = deleteConfirm.target!;
            setCategories((prev) => {
              if (cat.image?.startsWith("blob:")) {
                URL.revokeObjectURL(cat.image);
              }
              return prev.filter((c) => c.id !== cat.id);
            });
          }, "Category deleted")
        }
      />
    </PortalPage>
  );
};
