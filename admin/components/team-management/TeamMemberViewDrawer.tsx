"use client";

import * as React from "react";
import axios from "axios";
import * as ReactDOM from "react-dom";
import { useRouter } from "next/navigation";
import { FiX } from "react-icons/fi";
import { toast } from "@/lib/toast";
import { cn } from "@/lib/cn";
import { Button } from "@/components/ui/Button";
import {
  api,
  clearStoredTokens,
  getStoredToken,
  setAuthToken,
} from "@/lib/api";
import { formatApiError } from "@/lib/formatApiError";
import { parseTeamMemberDetailResponse } from "@/lib/teamMemberCreate";

export type TeamMemberView = {
  id: string;
  name: string;
  designation: string;
  email: string;
  mobile: string;
  displayOrder?: number;
  team?: string;
  status: boolean;
  imageUrl?: string | null;
  facebookUrl?: string;
  twitterUrl?: string;
  linkedinUrl?: string;
};

type TeamMemberViewDrawerProps = {
  open: boolean;
  /** Loads full detail from GET /admin/team-member/{id} when the drawer opens. */
  memberId: string | null;
  onClose: () => void;
};

const labelClassName = "block text-sm font-medium text-gray-700 dark:text-gray-300";
const valueClassName =
  "h-10 w-full rounded-lg border border-gray-200 bg-gray-50 px-3 py-2 text-sm text-gray-900 dark:border-gray-700 dark:bg-gray-800/50 dark:text-gray-100 min-h-10 flex items-center justify-start text-left break-words";

function Portal({ children }: { children: React.ReactNode }) {
  const [mounted, setMounted] = React.useState(false);
  React.useEffect(() => setMounted(true), []);
  if (!mounted) return null;
  return ReactDOM.createPortal(children, document.body);
}

export function TeamMemberViewDrawer({
  open,
  memberId,
  onClose,
}: TeamMemberViewDrawerProps) {
  const router = useRouter();
  const [member, setMember] = React.useState<TeamMemberView | null>(null);
  const [loading, setLoading] = React.useState(false);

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
    const original = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = original;
    };
  }, [open]);

  React.useEffect(() => {
    if (!open || !memberId?.trim()) {
      setMember(null);
      setLoading(false);
      return;
    }

    const id = memberId.trim();
    let cancelled = false;
    setLoading(true);
    setMember(null);

    (async () => {
      const token = getStoredToken();
      try {
        const { data } = await api.get<unknown>(
          `/admin/team-member/${encodeURIComponent(id)}`,
          token ? { headers: { Authorization: `Bearer ${token}` } } : undefined
        );
        if (cancelled) return;
        const parsed = parseTeamMemberDetailResponse(data);
        if (parsed) {
          setMember({
            id: parsed.id,
            name: parsed.name,
            designation: parsed.designation,
            email: parsed.email,
            mobile: parsed.mobile,
            status: parsed.status,
            imageUrl: parsed.imageUrl,
            facebookUrl: parsed.facebookUrl,
            twitterUrl: parsed.twitterUrl,
            linkedinUrl: parsed.linkedinUrl,
            displayOrder: parsed.displayOrder,
            team: parsed.team,
          });
        } else {
          toast.error("Could not read team member details.");
        }
      } catch (err) {
        if (cancelled) return;
        if (axios.isAxiosError(err) && err.response?.status === 401) {
          clearStoredTokens();
          setAuthToken(null);
          toast.error("Session expired. Please login again.");
          router.push("/login");
          return;
        }
        if (axios.isAxiosError(err)) {
          toast.error(formatApiError(err));
        } else {
          toast.error("Could not load team member.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [open, memberId, router]);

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
          onClick={onClose}
        />

        <aside
          className={cn(
            "absolute right-0 top-0 flex h-full w-full flex-col border-l border-gray-200 bg-white shadow-xl transition-transform duration-300 ease-in-out dark:border-gray-800 dark:bg-gray-900 sm:w-[450px]",
            open ? "translate-x-0" : "translate-x-full"
          )}
          role="dialog"
          aria-modal="true"
          aria-label="View Team Member"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex items-center justify-between px-4 py-3">
            <h2 className="text-lg font-semibold text-gray-800 dark:text-gray-200">
              View Team Member
            </h2>
            <Button variant="icon" aria-label="Close" onClick={onClose}>
              <FiX size={18} />
            </Button>
          </div>

          <div className="flex-1 overflow-y-auto p-4 pt-0">
            {loading ? (
              <p className="mb-3 text-sm text-gray-500 dark:text-gray-400">
                Loading details…
              </p>
            ) : null}
            <div className="grid gap-3 space-y-3">
              <div className="space-y-1">
                <label className={labelClassName}>Name</label>
                <div className={valueClassName}>{member?.name ?? "—"}</div>
              </div>
              <div className="space-y-1">
                <label className={labelClassName}>Designation</label>
                <div className={valueClassName}>{member?.designation ?? "—"}</div>
              </div>
              <div className="space-y-1">
                <label className={labelClassName}>Email</label>
                <div className={valueClassName}>{member?.email ?? "—"}</div>
              </div>
              <div className="space-y-1">
                <label className={labelClassName}>Mobile</label>
                <div className={valueClassName}>{member?.mobile ?? "—"}</div>
              </div>
              <div className="space-y-1">
                <label className={labelClassName}>Display Order</label>
                <div className={valueClassName}>{member?.displayOrder ?? "—"}</div>
              </div>
              <div className="space-y-1">
                <label className={labelClassName}>Team</label>
                <div className={valueClassName}>{member?.team ?? "—"}</div>
              </div>
              <div className="space-y-1">
                <label className={labelClassName}>Status</label>
                <div className={valueClassName}>
                  {member ? (member.status ? "Active" : "Inactive") : "—"}
                </div>
              </div>
              <div className="space-y-1">
                <label className={labelClassName}>
                  Image (For better view upload 270x400px)
                </label>
                <div className="flex min-h-10 w-full items-center justify-start rounded-lg border border-gray-200 bg-gray-50 px-3 py-2 text-left dark:border-gray-700 dark:bg-gray-800/50">
                  {member?.imageUrl ? (
                    <img
                      src={member.imageUrl}
                      alt=""
                      className="max-h-24 rounded-lg object-contain"
                    />
                  ) : (
                    <span className="text-sm text-gray-500 dark:text-gray-400">—</span>
                  )}
                </div>
              </div>
              <div className="space-y-1">
                <label className={labelClassName}>Facebook URL</label>
                <div className={valueClassName}>{member?.facebookUrl ?? "—"}</div>
              </div>
              <div className="space-y-1">
                <label className={labelClassName}>Twitter URL</label>
                <div className={valueClassName}>{member?.twitterUrl ?? "—"}</div>
              </div>
              <div className="space-y-1">
                <label className={labelClassName}>LinkedIn URL</label>
                <div className={valueClassName}>{member?.linkedinUrl ?? "—"}</div>
              </div>
            </div>
          </div>

          <div className="border-t border-gray-100 px-4 py-3 dark:border-gray-800">
            <div className="flex justify-end">
              <Button variant="outline" onClick={onClose}>
                Close
              </Button>
            </div>
          </div>
        </aside>
      </div>
    </Portal>
  );
}
