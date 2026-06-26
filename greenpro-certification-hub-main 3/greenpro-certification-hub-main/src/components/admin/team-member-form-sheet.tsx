import { useEffect, useRef, useState } from "react";
import { Upload, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { PortalSheet } from "@/components/admin/portal-sheet";
import { useToast } from "@/hooks/use-toast";
import { MultiSelectField } from "@/components/admin/multi-select-field";
import type { AdminRole, TeamMemberRecord } from "@/lib/admin-rbac";
import { SECTOR_OPTIONS, TEAM_OPTIONS } from "@/lib/admin-rbac";
import { portalIos } from "@/lib/portal-ui-classes";
import { cn } from "@/lib/utils";

export type TeamMemberFormValues = {
  name: string;
  designation: string;
  email: string;
  mobile: string;
  displayOrder: string;
  team: string;
  sectors: string[];
  facebookUrl: string;
  twitterUrl: string;
  linkedinUrl: string;
  roleIds: string[];
  imageUrl: string | null;
};

export const emptyTeamMemberForm = (): TeamMemberFormValues => ({
  name: "",
  designation: "",
  email: "",
  mobile: "",
  displayOrder: "",
  team: "",
  sectors: [],
  facebookUrl: "",
  twitterUrl: "",
  linkedinUrl: "",
  roleIds: [],
  imageUrl: null,
});

function memberToForm(m: TeamMemberRecord): TeamMemberFormValues {
  return {
    name: m.name,
    designation: m.designation,
    email: m.email,
    mobile: m.mobile,
    displayOrder: m.displayOrder != null ? String(m.displayOrder) : "",
    team: m.team,
    sectors: [...m.sectors],
    facebookUrl: m.facebookUrl ?? "",
    twitterUrl: m.twitterUrl ?? "",
    linkedinUrl: m.linkedinUrl ?? "",
    roleIds: [...m.roleIds],
    imageUrl: m.imageUrl ?? null,
  };
}

interface TeamMemberFormSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  roles: AdminRole[];
  editing?: TeamMemberRecord | null;
  onSave: (values: TeamMemberFormValues) => void;
}

export function TeamMemberFormSheet({
  open,
  onOpenChange,
  roles,
  editing,
  onSave,
}: TeamMemberFormSheetProps) {
  const { toast } = useToast();
  const [form, setForm] = useState<TeamMemberFormValues>(emptyTeamMemberForm);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setForm(editing ? memberToForm(editing) : emptyTeamMemberForm());
    }
  }, [open, editing]);

  const set = <K extends keyof TeamMemberFormValues>(key: K, value: TeamMemberFormValues[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const handleImage = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => set("imageUrl", reader.result as string);
    reader.readAsDataURL(file);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim() || !form.email.trim() || !form.mobile.trim() || !form.team) {
      toast({
        title: "Missing required fields",
        description: "Please fill in name, email, mobile, and team.",
        variant: "destructive",
      });
      return;
    }
    onSave(form);
    onOpenChange(false);
  };

  const title = editing ? "Edit Team Member" : "Add Team Member";

  return (
    <PortalSheet open={open} onOpenChange={onOpenChange} maxWidth="max-w-[560px]">
      <form onSubmit={handleSubmit} className="flex h-full flex-col">
        <header className="flex shrink-0 items-center justify-between border-b border-black/[0.06] px-5 py-4">
          <h2 className="text-[17px] font-semibold text-[#1C1C1E]">{title}</h2>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="h-8 w-8 rounded-full text-[#8E8E93] hover:bg-[#F2F2F7]"
            onClick={() => onOpenChange(false)}
          >
            <X className="h-4 w-4" />
          </Button>
        </header>

        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 py-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-[1fr_140px]">
            <div className="space-y-4 sm:col-span-1">
              <Field label="Name" required>
                <Input
                  value={form.name}
                  onChange={(e) => set("name", e.target.value)}
                  className="h-10 rounded-xl border-black/[0.08] text-[15px]"
                  placeholder="Enter name"
                />
              </Field>
              <Field label="Designation">
                <Input
                  value={form.designation}
                  onChange={(e) => set("designation", e.target.value)}
                  className="h-10 rounded-xl border-black/[0.08] text-[15px]"
                  placeholder="Enter designation"
                />
              </Field>
            </div>

            <div className="space-y-1.5 sm:row-span-2">
              <Label className="text-[13px] font-medium text-[#1C1C1E]">
                Image (max 300×400px)<span className="text-[#FF3B30]"> *</span>
              </Label>
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className={cn(
                  "flex h-[160px] w-full flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-[#007AFF]/40 bg-[#F2F2F7]/50 transition-colors hover:border-[#007AFF]/60 hover:bg-[#F2F2F7]"
                )}
              >
                {form.imageUrl ? (
                  <img src={form.imageUrl} alt="" className="max-h-full max-w-full rounded-lg object-contain" />
                ) : (
                  <>
                    <Upload className="h-6 w-6 text-[#007AFF]" />
                    <span className="text-[13px] font-medium text-[#007AFF]">Upload</span>
                  </>
                )}
              </button>
              <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={handleImage} />
            </div>

            <div className="space-y-4 sm:col-span-2">
              <Field label="Email" required>
                <Input
                  type="email"
                  value={form.email}
                  onChange={(e) => set("email", e.target.value)}
                  className="h-10 rounded-xl border-black/[0.08] text-[15px]"
                  placeholder="Enter email"
                />
              </Field>

              <Field label="Mobile" required>
                <div className="flex gap-2">
                  <div className="flex h-10 shrink-0 items-center rounded-xl border border-black/[0.08] bg-[#F2F2F7] px-3 text-[15px] text-[#1C1C1E]">
                    +91
                  </div>
                  <Input
                    value={form.mobile}
                    onChange={(e) => set("mobile", e.target.value.replace(/\D/g, "").slice(0, 10))}
                    className="h-10 flex-1 rounded-xl border-black/[0.08] text-[15px]"
                    placeholder="Enter mobile number"
                  />
                </div>
              </Field>

              <Field label="Display order" hint="Optional positive whole number. Empty skips sending display order.">
                <Input
                  value={form.displayOrder}
                  onChange={(e) => set("displayOrder", e.target.value.replace(/\D/g, ""))}
                  className="h-10 rounded-xl border-black/[0.08] text-[15px]"
                  placeholder="Enter display order number"
                />
              </Field>

              <Field label="Team" required>
                <Select value={form.team} onValueChange={(v) => set("team", v)}>
                  <SelectTrigger className="h-10 rounded-xl border-black/[0.08] text-[15px]">
                    <SelectValue placeholder="Select team" />
                  </SelectTrigger>
                  <SelectContent>
                    {TEAM_OPTIONS.map((t) => (
                      <SelectItem key={t} value={t}>
                        {t}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>

              <MultiSelectField
                label="Sectors"
                placeholder="Select sector(s)"
                options={SECTOR_OPTIONS}
                value={form.sectors}
                onChange={(v) => set("sectors", v)}
              />

              <p className="text-[13px] font-semibold text-[#1C1C1E]">Social Media URLs</p>
              <Field label="Facebook URL">
                <Input
                  value={form.facebookUrl}
                  onChange={(e) => set("facebookUrl", e.target.value)}
                  className="h-10 rounded-xl border-black/[0.08] text-[15px]"
                  placeholder="https://facebook.com/..."
                />
              </Field>
              <Field label="Twitter URL">
                <Input
                  value={form.twitterUrl}
                  onChange={(e) => set("twitterUrl", e.target.value)}
                  className="h-10 rounded-xl border-black/[0.08] text-[15px]"
                  placeholder="https://twitter.com/..."
                />
              </Field>
              <Field label="LinkedIn URL">
                <Input
                  value={form.linkedinUrl}
                  onChange={(e) => set("linkedinUrl", e.target.value)}
                  className="h-10 rounded-xl border-black/[0.08] text-[15px]"
                  placeholder="https://linkedin.com/in/..."
                />
              </Field>

              <div className="rounded-[14px] bg-[#F2F2F7] px-4 py-3">
                <p className="text-[15px] font-semibold text-[#1C1C1E]">Role & Access</p>
                <p className={cn(portalIos.footnote, "mt-1 leading-snug")}>
                  Selecting a role enables portal access automatically. Credentials are sent only when a
                  role is assigned.
                </p>
                <div className="mt-3">
                  <MultiSelectField
                    label="Role(s)"
                    placeholder="Select role(s)"
                    options={roles.map((r) => ({ id: r.id, label: r.name }))}
                    value={form.roleIds}
                    onChange={(v) => set("roleIds", v)}
                  />
                </div>
              </div>
            </div>
          </div>
        </div>

        <footer className="flex shrink-0 justify-end gap-2 border-t border-black/[0.06] px-5 py-4">
          <Button type="button" variant="ghost" className={portalIos.btnSecondary} onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button
            type="submit"
            className={cn(portalIos.btnPrimary, "bg-[#15803D] hover:bg-[#166534] text-white")}
          >
            Save
          </Button>
        </footer>
      </form>
    </PortalSheet>
  );
}

function Field({
  label,
  required,
  hint,
  children,
}: {
  label: string;
  required?: boolean;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <Label className="text-[13px] font-medium text-[#1C1C1E]">
        {label}
        {required && <span className="text-[#FF3B30]"> *</span>}
      </Label>
      {children}
      {hint && <p className={portalIos.footnote}>{hint}</p>}
    </div>
  );
}
