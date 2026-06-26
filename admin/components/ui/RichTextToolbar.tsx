"use client";

import * as React from "react";
import {
  FiAlignCenter,
  FiAlignLeft,
  FiAlignRight,
  FiBold,
  FiCode,
  FiHelpCircle,
  FiImage,
  FiItalic,
  FiLink,
  FiList,
  FiMenu,
  FiTable,
  FiUnderline,
  FiVideo,
} from "react-icons/fi";
import TablePicker from "./TablePicker";
import { Tooltip } from "./Tooltip";

type ToolbarAction =
  | "magic"
  | "bold"
  | "underline"
  | "italic"
  | "highlight"
  | "align-left"
  | "align-center"
  | "align-right"
  | "bullet-list"
  | "numbered-list"
  | "table"
  | "link"
  | "image"
  | "video"
  | "clear"
  | "code"
  | "help";

type StyleBlockOption =
  | "normal"
  | "blockquote"
  | "code"
  | "h1"
  | "h2"
  | "h3"
  | "h4"
  | "h5"
  | "h6";

type RichTextToolbarProps = {
  activeActions: Set<ToolbarAction>;
  onAction: (action: ToolbarAction) => void;
  isCodeView: boolean;
  onToggleCodeView: () => void;
  /** When false, hides the Code View (`<>`) toolbar button (e.g. admin URN comments). Default: true. */
  showCodeViewToggle?: boolean;
  /** Toolbar buttons to hide (e.g. table, link, code). */
  hiddenToolbarActions?: ReadonlyArray<ToolbarAction>;
  onBeforeOpenTablePicker: () => void;
  onInsertTable: (rows: number, cols: number) => void;
  onClearTable: () => void;
  canClearTable: boolean;
};

function ToolbarButton({
  active,
  label,
  onAction,
  children,
}: {
  active?: boolean;
  label: string;
  onAction: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      onMouseDown={(event) => {
        event.preventDefault();
        onAction();
      }}
      className={`inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded border text-[13px] text-black transition-colors dark:text-black ${
        active
          ? "border-gray-300 bg-gray-200"
          : "border-transparent bg-transparent hover:bg-gray-200"
      }`}
    >
      {children}
    </button>
  );
}

export type { ToolbarAction };
export type { StyleBlockOption };

export default function RichTextToolbar({
  activeActions,
  onAction,
  isCodeView,
  onToggleCodeView,
  showCodeViewToggle = true,
  hiddenToolbarActions = [],
  onBeforeOpenTablePicker,
  onInsertTable,
  onClearTable,
  canClearTable,
}: RichTextToolbarProps) {
  const [tablePickerOpen, setTablePickerOpen] = React.useState(false);
  const tableToolbarAnchorRef = React.useRef<HTMLDivElement | null>(null);
  const hiddenActions = React.useMemo(
    () => new Set(hiddenToolbarActions),
    [hiddenToolbarActions]
  );
  const showTable = !hiddenActions.has("table");
  const showLink = !hiddenActions.has("link");
  const showCodeView = showCodeViewToggle && !hiddenActions.has("code");

  return (
    <div className="relative z-[1] flex min-w-0 flex-wrap items-center gap-x-1 gap-y-1 overflow-visible rounded-t-md border border-gray-300 bg-[#f5f5f5] px-2 py-1">
      <Tooltip content="Bold" side="bottom">
        <ToolbarButton
          label="Bold"
          active={activeActions.has("bold")}
          onAction={() => onAction("bold")}
        >
          <FiBold size={13} />
        </ToolbarButton>
      </Tooltip>
      <Tooltip content="Underline" side="bottom">
        <ToolbarButton
          label="Underline"
          active={activeActions.has("underline")}
          onAction={() => onAction("underline")}
        >
          <FiUnderline size={13} />
        </ToolbarButton>
      </Tooltip>
      <Tooltip content="Italic" side="bottom">
        <ToolbarButton
          label="Italic"
          active={activeActions.has("italic")}
          onAction={() => onAction("italic")}
        >
          <FiItalic size={13} />
        </ToolbarButton>
      </Tooltip>

      <Tooltip content="Align Left" side="bottom">
        <ToolbarButton
          label="Align Left"
          active={activeActions.has("align-left")}
          onAction={() => onAction("align-left")}
        >
          <FiAlignLeft size={13} />
        </ToolbarButton>
      </Tooltip>
      <Tooltip content="Align Center" side="bottom">
        <ToolbarButton
          label="Align Center"
          active={activeActions.has("align-center")}
          onAction={() => onAction("align-center")}
        >
          <FiAlignCenter size={13} />
        </ToolbarButton>
      </Tooltip>
      <Tooltip content="Align Right" side="bottom">
        <ToolbarButton
          label="Align Right"
          active={activeActions.has("align-right")}
          onAction={() => onAction("align-right")}
        >
          <FiAlignRight size={13} />
        </ToolbarButton>
      </Tooltip>

      <Tooltip content="Bullet List" side="bottom">
        <ToolbarButton
          label="Bullet List"
          active={activeActions.has("bullet-list")}
          onAction={() => onAction("bullet-list")}
        >
          <FiList size={13} />
        </ToolbarButton>
      </Tooltip>
      <Tooltip content="Numbered List" side="bottom">
        <ToolbarButton
          label="Numbered List"
          active={activeActions.has("numbered-list")}
          onAction={() => onAction("numbered-list")}
        >
          <FiMenu size={13} />
        </ToolbarButton>
      </Tooltip>

      {showTable ? (
        <div ref={tableToolbarAnchorRef} className="relative">
          <Tooltip content="Table" side="bottom">
            <ToolbarButton
              label="Table"
              active={tablePickerOpen}
              onAction={() => {
                onBeforeOpenTablePicker();
                setTablePickerOpen((prev) => !prev);
              }}
            >
              <FiTable size={13} />
            </ToolbarButton>
          </Tooltip>
          <TablePicker
            open={tablePickerOpen}
            anchorRef={tableToolbarAnchorRef}
            onClose={() => setTablePickerOpen(false)}
            onSelect={(rows, cols) => {
              onInsertTable(rows, cols);
            }}
            onClearTable={onClearTable}
            canClearTable={canClearTable}
          />
        </div>
      ) : null}
      {showLink ? (
        <Tooltip content="Link" side="bottom">
          <ToolbarButton
            label="Link"
            active={activeActions.has("link")}
            onAction={() => onAction("link")}
          >
            <FiLink size={13} />
          </ToolbarButton>
        </Tooltip>
      ) : null}
      {showCodeView ? (
        <Tooltip content="Code View" side="bottom">
          <ToolbarButton
            label="Code View"
            active={isCodeView}
            onAction={onToggleCodeView}
          >
            <FiCode size={13} />
          </ToolbarButton>
        </Tooltip>
      ) : null}
      <Tooltip content="Help" side="bottom">
        <ToolbarButton
          label="Help"
          active={activeActions.has("help")}
          onAction={() => onAction("help")}
        >
          <FiHelpCircle size={13} />
        </ToolbarButton>
      </Tooltip>
    </div>
  );
}
