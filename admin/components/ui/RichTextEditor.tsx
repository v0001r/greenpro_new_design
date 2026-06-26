"use client";

import * as React from "react";
import { FiUploadCloud } from "react-icons/fi";
import { ConfirmActionModal } from "@/components/ui/ConfirmActionModal";
import RichTextToolbar, {
  type ToolbarAction,
  type StyleBlockOption,
} from "./RichTextToolbar";

type RichTextEditorProps = {
  value: string;
  onChange: (next: string) => void;
  placeholder?: string;
  className?: string;
  /** When true, pasted images are kept (inline/data URLs). Default strips pasted imgs (article-style). */
  preservePasteImages?: boolean;
  /** When true, paste content as plain text to avoid external formatting/styles. */
  pasteAsPlainText?: boolean;
  /** When false, hides Code View in the toolbar and keeps WYSIWYG only (admin URN comments). Default: true. */
  showCodeViewToggle?: boolean;
  /** Toolbar buttons to hide (e.g. table, link, code). */
  hiddenToolbarActions?: ToolbarAction[];
};

const INLINE_TAG_BY_ACTION: Partial<Record<ToolbarAction, keyof HTMLElementTagNameMap>> =
  {
    bold: "strong",
    italic: "em",
    underline: "u",
  };

const HELP_SHORTCUTS: Array<{ key: string; description: string }> = [
  { key: "ESC", description: "Escape" },
  { key: "ENTER", description: "Insert Paragraph" },
  { key: "CTRL+Z", description: "Undo the last command" },
  { key: "CTRL+Y", description: "Redo the last command" },
  { key: "TAB", description: "Tab" },
  { key: "SHIFT+TAB", description: "Untab" },
  { key: "CTRL+B", description: "Set a bold style" },
  { key: "CTRL+I", description: "Set a italic style" },
  { key: "CTRL+U", description: "Set a underline style" },
  { key: "CTRL+SHIFT+L", description: "Set left align" },
  { key: "CTRL+SHIFT+E", description: "Set center align" },
  { key: "CTRL+SHIFT+R", description: "Set right align" },
  { key: "CTRL+SHIFT+NUM7", description: "Toggle unordered list" },
  { key: "CTRL+SHIFT+NUM8", description: "Toggle ordered list" },
  { key: "CTRL+K", description: "Show Link Dialog" },
];

function isInlineNode(node: Node, tagName: string) {
  if (!(node instanceof HTMLElement)) return false;
  return node.tagName.toLowerCase() === tagName.toLowerCase();
}

function getSelectedTextNodes(range: Range): Text[] {
  const root = range.commonAncestorContainer;
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const textNodes: Text[] = [];

  let current: Node | null = walker.currentNode;
  while (current) {
    if (current.nodeType === Node.TEXT_NODE) {
      const textNode = current as Text;
      if (range.intersectsNode(textNode) && textNode.nodeValue?.trim()) {
        textNodes.push(textNode);
      }
    }
    current = walker.nextNode();
  }

  return textNodes;
}

function saveRangeFromSelection(editor: HTMLElement): Range | null {
  const selection = window.getSelection();
  if (!selection || selection.rangeCount === 0) return null;
  const currentRange = selection.getRangeAt(0);
  if (!editor.contains(currentRange.commonAncestorContainer)) return null;
  return currentRange.cloneRange();
}

function placeCursorInside(node: Node) {
  const range = document.createRange();
  range.selectNodeContents(node);
  range.collapse(false);
  const selection = window.getSelection();
  if (!selection) return;
  selection.removeAllRanges();
  selection.addRange(range);
}

function unwrapTagFromTextNode(textNode: Text, tagName: string) {
  const parent = textNode.parentElement;
  if (!parent || parent.tagName.toLowerCase() !== tagName) return false;
  const grandParent = parent.parentNode;
  if (!grandParent) return false;
  grandParent.insertBefore(textNode, parent);
  // Preserve comment bookmark nodes used for selection restoration.
  if (!parent.firstChild) {
    parent.remove();
  }
  return true;
}

function findClosestTag(node: Node, tagName: string, stopAt: HTMLElement): HTMLElement | null {
  let current: Node | null = node;
  while (current && current !== stopAt) {
    if (
      current instanceof HTMLElement &&
      current.tagName.toLowerCase() === tagName.toLowerCase()
    ) {
      return current;
    }
    current = current.parentNode;
  }
  return null;
}

/** Browser execCommand(underline) often uses span + inline style instead of <u>. */
function spanHasUnderlineDecoration(span: HTMLElement): boolean {
  const line = (span.style.textDecorationLine || "").toLowerCase();
  const all = (span.style.textDecoration || "").toLowerCase();
  return line.includes("underline") || all.includes("underline");
}

function elementShowsUnderline(el: HTMLElement): boolean {
  if (el.tagName.toLowerCase() === "u") return true;
  if (el.tagName.toLowerCase() === "span") return spanHasUnderlineDecoration(el);
  return false;
}

/** Closest <u> or execCommand underline span wrapping this node. */
function findUnderlineAncestor(node: Node, editor: HTMLElement): HTMLElement | null {
  let cur: Node | null = node;
  while (cur && cur !== editor) {
    if (cur instanceof HTMLElement) {
      const t = cur.tagName.toLowerCase();
      if (t === "u") return cur;
      if (t === "span" && spanHasUnderlineDecoration(cur)) return cur;
    }
    cur = cur.parentNode;
  }
  return null;
}

/** Snapshot before extractContents — detects underline present in the selection clone. */
function fragmentContainsUnderlineMarkup(frag: DocumentFragment): boolean {
  const holder = document.createElement("div");
  holder.appendChild(frag.cloneNode(true));
  if (holder.querySelector("u")) return true;
  return [...holder.querySelectorAll("span")].some(
    (s) => s instanceof HTMLElement && spanHasUnderlineDecoration(s),
  );
}

function elementSubtreeContainsUnderlineMarkup(el: HTMLElement): boolean {
  if (el.tagName.toLowerCase() === "u") return true;
  if (el.tagName.toLowerCase() === "span" && spanHasUnderlineDecoration(el)) return true;
  return Boolean(
    el.querySelector("u") ||
      [...el.querySelectorAll("span")].some(
        (s) => s instanceof HTMLElement && spanHasUnderlineDecoration(s),
      ),
  );
}

/** extractContents() can drop <u> / styled spans; re-wrap plain remaining nodes when underline was present. */
function ensureUnderlineWrapperIfStripped(container: HTMLElement, hadUnderline: boolean): void {
  if (!hadUnderline || elementSubtreeContainsUnderlineMarkup(container)) return;
  const u = document.createElement("u");
  while (container.firstChild) u.appendChild(container.firstChild);
  container.appendChild(u);
}

function unwrapElementPreserveChildren(element: HTMLElement) {
  const parent = element.parentNode;
  if (!parent) return;
  while (element.firstChild) {
    parent.insertBefore(element.firstChild, element);
  }
  parent.removeChild(element);
}

/** Document depth from `el` up to but not including `stopAt` (number of parent hops). */
function depthBelowAncestor(el: HTMLElement, stopAt: HTMLElement): number {
  let d = 0;
  let n: Node | null = el;
  while (n && n !== stopAt) {
    d += 1;
    n = n.parentNode;
  }
  return d;
}

type SelectionBookmarkPair = { start: Comment; end: Comment };

/** Survives DOM unwraps that detach Range boundary nodes (e.g. removing `span[data-gp-align]`). */
function insertSelectionBookmarks(range: Range): SelectionBookmarkPair {
  const start = document.createComment("gp-rte-sel");
  const end = document.createComment("gp-rte-sel");
  const atEnd = range.cloneRange();
  atEnd.collapse(false);
  atEnd.insertNode(end);
  const atStart = range.cloneRange();
  atStart.collapse(true);
  atStart.insertNode(start);
  return { start, end };
}

function restoreSelectionBetweenBookmarks(
  editor: HTMLElement,
  bookmarks: SelectionBookmarkPair,
  selection: Selection,
): Range | null {
  const { start, end } = bookmarks;
  if (!start.parentNode || !end.parentNode || !editor.contains(start) || !editor.contains(end)) {
    start.remove();
    end.remove();
    return null;
  }
  const restored = document.createRange();
  restored.setStartAfter(start);
  restored.setEndBefore(end);
  start.remove();
  end.remove();
  if (!editor.contains(restored.commonAncestorContainer)) return null;
  selection.removeAllRanges();
  selection.addRange(restored);
  return restored;
}

/** Spans fully covered by `range`; deepest first (used for list toggles, conservative unwrap). */
function collectFullyCoveredAlignSpans(range: Range, editor: HTMLElement): HTMLElement[] {
  const spans = Array.from(editor.querySelectorAll("span[data-gp-align='1']")).filter(
    (span): span is HTMLElement => {
      if (!(span instanceof HTMLElement)) return false;
      try {
        if (!editor.contains(span)) return false;
        if (!range.intersectsNode(span)) return false;
        return rangeCoversEntireNodeContents(span, range);
      } catch {
        return false;
      }
    },
  );
  spans.sort((a, b) => depthBelowAncestor(b, editor) - depthBelowAncestor(a, editor));
  return spans;
}

/**
 * Any gp-align span touched by the selection (deepest first). Used when applying toolbar
 * alignment so mixed inline alignments clear on the first click even when the selection
 * only partially overlaps a wrapper (full-cover-only left old spans and required a second click).
 */
function collectIntersectingAlignSpans(range: Range, editor: HTMLElement): HTMLElement[] {
  const spans = Array.from(editor.querySelectorAll("span[data-gp-align='1']")).filter(
    (span): span is HTMLElement => {
      if (!(span instanceof HTMLElement)) return false;
      try {
        if (!editor.contains(span)) return false;
        return range.intersectsNode(span);
      } catch {
        return false;
      }
    },
  );
  spans.sort((a, b) => depthBelowAncestor(b, editor) - depthBelowAncestor(a, editor));
  return spans;
}

function unwrapAlignSpans(spans: HTMLElement[]): void {
  for (const span of spans) {
    if (!span.parentNode) continue;
    unwrapElementPreserveChildren(span);
  }
}

function wrapRangeWithTag(range: Range, tagName: keyof HTMLElementTagNameMap) {
  if (range.collapsed) {
    const wrapper = document.createElement(tagName);
    wrapper.appendChild(document.createTextNode("\u200B"));
    range.insertNode(wrapper);
    placeCursorInside(wrapper);
    return;
  }

  const extracted = range.extractContents();
  const wrapper = document.createElement(tagName);
  wrapper.appendChild(extracted);
  range.insertNode(wrapper);

  const selection = window.getSelection();
  if (!selection) return;
  const nextRange = document.createRange();
  nextRange.selectNodeContents(wrapper);
  selection.removeAllRanges();
  selection.addRange(nextRange);
}

function insertTableAtRange(range: Range, rows: number, cols: number) {
  const table = document.createElement("table");
  table.style.width = "100%";
  table.style.borderCollapse = "collapse";
  table.style.margin = "8px 0";
  table.style.tableLayout = "auto";

  for (let row = 0; row < rows; row += 1) {
    const tr = document.createElement("tr");
    for (let col = 0; col < cols; col += 1) {
      const td = document.createElement("td");
      td.style.border = "1px solid #000000";
      td.style.padding = "6px";
      td.appendChild(document.createElement("br"));
      tr.appendChild(td);
    }
    table.appendChild(tr);
  }

  range.deleteContents();
  range.insertNode(table);

  const firstCell = table.querySelector("td");
  if (firstCell) {
    const cursorRange = document.createRange();
    cursorRange.selectNodeContents(firstCell);
    cursorRange.collapse(true);
    const selection = window.getSelection();
    if (selection) {
      selection.removeAllRanges();
      selection.addRange(cursorRange);
    }
  }
}

function findClosestTable(node: Node | null, stopAt: HTMLElement): HTMLTableElement | null {
  let current = node;
  while (current && current !== stopAt) {
    if (current instanceof HTMLTableElement) return current;
    current = current.parentNode;
  }
  return null;
}

function getClosestElementNode(node: Node | null, stopAt: HTMLElement): HTMLElement | null {
  let current: Node | null = node;
  while (current && current !== stopAt) {
    if (current instanceof HTMLElement) return current;
    current = current.parentNode;
  }
  return null;
}

function getNearestBlockElement(node: Node | null, stopAt: HTMLElement): HTMLElement | null {
  let current: Node | null = node;
  while (current && current !== stopAt) {
    if (
      current instanceof HTMLElement &&
      /^(p|div|li|blockquote|h1|h2|h3|h4|h5|h6|pre)$/i.test(current.tagName)
    ) {
      return current;
    }
    current = current.parentNode;
  }
  return stopAt;
}

function hasNonZeroRangeIntersection(range: Range, node: Node): boolean {
  try {
    const nodeRange = document.createRange();
    nodeRange.selectNodeContents(node);
    // Exclude pure boundary-touch matches; require real overlap.
    return (
      range.compareBoundaryPoints(Range.END_TO_START, nodeRange) > 0 &&
      range.compareBoundaryPoints(Range.START_TO_END, nodeRange) < 0
    );
  } catch {
    return false;
  }
}

/** Like {@link hasNonZeroRangeIntersection} but falls back to intersectsNode so leaf blocks are not missed at edges. */
function blockMeaningfullyIntersectsRange(range: Range, el: HTMLElement): boolean {
  if (hasNonZeroRangeIntersection(range, el)) return true;
  try {
    return range.intersectsNode(el);
  } catch {
    return false;
  }
}

function rangeHasMeaningfulSelection(range: Range): boolean {
  const s = (range.toString() ?? "").replace(/[\u200B-\u200D\uFEFF]/g, "").trim();
  if (s.length > 0) return true;
  const probe = document.createElement("div");
  probe.appendChild(range.cloneContents());
  return Boolean(probe.querySelector("img,video,iframe,table"));
}

/** Semantic blocks; div wrappers that contain these are ignored for leaf detection. */
const SEMANTIC_BLOCK_SELECTOR =
  "p, li, blockquote, h1, h2, h3, h4, h5, h6, pre";

/** Block-level nodes under the editor that intersect the range (innermost only). */
function getIntersectedLeafBlocks(editor: HTMLElement, range: Range): HTMLElement[] {
  const candidates = Array.from(
    editor.querySelectorAll(`${SEMANTIC_BLOCK_SELECTOR}, div`),
  ).filter((el): el is HTMLElement => {
    if (!(el instanceof HTMLElement)) return false;
    if (!blockMeaningfullyIntersectsRange(range, el)) return false;
    // Treat div as a paragraph only when it does not wrap semantic blocks that
    // also intersect the selection (e.g. pasted <div><p>…</p></div> → use <p>).
    if (el.tagName.toLowerCase() === "div") {
      const innerBlocks = el.querySelectorAll(SEMANTIC_BLOCK_SELECTOR);
      const innerIntersects = Array.from(innerBlocks).some((inner) =>
        blockMeaningfullyIntersectsRange(range, inner as HTMLElement),
      );
      if (innerIntersects) return false;
    }
    return true;
  });

  return candidates.filter(
    (el) => !candidates.some((other) => other !== el && other.contains(el)),
  );
}

function fragmentHasMeaningfulContent(fragment: DocumentFragment): boolean {
  const text = (fragment.textContent ?? "").replace(/[\u00A0\u200B]/g, " ").trim();
  if (text.length > 0) return true;
  const container = document.createElement("div");
  container.appendChild(fragment.cloneNode(true));
  return Boolean(container.querySelector("img,video,iframe,table,ul,ol,br"));
}

function cloneBlockShell(block: HTMLElement): HTMLElement {
  const cloned = block.cloneNode(false) as HTMLElement;
  return cloned;
}

function rangeCoversEntireNodeContents(node: Node, range: Range): boolean {
  const inner = document.createRange();
  inner.selectNodeContents(node);
  return (
    range.compareBoundaryPoints(Range.START_TO_START, inner) <= 0 &&
    range.compareBoundaryPoints(Range.END_TO_END, inner) >= 0
  );
}

/** Intersection of `range` with the contents of `block` (null if no overlap). */
function intersectRangeWithBlockContents(range: Range, block: HTMLElement): Range | null {
  const inner = document.createRange();
  inner.selectNodeContents(block);
  if (range.compareBoundaryPoints(Range.END_TO_START, inner) <= 0) return null;
  if (range.compareBoundaryPoints(Range.START_TO_END, inner) >= 0) return null;

  const out = document.createRange();
  if (range.compareBoundaryPoints(Range.START_TO_START, inner) <= 0) {
    out.setStart(inner.startContainer, inner.startOffset);
  } else {
    out.setStart(range.startContainer, range.startOffset);
  }
  if (range.compareBoundaryPoints(Range.END_TO_END, inner) >= 0) {
    out.setEnd(inner.endContainer, inner.endOffset);
  } else {
    out.setEnd(range.endContainer, range.endOffset);
  }
  return out;
}

/**
 * Inline alignment for a partial selection: wraps the range in a full-width inline-block span.
 * Prefer Range.surroundContents() — extractContents() often splits <u> / styled spans and drops underline.
 */
function wrapRangeWithAlignSpan(
  editor: HTMLElement,
  align: "left" | "center" | "right",
  range: Range,
  selection: Selection,
): boolean {
  if (range.collapsed || !rangeHasMeaningfulSelection(range)) return false;
  if (!editor.contains(range.commonAncestorContainer)) return false;

  try {
    const span = document.createElement("span");
    span.setAttribute("data-gp-align", "1");
    span.setAttribute("data-gp-align-value", align);
    span.style.display = "inline-block";
    span.style.width = "100%";
    span.style.boxSizing = "border-box";
    span.style.textAlign = align;

    try {
      range.surroundContents(span);
    } catch {
      const beforeFrag = range.cloneContents();
      const hadUnderline = fragmentContainsUnderlineMarkup(beforeFrag);
      const contents = range.extractContents();
      span.appendChild(contents);
      ensureUnderlineWrapperIfStripped(span, hadUnderline);
      range.insertNode(span);
    }

    const nextRange = document.createRange();
    nextRange.selectNodeContents(span);
    selection.removeAllRanges();
    selection.addRange(nextRange);
    return true;
  } catch {
    return false;
  }
}

/**
 * Split one block into before | aligned selection | after so only the selected
 * segment gets `textAlign`. Caller should run `unwrapAlignmentWrappersInRange` when needed.
 */
function splitBlockAtRangeForAlignment(
  editor: HTMLElement,
  baseBlock: HTMLElement,
  activeRange: Range,
  align: "left" | "center" | "right",
  selection: Selection,
): boolean {
  if (!baseBlock.parentNode) return false;
  if (!editor.contains(activeRange.commonAncestorContainer)) return false;
  if (activeRange.collapsed || !rangeHasMeaningfulSelection(activeRange)) return false;

  try {
    const beforeRange = document.createRange();
    beforeRange.selectNodeContents(baseBlock);
    beforeRange.setEnd(activeRange.startContainer, activeRange.startOffset);
    const beforeFragment = beforeRange.cloneContents();

    const afterRange = document.createRange();
    afterRange.selectNodeContents(baseBlock);
    afterRange.setStart(activeRange.endContainer, activeRange.endOffset);
    const afterFragment = afterRange.cloneContents();
    // DocumentFragment is emptied when appended to an element; measure before appendChild.
    const beforeHasContent = fragmentHasMeaningfulContent(beforeFragment);
    const afterHasContent = fragmentHasMeaningfulContent(afterFragment);

    const selectedCloneBeforeExtract = activeRange.cloneContents();
    const selectedHadUnderline = fragmentContainsUnderlineMarkup(selectedCloneBeforeExtract);
    const selectedFragment = activeRange.extractContents();

    const beforeBlock = cloneBlockShell(baseBlock);
    beforeBlock.appendChild(beforeFragment);

    const selectedBlock = cloneBlockShell(baseBlock);
    selectedBlock.style.textAlign = align;
    selectedBlock.appendChild(selectedFragment);
    ensureUnderlineWrapperIfStripped(selectedBlock, selectedHadUnderline);

    const afterBlock = cloneBlockShell(baseBlock);
    afterBlock.appendChild(afterFragment);

    const parent = baseBlock.parentNode;
    if (beforeHasContent) {
      parent.insertBefore(beforeBlock, baseBlock);
    }
    parent.insertBefore(selectedBlock, baseBlock);
    if (afterHasContent) {
      parent.insertBefore(afterBlock, baseBlock);
    }
    parent.removeChild(baseBlock);

    const nextRange = document.createRange();
    nextRange.selectNodeContents(selectedBlock);
    selection.removeAllRanges();
    selection.addRange(nextRange);
    return true;
  } catch {
    return false;
  }
}

function applyAlignmentToCurrentSelection(
  editor: HTMLElement,
  align: "left" | "center" | "right",
  preferredRange?: Range | null,
): void {
  const selection = window.getSelection();
  if (!selection) return;

  if (
    preferredRange &&
    !preferredRange.collapsed &&
    rangeHasMeaningfulSelection(preferredRange) &&
    editor.contains(preferredRange.commonAncestorContainer)
  ) {
    try {
      selection.removeAllRanges();
      selection.addRange(preferredRange.cloneRange());
    } catch {
      // Use whatever selection restoreSelection left in place.
      if (!selection.rangeCount) return;
    }
  }

  if (!selection.rangeCount) return;
  const range = selection.getRangeAt(0);

  // If no explicit selection, keep old behavior (align current block).
  if (range.collapsed || !rangeHasMeaningfulSelection(range)) {
    const block = getNearestBlockElement(range.startContainer, editor);
    if (block) block.style.textAlign = align;
    return;
  }

  // Full-editor selection: apply alignment to whole editor content.
  const fullRange = document.createRange();
  fullRange.selectNodeContents(editor);
  const coversEntireEditor =
    range.compareBoundaryPoints(Range.START_TO_START, fullRange) <= 0 &&
    range.compareBoundaryPoints(Range.END_TO_END, fullRange) >= 0;
  if (coversEntireEditor) {
    const childElements = Array.from(editor.children).filter(
      (node): node is HTMLElement => node instanceof HTMLElement
    );
    if (childElements.length > 0) {
      childElements.forEach((el) => {
        el.style.textAlign = align;
      });
    } else {
      editor.style.textAlign = align;
    }
    selection.removeAllRanges();
    selection.addRange(fullRange);
    return;
  }

  // Keep alignment block-level only. Wrapping partial inline ranges with alignment spans
  // can break mixed font styles (heading spans + bold/italic + custom sizes).
  let leafBlocks = getIntersectedLeafBlocks(editor, range);
  if (leafBlocks.length > 0) {
    const spansToUnwrap = collectIntersectingAlignSpans(range, editor);
    let bookmarks: SelectionBookmarkPair | null = null;
    if (spansToUnwrap.length > 0) {
      bookmarks = insertSelectionBookmarks(range);
    }
    unwrapAlignSpans(spansToUnwrap);

    let activeRange: Range;
    if (bookmarks) {
      const restored = restoreSelectionBetweenBookmarks(editor, bookmarks, selection);
      if (!restored) return;
      activeRange = restored;
    } else {
      if (!selection.rangeCount) return;
      activeRange = selection.getRangeAt(0);
      if (!editor.contains(activeRange.commonAncestorContainer)) return;
    }
    if (activeRange.collapsed || !rangeHasMeaningfulSelection(activeRange)) return;

    leafBlocks = getIntersectedLeafBlocks(editor, activeRange);
    if (leafBlocks.length === 0) {
      if (wrapRangeWithAlignSpan(editor, align, activeRange.cloneRange(), selection)) {
        return;
      }
      const block = getNearestBlockElement(activeRange.startContainer, editor);
      if (block && block !== editor) block.style.textAlign = align;
      return;
    }

    if (leafBlocks.length === 1) {
      const baseBlock = leafBlocks[0];
      if (rangeCoversEntireNodeContents(baseBlock, activeRange)) {
        baseBlock.style.textAlign = align;
        const stay = document.createRange();
        stay.selectNodeContents(baseBlock);
        selection.removeAllRanges();
        selection.addRange(stay);
        return;
      }
      const rangeBackup = activeRange.cloneRange();
      // Prefer inline align wrapper: preserves nested heading/bold/italic spans better than
      // splitting the block (cloneContents/extract across styled spans).
      if (wrapRangeWithAlignSpan(editor, align, activeRange.cloneRange(), selection)) {
        return;
      }
      const splitOk = splitBlockAtRangeForAlignment(
        editor,
        baseBlock,
        rangeBackup.cloneRange(),
        align,
        selection,
      );
      if (!splitOk) {
        wrapRangeWithAlignSpan(editor, align, rangeBackup, selection);
      }
      return;
    }

    // Multiple blocks (e.g. several contenteditable <div> lines): only align the
    // portions that are actually selected, not every whole line touched.
    const pairs: { block: HTMLElement; sub: Range }[] = [];
    for (const block of leafBlocks) {
      const sub = intersectRangeWithBlockContents(activeRange, block);
      if (sub && !sub.collapsed && rangeHasMeaningfulSelection(sub)) {
        pairs.push({ block, sub });
      }
    }
    if (pairs.length === 0) {
      if (wrapRangeWithAlignSpan(editor, align, activeRange.cloneRange(), selection)) {
        return;
      }
      const block = getNearestBlockElement(activeRange.startContainer, editor);
      if (block && block !== editor) block.style.textAlign = align;
      return;
    }

    const everyBlockFullySelected = pairs.every((p) =>
      rangeCoversEntireNodeContents(p.block, p.sub),
    );
    if (everyBlockFullySelected) {
      pairs.forEach((p) => {
        p.block.style.textAlign = align;
      });
      const first = pairs[0].block;
      const last = pairs[pairs.length - 1].block;
      const nextRange = document.createRange();
      nextRange.setStart(first, 0);
      nextRange.setEnd(last, last.childNodes.length);
      selection.removeAllRanges();
      selection.addRange(nextRange);
      return;
    }

    for (let i = pairs.length - 1; i >= 0; i -= 1) {
      const { block, sub } = pairs[i];
      if (rangeCoversEntireNodeContents(block, sub)) {
        block.style.textAlign = align;
        continue;
      }
      const subSnapshot = sub.cloneRange();
      if (wrapRangeWithAlignSpan(editor, align, sub.cloneRange(), selection)) {
        continue;
      }
      const splitOk = splitBlockAtRangeForAlignment(editor, block, subSnapshot.cloneRange(), align, selection);
      if (!splitOk) {
        wrapRangeWithAlignSpan(editor, align, subSnapshot, selection);
      }
    }
    return;
  }

  const spansFallback = collectIntersectingAlignSpans(range, editor);
  let bookmarksFb: SelectionBookmarkPair | null = null;
  if (spansFallback.length > 0) {
    bookmarksFb = insertSelectionBookmarks(range);
  }
  unwrapAlignSpans(spansFallback);

  const selAfterUnwrap = window.getSelection();
  let rangeAfterUnwrap: Range | null = null;
  if (bookmarksFb) {
    rangeAfterUnwrap = restoreSelectionBetweenBookmarks(editor, bookmarksFb, selAfterUnwrap ?? selection);
  } else if (selAfterUnwrap && selAfterUnwrap.rangeCount > 0) {
    const ru = selAfterUnwrap.getRangeAt(0);
    if (editor.contains(ru.commonAncestorContainer)) {
      rangeAfterUnwrap = ru;
    }
  }

  if (
    rangeAfterUnwrap &&
    !rangeAfterUnwrap.collapsed &&
    rangeHasMeaningfulSelection(rangeAfterUnwrap) &&
    selAfterUnwrap &&
    wrapRangeWithAlignSpan(editor, align, rangeAfterUnwrap.cloneRange(), selAfterUnwrap)
  ) {
    return;
  }

  const block = getNearestBlockElement(
    rangeAfterUnwrap?.startContainer ?? range.startContainer,
    editor,
  );
  if (block && block !== editor) {
    block.style.textAlign = align;
  }
}

function unwrapAlignmentWrappersInRange(range: Range, editor: HTMLElement): void {
  // Only unwrap known alignment wrappers. Broader heuristics matched heading/style spans and
  // stripped font sizes when users changed alignment on styled text (e.g. articles).
  unwrapAlignSpans(collectFullyCoveredAlignSpans(range, editor));
}

function replaceElementTagPreserveChildren(
  element: HTMLElement,
  nextTag: keyof HTMLElementTagNameMap,
): HTMLElement {
  const replacement = document.createElement(nextTag);
  // Preserve inline styles like textAlign when switching block types.
  if (element.getAttribute("style")) {
    replacement.setAttribute("style", element.getAttribute("style") || "");
  }
  while (element.firstChild) {
    replacement.appendChild(element.firstChild);
  }
  element.parentNode?.replaceChild(replacement, element);
  return replacement;
}

function findClosestList(
  node: Node | null,
  stopAt: HTMLElement,
  listTag: "ul" | "ol",
): HTMLElement | null {
  let current: Node | null = node;
  while (current && current !== stopAt) {
    if (current instanceof HTMLElement && current.tagName.toLowerCase() === listTag) {
      return current;
    }
    current = current.parentNode;
  }
  return null;
}

function normalizeCodeViewHtml(input: string): string {
  const html = (input ?? "").trim();
  if (!html) return "<p><br></p>";
  // If user typed plain text, show explicit HTML format in code view.
  if (!/[<][a-z!/]/i.test(html)) {
    const escaped = html
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/\r\n|\r|\n/g, "<br>");
    return `<p>${escaped}</p>`;
  }
  return html;
}

function normalizeLinkUrl(rawUrl: string, useDefaultProtocol: boolean): string {
  const trimmed = (rawUrl ?? "").trim();
  if (!trimmed) return "";
  if (!useDefaultProtocol) return trimmed;
  if (/^(https?:|mailto:|tel:)/i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}

function isValidLinkUrl(rawUrl: string): boolean {
  const href = normalizeLinkUrl(rawUrl, true);
  if (!href) return false;
  if (/^javascript:/i.test(href)) return false;
  try {
    // Accept regular web/mail/tel links.
    if (/^(mailto:|tel:)/i.test(href)) return true;
    const u = new URL(href);
    return u.protocol === "http:" || u.protocol === "https:";
  } catch {
    return false;
  }
}

function normalizeListDeadSpaces(html: string): string {
  if (!html.trim()) return html;
  const doc = new DOMParser().parseFromString(html, "text/html");
  const listItems = Array.from(doc.body.querySelectorAll("li"));
  listItems.forEach((li) => {
    // Normalize nbsp to regular spaces first.
    li.childNodes.forEach((node) => {
      if (node.nodeType === Node.TEXT_NODE) {
        node.textContent = (node.textContent ?? "").replace(/\u00A0/g, " ");
      }
    });

    const hasMeaningfulText = (li.textContent ?? "").replace(/\u00A0/g, " ").trim().length > 0;
    const hasMeaningfulNode = !!li.querySelector("img,video,iframe,table,ul,ol");
    const hasPlaceholderLineBreak = li.querySelector("br") !== null;
    if (!hasMeaningfulText && !hasMeaningfulNode && !hasPlaceholderLineBreak) {
      li.remove();
    }
  });

  // Drop lists that ended up empty after removing dead-space items.
  const lists = Array.from(doc.body.querySelectorAll("ul,ol"));
  lists.forEach((list) => {
    if (!list.querySelector("li")) list.remove();
  });

  return doc.body.innerHTML;
}

function normalizeAlignmentSpanMarkup(html: string): string {
  const raw = String(html ?? "");
  if (!raw || !raw.includes("data-gp-align")) return raw;
  try {
    const doc = new DOMParser().parseFromString(raw, "text/html");
    doc.querySelectorAll<HTMLElement>('span[data-gp-align="1"]').forEach((span) => {
      const alignFromData = String(span.getAttribute("data-gp-align-value") ?? "")
        .trim()
        .toLowerCase();
      if (!span.style.textAlign) {
        if (
          alignFromData === "left" ||
          alignFromData === "center" ||
          alignFromData === "right" ||
          alignFromData === "justify"
        ) {
          span.style.textAlign = alignFromData;
        }
      }
      if (!span.style.display) span.style.display = "inline-block";
      if (!span.style.width) span.style.width = "100%";
      if (!span.style.boxSizing) span.style.boxSizing = "border-box";
    });
    return doc.body.innerHTML;
  } catch {
    return raw;
  }
}

function hasMeaningfulNodeContent(element: Element): boolean {
  return !!element.querySelector("img,video,iframe,table,ul,ol");
}

function hasMeaningfulTextContent(element: Element): boolean {
  const text = (element.textContent ?? "").replace(/[\u00A0\u200B]/g, " ").trim();
  return text.length > 0;
}

/**
 * Live DOM cleanup used while typing in the editor.
 * Removes dead-space list items and empty block wrappers so they are not counted
 * in numbered/bulleted lists and do not persist as blank rows.
 */
function pruneDeadSpaceBlocksInEditor(editor: HTMLElement): boolean {
  let changed = false;

  const listItems = Array.from(editor.querySelectorAll("li"));
  listItems.forEach((li) => {
    const hasPlaceholderLineBreak = li.querySelector("br") !== null;
    if (!hasMeaningfulTextContent(li) && !hasMeaningfulNodeContent(li) && !hasPlaceholderLineBreak) {
      li.remove();
      changed = true;
    }
  });

  const lists = Array.from(editor.querySelectorAll("ul,ol"));
  lists.forEach((list) => {
    if (!list.querySelector("li")) {
      list.remove();
      changed = true;
    }
  });

  // Keep empty <p><br></p> blocks so repeated Enter can create intentional
  // blank lines. Only prune empty wrapper divs.
  const emptyBlocks = Array.from(editor.querySelectorAll("div"));
  emptyBlocks.forEach((block) => {
    if (!hasMeaningfulTextContent(block) && !hasMeaningfulNodeContent(block)) {
      // Keep at least one editable line when editor is otherwise empty.
      const isOnlyChild = editor.children.length === 1 && editor.firstElementChild === block;
      if (isOnlyChild) return;
      block.remove();
      changed = true;
    }
  });

  return changed;
}

function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") resolve(reader.result);
      else reject(new Error("Could not read image file."));
    };
    reader.onerror = () => reject(reader.error ?? new Error("Could not read image file."));
    reader.readAsDataURL(file);
  });
}

function sanitizePastedHtmlDoc(
  doc: Document,
  imageDataUrls: string[],
  options?: { stripImages?: boolean },
) {
  const stripImages = options?.stripImages !== false;
  const unwrapTags = new Set([
    "section",
    "article",
    "main",
    "header",
    "footer",
    "nav",
    "aside",
    "figure",
    "figcaption",
  ]);

  // Flatten heavy layout wrappers often copied from websites/email templates.
  const wrappers = Array.from(doc.body.querySelectorAll("*")).reverse();
  wrappers.forEach((el) => {
    if (!unwrapTags.has(el.tagName.toLowerCase())) return;
    const parent = el.parentNode;
    if (!parent) return;
    while (el.firstChild) parent.insertBefore(el.firstChild, el);
    parent.removeChild(el);
  });

  const allElements = Array.from(doc.body.querySelectorAll("*"));
  allElements.forEach((el) => {
    // Prevent source HTML classes/ids from forcing external layouts.
    el.removeAttribute("class");
    el.removeAttribute("id");
    const htmlEl = el as HTMLElement;
    const textAlign = htmlEl.style?.textAlign || "";
    const display = htmlEl.style?.display || "";

    // Remove pasted styles entirely to avoid "card-like" blocks.
    el.removeAttribute("style");

    // Keep only safe formatting that users expect after paste.
    if (textAlign) htmlEl.style.textAlign = textAlign;
    if (display === "inline" || display === "inline-block") {
      htmlEl.style.display = display;
    }
  });

  if (stripImages) {
    const images = Array.from(doc.querySelectorAll("img"));
    images.forEach((img) => img.remove());
  }

  const tables = Array.from(doc.querySelectorAll("table"));
  tables.forEach((table) => {
    table.removeAttribute("width");
    table.style.width = "100%";
    table.style.maxWidth = "100%";
    // `fixed` + narrow editors makes every column equally narrow; `auto` matches normal table behavior.
    table.style.tableLayout = "auto";
  });
}

function getStyleBlockFromNode(node: Node | null, stopAt: HTMLElement): StyleBlockOption {
  let current: Node | null = node;
  while (current && current !== stopAt) {
    if (current instanceof HTMLElement) {
      const tag = current.tagName.toLowerCase();
      if (tag === "blockquote") return "blockquote";
      if (tag === "pre") return "code";
      if (tag === "h1") return "h1";
      if (tag === "h2") return "h2";
      if (tag === "h3") return "h3";
      if (tag === "h4") return "h4";
      if (tag === "h5") return "h5";
      if (tag === "h6") return "h6";
    }
    current = current.parentNode;
  }
  return "normal";
}

function buildInlineStyleSpan(style: StyleBlockOption): HTMLSpanElement {
  const span = document.createElement("span");
  switch (style) {
    case "h1":
      span.style.fontSize = "2rem";
      span.style.fontWeight = "700";
      span.style.lineHeight = "1.2";
      break;
    case "h2":
      span.style.fontSize = "1.75rem";
      span.style.fontWeight = "700";
      span.style.lineHeight = "1.25";
      break;
    case "h3":
      span.style.fontSize = "1.5rem";
      span.style.fontWeight = "700";
      span.style.lineHeight = "1.3";
      break;
    case "h4":
      span.style.fontSize = "1.25rem";
      span.style.fontWeight = "700";
      span.style.lineHeight = "1.35";
      break;
    case "h5":
      span.style.fontSize = "1.1rem";
      span.style.fontWeight = "700";
      span.style.lineHeight = "1.4";
      break;
    case "h6":
      span.style.fontSize = "1rem";
      span.style.fontWeight = "700";
      span.style.lineHeight = "1.45";
      break;
    case "blockquote":
      span.style.fontStyle = "italic";
      span.style.color = "#4b5563";
      break;
    case "code":
      span.style.fontFamily = "monospace";
      span.style.backgroundColor = "#111827";
      span.style.color = "#f3f4f6";
      span.style.padding = "0 4px";
      span.style.borderRadius = "4px";
      break;
    case "normal":
    default:
      break;
  }
  return span;
}

export default function RichTextEditor({
  value,
  onChange,
  placeholder = "Write product design details...",
  className = "",
  preservePasteImages = false,
  pasteAsPlainText = false,
  showCodeViewToggle = true,
  hiddenToolbarActions,
}: RichTextEditorProps) {
  const imageFileInputId = React.useId();
  const imageFileInputRef = React.useRef<HTMLInputElement | null>(null);
  const editorRef = React.useRef<HTMLDivElement | null>(null);
  const selectionRef = React.useRef<Range | null>(null);
  const linkRangeRef = React.useRef<Range | null>(null);
  const debounceRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);
  const isApplyingRef = React.useRef(false);
  const lastEmittedHtmlRef = React.useRef("");
  const pendingCodeViewHtmlRef = React.useRef<string | null>(null);
  const [styleBlock, setStyleBlock] = React.useState<StyleBlockOption>("normal");
  const toggleListCommand = React.useCallback(
    (command: "insertOrderedList" | "insertUnorderedList") => {
      const editor = editorRef.current;
      if (!editor) return;
      const selection = window.getSelection();
      if (selection && selection.rangeCount > 0) {
        const range = selection.getRangeAt(0);
        if (editor.contains(range.commonAncestorContainer)) {
          unwrapAlignmentWrappersInRange(range, editor);
        }
      }
      const done = document.execCommand(command);
      if (!done) {
        document.execCommand(command, false);
      }
    },
    [],
  );

  const [isCodeView, setIsCodeView] = React.useState(false);
  const [codeViewValue, setCodeViewValue] = React.useState("");
  const [showHelpPopup, setShowHelpPopup] = React.useState(false);
  const [showLinkPopup, setShowLinkPopup] = React.useState(false);
  const [linkText, setLinkText] = React.useState("");
  const [linkUrl, setLinkUrl] = React.useState("");
  const [linkTextError, setLinkTextError] = React.useState<string | null>(null);
  const [linkUrlError, setLinkUrlError] = React.useState<string | null>(null);
  const [showImagePopup, setShowImagePopup] = React.useState(false);
  const [imageUrl, setImageUrl] = React.useState("");
  const [imageFileName, setImageFileName] = React.useState("No file chosen");
  const [imageDataUrl, setImageDataUrl] = React.useState("");
  const [showVideoPopup, setShowVideoPopup] = React.useState(false);
  const [videoUrl, setVideoUrl] = React.useState("");
  const [canClearTable, setCanClearTable] = React.useState(false);
  const [clearTableConfirmOpen, setClearTableConfirmOpen] = React.useState(false);
  const pendingTableRemoveRef = React.useRef<HTMLTableElement | null>(null);
  const [activeActions, setActiveActions] = React.useState<Set<ToolbarAction>>(
    new Set(),
  );

  const emitChange = React.useCallback(
    (nextHtml: string, options?: { flush?: boolean }) => {
      const normalizedHtml = normalizeListDeadSpaces(
        normalizeAlignmentSpanMarkup(nextHtml),
      );
      lastEmittedHtmlRef.current = normalizedHtml;
      if (debounceRef.current) {
        clearTimeout(debounceRef.current);
        debounceRef.current = null;
      }
      if (options?.flush) {
        onChange(normalizedHtml);
        return;
      }
      debounceRef.current = setTimeout(() => {
        onChange(normalizedHtml);
        debounceRef.current = null;
      }, 150);
    },
    [onChange],
  );

  const restoreSelection = React.useCallback(() => {
    const editor = editorRef.current;
    if (!editor) return false;

    editor.focus();
    const selection = window.getSelection();
    if (!selection) return false;

    selection.removeAllRanges();
    if (selectionRef.current) {
      try {
        selection.addRange(selectionRef.current);
        return true;
      } catch {
        selectionRef.current = null;
      }
    }

    const range = document.createRange();
    range.selectNodeContents(editor);
    range.collapse(false);
    selection.addRange(range);
    return true;
  }, []);

  const syncActiveActions = React.useCallback(() => {
    const editor = editorRef.current;
    if (!editor) return;
    const selection = window.getSelection();
    if (!selection || selection.rangeCount === 0) return;
    const range = selection.getRangeAt(0);
    if (!editor.contains(range.commonAncestorContainer)) return;

    const next = new Set<ToolbarAction>();
    let node: Node | null =
      range.startContainer.nodeType === Node.TEXT_NODE
        ? range.startContainer.parentNode
        : range.startContainer;

    while (node && node !== editor) {
      if (isInlineNode(node, "strong")) next.add("bold");
      if (isInlineNode(node, "em")) next.add("italic");
      if (node instanceof HTMLElement && elementShowsUnderline(node)) next.add("underline");
      if (isInlineNode(node, "code")) next.add("code");
      if (node instanceof HTMLElement) {
        const bgColor = node.style.backgroundColor;
        if (bgColor && bgColor !== "transparent" && bgColor !== "rgba(0, 0, 0, 0)") {
          next.add("highlight");
        }
        const align = node.style.textAlign;
        if (align === "left") next.add("align-left");
        if (align === "center") next.add("align-center");
        if (align === "right") next.add("align-right");
        if (node.tagName.toLowerCase() === "ul") next.add("bullet-list");
        if (node.tagName.toLowerCase() === "ol") next.add("numbered-list");
      }
      node = node.parentNode;
    }

    // For collapsed caret, browser inline command state can be active even if
    // there is no immediate <strong>/<em>/<u> wrapper at the caret position yet.
    if (range.collapsed) {
      if (document.queryCommandState("bold")) next.add("bold");
      if (document.queryCommandState("italic")) next.add("italic");
      if (document.queryCommandState("underline")) next.add("underline");
    }

    setActiveActions(next);
    setStyleBlock(getStyleBlockFromNode(range.startContainer, editor));
  }, []);

  const syncSelection = React.useCallback(() => {
    const editor = editorRef.current;
    if (!editor) return;
    const nextRange = saveRangeFromSelection(editor);
    if (nextRange) {
      selectionRef.current = nextRange;
      setCanClearTable(Boolean(findClosestTable(nextRange.startContainer, editor)));
      syncActiveActions();
    } else {
      setCanClearTable(false);
    }
  }, [syncActiveActions]);

  // Keep selectionRef updated during keyboard/drag selections, not only mouseup/keyup on the editor.
  React.useEffect(() => {
    if (isCodeView) return;
    let raf = 0;
    const onDocSelectionChange = () => {
      if (isApplyingRef.current) return;
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        syncSelection();
      });
    };
    document.addEventListener("selectionchange", onDocSelectionChange);
    return () => {
      cancelAnimationFrame(raf);
      document.removeEventListener("selectionchange", onDocSelectionChange);
    };
  }, [isCodeView, syncSelection]);

  const applyInlineFormat = React.useCallback((action: ToolbarAction) => {
    const tagName = INLINE_TAG_BY_ACTION[action];
    if (!tagName) return;
    const command =
      action === "bold"
        ? "bold"
        : action === "italic"
          ? "italic"
          : action === "underline"
            ? "underline"
            : null;
    const editor = editorRef.current;
    if (!editor) return;
    const selection = window.getSelection();
    if (!selection || selection.rangeCount === 0) return;
    const range = selection.getRangeAt(0);

    if (action === "underline") {
      if (range.collapsed) {
        document.execCommand("underline", false);
        return;
      }
      const textNodes = getSelectedTextNodes(range);
      const allUnderline =
        textNodes.length > 0 &&
        textNodes.every((textNode) => findUnderlineAncestor(textNode, editor) !== null);
      if (allUnderline) {
        const bookmarks = insertSelectionBookmarks(range);
        const firstSelectedTextNode = textNodes[0] ?? null;
        const lastSelectedTextNode = textNodes[textNodes.length - 1] ?? null;
        const unwrappedElements = new WeakSet<HTMLElement>();
        textNodes.forEach((textNode) => {
          const wrap = findUnderlineAncestor(textNode, editor);
          if (!wrap) return;
          if (wrap.tagName.toLowerCase() === "u") {
            // When aligned text is wrapped as <u><span data-gp-align="1">...</span></u>,
            // the text node is not a direct child of <u>; direct unwrap would no-op.
            if (textNode.parentElement?.tagName.toLowerCase() === "u") {
              unwrapTagFromTextNode(textNode, "u");
            } else if (!unwrappedElements.has(wrap)) {
              unwrappedElements.add(wrap);
              unwrapElementPreserveChildren(wrap);
            }
          } else if (!unwrappedElements.has(wrap)) {
            unwrappedElements.add(wrap);
            unwrapElementPreserveChildren(wrap);
          }
        });
        const restored = restoreSelectionBetweenBookmarks(editor, bookmarks, selection);
        if (restored && !restored.collapsed) {
          selectionRef.current = restored.cloneRange();
        } else if (
          firstSelectedTextNode &&
          lastSelectedTextNode &&
          firstSelectedTextNode.isConnected &&
          lastSelectedTextNode.isConnected &&
          editor.contains(firstSelectedTextNode) &&
          editor.contains(lastSelectedTextNode)
        ) {
          // Fallback: keep selected text highlighted after DOM unwrap operations.
          const fallback = document.createRange();
          fallback.setStart(firstSelectedTextNode, 0);
          fallback.setEnd(lastSelectedTextNode, lastSelectedTextNode.nodeValue?.length ?? 0);
          selection.removeAllRanges();
          selection.addRange(fallback);
          selectionRef.current = fallback.cloneRange();
        }
        return;
      }
      wrapRangeWithTag(range, "u");
      return;
    }

    if (range.collapsed) {
      // Use browser typing state toggle for collapsed carets so the next typed
      // character reflects the toolbar state immediately.
      if (command) {
        document.execCommand(command, false);
        return;
      }
      wrapRangeWithTag(range, tagName);
      return;
    }

    const textNodes = getSelectedTextNodes(range);
    const allWrapped =
      textNodes.length > 0 &&
      textNodes.every((textNode) => findClosestTag(textNode, tagName, editor));

    if (allWrapped) {
      // Remove inline style only from selected text nodes.
      textNodes.forEach((textNode) => {
        unwrapTagFromTextNode(textNode, String(tagName));
      });
      return;
    }

    // For mixed/unformatted selection, apply formatting to the selected range.
    if (command) {
      document.execCommand(command, false);
      return;
    }
  }, []);

  const applyStyleBlock = React.useCallback(
    (style: StyleBlockOption) => {
      const editor = editorRef.current;
      if (!editor) return;
      restoreSelection();

      const selection = window.getSelection();
      if (!selection || selection.rangeCount === 0) return;
      const range = selection.getRangeAt(0);
      const block = getNearestBlockElement(range.startContainer, editor);
      if (!block) return;

      const nextTag: keyof HTMLElementTagNameMap =
        style === "normal"
          ? "p"
          : style === "blockquote"
          ? "blockquote"
          : style === "code"
          ? "pre"
          : (style as keyof HTMLElementTagNameMap);

      const currentTag = block.tagName.toLowerCase();
      const shouldReplaceDirectly =
        block !== editor &&
        /^(p|div|li|blockquote|pre|h1|h2|h3|h4|h5|h6)$/i.test(currentTag);

      // Collapsed cursor should style only upcoming typed text, not existing blocks.
      if (range.collapsed) {
        if (style === "normal") {
          const marker = document.createTextNode("\u200B");
          range.insertNode(marker);
          const nextRange = document.createRange();
          nextRange.setStart(marker, 1);
          nextRange.setEnd(marker, 1);
          selection.removeAllRanges();
          selection.addRange(nextRange);
          selectionRef.current = nextRange.cloneRange();
        } else {
          const span = buildInlineStyleSpan(style);
          const marker = document.createTextNode("\u200B");
          span.appendChild(marker);
          range.insertNode(span);
          const nextRange = document.createRange();
          nextRange.setStart(marker, 1);
          nextRange.setEnd(marker, 1);
          selection.removeAllRanges();
          selection.addRange(nextRange);
          selectionRef.current = nextRange.cloneRange();
        }

        setStyleBlock(style);
        const html = editor.innerHTML;
        emitChange(html, { flush: true });
        syncSelection();
        editor.focus();
        return;
      }

      // For mixed content selections (large pasted text + images), always use
      // native formatBlock so the selected text formats consistently without
      // breaking surrounding media/layout nodes.
      const formatTag = nextTag.toUpperCase();
      if (currentTag !== nextTag || block === editor || !shouldReplaceDirectly) {
        const ok = document.execCommand("formatBlock", false, formatTag);
        if (!ok) {
          document.execCommand("formatBlock", false, `<${formatTag}>`);
        }
      }

      setStyleBlock(style);
      const html = editor.innerHTML;
      emitChange(html, { flush: true });
      syncSelection();
      editor.focus();
    },
    [emitChange, restoreSelection, syncSelection],
  );

  const handleAction = React.useCallback(
    (action: ToolbarAction) => {
      const editor = editorRef.current;
      if (!editor) return;

      // Capture the current live selection before restoring from ref.
      // This makes toolbar clicks apply immediately to the text just selected.
      const liveRange = saveRangeFromSelection(editor);
      if (liveRange) {
        const liveLooksEmpty =
          liveRange.collapsed || !(liveRange.toString() ?? "").trim();
        const stored = selectionRef.current;
        const storedHasRealSelection =
          stored &&
          !stored.collapsed &&
          (stored.toString() ?? "").trim().length > 0 &&
          editor.contains(stored.commonAncestorContainer);
        // Clicking toolbar often clears the live DOM selection before we read it; keep the
        // last non-empty selectionRef so alignment/format applies to the highlighted text.
        if (!(liveLooksEmpty && storedHasRealSelection)) {
          selectionRef.current = liveRange;
        }
      }

      isApplyingRef.current = true;
      const preActionRange =
        selectionRef.current &&
        !selectionRef.current.collapsed &&
        rangeHasMeaningfulSelection(selectionRef.current) &&
        editor.contains(selectionRef.current.commonAncestorContainer)
          ? selectionRef.current.cloneRange()
          : null;
      const alignOpRange =
        (action === "align-left" || action === "align-center" || action === "align-right") &&
        selectionRef.current &&
        !selectionRef.current.collapsed &&
        rangeHasMeaningfulSelection(selectionRef.current) &&
        editor.contains(selectionRef.current.commonAncestorContainer)
          ? selectionRef.current.cloneRange()
          : null;
      restoreSelection();

      if (action === "bold" || action === "italic" || action === "underline") {
        applyInlineFormat(action);
      } else if (action === "align-left") {
        applyAlignmentToCurrentSelection(editor, "left", alignOpRange);
      } else if (action === "align-center") {
        applyAlignmentToCurrentSelection(editor, "center", alignOpRange);
      } else if (action === "align-right") {
        applyAlignmentToCurrentSelection(editor, "right", alignOpRange);
      } else if (action === "bullet-list") {
        toggleListCommand("insertUnorderedList");
      } else if (action === "numbered-list") {
        toggleListCommand("insertOrderedList");
      } else if (action === "highlight") {
        const selection = window.getSelection();
        if (selection && selection.rangeCount > 0) {
          const startEl = getClosestElementNode(selection.getRangeAt(0).startContainer, editor);
          if (startEl && activeActions.has("highlight")) {
            document.execCommand("hiliteColor", false, "transparent");
          } else {
            document.execCommand("hiliteColor", false, "#fde047");
          }
        }
      } else if (action === "clear") {
        document.execCommand("removeFormat");
      } else if (action === "link") {
        const selection = window.getSelection();
        if (selection && selection.rangeCount > 0) {
          const range = selection.getRangeAt(0);
          if (editor.contains(range.commonAncestorContainer)) {
            linkRangeRef.current = range.cloneRange();
          } else {
            linkRangeRef.current = selectionRef.current?.cloneRange() ?? null;
          }
          setLinkText(range.toString() || "");
        } else {
          linkRangeRef.current = selectionRef.current?.cloneRange() ?? null;
          setLinkText("");
        }
        setLinkUrl("");
        setLinkTextError(null);
        setLinkUrlError(null);
        setShowLinkPopup(true);
      } else if (action === "image") {
        // Image insertion disabled.
        isApplyingRef.current = false;
        return;
      } else if (action === "video") {
        // Video insertion disabled.
        isApplyingRef.current = false;
        return;
      } else if (action === "help") {
        setShowHelpPopup(true);
      }

      const html = editor.innerHTML;
      emitChange(html, { flush: true });
      syncSelection();
      editor.focus();
      if (action === "underline" && preActionRange) {
        const sel = window.getSelection();
        const needsRestore =
          !sel ||
          sel.rangeCount === 0 ||
          (sel.rangeCount > 0 && sel.getRangeAt(0).collapsed);
        if (needsRestore) {
          try {
            if (editor.contains(preActionRange.commonAncestorContainer)) {
              sel?.removeAllRanges();
              sel?.addRange(preActionRange);
              selectionRef.current = preActionRange.cloneRange();
            }
          } catch {
            // Ignore stale range; normal syncSelection path handles active state.
          }
        }
      }
      window.requestAnimationFrame(() => {
        syncSelection();
      });
      isApplyingRef.current = false;
    },
    [applyInlineFormat, emitChange, restoreSelection, syncSelection, toggleListCommand],
  );

  const handleEditorKeyDown = React.useCallback(
    (event: React.KeyboardEvent<HTMLDivElement>) => {
      const editor = editorRef.current;
      if (!editor) return;

      if (event.key === "Escape") {
        if (showHelpPopup) setShowHelpPopup(false);
        if (showLinkPopup) setShowLinkPopup(false);
        if (showImagePopup) setShowImagePopup(false);
        if (showVideoPopup) setShowVideoPopup(false);
        return;
      }

      // Keep Tab behavior inside the editor instead of changing focus.
      if (event.key === "Tab") {
        event.preventDefault();
        document.execCommand(event.shiftKey ? "outdent" : "indent");
        const html = editor.innerHTML;
        emitChange(html, { flush: true });
        syncSelection();
        return;
      }

      // Use Enter as explicit newline insertion (without requiring Shift+Enter).
      // This keeps behavior consistent for repeated Enter presses.
      if (event.key === "Enter" && !event.shiftKey && !event.ctrlKey && !event.metaKey) {
        event.preventDefault();
        event.stopPropagation();
        document.execCommand("insertLineBreak");
        const html = editor.innerHTML;
        emitChange(html, { flush: true });
        syncSelection();
        return;
      }

      const isMod = event.ctrlKey || event.metaKey;
      if (!isMod) return;

      const key = event.key.toLowerCase();
      const withShift = event.shiftKey;

      if (key === "z" && !withShift) {
        event.preventDefault();
        document.execCommand("undo");
      } else if (key === "y" || (key === "z" && withShift)) {
        event.preventDefault();
        document.execCommand("redo");
      } else if (key === "b" && !withShift) {
        event.preventDefault();
        handleAction("bold");
      } else if (key === "i" && !withShift) {
        event.preventDefault();
        handleAction("italic");
      } else if (key === "u" && !withShift) {
        event.preventDefault();
        handleAction("underline");
      } else if (key === "s" && withShift) {
        event.preventDefault();
        document.execCommand("strikeThrough");
      } else if (key === "\\") {
        event.preventDefault();
        handleAction("clear");
      } else if (key === "l" && withShift) {
        event.preventDefault();
        handleAction("align-left");
      } else if (key === "e" && withShift) {
        event.preventDefault();
        handleAction("align-center");
      } else if (key === "r" && withShift) {
        event.preventDefault();
        handleAction("align-right");
      } else if (key === "j" && withShift) {
        event.preventDefault();
        document.execCommand("justifyFull");
      } else if (key === "7" && withShift) {
        event.preventDefault();
        handleAction("bullet-list");
      } else if (key === "8" && withShift) {
        event.preventDefault();
        handleAction("numbered-list");
      } else if (key === "[" && !withShift) {
        event.preventDefault();
        document.execCommand("outdent");
      } else if (key === "]" && !withShift) {
        event.preventDefault();
        document.execCommand("indent");
      } else if (key === "0" && !withShift) {
        event.preventDefault();
        applyStyleBlock("normal");
      } else if (key === "1" && !withShift) {
        event.preventDefault();
        applyStyleBlock("h1");
      } else if (key === "2" && !withShift) {
        event.preventDefault();
        applyStyleBlock("h2");
      } else if (key === "3" && !withShift) {
        event.preventDefault();
        applyStyleBlock("h3");
      } else if (key === "4" && !withShift) {
        event.preventDefault();
        applyStyleBlock("h4");
      } else if (key === "5" && !withShift) {
        event.preventDefault();
        applyStyleBlock("h5");
      } else if (key === "6" && !withShift) {
        event.preventDefault();
        applyStyleBlock("h6");
      } else if (key === "enter" && !withShift) {
        event.preventDefault();
        document.execCommand("insertHorizontalRule");
      } else if (key === "k" && !withShift) {
        event.preventDefault();
        handleAction("link");
      } else {
        return;
      }

      const html = editor.innerHTML;
      emitChange(html, { flush: true });
      syncSelection();
      editor.focus();
    },
    [
      applyStyleBlock,
      emitChange,
      handleAction,
      showHelpPopup,
      showImagePopup,
      showLinkPopup,
      showVideoPopup,
      syncSelection,
    ],
  );

  const insertTable = React.useCallback(
    (rows: number, cols: number) => {
      const editor = editorRef.current;
      if (!editor) return;
      restoreSelection();
      const selection = window.getSelection();

      const resolveInsertRange = (): Range => {
        if (selection && selection.rangeCount > 0) {
          const live = selection.getRangeAt(0);
          if (editor.contains(live.commonAncestorContainer)) {
            return live.cloneRange();
          }
        }
        if (selectionRef.current) {
          try {
            const stored = selectionRef.current.cloneRange();
            if (editor.contains(stored.commonAncestorContainer)) {
              return stored;
            }
          } catch {
            // Stale / invalid stored range after DOM updates.
          }
        }
        const fallback = document.createRange();
        fallback.selectNodeContents(editor);
        fallback.collapse(false);
        return fallback;
      };

      const range = resolveInsertRange();
      if (selection) {
        selection.removeAllRanges();
        try {
          selection.addRange(range);
        } catch {
          const fallback = document.createRange();
          fallback.selectNodeContents(editor);
          fallback.collapse(false);
          selection.removeAllRanges();
          selection.addRange(fallback);
          insertTableAtRange(fallback, rows, cols);
          editor.focus();
          selectionRef.current = saveRangeFromSelection(editor);
          emitChange(editor.innerHTML, { flush: true });
          syncActiveActions();
          return;
        }
      }

      insertTableAtRange(range, rows, cols);
      editor.focus();
      selectionRef.current = saveRangeFromSelection(editor);
      emitChange(editor.innerHTML, { flush: true });
      syncActiveActions();
    },
    [emitChange, restoreSelection, syncActiveActions],
  );

  const finalizeTableRemoval = React.useCallback((table: HTMLTableElement) => {
    const editor = editorRef.current;
    if (!editor || !editor.contains(table)) return;

    const selection = window.getSelection();
    const afterRange = document.createRange();
    afterRange.setStartAfter(table);
    afterRange.collapse(true);
    table.remove();

    if (afterRange.startContainer === editor && editor.childNodes.length === 0) {
      editor.appendChild(document.createElement("p")).appendChild(document.createElement("br"));
    }

    if (selection) {
      selection.removeAllRanges();
      selection.addRange(afterRange);
    }
    editor.focus();
    selectionRef.current = saveRangeFromSelection(editor);
    setCanClearTable(false);
    emitChange(editor.innerHTML, { flush: true });
  }, [emitChange]);

  const clearCurrentTable = React.useCallback(() => {
    const editor = editorRef.current;
    if (!editor) return;
    restoreSelection();
    const selection = window.getSelection();
    if (!selection || selection.rangeCount === 0) return;

    const table = findClosestTable(selection.getRangeAt(0).startContainer, editor);
    if (!table) return;

    const hasText = Array.from(table.querySelectorAll("td,th")).some((cell) =>
      (cell.textContent ?? "").replace(/\u200B/g, "").trim().length > 0,
    );

    if (hasText) {
      pendingTableRemoveRef.current = table;
      setClearTableConfirmOpen(true);
      return;
    }

    finalizeTableRemoval(table);
  }, [finalizeTableRemoval, restoreSelection]);

  const handleClearTableConfirm = React.useCallback(() => {
    const table = pendingTableRemoveRef.current;
    pendingTableRemoveRef.current = null;
    setClearTableConfirmOpen(false);
    if (table) finalizeTableRemoval(table);
  }, [finalizeTableRemoval]);

  const handleClearTableCancel = React.useCallback(() => {
    pendingTableRemoveRef.current = null;
    setClearTableConfirmOpen(false);
  }, []);

  const applyLink = React.useCallback(() => {
    const editor = editorRef.current;
    if (!editor) return;
    const href = normalizeLinkUrl(linkUrl, true);
    if (!href || !isValidLinkUrl(linkUrl)) {
      setLinkUrlError("Enter a valid URL.");
      return;
    }

    isApplyingRef.current = true;
    editor.focus();
    const selection = window.getSelection();
    if (!selection) {
      isApplyingRef.current = false;
      return;
    }
    selection.removeAllRanges();
    const targetRange =
      linkRangeRef.current?.cloneRange() ??
      selectionRef.current?.cloneRange() ??
      (() => {
        const fallback = document.createRange();
        fallback.selectNodeContents(editor);
        fallback.collapse(false);
        return fallback;
      })();
    selection.addRange(targetRange);
    const range = selection.getRangeAt(0);
    const selectedText = (range.toString() ?? "").trim();
    const textToDisplay = linkText.trim() || selectedText || href;
    if (textToDisplay.length < 3) {
      setLinkTextError("Text must be at least 3 characters.");
      isApplyingRef.current = false;
      return;
    }
    if (textToDisplay.length > 75) {
      setLinkTextError("Text can have at max 75 characters only.");
      isApplyingRef.current = false;
      return;
    }

    const anchor = document.createElement("a");
    anchor.href = href;
    anchor.textContent = textToDisplay;
    // By default, open in same window unless explicitly changed elsewhere.
    anchor.removeAttribute("target");
    anchor.removeAttribute("rel");

    range.deleteContents();
    range.insertNode(anchor);

    const nextRange = document.createRange();
    nextRange.setStartAfter(anchor);
    nextRange.collapse(true);
    selection.removeAllRanges();
    selection.addRange(nextRange);
    selectionRef.current = nextRange.cloneRange();
    linkRangeRef.current = null;

    emitChange(editor.innerHTML, { flush: true });
    syncSelection();
    editor.focus();
    setShowLinkPopup(false);
    isApplyingRef.current = false;
  }, [
    emitChange,
    linkText,
    linkUrl,
    restoreSelection,
    syncSelection,
  ]);

  const applyImage = React.useCallback(() => {
    const editor = editorRef.current;
    if (!editor) return;
    const source = imageDataUrl.trim() || imageUrl.trim();
    if (!source) return;

    isApplyingRef.current = true;
    restoreSelection();
    const selection = window.getSelection();
    if (!selection || selection.rangeCount === 0) {
      isApplyingRef.current = false;
      return;
    }

    const range = selection.getRangeAt(0);
    const image = document.createElement("img");
    image.src = source;
    image.alt = "Inserted image";
    // Match Add Event preview sizing/fit inside editor content.
    image.className = "my-2 max-h-[110px] max-w-[220px] rounded object-contain";
    range.insertNode(image);

    const nextRange = document.createRange();
    nextRange.setStartAfter(image);
    nextRange.collapse(true);
    selection.removeAllRanges();
    selection.addRange(nextRange);
    selectionRef.current = nextRange.cloneRange();

    emitChange(editor.innerHTML, { flush: true });
    syncSelection();
    editor.focus();
    setShowImagePopup(false);
    setImageUrl("");
    setImageDataUrl("");
    setImageFileName("No file chosen");
    isApplyingRef.current = false;
  }, [emitChange, imageDataUrl, imageUrl, restoreSelection, syncSelection]);

  const applyVideo = React.useCallback(() => {
    const editor = editorRef.current;
    if (!editor) return;
    const source = videoUrl.trim();
    if (!source) return;

    isApplyingRef.current = true;
    restoreSelection();
    const selection = window.getSelection();
    if (!selection || selection.rangeCount === 0) {
      isApplyingRef.current = false;
      return;
    }

    const range = selection.getRangeAt(0);
    const iframe = document.createElement("iframe");
    iframe.src = source;
    iframe.width = "320";
    iframe.height = "180";
    iframe.className = "my-2 rounded border border-gray-300";
    iframe.allowFullscreen = true;
    range.insertNode(iframe);

    const nextRange = document.createRange();
    nextRange.setStartAfter(iframe);
    nextRange.collapse(true);
    selection.removeAllRanges();
    selection.addRange(nextRange);
    selectionRef.current = nextRange.cloneRange();

    emitChange(editor.innerHTML, { flush: true });
    syncSelection();
    editor.focus();
    setShowVideoPopup(false);
    setVideoUrl("");
    isApplyingRef.current = false;
  }, [emitChange, restoreSelection, syncSelection, videoUrl]);

  const handleEditorPaste = React.useCallback(
    async (event: React.ClipboardEvent<HTMLDivElement>) => {
      const editor = editorRef.current;
      if (!editor) return;

      const clipboard = event.clipboardData;
      if (!clipboard) return;

      event.preventDefault();
      restoreSelection();

      const html = clipboard.getData("text/html");
      const plainText = clipboard.getData("text/plain");
      const imageDataUrls: string[] = [];

      if (pasteAsPlainText && plainText) {
        document.execCommand("insertText", false, plainText);
        emitChange(editor.innerHTML, { flush: true });
        syncSelection();
        return;
      }
      if (pasteAsPlainText) {
        const hasImageFile = Array.from(clipboard.items ?? []).some((item) =>
          String(item.type || "").toLowerCase().startsWith("image/")
        );
        if (hasImageFile) {
          // Keep caret movement predictable on image-only paste in plain-text mode.
          document.execCommand("insertText", false, " ");
          emitChange(editor.innerHTML, { flush: true });
          syncSelection();
          return;
        }
      }

      // Prefer rich HTML paste, but repair image sources that commonly break
      // (blob:/file:/cid:) by replacing with inline data URLs from clipboard images.
      if (html) {
        const doc = new DOMParser().parseFromString(html, "text/html");
        sanitizePastedHtmlDoc(doc, imageDataUrls, { stripImages: !preservePasteImages });

        const processedHtml = doc.body.innerHTML;
        if (processedHtml.trim()) {
          document.execCommand("insertHTML", false, processedHtml);
          emitChange(editor.innerHTML, { flush: true });
          syncSelection();
          return;
        }
      }

      if (plainText) {
        document.execCommand("insertText", false, plainText);
        emitChange(editor.innerHTML, { flush: true });
        syncSelection();
      }
    },
    [emitChange, preservePasteImages, restoreSelection, syncSelection],
  );

  React.useEffect(() => {
    const editor = editorRef.current;
    if (!editor || isApplyingRef.current) return;
    if (document.activeElement === editor) return;
    const normalizedValue = normalizeAlignmentSpanMarkup(value || "");
    if (editor.innerHTML !== normalizedValue) {
      editor.innerHTML = normalizedValue;
    }
    if (!isCodeView) {
      setCodeViewValue(normalizedValue);
    }
  }, [isCodeView, value]);

  React.useEffect(() => {
    if (isCodeView) return;
    if (pendingCodeViewHtmlRef.current == null) return;
    const editor = editorRef.current;
    if (!editor) return;
    editor.innerHTML = normalizeAlignmentSpanMarkup(pendingCodeViewHtmlRef.current);
    pendingCodeViewHtmlRef.current = null;
    editor.focus();
    selectionRef.current = saveRangeFromSelection(editor);
    syncActiveActions();
  }, [isCodeView, syncActiveActions]);

  React.useEffect(() => {
    if (showCodeViewToggle) return;
    setIsCodeView(false);
  }, [showCodeViewToggle]);

  React.useEffect(() => {
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, []);

  React.useEffect(() => {
    if (!showHelpPopup) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setShowHelpPopup(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [showHelpPopup]);

  return (
    <div className={`overflow-visible rounded-md border border-gray-300 bg-white ${className}`}>
      <RichTextToolbar
        activeActions={activeActions}
        onAction={handleAction}
        isCodeView={isCodeView}
        showCodeViewToggle={showCodeViewToggle}
        hiddenToolbarActions={hiddenToolbarActions}
        onToggleCodeView={() => {
          const editor = editorRef.current;
          if (!isCodeView) {
            const rawHtml =
              editor?.innerHTML ||
              lastEmittedHtmlRef.current ||
              value ||
              "";
            setCodeViewValue(normalizeCodeViewHtml(rawHtml));
            setIsCodeView(true);
            return;
          }

          pendingCodeViewHtmlRef.current = codeViewValue;
          setIsCodeView(false);
          emitChange(codeViewValue, { flush: true });
        }}
        onBeforeOpenTablePicker={syncSelection}
        onInsertTable={insertTable}
        onClearTable={clearCurrentTable}
        canClearTable={canClearTable}
      />
      {isCodeView && showCodeViewToggle ? (
        <textarea
          value={codeViewValue}
          onChange={(event) => {
            setCodeViewValue(event.target.value);
            emitChange(event.target.value, { flush: true });
          }}
          className="h-[240px] w-full resize-none overflow-y-auto bg-[#1f1f1f] px-3 py-2 font-mono text-sm text-[#d1d5db] outline-none"
          spellCheck={false}
        />
      ) : (
        <div
          ref={editorRef}
          contentEditable
          suppressContentEditableWarning
          spellCheck
          onClick={(event) => {
            const target = event.target as HTMLElement | null;
            const imageEl = target?.closest?.("img") as HTMLImageElement | null;
            if (!imageEl?.src) return;
            event.preventDefault();
            const newTab = window.open(imageEl.src, "_blank", "noopener,noreferrer");
            if (newTab) newTab.opener = null;
          }}
          onKeyDown={handleEditorKeyDown}
          onInput={() => {
            const editor = editorRef.current;
            if (!editor) return;
            pruneDeadSpaceBlocksInEditor(editor);
            emitChange(editor.innerHTML);
            syncSelection();
          }}
          onMouseUp={syncSelection}
          onKeyUp={syncSelection}
          onFocus={syncSelection}
          onPaste={handleEditorPaste}
          className="rte-editor overflow-x-auto bg-white px-3 py-2 text-sm text-black outline-none dark:text-black"
          data-placeholder={placeholder}
        />
      )}

      <style jsx>{`
        .rte-editor {
          font-synthesis: weight style;
          font-family: var(--font-body);
          color: #000000;
          height: 240px;
          overflow-y: auto;
          max-width: 100%;
          word-break: break-word;
          overflow-wrap: anywhere;
          white-space: pre-wrap;
        }
        /* Do not apply max-width to table structure — it collapses multi-column layout. */
        .rte-editor
          :global(*:not(table):not(thead):not(tbody):not(tfoot):not(tr):not(th):not(td):not(colgroup):not(col):not(caption)) {
          max-width: 100%;
          word-break: break-word;
          overflow-wrap: anywhere;
          box-sizing: border-box;
        }
        .rte-editor:empty:before {
          content: attr(data-placeholder);
          color: #9ca3af;
        }
        .rte-editor :global(p),
        .rte-editor :global(li),
        .rte-editor :global(h1),
        .rte-editor :global(h2),
        .rte-editor :global(h3),
        .rte-editor :global(h4),
        .rte-editor :global(h5),
        .rte-editor :global(h6),
        .rte-editor :global(blockquote),
        .rte-editor :global(span:not(a)) {
          color: #000000 !important;
        }
        .rte-editor :global(strong),
        .rte-editor :global(b) {
          font-weight: 700 !important;
        }
        .rte-editor :global(em),
        .rte-editor :global(i) {
          font-style: italic !important;
        }
        .rte-editor :global(u) {
          text-decoration: underline !important;
          text-underline-offset: 2px;
        }
        /* Chrome execCommand(underline) often emits span + inline style instead of <u>. */
        .rte-editor :global(span[style*="underline"]) {
          text-decoration: underline !important;
          text-underline-offset: 2px;
        }
        /* inline-block alignment span breaks painting of ancestor <u> underline in WebKit/Blink */
        .rte-editor :global(span[data-gp-align="1"]) {
          text-decoration: inherit;
          text-underline-offset: inherit;
        }
        .rte-editor :global(h1) {
          font-size: 2rem;
          line-height: 1.2;
          font-weight: 700;
          margin: 0.35em 0;
        }
        .rte-editor :global(h2) {
          font-size: 1.75rem;
          line-height: 1.25;
          font-weight: 700;
          margin: 0.35em 0;
        }
        .rte-editor :global(h3) {
          font-size: 1.5rem;
          line-height: 1.3;
          font-weight: 700;
          margin: 0.3em 0;
        }
        .rte-editor :global(h4) {
          font-size: 1.25rem;
          line-height: 1.35;
          font-weight: 700;
          margin: 0.3em 0;
        }
        .rte-editor :global(h5) {
          font-size: 1.1rem;
          line-height: 1.4;
          font-weight: 700;
          margin: 0.25em 0;
        }
        .rte-editor :global(h6) {
          font-size: 1rem;
          line-height: 1.45;
          font-weight: 700;
          margin: 0.25em 0;
        }
        .rte-editor :global(blockquote) {
          margin: 0.35em 0;
          padding-left: 0.75rem;
          border-left: 3px solid #d1d5db;
          color: #000000;
        }
        .rte-editor :global(pre) {
          margin: 0.35em 0;
          padding: 0.5rem 0.625rem;
          border-radius: 0.375rem;
          background: #111827;
          color: #f3f4f6;
          font-size: 0.875rem;
          line-height: 1.4;
          white-space: pre-wrap;
          overflow-wrap: anywhere;
        }
        .rte-editor :global(a) {
          color: #2563eb !important;
          text-decoration: underline;
          text-underline-offset: 2px;
          font-weight: 600;
          word-break: break-all;
        }
        .rte-editor :global(img),
        .rte-editor :global(video),
        .rte-editor :global(iframe) {
          max-width: 100%;
          height: auto;
        }
        .rte-editor :global(table) {
          width: 100%;
          max-width: 100%;
          table-layout: auto;
          border-collapse: collapse;
        }
        .rte-editor :global(td),
        .rte-editor :global(th) {
          min-width: 0;
          word-break: break-word;
          overflow-wrap: anywhere;
          box-sizing: border-box;
          border: 1px solid #000000 !important;
        }
        .rte-editor :global(ul),
        .rte-editor :global(ol) {
          margin: 0.35em 0;
          padding-left: 1.5rem;
          list-style-position: outside;
        }
        .rte-editor :global(ul) {
          list-style-type: disc;
        }
        .rte-editor :global(ol) {
          list-style-type: decimal;
        }
        .rte-editor :global(li) {
          display: list-item;
          margin: 0.1em 0;
        }
      `}</style>

      {showHelpPopup ? (
        <div className="fixed inset-0 z-[120] flex items-center justify-center bg-black/40 px-4">
          <div className="w-full max-w-xl rounded-lg bg-white shadow-xl dark:bg-gray-900">
            <div className="flex items-center justify-between border-b border-gray-200 px-3 py-2 dark:border-gray-700">
              <h3 className="text-sm font-semibold text-gray-800 dark:text-gray-100">
                Keyboard Shortcuts
              </h3>
              <button
                type="button"
                onClick={() => setShowHelpPopup(false)}
                className="flex h-7 w-7 items-center justify-center rounded-full text-lg text-gray-500 hover:bg-gray-100 hover:text-gray-700 dark:hover:bg-gray-800 dark:hover:text-gray-200"
                aria-label="Close keyboard shortcuts"
              >
                ×
              </button>
            </div>
            <div className="max-h-[55vh] overflow-y-auto px-3 py-2">
              <div className="divide-y divide-gray-100 dark:divide-gray-800">
                {HELP_SHORTCUTS.map((item) => (
                  <div
                    key={item.key}
                    className="grid grid-cols-[170px_1fr] gap-2 py-1.5 text-xs"
                  >
                    <span className="font-mono text-gray-700 dark:text-gray-200">
                      {item.key}
                    </span>
                    <span className="text-gray-600 dark:text-gray-300">
                      {item.description}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      ) : null}
      {showLinkPopup ? (
        <div className="fixed inset-0 z-[130] flex items-center justify-center bg-black/40 px-4">
          <div className="w-full max-w-md rounded-lg bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-gray-200 px-4 py-3">
              <h3 className="text-xl font-light text-[#445f80]">Insert Link</h3>
              <button
                type="button"
                onClick={() => {
                  linkRangeRef.current = null;
                  setShowLinkPopup(false);
                }}
                className="flex h-8 w-8 items-center justify-center rounded-full bg-gray-100 text-xl leading-none text-gray-500 hover:bg-gray-200 hover:text-gray-700"
                aria-label="Close insert link dialog"
              >
                ×
              </button>
            </div>
            <div className="space-y-3 px-4 py-3.5">
              <div className="space-y-1">
                <label className="text-xs font-semibold uppercase tracking-wide text-[#516a88]">
                  Text to display
                </label>
                <input
                  type="text"
                  value={linkText}
                  onChange={(event) => {
                    const next = event.target.value;
                    setLinkText(next);
                    const t = next.trim();
                    if (!t) {
                      setLinkTextError(null);
                    } else if (t.length < 3) {
                      setLinkTextError("Text must be at least 3 characters.");
                    } else if (t.length > 75) {
                      setLinkTextError("Text can have at max 75 characters only.");
                    } else {
                      setLinkTextError(null);
                    }
                  }}
                  className={`h-9 w-full rounded-md border px-2.5 text-sm text-gray-800 outline-none ${
                    linkTextError ? "border-red-500 focus:border-red-500" : "border-gray-300 focus:border-[#7aa5ef]"
                  }`}
                />
                {linkTextError ? (
                  <p className="text-xs font-medium text-red-600">{linkTextError}</p>
                ) : null}
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold uppercase tracking-wide text-[#516a88]">
                  To what URL should this link go?
                </label>
                <input
                  type="text"
                  value={linkUrl}
                  onChange={(event) => {
                    const next = event.target.value;
                    setLinkUrl(next);
                    if (!next.trim()) setLinkUrlError("URL is required.");
                    else if (!isValidLinkUrl(next)) setLinkUrlError("Enter a valid URL.");
                    else setLinkUrlError(null);
                  }}
                  className={`h-9 w-full rounded-md border px-2.5 text-sm text-gray-800 outline-none ${
                    linkUrlError ? "border-red-500 focus:border-red-500" : "border-gray-300 focus:border-[#7aa5ef]"
                  }`}
                />
                {linkUrlError ? (
                  <p className="text-xs font-medium text-red-600">{linkUrlError}</p>
                ) : null}
              </div>
            </div>
            <div className="flex justify-end border-t border-gray-200 px-4 py-3">
              <button
                type="button"
                onClick={applyLink}
                className="h-9 rounded-md bg-[#28a745] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#218838]"
              >
                Insert Link
              </button>
            </div>
          </div>
        </div>
      ) : null}
      {showImagePopup ? (
        <div className="fixed inset-0 z-[130] flex items-center justify-center bg-black/40 px-4">
          <div className="w-full max-w-md rounded-lg bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-gray-200 px-5 py-3">
              <h3 className="text-2xl font-light text-[#445f80]">Insert Image</h3>
              <button
                type="button"
                onClick={() => setShowImagePopup(false)}
                className="flex h-9 w-9 items-center justify-center rounded-full bg-gray-100 text-2xl leading-none text-gray-500 hover:bg-gray-200 hover:text-gray-700"
                aria-label="Close insert image dialog"
              >
                ×
              </button>
            </div>
            <div className="space-y-5 px-5 py-4">
              <div className="space-y-1">
                <label className="block text-sm font-medium text-gray-700">Image:</label>
                <div className="space-y-2">
                  <div
                    className="relative h-52 w-full rounded-md border-2 border-dashed border-[#5b9bd5] bg-[#f2f2f2] transition-colors hover:bg-[#ececec]"
                    onClick={() => {
                      if (imageDataUrl) {
                        const newTab = window.open(imageDataUrl, "_blank", "noopener,noreferrer");
                        if (newTab) newTab.opener = null;
                        return;
                      }
                      imageFileInputRef.current?.click();
                    }}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(event) => {
                      if (event.key === "Enter" || event.key === " ") {
                        event.preventDefault();
                        if (imageDataUrl) {
                          const newTab = window.open(imageDataUrl, "_blank", "noopener,noreferrer");
                          if (newTab) newTab.opener = null;
                          return;
                        }
                        imageFileInputRef.current?.click();
                      }
                    }}
                    aria-label={imageDataUrl ? "Open image preview in new tab" : "Upload image"}
                  >
                    <div className="relative z-10 flex h-full w-full flex-col items-center justify-center px-4 text-center">
                      {imageDataUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={imageDataUrl}
                          alt="Selected image preview"
                          className="max-h-[110px] max-w-[220px] object-contain"
                        />
                      ) : (
                        <>
                          <FiUploadCloud size={42} className="text-[#1976d2]" />
                          <p className="mt-2 text-lg font-semibold text-[#1976d2]">Upload</p>
                        </>
                      )}
                    </div>
                    {imageDataUrl ? (
                      <div className="absolute bottom-2 right-3 z-20 flex gap-3">
                        <button
                          type="button"
                          onClick={(event) => {
                            event.stopPropagation();
                            setImageDataUrl("");
                            setImageFileName("No file chosen");
                            if (imageFileInputRef.current) imageFileInputRef.current.value = "";
                          }}
                          className="text-xs font-medium text-red-600 underline underline-offset-2 transition-colors hover:text-red-700"
                        >
                          Remove
                        </button>
                        <button
                          type="button"
                          onClick={(event) => {
                            event.stopPropagation();
                            imageFileInputRef.current?.click();
                          }}
                          className="text-xs font-medium text-[#1976d2] underline underline-offset-2 transition-colors hover:text-[#145fb1]"
                        >
                          Replace
                        </button>
                      </div>
                    ) : null}
                  </div>
                  <input
                    ref={imageFileInputRef}
                    id={imageFileInputId}
                    type="file"
                    accept="image/*"
                    className="sr-only"
                    onChange={(event) => {
                      const file = event.target.files?.[0];
                      if (!file) {
                        return;
                      }
                      setImageFileName(file.name);
                      const reader = new FileReader();
                      reader.onload = () => {
                        setImageDataUrl(typeof reader.result === "string" ? reader.result : "");
                      };
                      reader.readAsDataURL(file);
                    }}
                  />
                </div>
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-semibold uppercase tracking-wide text-[#516a88]">
                  Image URL
                </label>
                <input
                  type="text"
                  value={imageUrl}
                  onChange={(event) => setImageUrl(event.target.value)}
                  className="h-11 w-full rounded-md border border-gray-300 px-3 text-sm text-gray-800 outline-none focus:border-[#7aa5ef]"
                />
              </div>
            </div>
            <div className="flex justify-end border-t border-gray-200 px-5 py-4">
              <button
                type="button"
                onClick={applyImage}
                disabled={!imageUrl.trim() && !imageDataUrl}
                className="h-10 rounded-md bg-[#a9c0ec] px-5 text-base font-semibold text-white disabled:cursor-not-allowed disabled:opacity-60"
              >
                Insert Image
              </button>
            </div>
          </div>
        </div>
      ) : null}
      {showVideoPopup ? (
        <div className="fixed inset-0 z-[130] flex items-center justify-center bg-black/40 px-4">
          <div className="w-full max-w-md rounded-lg bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-gray-200 px-4 py-2.5">
              <h3 className="text-lg font-light text-[#445f80]">Insert Video</h3>
              <button
                type="button"
                onClick={() => setShowVideoPopup(false)}
                className="flex h-8 w-8 items-center justify-center rounded-full bg-gray-100 text-xl leading-none text-gray-500 hover:bg-gray-200 hover:text-gray-700"
                aria-label="Close insert video dialog"
              >
                ×
              </button>
            </div>
            <div className="px-4 py-3">
              <label className="text-xs font-semibold uppercase tracking-wide text-[#516a88]">
                Video URL
                <span className="ml-1 text-[11px] font-medium text-[#8a97a7]">
                  (YouTube, Vimeo, Vine, Instagram, Dailymotion or Youku)
                </span>
              </label>
              <input
                type="text"
                value={videoUrl}
                onChange={(event) => setVideoUrl(event.target.value)}
                className="mt-1.5 h-9 w-full rounded-md border border-gray-300 px-2.5 text-sm text-gray-800 outline-none focus:border-[#7aa5ef]"
              />
            </div>
            <div className="flex justify-end border-t border-gray-200 px-4 py-3">
              <button
                type="button"
                onClick={applyVideo}
                disabled={!videoUrl.trim()}
                className="h-8 rounded-md bg-[#a9c0ec] px-4 text-xs font-semibold text-white disabled:cursor-not-allowed disabled:opacity-60"
              >
                Insert Video
              </button>
            </div>
          </div>
        </div>
      ) : null}
      <ConfirmActionModal
        open={clearTableConfirmOpen}
        title="Remove table?"
        description={
          <>
            This table contains text. Do you want to{" "}
            <span className="font-semibold">remove the entire table</span>?
          </>
        }
        cancelLabel="Cancel"
        confirmLabel="Remove table"
        confirmVariant="danger"
        onCancel={handleClearTableCancel}
        onConfirm={handleClearTableConfirm}
        overlayClassName="z-[10070]"
        ariaLabel="Confirm remove table"
      />
    </div>
  );
}
