"use client";

import { useEffect, useMemo, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Shield } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CategoryStatusSwitch } from "@/components/admin/category-status-switch";
import {
  TeamMemberFormSheet,
  type TeamMemberFormValues,
} from "@/components/admin/team-member-form-sheet";
import {
  PortalPage,
  PortalDataCard,
  PortalToolbar,
  ACTIVE_STATUS_SEGMENTED,
  TEAM_OPTIONS,
  buildCategoryOptions,
  PortalTableWrap,
  PortalTableHead,
  PortalTableTh,
  PortalTableRow,
  PortalTableIndexCell,
  PortalTableFooter,
  PortalStatusCell,
  PortalActionCell,
  PortalRowActions,
} from "@/components/portal";
import { useToast } from "@/hooks/use-toast";
import { INITIAL_TEAM_MEMBERS, SECTOR_OPTIONS, type TeamMemberRecord } from "@/lib/admin-rbac";
import { loadAdminRoles } from "@/lib/admin-roles-storage";
import { portalIos } from "@/lib/portal-ui-classes";
import { useListFilters, matchesActiveFilter } from "@/hooks/use-list-filters";

export default function AdminTeam() {
  const router = useRouter();
  const pathname = usePathname();
  const { toast } = useToast();
  const [members, setMembers] = useState<TeamMemberRecord[]>(INITIAL_TEAM_MEMBERS);
  const [roles, setRoles] = useState(loadAdminRoles);

  useEffect(() => {
    setRoles(loadAdminRoles());
  }, [pathname]);
  const [search, setSearch] = useState("");
  const [showAdd, setShowAdd] = useState(false);
  const [editing, setEditing] = useState<TeamMemberRecord | null>(null);
  const { filters, setFilter, clearFilters, activeFilterCount } = useListFilters({
    status: "all",
    team: "all",
    sector: "all",
    role: "all",
  });

  const roleFilterOptions = useMemo(
    () => [
      { value: "all", label: "All" },
      ...roles.map((r) => ({ value: r.id, label: r.name })),
    ],
    [roles]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return members.filter(
      (m) =>
        (!q ||
          m.name.toLowerCase().includes(q) ||
          m.email.toLowerCase().includes(q)) &&
        matchesActiveFilter(m.status, filters.status) &&
        (filters.team === "all" || m.team === filters.team) &&
        (filters.sector === "all" || m.sectors.includes(filters.sector)) &&
        (filters.role === "all" || m.roleIds.includes(filters.role))
    );
  }, [members, search, filters.status, filters.team, filters.sector, filters.role]);

  const openAdd = () => {
    setEditing(null);
    setShowAdd(true);
  };

  const handleSave = (values: TeamMemberFormValues) => {
    const displayOrder = values.displayOrder ? parseInt(values.displayOrder, 10) : undefined;
    const payload = {
      name: values.name.trim(),
      designation: values.designation.trim(),
      email: values.email.trim(),
      mobile: values.mobile.trim(),
      team: values.team,
      sectors: values.sectors,
      displayOrder,
      facebookUrl: values.facebookUrl || undefined,
      twitterUrl: values.twitterUrl || undefined,
      linkedinUrl: values.linkedinUrl || undefined,
      roleIds: values.roleIds,
      imageUrl: values.imageUrl,
      status: true,
    };

    if (editing) {
      setMembers((prev) =>
        prev.map((m) => (m.id === editing.id ? { ...m, ...payload } : m))
      );
      toast({ title: "Team member updated" });
    } else {
      const nextId = Math.max(0, ...members.map((m) => m.id)) + 1;
      setMembers((prev) => [...prev, { id: nextId, ...payload }]);
      toast({
        title: "Team member added",
        description: values.roleIds.length
          ? "Portal credentials will be sent for assigned role(s)."
          : undefined,
      });
    }
    setEditing(null);
  };

  const toggleStatus = (id: number) => {
    setMembers((prev) =>
      prev.map((m) => (m.id === id ? { ...m, status: !m.status } : m))
    );
    toast({ title: "Status updated" });
  };

  return (
    <PortalPage>
      <PortalDataCard>
        <PortalToolbar
          title="Team Members"
          subtitle="Manage admin team members"
          searchValue={search}
          onSearchChange={setSearch}
          searchPlaceholder="Search by name or email"
          showExport={false}
          activeFilterCount={activeFilterCount}
          onClearFilters={clearFilters}
          filterFields={[
                {
                  id: "status",
                  label: "Member status",
                  section: "General",
                  type: "segmented",
                  value: filters.status,
                  onChange: (v) => setFilter("status", v),
                  options: ACTIVE_STATUS_SEGMENTED,
                },
                {
                  id: "team",
                  label: "Team",
                  value: filters.team,
                  onChange: (v) => setFilter("team", v),
                  options: TEAM_OPTIONS,
                },
                {
                  id: "sector",
                  label: "Sector",
                  value: filters.sector,
                  onChange: (v) => setFilter("sector", v),
                  options: buildCategoryOptions([...SECTOR_OPTIONS]),
                },
                {
                  id: "role",
                  label: "Assigned role",
                  section: "Access",
                  value: filters.role,
                  onChange: (v) => setFilter("role", v),
                  options: roleFilterOptions,
                },
              ]}
          afterFilter={
            <Button
              type="button"
              variant="ghost"
              className={portalIos.btnRoles}
              onClick={() => router.push("/admin/roles")}
            >
              <Shield className="mr-1.5 h-4 w-4 text-[#1C1C1E]" />
              Roles
            </Button>
          }
          addLabel="Add Team Member"
          onAdd={openAdd}
        />

        <PortalTableWrap minWidth="1000px">
          <PortalTableHead>
            {["#", "Name", "Designation", "Email", "Mobile", "Team", "Status", "Actions"].map((h) => (
              <PortalTableTh key={h} align={h === "Status" || h === "Actions" ? "center" : "left"}>
                {h}
              </PortalTableTh>
            ))}
          </PortalTableHead>
          <tbody>
            {filtered.map((t, i) => (
              <PortalTableRow key={t.id}>
                <PortalTableIndexCell index={i} />
                <td className="font-semibold text-[#1C1C1E]">{t.name}</td>
                <td className="text-[#8E8E93]">{t.designation}</td>
                <td className="text-[#8E8E93]">{t.email}</td>
                <td className="text-[#8E8E93]">{t.mobile}</td>
                <td className="text-[#8E8E93]">{t.team}</td>
                <PortalStatusCell>
                  <CategoryStatusSwitch checked={t.status} onCheckedChange={() => toggleStatus(t.id)} />
                </PortalStatusCell>
                <PortalActionCell>
                  <PortalRowActions
                    onEdit={() => {
                      setEditing(t);
                      setShowAdd(true);
                    }}
                  />
                </PortalActionCell>
              </PortalTableRow>
            ))}
          </tbody>
        </PortalTableWrap>
        <PortalTableFooter
          summary={`Showing ${filtered.length} of ${members.length} entries`}
        />
      </PortalDataCard>

      <TeamMemberFormSheet
        open={showAdd}
        onOpenChange={(open) => {
          setShowAdd(open);
          if (!open) setEditing(null);
        }}
        roles={roles}
        editing={editing}
        onSave={handleSave}
      />
    </PortalPage>
  );
}
