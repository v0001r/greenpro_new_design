"use client";

import type { LucideIcon } from "lucide-react";
import RichTextEditor from "@/components/ui/RichTextEditor";
import type { ToolbarAction } from "@/components/ui/RichTextToolbar";
import { SummitBoundedTextField } from "@/components/summit/SummitBoundedTextField";
import { FieldError, FieldHelp, FieldLabel, SectionCard } from "@/components/summit/SectionCard";
import type { SummitRichText } from "@/lib/summit.types";
import { cn } from "@/lib/cn";

type SummitRichTextSectionProps = {
  cardTitle: string;
  description: string;
  icon: LucideIcon;
  sharpEdges?: boolean;
  onSave?: () => void;
  value: SummitRichText;
  onChange: (next: SummitRichText) => void;
  editorKey: string;
  titleHelp?: string;
  contentHelp?: string;
  stripImages: (html: string) => string;
  fieldErrorPrefix: string;
  fieldErrors?: Record<string, string>;
  onClearFieldError?: (key: string) => void;
  hiddenToolbarActions?: ToolbarAction[];
  showCodeViewToggle?: boolean;
};

export function SummitRichTextSection({
  cardTitle,
  description,
  icon: Icon,
  sharpEdges = false,
  onSave,
  value,
  onChange,
  editorKey,
  titleHelp = "Heading rendered above the rich-text content.",
  contentHelp = "Supports bold, italic, headings, lists and links.",
  stripImages,
  fieldErrorPrefix,
  fieldErrors = {},
  onClearFieldError,
  hiddenToolbarActions,
  showCodeViewToggle = true,
}: SummitRichTextSectionProps) {
  const titleError = fieldErrors[`${fieldErrorPrefix}.title`];
  const contentError = fieldErrors[`${fieldErrorPrefix}.content`];
  const shellClass = cn(
    "min-w-0 max-w-full overflow-x-auto border border-gray-300 bg-white p-1 dark:border-gray-700 dark:bg-gray-950",
    sharpEdges ? "rounded-none" : "rounded-lg"
  );

  return (
    <SectionCard
      title={cardTitle}
      description={description}
      icon={<Icon className="h-4 w-4" />}
      sharpEdges={sharpEdges}
      onSave={onSave}
    >
      <SummitBoundedTextField
        label="Section Title"
        required
        requiredMessage="Section title is required."
        value={value.title}
        fieldError={titleError}
        onClearFieldError={() => onClearFieldError?.(`${fieldErrorPrefix}.title`)}
        onChange={(title) => onChange({ ...value, title })}
        help={titleHelp}
      />
      <div>
        <FieldLabel required>Content</FieldLabel>
        <div className={shellClass} aria-invalid={contentError ? true : undefined}>
          <RichTextEditor
            key={editorKey}
            pasteAsPlainText
            showCodeViewToggle={showCodeViewToggle}
            hiddenToolbarActions={hiddenToolbarActions}
            value={value.content}
            onChange={(val) => {
              onClearFieldError?.(`${fieldErrorPrefix}.content`);
              onChange({ ...value, content: stripImages(val ?? "") });
            }}
            className="w-full max-w-full"
          />
        </div>
        {contentError ? <FieldError>{contentError}</FieldError> : <FieldHelp>{contentHelp}</FieldHelp>}
      </div>
    </SectionCard>
  );
}
