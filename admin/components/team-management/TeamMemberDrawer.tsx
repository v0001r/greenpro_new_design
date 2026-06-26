"use client";

import * as React from "react";
import * as ReactDOM from "react-dom";
import { FiX } from "react-icons/fi";
import { cn } from "@/lib/cn";
import { Button } from "@/components/ui/Button";
import {
  TeamMemberForm,
  TeamMemberFormHandle,
  TeamMemberFormValues,
  type TeamMemberExistingRow,
} from "./TeamMemberForm";
import type { TeamMemberDuplicateFieldErrors } from "@/lib/teamMemberCreate";
import type { RbacRole } from "@/lib/rbac";

export type TeamMemberForDrawer = {
  id: string;
  name: string;
  designation: string;
  email: string;
  mobile: string;
  displayOrder?: number | string;
  team?: string;
  imageUrl?: string | null;
  facebookUrl?: string;
  twitterUrl?: string;
  linkedinUrl?: string;
  roleIds?: string[];
  sectorIds?: string[];
};

function Portal({ children }: { children: React.ReactNode }) {
  const [mounted, setMounted] = React.useState(false);
  React.useEffect(() => setMounted(true), []);
  if (!mounted) return null;
  return ReactDOM.createPortal(children, document.body);
}

type TeamMemberDrawerProps = {
  open: boolean;
  onClose: () => void;
  onSave: (values: TeamMemberFormValues) => void | Promise<void>;
  editMember?: TeamMemberForDrawer | null;
  isSaving?: boolean;
  /** Increment when opening “Add” (or after add save) so the form remounts empty. */
  addFormKey?: number;
  /** Increment when edit detail is fetched to remount form with new initialValues. */
  editFormKey?: number;
  existingMembers?: TeamMemberExistingRow[];
  existingVendorMobiles?: ReadonlySet<string>;
  existingVendorEmails?: ReadonlySet<string>;
  serverFieldErrors?: TeamMemberDuplicateFieldErrors;
  onClearServerFieldErrors?: (field?: "email" | "mobile") => void;
  roles?: RbacRole[];
  onOpenAddRole?: () => void;
};

export function TeamMemberDrawer({
  open,
  onClose,
  onSave,
  editMember = null,
  isSaving = false,
  addFormKey = 0,
  editFormKey = 0,
  existingMembers,
  existingVendorMobiles,
  existingVendorEmails,
  serverFieldErrors,
  onClearServerFieldErrors,
  roles = [],
  onOpenAddRole,
}: TeamMemberDrawerProps) {
  const isEdit = !!editMember;
  const formInitialValues: Partial<TeamMemberFormValues> | undefined = editMember
    ? {
        name: editMember.name,
        designation: editMember.designation,
        email: editMember.email,
        mobile: editMember.mobile,
        displayOrder:
          editMember.displayOrder != null ? String(editMember.displayOrder) : "",
        team: editMember.team ?? "",
        facebookUrl: editMember.facebookUrl ?? "",
        twitterUrl: editMember.twitterUrl ?? "",
        linkedinUrl: editMember.linkedinUrl ?? "",
        portalAccess: !!(editMember.roleIds?.length ?? 0),
        roleIds: editMember.roleIds ?? [],
        sectorIds: editMember.sectorIds ?? [],
      }
    : undefined;
  const formRef = React.useRef<TeamMemberFormHandle>(null);
  const scrollBodyRef = React.useRef<HTMLDivElement | null>(null);

  React.useLayoutEffect(() => {
    if (!open) return;
    scrollBodyRef.current?.scrollTo(0, 0);
  }, [open, editMember?.id, addFormKey, editFormKey]);

  React.useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  React.useEffect(() => {
    if (!open) return;
    const mainEl = document.getElementById("dashboard-main-scroll");
    const originalBody = document.body.style.overflow;
    const originalHtml = document.documentElement.style.overflow;
    const originalMain = mainEl?.style.overflow ?? "";
    document.body.style.overflow = "hidden";
    document.documentElement.style.overflow = "hidden";
    if (mainEl) mainEl.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = originalBody;
      document.documentElement.style.overflow = originalHtml;
      if (mainEl) mainEl.style.overflow = originalMain;
    };
  }, [open]);

  return (
    <Portal>
      <div
        className={cn(
          "fixed inset-0 z-50",
          open ? "pointer-events-auto" : "pointer-events-none"
        )}
        aria-hidden={!open}
      >
        <div
          className={cn(
            "absolute inset-0 bg-black/50 transition-opacity duration-300",
            open ? "opacity-100" : "opacity-0"
          )}
          onClick={() => {
            if (!isSaving) onClose();
          }}
        />

        <aside
          className={cn(
            "absolute right-0 top-0 flex h-full w-full flex-col border-l border-gray-200 bg-white shadow-xl transition-transform duration-300 ease-in-out dark:border-gray-800 dark:bg-gray-900 sm:w-[450px]",
            open ? "translate-x-0" : "translate-x-full"
          )}
          role="dialog"
          aria-modal="true"
          aria-label={isEdit ? "Edit Team Member" : "Add Team Member"}
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex items-center justify-between px-4 py-3">
            <h2 className="text-lg font-semibold text-gray-800 dark:text-gray-200">
              {isEdit ? "Edit Team Member" : "Add Team Member"}
            </h2>
            <Button variant="icon" aria-label="Close" disabled={isSaving} onClick={onClose}>
              <FiX size={18} />
            </Button>
          </div>

          <div ref={scrollBodyRef} className="flex-1 overflow-y-auto p-4 pt-0">
            <TeamMemberForm
              key={
                editMember
                  ? `edit-${editMember.id}-${editFormKey}`
                  : `add-${addFormKey}`
              }
              ref={formRef}
              initialValues={formInitialValues}
              existingImageUrl={editMember?.imageUrl ?? null}
              existingMembers={existingMembers}
              existingVendorMobiles={existingVendorMobiles}
              existingVendorEmails={existingVendorEmails}
              editingMemberId={editMember?.id ?? null}
              serverFieldErrors={serverFieldErrors}
              onClearServerFieldErrors={onClearServerFieldErrors}
              roles={roles}
              onOpenAddRole={onOpenAddRole}
              disabled={isSaving}
              onSubmit={(values) => {
                onSave(values);
              }}
            />
          </div>

          <div className="border-t border-gray-100 px-4 py-5 dark:border-gray-800">
            <div className="flex justify-end gap-2">
              <Button
                variant="outline"
                disabled={isSaving}
                onClick={onClose}
              >
                Cancel
              </Button>
              <Button
                variant="primary"
                disabled={isSaving}
                onClick={() => formRef.current?.submit()}
              >
                {isSaving ? "Saving…" : "Save"}
              </Button>
            </div>
          </div>
        </aside>
      </div>
    </Portal>
  );
}

