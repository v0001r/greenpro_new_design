"use client";

import type { LucideIcon } from "lucide-react";
import { Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/input";
import { SummitBoundedTextField } from "@/components/summit/SummitBoundedTextField";
import { EmptyHint, FieldError, FieldLabel, SectionCard } from "@/components/summit/SectionCard";
import { ReorderableItem, moveListItem } from "@/components/summit/ReorderableItem";
import { summitUid, type SummitTextRow } from "@/lib/summit.types";
import { cn } from "@/lib/cn";

type SummitBulletSectionProps = {
  cardTitle: string;
  description: string;
  icon: LucideIcon;
  sharpEdges?: boolean;
  onSave?: () => void;
  sectionTitle: string;
  onSectionTitleChange: (title: string) => void;
  items: SummitTextRow[];
  onItemsChange: (items: SummitTextRow[]) => void;
  titleHelp?: string;
  addLabel?: string;
  rowPlaceholder?: string;
  rowLabel?: string;
  rowLabelRequired?: boolean;
  emptyLabel?: string;
  sectionTitleError?: string;
  onClearSectionTitleError?: () => void;
  itemErrorPrefix?: string;
  fieldErrors?: Record<string, string>;
  onClearItemError?: (key: string) => void;
  /** When set, trash opens confirmation in the parent instead of removing immediately. */
  onRemoveItem?: (item: SummitTextRow, index: number) => void;
};

export function SummitBulletSection({
  cardTitle,
  description,
  icon: Icon,
  sharpEdges = false,
  onSave,
  sectionTitle,
  onSectionTitleChange,
  items,
  onItemsChange,
  titleHelp = "Heading above the list.",
  addLabel = "Add Item",
  rowPlaceholder = "Enter text",
  rowLabel,
  rowLabelRequired = false,
  emptyLabel = "No items yet.",
  sectionTitleError,
  onClearSectionTitleError,
  itemErrorPrefix,
  fieldErrors = {},
  onClearItemError,
  onRemoveItem,
}: SummitBulletSectionProps) {
  const rowClass = cn(
    "flex items-center gap-2 border border-gray-200 bg-white p-2 dark:border-gray-700 dark:bg-gray-900",
    sharpEdges ? "rounded-none" : "rounded-lg"
  );

  const addItem = () => {
    onItemsChange([...items, { id: summitUid(), sortOrder: items.length, text: "" }]);
  };

  return (
    <SectionCard
      title={cardTitle}
      description={description}
      icon={<Icon className="h-4 w-4" />}
      sharpEdges={sharpEdges}
      onSave={onSave}
      actions={
        <Button
          size="sm"
          variant="outline"
          className="gap-1.5 border-[#3d6b4f] text-[#3d6b4f]"
          onClick={addItem}
        >
          <Plus className="h-3.5 w-3.5" /> {addLabel}
        </Button>
      }
    >
      <SummitBoundedTextField
        label="Section Title"
        required
        requiredMessage="Section title is required."
        value={sectionTitle}
        fieldError={sectionTitleError}
        onClearFieldError={onClearSectionTitleError}
        onChange={onSectionTitleChange}
        help={titleHelp}
      />
      <div className="space-y-2">
        {items.map((item, idx) => {
          const itemErrorKey = itemErrorPrefix ? `${itemErrorPrefix}.${item.id}.text` : "";
          const itemError = itemErrorKey ? fieldErrors[itemErrorKey] : undefined;

          return (
            <ReorderableItem
              key={item.id}
              disableUp={idx === 0}
              disableDown={idx === items.length - 1}
              onMoveUp={() => onItemsChange(moveListItem(items, idx, idx - 1))}
              onMoveDown={() => onItemsChange(moveListItem(items, idx, idx + 1))}
            >
              <div>
                {rowLabel ? (
                  <FieldLabel required={rowLabelRequired} className="mb-1">
                    {rowLabel} {items.length > 1 ? `#${idx + 1}` : ""}
                  </FieldLabel>
                ) : null}
                <div className={rowClass}>
                  {!rowLabel ? <span className="text-xs text-gray-500">{idx + 1}.</span> : null}
                  <Input
                    value={item.text}
                    placeholder={rowPlaceholder}
                    onChange={(e) => {
                      if (itemErrorKey) onClearItemError?.(itemErrorKey);
                      onItemsChange(
                        items.map((x) => (x.id === item.id ? { ...x, text: e.target.value } : x))
                      );
                    }}
                    aria-invalid={itemError ? true : undefined}
                    className="border-0 shadow-none focus-visible:ring-0"
                  />
                  <Button
                    variant="icon"
                    className="text-red-600"
                    onClick={() => {
                      if (onRemoveItem) {
                        onRemoveItem(item, idx);
                        return;
                      }
                      onItemsChange(items.filter((x) => x.id !== item.id));
                    }}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
                {itemError ? <FieldError>{itemError}</FieldError> : null}
              </div>
            </ReorderableItem>
          );
        })}
      </div>
      {items.length === 0 ? <EmptyHint sharpEdges={sharpEdges} label={emptyLabel} /> : null}
    </SectionCard>
  );
}
