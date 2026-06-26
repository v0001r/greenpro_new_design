import { Check } from "lucide-react";
import { cn } from "@/lib/utils";
import { portalIos } from "@/lib/portal-ui-classes";
import {
  getModuleActionDescription,
  type PermissionAction,
  type PermissionModule,
} from "@/lib/admin-rbac";

const ACTION_LABELS: Record<PermissionAction, string> = {
  add: "Add",
  update: "Update",
  delete: "Delete",
};

const ACTION_ORDER: PermissionAction[] = ["add", "update", "delete"];

interface PermissionMatrixCardProps {
  module: PermissionModule;
  permissions: PermissionAction[];
  onToggleAction: (moduleId: string, action: PermissionAction) => void;
  onSelectRow: () => void;
  onClearRow: () => void;
}

export function PermissionMatrixCard({
  module,
  permissions,
  onToggleAction,
  onSelectRow,
  onClearRow,
}: PermissionMatrixCardProps) {
  const selected = permissions.length;
  const total = module.actions.length;
  const allSelected = total > 0 && selected === total;

  return (
    <div className={cn(portalIos.permissionModuleCard, "overflow-hidden p-0")}>
      <div className="flex items-center justify-between gap-3 border-b border-black/[0.06] bg-[#FAFAFA]/80 px-4 py-3.5">
        <div className="min-w-0">
          <h4 className="text-[15px] font-semibold text-[#1C1C1E]">{module.label}</h4>
          {total > 0 && (
            <p className="mt-0.5 text-[12px] text-[#8E8E93]">
              {selected} of {total} selected
            </p>
          )}
        </div>
        <button
          type="button"
          onClick={allSelected ? onClearRow : onSelectRow}
          className={cn(
            "shrink-0 rounded-full px-3.5 py-1.5 text-[13px] font-semibold transition-all duration-200",
            allSelected
              ? "border border-black/[0.08] bg-white text-[#8E8E93] shadow-[0_1px_2px_rgba(0,0,0,0.04)] hover:bg-[#FAFAFA]"
              : "bg-[#15803D] text-white shadow-[0_2px_8px_rgba(21,128,61,0.25)] hover:bg-[#166534]"
          )}
        >
          {allSelected ? "Clear" : "Select all"}
        </button>
      </div>

      <div className="space-y-3 bg-white p-4">
        {ACTION_ORDER.filter((a) => module.actions.includes(a)).map((action) => (
          <PermissionItemCard
            key={action}
            label={`${ACTION_LABELS[action]} — ${module.label}`}
            description={getModuleActionDescription(module.id, action)}
            checked={permissions.includes(action)}
            onToggle={() => onToggleAction(module.id, action)}
          />
        ))}
      </div>
    </div>
  );
}

function PermissionItemCard({
  label,
  description,
  checked,
  onToggle,
}: {
  label: string;
  description?: string;
  checked: boolean;
  onToggle: () => void;
}) {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={checked}
      onClick={onToggle}
      className={cn(
        portalIos.permissionItemCard,
        "flex w-full items-start gap-3 p-4 text-left transition-all duration-200",
        "hover:shadow-[0_2px_4px_rgba(0,0,0,0.05),0_8px_20px_-6px_rgba(0,0,0,0.1)]",
        checked && "ring-[#15803D]/25 shadow-[0_2px_8px_rgba(21,128,61,0.12)]"
      )}
    >
      <span
        className={cn(
          "mt-0.5 flex h-[20px] w-[20px] shrink-0 items-center justify-center rounded-[6px] border-2 transition-all duration-200",
          checked
            ? "border-[#15803D] bg-[#15803D] text-white"
            : "border-[#D1D1D6] bg-white"
        )}
      >
        {checked && <Check className="h-3 w-3 stroke-[3]" />}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-[14px] font-semibold leading-snug text-[#1C1C1E]">{label}</span>
        {description && (
          <span className="mt-1 block text-[13px] leading-snug text-[#8E8E93]">{description}</span>
        )}
      </span>
    </button>
  );
}
