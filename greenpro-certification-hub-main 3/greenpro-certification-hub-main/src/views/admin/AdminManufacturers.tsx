import { useMemo, useState, useRef } from "react";
import { Image as ImageIcon, X, BadgeCheck, Factory } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { ConfirmDeleteDialog } from "@/components/admin/confirm-delete-dialog";
import { useConfirmDelete } from "@/hooks/use-confirm-delete";
import { useToast } from "@/hooks/use-toast";
import { useListFilters, matchesActiveFilter } from "@/hooks/use-list-filters";
import { CategoryStatusSwitch } from "@/components/admin/category-status-switch";
import {
  PortalPage,
  PortalDataCard,
  PortalToolbar,
  ACTIVE_STATUS_SEGMENTED,
  GPSC_OPTIONS,
  PortalTableWrap,
  PortalTableHead,
  PortalTableTh,
  PortalTableRow,
  PortalTableIndexCell,
  PortalTableFooter,
  PortalRowActions,
  PortalActionCell,
  PortalStatusCell,
  PortalPillTabsList,
  PortalPillTabsTrigger,
} from "@/components/portal";

import { SEED_MANUFACTURERS, type Manufacturer } from "@/lib/domain-data";

const manufacturers: Manufacturer[] = [...SEED_MANUFACTURERS];

export const AdminManufacturers = () => {
  const { toast } = useToast();
  const deleteConfirm = useConfirmDelete<Manufacturer>();
  const [data, setData] = useState(manufacturers);
  const [tab, setTab] = useState("verified");
  const [search, setSearch] = useState("");
  const [showAdd, setShowAdd] = useState(false);
  const [newName, setNewName] = useState("");
  const [newInternalId, setNewInternalId] = useState("");
  const [newInitial, setNewInitial] = useState("");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const { filters, setFilter, clearFilters, activeFilterCount } = useListFilters({
    status: "all",
    gpsc: "all",
  });

  const filtered = useMemo(
    () =>
      data
        .filter((m) => (tab === "verified" ? m.verified : !m.verified))
        .filter((m) => {
          if (!m.name.toLowerCase().includes(search.toLowerCase())) return false;
          if (!matchesActiveFilter(m.active, filters.status)) return false;
          if (filters.gpsc === "assigned" && !m.gpsc) return false;
          if (filters.gpsc === "missing" && m.gpsc) return false;
          return true;
        }),
    [data, tab, search, filters.status, filters.gpsc]
  );

  const verifiedCount = data.filter(m => m.verified).length;
  const unverifiedCount = data.filter(m => !m.verified).length;

  const handleAdd = () => {
    if (!newName.trim()) {
      toast({ title: "Please enter manufacturer name", variant: "destructive" });
      return;
    }
    const newM = {
      id: data.length + 1,
      gpsc: `GPSC-${String(Math.floor(Math.random() * 999)).padStart(3, '0')}`,
      name: newName,
      initial: newInitial || newName.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 3),
      active: false,
      verified: false,
    };
    setData(prev => [...prev, newM]);
    handleReset();
    setShowAdd(false);
    toast({ title: "Manufacturer added successfully" });
  };

  const handleReset = () => {
    setNewName("");
    setNewInternalId("");
    setNewInitial("");
    setSelectedFile(null);
  };

  const toggleStatus = (id: number) => {
    setData(prev => prev.map(m => m.id === id ? { ...m, active: !m.active } : m));
    toast({ title: "Status updated" });
  };

  return (
    <PortalPage>
      <Tabs value={tab} onValueChange={setTab}>
        <PortalPillTabsList>
          <PortalPillTabsTrigger value="verified" className="group">
            <BadgeCheck className="h-4 w-4 shrink-0" />
            Verified Manufacturers
            <span className="ml-0.5 text-[12px] font-semibold tabular-nums text-[#8E8E93] group-data-[state=active]:text-white/90">
              ({verifiedCount})
            </span>
          </PortalPillTabsTrigger>
          <PortalPillTabsTrigger value="unverified" className="group">
            <Factory className="h-4 w-4 shrink-0" />
            Unverified Manufacturers
            <span className="ml-0.5 text-[12px] font-semibold tabular-nums text-[#8E8E93] group-data-[state=active]:text-white/90">
              ({unverifiedCount})
            </span>
          </PortalPillTabsTrigger>
        </PortalPillTabsList>
      </Tabs>

      <PortalDataCard className="mt-6">
        <PortalToolbar
          title="Manufacturers"
          subtitle="Manage manufacturer registrations and verification"
          searchValue={search}
          onSearchChange={setSearch}
          searchPlaceholder="Search manufacturers..."
          activeFilterCount={activeFilterCount}
          onClearFilters={clearFilters}
          filterFields={[
                {
                  id: "status",
                  label: "Account status",
                  section: "General",
                  type: "segmented",
                  value: filters.status,
                  onChange: (v) => setFilter("status", v),
                  options: ACTIVE_STATUS_SEGMENTED,
                },
                {
                  id: "gpsc",
                  label: "GPSC code",
                  section: "Registration",
                  value: filters.gpsc,
                  onChange: (v) => setFilter("gpsc", v),
                  options: GPSC_OPTIONS,
                },
              ]}
          addLabel="Add New Manufacturer"
          onAdd={() => setShowAdd(true)}
        />
        <PortalTableWrap minWidth="900px">
          <PortalTableHead>
            <PortalTableTh className="w-14">#</PortalTableTh>
            <PortalTableTh>Image</PortalTableTh>
            <PortalTableTh>Manufacturer ID</PortalTableTh>
            <PortalTableTh>Name</PortalTableTh>
            <PortalTableTh>Initial</PortalTableTh>
            <PortalTableTh align="center">Status</PortalTableTh>
            <PortalTableTh align="center">Actions</PortalTableTh>
          </PortalTableHead>
          <tbody>
              {filtered.map((m, i) => (
                <PortalTableRow key={m.id}>
                  <PortalTableIndexCell index={i} />
                  <td className="px-4 py-3.5">
                    <div className="w-10 h-10 rounded-lg bg-[#DCFCE7] flex items-center justify-center text-[#15803D] font-bold text-sm">
                      {m.initial.slice(0, 2)}
                    </div>
                  </td>
                  <td className="px-4 py-3.5">
                    <span className="font-mono text-sm font-medium text-[#111827]">
                      {m.gpsc || <span className="text-[#9CA3AF] italic">Pending</span>}
                    </span>
                  </td>
                  <td className="px-4 py-3.5 text-sm font-semibold text-[#111827]">{m.name}</td>
                  <td className="px-4 py-3.5">
                    <span className="inline-flex items-center justify-center h-7 px-2.5 rounded-md bg-[#FAFAFA] text-xs font-mono font-semibold text-[#6B7280] border border-black/[0.06]">
                      {m.initial}
                    </span>
                  </td>
                  <PortalStatusCell>
                    <CategoryStatusSwitch checked={m.active} onCheckedChange={() => toggleStatus(m.id)} />
                  </PortalStatusCell>
                  <PortalActionCell>
                    <PortalRowActions showView={false} onDelete={() => deleteConfirm.requestDelete(m)} />
                  </PortalActionCell>
                </PortalTableRow>
              ))}
            {filtered.length === 0 && (
              <tr>
                <td colSpan={7} className="px-4 py-16 text-center text-sm text-[#6B7280]">
                  No manufacturers found matching your search.
                </td>
              </tr>
            )}
          </tbody>
        </PortalTableWrap>
        <PortalTableFooter summary={`Showing ${filtered.length} entries`} />
      </PortalDataCard>

      <Dialog open={showAdd} onOpenChange={setShowAdd}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="text-xl font-heading text-foreground">Add Manufacturer Form</DialogTitle>
          </DialogHeader>

          <div className="space-y-5 py-2">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Name:</Label>
                <Input
                  placeholder="Manufacturer Name"
                  value={newName}
                  onChange={e => setNewName(e.target.value)}
                  className="border-black/[0.08] focus:border-[#15803D]"
                />
              </div>
              <div className="space-y-2">
                <Label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Internal ID:</Label>
                <Input
                  placeholder="Manufacturer Internal Id"
                  value={newInternalId}
                  onChange={e => setNewInternalId(e.target.value)}
                  className="border-black/[0.08] focus:border-[#15803D]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Initial:</Label>
                <Input
                  placeholder="Manufacturer Initial"
                  value={newInitial}
                  onChange={e => setNewInitial(e.target.value.toUpperCase())}
                  maxLength={5}
                  className="border-black/[0.08] focus:border-[#15803D] font-mono"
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
                      <button onClick={(e) => { e.stopPropagation(); setSelectedFile(null); }} className="ml-auto">
                        <X className="h-3.5 w-3.5 text-muted-foreground hover:text-destructive" />
                      </button>
                    )}
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    className="shrink-0 font-semibold rounded-full"
                    onClick={() => fileRef.current?.click()}
                  >
                    Browse
                  </Button>
                  <input
                    ref={fileRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={e => setSelectedFile(e.target.files?.[0] || null)}
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="flex items-center justify-center gap-4 pt-4 border-t">
            <Button className="px-8 rounded-full" onClick={handleAdd}>
              Add Manufacturer
            </Button>
            <Button
              variant="link"
              className="text-destructive hover:text-destructive/80 font-semibold"
              onClick={handleReset}
            >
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
            ? `Delete manufacturer "${deleteConfirm.target.name}"?`
            : "Delete manufacturer?"
        }
        description="This will permanently remove the manufacturer account, GPSC record, and portal access. Associated products and certifications may be affected. This action cannot be undone."
        loading={deleteConfirm.loading}
        error={deleteConfirm.error}
        onConfirm={() =>
          deleteConfirm.executeDelete(() => {
            const m = deleteConfirm.target!;
            if (!data.some((row) => row.id === m.id)) {
              throw new Error("Manufacturer not found. It may have already been deleted.");
            }
            setData((prev) => prev.filter((row) => row.id !== m.id));
          }, "Manufacturer deleted")
        }
      />
    </PortalPage>
  );
};
