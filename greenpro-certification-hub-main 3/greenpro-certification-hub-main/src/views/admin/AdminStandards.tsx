import { useMemo, useState, useRef } from "react";
import { Plus, FileText, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { ConfirmDeleteDialog } from "@/components/admin/confirm-delete-dialog";
import { useConfirmDelete } from "@/hooks/use-confirm-delete";
import { useToast } from "@/hooks/use-toast";
import { useListFilters, matchesActiveFilter } from "@/hooks/use-list-filters";
import { CategoryStatusSwitch } from "@/components/admin/category-status-switch";
import { TableIconButton } from "@/components/admin/table-icon-button";
import {
  PortalPage,
  PortalDataCard,
  PortalToolbar,
  ACTIVE_STATUS_SEGMENTED,
  STANDARD_TYPE_OPTIONS,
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

const standardTypes = ["GreenPro Standards", "GreenPro Reference Manuals", "GreenPro Guidelines"];

const initialStandards = [
  { id: 1, name: "Construction Chemicals", type: "GreenPro Standards", file: "construction-chemicals.pdf", active: true },
  { id: 2, name: "Rooftop Solar Photovoltaic Modules", type: "GreenPro Standards", file: "solar-pv.pdf", active: true },
  { id: 3, name: "Tiles", type: "GreenPro Standards", file: "tiles.pdf", active: true },
  { id: 4, name: "Steel Rebars Used for Concrete Reinforcement", type: "GreenPro Standards", file: "steel-rebars.pdf", active: true },
  { id: 5, name: "GLASS", type: "GreenPro Standards", file: "glass.pdf", active: true },
  { id: 6, name: "Guidelines for Using GreenPro Logo", type: "GreenPro Reference Manuals", file: "logo-guidelines.pdf", active: true },
  { id: 7, name: "Ready Mix Concrete", type: "GreenPro Standards", file: "rmc.pdf", active: true },
  { id: 8, name: "Plumbing Fixtures, Sanitaryware, Clothes Washer and Dishwasher", type: "GreenPro Standards", file: "plumbing.pdf", active: true },
  { id: 9, name: "Reference Manual", type: "GreenPro Reference Manuals", file: "reference.pdf", active: true },
  { id: 10, name: "PAINTS", type: "GreenPro Standards", file: "paints.pdf", active: true },
];

type Standard = (typeof initialStandards)[number];

export const AdminStandards = () => {
  const { toast } = useToast();
  const deleteConfirm = useConfirmDelete<Standard>();
  const [standards, setStandards] = useState(initialStandards);
  const [search, setSearch] = useState("");
  const [showAdd, setShowAdd] = useState(false);
  const [newName, setNewName] = useState("");
  const [newType, setNewType] = useState("");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const { filters, setFilter, clearFilters, activeFilterCount } = useListFilters({
    status: "all",
    type: "all",
  });

  const filtered = useMemo(
    () =>
      standards.filter(
        (s) =>
          s.name.toLowerCase().includes(search.toLowerCase()) &&
          matchesActiveFilter(s.active, filters.status) &&
          (filters.type === "all" || s.type === filters.type)
      ),
    [standards, search, filters.status, filters.type]
  );

  const handleAdd = () => {
    if (!newName.trim() || !newType) {
      toast({ title: "Please fill all required fields", variant: "destructive" });
      return;
    }
    setStandards(prev => [...prev, {
      id: prev.length + 1,
      name: newName,
      type: newType,
      file: selectedFile?.name || "",
      active: true,
    }]);
    handleReset();
    setShowAdd(false);
    toast({ title: "Standard added successfully" });
  };

  const handleReset = () => {
    setNewName("");
    setNewType("");
    setSelectedFile(null);
  };

  return (
    <PortalPage>
      <PortalDataCard>
        <PortalToolbar
          title="Standards"
          subtitle="Manage certification standards and reference documents"
          searchValue={search}
          onSearchChange={setSearch}
          searchPlaceholder="Search standards..."
          activeFilterCount={activeFilterCount}
          onClearFilters={clearFilters}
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
                  id: "type",
                  label: "Resource type",
                  section: "Document",
                  value: filters.type,
                  onChange: (v) => setFilter("type", v),
                  options: STANDARD_TYPE_OPTIONS,
                },
              ]}
          exportLabel="Export"
          addLabel="Add New Standard"
          onAdd={() => setShowAdd(true)}
        />
        <PortalTableWrap minWidth="900px">
          <PortalTableHead>
            <PortalTableTh className="w-14">#</PortalTableTh>
            <PortalTableTh>Standard Name</PortalTableTh>
            <PortalTableTh>Resource Standard Type</PortalTableTh>
            <PortalTableTh align="center">File</PortalTableTh>
            <PortalTableTh align="center">Status</PortalTableTh>
            <PortalTableTh align="center">Actions</PortalTableTh>
          </PortalTableHead>
          <tbody>
              {filtered.map((std, i) => (
                <PortalTableRow key={std.id}>
                  <PortalTableIndexCell index={i} />
                  <td className="px-4 py-3.5 text-sm font-semibold text-[#111827]">{std.name}</td>
                  <td className="px-4 py-3.5">
                    <Badge variant={std.type === "GreenPro Standards" ? "default" : "secondary"} className={
                      std.type === "GreenPro Standards"
                        ? "bg-[#DCFCE7] text-[#15803D] border-0 hover:bg-[#BBF7D0]"
                        : "bg-amber-50 text-amber-700 border-0"
                    }>
                      {std.type}
                    </Badge>
                  </td>
                  <td className="px-4 py-3.5 text-center">
                    {std.file && (
                      <TableIconButton
                        icon={FileText}
                        label="View file"
                        className="border-[#15803D]/25 bg-[#DCFCE7] text-[#15803D] hover:border-[#15803D]/40 hover:bg-[#BBF7D0]"
                      />
                    )}
                  </td>
                  <PortalStatusCell>
                    <CategoryStatusSwitch
                      checked={std.active}
                      onCheckedChange={() => {
                        setStandards(prev => prev.map(s => s.id === std.id ? { ...s, active: !s.active } : s));
                        toast({ title: "Status updated" });
                      }}
                    />
                  </PortalStatusCell>
                  <PortalActionCell>
                    <PortalRowActions onDelete={() => deleteConfirm.requestDelete(std)} />
                  </PortalActionCell>
                </PortalTableRow>
              ))}
            {filtered.length === 0 && (
              <tr>
                <td colSpan={6} className="px-4 py-16 text-center text-sm text-[#6B7280]">
                  No standards found matching your search.
                </td>
              </tr>
            )}
          </tbody>
        </PortalTableWrap>
        <PortalTableFooter summary={`Showing ${filtered.length} of ${standards.length} standards`} />
      </PortalDataCard>

      <Dialog open={showAdd} onOpenChange={setShowAdd}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="text-xl font-heading text-foreground">Add Standard</DialogTitle>
          </DialogHeader>

          <div className="space-y-5 py-2">
            <div className="space-y-2">
              <Label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                Choose Resource Standard Type:
              </Label>
              <Select value={newType} onValueChange={setNewType}>
                <SelectTrigger className="border-black/[0.08] focus:border-[#15803D]">
                  <SelectValue placeholder="Select" />
                </SelectTrigger>
                <SelectContent>
                  {standardTypes.map(t => (
                    <SelectItem key={t} value={t}>{t}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Name:</Label>
              <Input
                placeholder="Name"
                value={newName}
                onChange={e => setNewName(e.target.value)}
                className="border-black/[0.08] focus:border-[#15803D]"
              />
            </div>

            <div className="space-y-2">
              <Label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                Choose File (Only PDF Accepted | Max: 5MB):
              </Label>
              <div className="flex items-center gap-2">
                <div
                  className="flex-1 flex items-center gap-2 h-10 px-3 rounded-md border border-black/[0.08] bg-white text-sm text-muted-foreground cursor-pointer hover:border-[#15803D]/40 transition-colors"
                  onClick={() => fileRef.current?.click()}
                >
                  <FileText className="h-4 w-4 shrink-0" />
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
                  accept=".pdf"
                  className="hidden"
                  onChange={e => {
                    const file = e.target.files?.[0];
                    if (file && file.size > 5 * 1024 * 1024) {
                      toast({ title: "File size exceeds 5MB limit", variant: "destructive" });
                      return;
                    }
                    setSelectedFile(file || null);
                  }}
                />
              </div>
            </div>
          </div>

          <div className="flex items-center justify-center gap-4 pt-4 border-t">
            <Button className="px-8 rounded-full" onClick={handleAdd}>
              Add Standard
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
            ? `Delete standard "${deleteConfirm.target.name}"?`
            : "Delete standard?"
        }
        description="This will permanently remove the standard and its uploaded reference file from the platform. Certification workflows referencing this standard may be affected."
        loading={deleteConfirm.loading}
        error={deleteConfirm.error}
        onConfirm={() =>
          deleteConfirm.executeDelete(() => {
            const std = deleteConfirm.target!;
            if (!standards.some((s) => s.id === std.id)) {
              throw new Error("Standard not found. It may have already been deleted.");
            }
            setStandards((prev) => prev.filter((s) => s.id !== std.id));
          }, "Standard deleted")
        }
      />
    </PortalPage>
  );
};
