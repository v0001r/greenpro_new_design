import { useMemo, useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { StatusBadge } from "@/components/ui/status-badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { ConfirmDeleteDialog } from "@/components/admin/confirm-delete-dialog";
import { useConfirmDelete } from "@/hooks/use-confirm-delete";
import { useToast } from "@/hooks/use-toast";
import {
  PortalPage,
  PortalDataCard,
  PortalToolbar,
  MEMBER_STATUS_OPTIONS,
  PortalTableWrap,
  PortalTableHead,
  PortalTableTh,
  PortalTableRow,
  PortalTableIndexCell,
  PortalTableFooter,
  PortalRowActions,
  PortalActionCell,
} from "@/components/portal";
import { useListFilters } from "@/hooks/use-list-filters";

interface TeamMember {
  id: number;
  name: string;
  email: string;
  mobile: string;
  status: "Active" | "Inactive";
}

const initialMembers: TeamMember[] = [
  { id: 1, name: "Rajesh Kumar", email: "rajesh@company.com", mobile: "9876543210", status: "Active" },
  { id: 2, name: "Priya Sharma", email: "priya@company.com", mobile: "9876543211", status: "Active" },
  { id: 3, name: "Suresh Patel", email: "suresh@company.com", mobile: "9876543212", status: "Inactive" },
];

const VendorTeam = () => {
  const { toast } = useToast();
  const deleteConfirm = useConfirmDelete<TeamMember>();
  const [members, setMembers] = useState<TeamMember[]>(initialMembers);
  const [search, setSearch] = useState("");
  const [showDialog, setShowDialog] = useState(false);
  const [form, setForm] = useState({ name: "", email: "", mobile: "", password: "" });
  const [showPw, setShowPw] = useState(false);
  const { filters, setFilter, clearFilters, activeFilterCount } = useListFilters({
    status: "all",
  });

  const filtered = useMemo(
    () =>
      members.filter(
        (m) =>
          (!search ||
            m.name.toLowerCase().includes(search.toLowerCase()) ||
            m.email.toLowerCase().includes(search.toLowerCase())) &&
          (filters.status === "all" || m.status === filters.status)
      ),
    [members, search, filters.status]
  );

  const handleAdd = () => {
    if (!form.name || !form.email || !form.mobile || !form.password) {
      toast({ title: "All fields are required", variant: "destructive" });
      return;
    }
    setMembers(prev => [...prev, { id: Date.now(), name: form.name, email: form.email, mobile: form.mobile, status: "Active" }]);
    setForm({ name: "", email: "", mobile: "", password: "" });
    setShowDialog(false);
    toast({ title: "Team member added successfully!" });
  };

  const handleReset = () => setForm({ name: "", email: "", mobile: "", password: "" });

  return (
    <PortalPage>
      <PortalDataCard>
        <PortalToolbar
          title="Team Members"
          subtitle="Manage your team members and their access"
          searchValue={search}
          onSearchChange={setSearch}
          searchPlaceholder="Search by name or email..."
          activeFilterCount={activeFilterCount}
          onClearFilters={clearFilters}
          filterFields={[
                {
                  id: "status",
                  label: "Member status",
                  value: filters.status,
                  onChange: (v) => setFilter("status", v),
                  options: MEMBER_STATUS_OPTIONS,
                },
              ]}
          addLabel="Add New Team Member"
          onAdd={() => setShowDialog(true)}
        />
        <PortalTableWrap minWidth="720px">
          <PortalTableHead>
            <PortalTableTh className="w-14">#</PortalTableTh>
            <PortalTableTh>Name</PortalTableTh>
            <PortalTableTh>Email</PortalTableTh>
            <PortalTableTh className="hidden sm:table-cell">Mobile</PortalTableTh>
            <PortalTableTh>Status</PortalTableTh>
            <PortalTableTh align="center">Actions</PortalTableTh>
          </PortalTableHead>
          <tbody>
              {filtered.length === 0 ? (
                <tr><td colSpan={6} className="px-4 py-16 text-center text-sm text-[#6B7280]">No team members found.</td></tr>
              ) : filtered.map((m, i) => (
                <PortalTableRow key={m.id}>
                  <PortalTableIndexCell index={i} />
                  <td className="px-4 py-3.5 text-sm font-semibold text-[#111827]">{m.name}</td>
                  <td className="px-4 py-3.5 text-sm text-[#6B7280]">{m.email}</td>
                  <td className="px-4 py-3.5 text-sm text-[#6B7280] hidden sm:table-cell">{m.mobile}</td>
                  <td className="px-4 py-3.5">
                    <StatusBadge variant={m.status === "Active" ? "success" : "warning"}>{m.status}</StatusBadge>
                  </td>
                  <PortalActionCell>
                    <PortalRowActions showView={false} onDelete={() => deleteConfirm.requestDelete(m)} />
                  </PortalActionCell>
                </PortalTableRow>
              ))}
          </tbody>
        </PortalTableWrap>
        <PortalTableFooter summary={`Showing ${filtered.length} of ${members.length} entries`} />
      </PortalDataCard>

      <Dialog open={showDialog} onOpenChange={setShowDialog}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="text-lg font-heading">Add Team Member Form</DialogTitle>
          </DialogHeader>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-4">
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold text-muted-foreground uppercase">Name</Label>
              <Input placeholder="Partner Name" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} className="h-10 border-black/[0.08]" />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold text-muted-foreground uppercase">Email</Label>
              <Input placeholder="Email" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} className="h-10 border-black/[0.08]" />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold text-muted-foreground uppercase">Mobile</Label>
              <Input placeholder="Mobile" value={form.mobile} onChange={e => setForm({ ...form, mobile: e.target.value })} className="h-10 border-black/[0.08]" />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold text-muted-foreground uppercase">Password</Label>
              <div className="relative">
                <Input type={showPw ? "text" : "password"} placeholder="Password" value={form.password} onChange={e => setForm({ ...form, password: e.target.value })} className="h-10 pr-10 border-black/[0.08]" />
                <button type="button" onClick={() => setShowPw(!showPw)} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground">
                  {showPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>
          </div>
          <div className="flex items-center justify-center gap-4 mt-6 pt-4 border-t">
            <Button className="px-8 rounded-full" onClick={handleAdd}>Add Team Member</Button>
            <Button variant="link" className="text-destructive font-semibold" onClick={handleReset}>Reset</Button>
          </div>
        </DialogContent>
      </Dialog>

      <ConfirmDeleteDialog
        open={deleteConfirm.isOpen}
        onOpenChange={deleteConfirm.setOpen}
        title={
          deleteConfirm.target
            ? `Remove team member "${deleteConfirm.target.name}"?`
            : "Remove team member?"
        }
        description="This will permanently remove the team member and revoke their portal access. They will no longer be able to sign in. This action cannot be undone."
        loading={deleteConfirm.loading}
        error={deleteConfirm.error}
        onConfirm={() =>
          deleteConfirm.executeDelete(() => {
            const member = deleteConfirm.target!;
            if (!members.some((m) => m.id === member.id)) {
              throw new Error("Team member not found. They may have already been removed.");
            }
            setMembers((prev) => prev.filter((m) => m.id !== member.id));
          }, "Team member removed")
        }
      />
    </PortalPage>
  );
};

export default VendorTeam;
