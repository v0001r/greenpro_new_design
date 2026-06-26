import { useMemo, useState } from "react";
import { Plus, Download, Layers, CheckCircle2, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { ConfirmDeleteDialog } from "@/components/admin/confirm-delete-dialog";
import { useConfirmDelete } from "@/hooks/use-confirm-delete";
import { useToast } from "@/hooks/use-toast";
import { useListFilters, matchesActiveFilter } from "@/hooks/use-list-filters";
import { CategoryStatusSwitch } from "@/components/admin/category-status-switch";
import {
  PortalPage,
  PortalStatsGrid,
  PortalStatCard,
  PortalDataCard,
  PortalToolbar,
  ACTIVE_STATUS_OPTIONS,
  PortalTableWrap,
  PortalTableHead,
  PortalTableTh,
  PortalTableRow,
  PortalTableIndexCell,
  PortalTableFooter,
  PortalRowActions,
  PortalActionCell,
  PortalStatusCell,
} from "@/components/portal";

const initialSectors = [
  { id: 1, sectorId: 3, name: "Buildings", active: true },
  { id: 2, sectorId: 5, name: "Consumer", active: true },
  { id: 3, sectorId: 4, name: "Industrial", active: true },
  { id: 4, sectorId: 7, name: "Infrastructure", active: true },
  { id: 5, sectorId: 2, name: "Energy", active: false },
];

type Sector = (typeof initialSectors)[number];

export const AdminSectors = () => {
  const { toast } = useToast();
  const deleteConfirm = useConfirmDelete<Sector>();
  const [sectors, setSectors] = useState(initialSectors);
  const [search, setSearch] = useState("");
  const [showAdd, setShowAdd] = useState(false);
  const [newName, setNewName] = useState("");
  const { filters, setFilter, clearFilters, activeFilterCount } = useListFilters({
    status: "all",
  });

  const filtered = useMemo(
    () =>
      sectors.filter(
        (s) =>
          s.name.toLowerCase().includes(search.toLowerCase()) &&
          matchesActiveFilter(s.active, filters.status)
      ),
    [sectors, search, filters.status]
  );
  const activeCount = sectors.filter((s) => s.active).length;

  const toggleStatus = (id: number) => {
    setSectors((prev) => prev.map((s) => (s.id === id ? { ...s, active: !s.active } : s)));
    toast({ title: "Status updated" });
  };

  return (
    <PortalPage>
      <PortalStatsGrid className="sm:grid-cols-2 lg:grid-cols-3">
        <PortalStatCard label="Total Sectors" value={sectors.length} change="+1" icon={Layers} iconWrapperClassName="bg-[#DCFCE7]" iconClassName="text-[#15803D]" index={0} />
        <PortalStatCard label="Active" value={activeCount} icon={CheckCircle2} iconWrapperClassName="bg-blue-50" iconClassName="text-blue-600" index={1} />
        <PortalStatCard label="Inactive" value={sectors.length - activeCount} changePositive={false} icon={XCircle} iconWrapperClassName="bg-red-50" iconClassName="text-red-500" index={2} />
      </PortalStatsGrid>

      <PortalDataCard>
        <PortalToolbar
          title="Sectors"
          subtitle="Manage Sectors"
          searchValue={search}
          onSearchChange={setSearch}
          searchPlaceholder="Search sectors..."
          activeFilterCount={activeFilterCount}
          onClearFilters={clearFilters}
          filterFields={[
                {
                  id: "status",
                  label: "Status",
                  value: filters.status,
                  onChange: (v) => setFilter("status", v),
                  options: ACTIVE_STATUS_OPTIONS,
                },
              ]}
          exportLabel="Excel"
          addLabel="Add New"
          onAdd={() => setShowAdd(true)}
        />
        <PortalTableWrap minWidth="640px">
          <PortalTableHead>
            <PortalTableTh className="w-14">#</PortalTableTh>
            <PortalTableTh>Sector ID</PortalTableTh>
            <PortalTableTh>Name</PortalTableTh>
            <PortalTableTh align="center">Status</PortalTableTh>
            <PortalTableTh align="center">Actions</PortalTableTh>
          </PortalTableHead>
          <tbody>
              {filtered.map((sector, i) => (
                <PortalTableRow key={sector.id}>
                  <PortalTableIndexCell index={i} />
                  <td className="px-4 py-3.5 text-sm font-medium text-[#111827]">{sector.sectorId}</td>
                  <td className="px-4 py-3.5 text-sm font-semibold text-[#111827]">{sector.name}</td>
                  <PortalStatusCell>
                    <CategoryStatusSwitch checked={sector.active} onCheckedChange={() => toggleStatus(sector.id)} />
                  </PortalStatusCell>
                  <PortalActionCell>
                    <PortalRowActions
                      showView={false}
                      onEdit={() => toast({ title: `Edit ${sector.name}` })}
                      onDelete={() => deleteConfirm.requestDelete(sector)}
                    />
                  </PortalActionCell>
                </PortalTableRow>
              ))}
          </tbody>
        </PortalTableWrap>
        <PortalTableFooter summary={`Showing ${filtered.length} of ${sectors.length} sectors`} />
      </PortalDataCard>

      <Dialog open={showAdd} onOpenChange={setShowAdd}>
        <DialogContent>
          <DialogHeader><DialogTitle>Add New Sector</DialogTitle></DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>Sector Name</Label>
              <Input placeholder="Enter sector name" value={newName} onChange={(e) => setNewName(e.target.value)} className="border-black/[0.08]" />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" className="rounded-full" onClick={() => setShowAdd(false)}>Cancel</Button>
            <Button className="rounded-full" onClick={() => { setShowAdd(false); toast({ title: "Sector added" }); }}>Add Sector</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ConfirmDeleteDialog
        open={deleteConfirm.isOpen}
        onOpenChange={deleteConfirm.setOpen}
        title={
          deleteConfirm.target
            ? `Delete sector "${deleteConfirm.target.name}"?`
            : "Delete sector?"
        }
        description="This will permanently remove the sector from the platform. Products and standards linked to this sector may need to be reassigned."
        loading={deleteConfirm.loading}
        error={deleteConfirm.error}
        onConfirm={() =>
          deleteConfirm.executeDelete(() => {
            const sector = deleteConfirm.target!;
            if (!sectors.some((s) => s.id === sector.id)) {
              throw new Error("Sector not found. It may have already been deleted.");
            }
            setSectors((prev) => prev.filter((s) => s.id !== sector.id));
          }, "Sector deleted")
        }
      />
    </PortalPage>
  );
};
