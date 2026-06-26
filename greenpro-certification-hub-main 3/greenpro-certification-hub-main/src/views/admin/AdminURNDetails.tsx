"use client";

import { useState, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useRouter, useParams } from "next/navigation";
import {
  ArrowLeft, FileText, Download, Check, X, Clock, Eye,
  Package, CreditCard, MapPin, Zap, Droplets, Wind, Recycle,
  Factory, Leaf, Award, Lightbulb, AlertCircle, MessageSquare,
  CheckCircle2, Circle, Loader2, Upload, Send, ChevronRight,
  ChevronDown, Home, Edit, Save, ArrowRight, Trash2, File, Plus
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";

const fadeIn = (delay = 0) => ({
  initial: { opacity: 0, y: 12 },
  animate: { opacity: 1, y: 0 },
  transition: { delay, duration: 0.3 },
});

type TabStatus = "approved" | "pending" | "rejected";

const allTabs: { value: string; label: string; icon: typeof Eye; status: TabStatus }[] = [
  { value: "quick-view", label: "Quick View", icon: Eye, status: "approved" },
  { value: "payment", label: "Payment", icon: CreditCard, status: "approved" },
  { value: "product-design", label: "Product Design", icon: Package, status: "pending" },
  { value: "product-performance", label: "Product Performance", icon: Zap, status: "pending" },
  { value: "raw-materials", label: "Raw Materials", icon: Droplets, status: "pending" },
  { value: "manufacturing-process", label: "Manufacturing Process", icon: Factory, status: "pending" },
  { value: "waste-management", label: "Waste Management", icon: Recycle, status: "pending" },
  { value: "life-cycle-approach", label: "Life Cycle Approach", icon: Leaf, status: "pending" },
  { value: "product-stewardship", label: "Product Stewardship", icon: Award, status: "pending" },
  { value: "innovation", label: "Innovation", icon: Lightbulb, status: "pending" },
];

const statusStyles: Record<TabStatus, { dot: string; badge: string; label: string }> = {
  approved: { dot: "bg-success", badge: "bg-success/10 text-success", label: "Approved" },
  pending: { dot: "bg-warning", badge: "bg-warning/10 text-warning", label: "Pending" },
  rejected: { dot: "bg-destructive", badge: "bg-destructive/10 text-destructive", label: "Rejected" },
};

const workflowSteps = [
  { label: "EOI Submitted", status: "completed" as const },
  { label: "Proposal", status: "completed" as const },
  { label: "Payment", status: "completed" as const },
  { label: "Site Visit", status: "current" as const },
  { label: "Document Review", status: "upcoming" as const },
  { label: "Certified", status: "upcoming" as const },
];

/* ───── Save & Continue Footer ───── */
const SaveContinueFooter = ({ onSave, onSaveAndContinue, onBack, showBack = true }: {
  onSave: () => void; onSaveAndContinue: () => void; onBack?: () => void; showBack?: boolean;
}) => (
  <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}
    className="flex items-center justify-between rounded-xl border border-black/[0.05] bg-white p-4 mt-6 shadow-card">
    <div className="flex items-center gap-3">
      {showBack && onBack && (
        <Button variant="outline" size="sm" onClick={onBack} className="gap-2 border-border">
          <ArrowLeft className="h-4 w-4" /> Back
        </Button>
      )}
    </div>
    <div className="flex items-center gap-3">
      <Button variant="outline" size="sm" onClick={onSave} className="gap-2 border-primary/30 text-primary hover:bg-primary/5">
        <Save className="h-4 w-4" /> Save Draft
      </Button>
      <Button size="sm" onClick={onSaveAndContinue} className="gap-2 bg-primary hover:bg-primary/90 text-white shadow-md">
        Save & Continue <ArrowRight className="h-4 w-4" />
      </Button>
    </div>
  </motion.div>
);

/* ───── Final Review & Scoring (collapsible, placed at the bottom) ───── */
const FinalReviewSection = ({ credits = "", maxCredits = "" }: { credits?: string; maxCredits?: string }) => {
  const [open, setOpen] = useState(false);
  const toolbar = ["✏️", "B", "U", "🖊", "A▾", "≡", "≡▾", "🔗", "🖼", "</>"];
  return (
    <div className="rounded-2xl border border-border bg-white overflow-hidden">
      <button onClick={() => setOpen(o => !o)}
        className="w-full flex items-center justify-between gap-3 px-5 py-4 hover:bg-muted/20 transition-colors">
        <div className="flex items-center gap-3">
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10">
            <MessageSquare className="h-4 w-4 text-primary" />
          </span>
          <div className="text-left">
            <h3 className="text-sm font-semibold text-foreground">Final Review, Technical Advisory &amp; Credits</h3>
            <p className="text-xs text-muted-foreground">Reviewer notes and credit scoring for this section</p>
          </div>
        </div>
        <ChevronDown className={`h-4 w-4 text-muted-foreground transition-transform ${open ? "rotate-180" : ""}`} />
      </button>
      {open && (
        <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }}
          className="border-t border-border p-5 space-y-5">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <div className="space-y-1.5">
              <Label className="text-xs font-bold uppercase tracking-wider text-primary">Final Review</Label>
              <div className="rounded-lg border border-green-200 bg-green-50/30">
                <div className="flex items-center gap-1 border-b border-green-200 px-3 py-1.5 flex-wrap">
                  {toolbar.map((t, i) => (
                    <span key={i} className="text-xs px-1.5 py-0.5 text-muted-foreground hover:bg-muted/40 rounded cursor-pointer select-none">{t}</span>
                  ))}
                </div>
                <Textarea placeholder="Add review notes..." className="border-0 bg-transparent focus-visible:ring-0 min-h-[90px] resize-none" />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs font-bold uppercase tracking-wider text-amber-600">Technical Advisory</Label>
              <div className="rounded-lg border border-amber-200 bg-amber-50/30">
                <div className="flex items-center gap-1 border-b border-amber-200 px-3 py-1.5 flex-wrap">
                  {toolbar.map((t, i) => (
                    <span key={i} className="text-xs px-1.5 py-0.5 text-muted-foreground hover:bg-muted/40 rounded cursor-pointer select-none">{t}</span>
                  ))}
                </div>
                <Textarea placeholder="Add technical advice..." className="border-0 bg-transparent focus-visible:ring-0 min-h-[90px] resize-none" />
              </div>
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label className="text-xs font-bold uppercase tracking-wider text-primary">Credits</Label>
              <Input placeholder="Enter numbers only" defaultValue={credits} className="h-10 bg-muted/10" />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs font-bold uppercase tracking-wider text-primary">Maximum Credits</Label>
              <Input placeholder="Enter numbers only" defaultValue={maxCredits} className="h-10 bg-muted/10" />
            </div>
          </div>
        </motion.div>
      )}
    </div>
  );
};

/* ───── Section Header (clean accordion) ───── */
const SectionHeader = ({ title, expanded, onToggle, icon: Icon = FileText }: {
  title: string; expanded: boolean; onToggle: () => void; icon?: typeof FileText;
}) => (
  <button onClick={onToggle}
    className={`w-full flex items-center justify-between px-5 py-4 rounded-xl border transition-all ${
      expanded ? "border-primary/30 bg-primary/5" : "border-border bg-white hover:bg-muted/20"
    }`}>
    <div className="flex items-center gap-3">
      <span className={`flex h-9 w-9 items-center justify-center rounded-lg transition-colors ${
        expanded ? "bg-primary text-white" : "bg-primary/10 text-primary"
      }`}>
        <Icon className="h-4 w-4" />
      </span>
      <span className="text-sm font-semibold text-foreground text-left">{title}</span>
    </div>
    <ChevronDown className={`h-4 w-4 text-muted-foreground transition-transform ${expanded ? "rotate-180" : ""}`} />
  </button>
);

/* ───── Document Upload Component ───── */
const DocumentUploadSection = ({ title = "Upload: Supporting Documents", description = "", maxSize = "5MB" }: {
  title?: string; description?: string; maxSize?: string;
}) => {
  const [files, setFiles] = useState<{ name: string; size: string; type: string; date: string }[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFiles = e.target.files;
    if (!selectedFiles) return;
    const newFiles = Array.from(selectedFiles).map(f => ({
      name: f.name,
      size: (f.size / 1024 / 1024).toFixed(2) + " MB",
      type: f.type.split("/")[1]?.toUpperCase() || "FILE",
      date: new Date().toLocaleDateString("en-IN"),
    }));
    setFiles(prev => [...prev, ...newFiles]);
    e.target.value = "";
  };

  const removeFile = (index: number) => setFiles(prev => prev.filter((_, i) => i !== index));

  return (
    <div className="space-y-3">
      {title && <h4 className="text-sm font-bold text-foreground">{title}</h4>}
      {description && <p className="text-xs text-muted-foreground">{description}</p>}

      {/* Drop zone */}
      <div
        onClick={() => fileInputRef.current?.click()}
        className="border-2 border-dashed border-primary/30 rounded-xl p-6 text-center cursor-pointer hover:border-primary/60 hover:bg-primary/5 transition-all group"
      >
        <input ref={fileInputRef} type="file" multiple accept=".pdf,.xlsx,.xls,.jpg,.jpeg,.png" className="hidden" onChange={handleFileSelect} />
        <div className="flex flex-col items-center gap-2">
          <div className="h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center group-hover:bg-primary/20 transition-colors">
            <Upload className="h-5 w-5 text-primary" />
          </div>
          <p className="text-sm font-medium text-foreground">Click to upload or drag & drop</p>
          <p className="text-xs text-muted-foreground">PDF, Excel, JPG, PNG (Max {maxSize})</p>
        </div>
      </div>

      {/* Uploaded files table */}
      {files.length > 0 && (
        <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} className="rounded-lg border overflow-hidden">
          <table className="w-full">
            <thead>
              <tr className="bg-primary/5">
                <th className="text-left text-xs font-semibold text-primary p-3">#</th>
                <th className="text-left text-xs font-semibold text-primary p-3">Document Name</th>
                <th className="text-left text-xs font-semibold text-primary p-3">Type</th>
                <th className="text-left text-xs font-semibold text-primary p-3">Size</th>
                <th className="text-left text-xs font-semibold text-primary p-3">Date</th>
                <th className="text-center text-xs font-semibold text-primary p-3">Action</th>
              </tr>
            </thead>
            <tbody>
              {files.map((f, i) => (
                <motion.tr key={i} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.05 }}
                  className="border-t hover:bg-muted/10">
                  <td className="p-3 text-sm text-muted-foreground">{i + 1}</td>
                  <td className="p-3">
                    <div className="flex items-center gap-2">
                      <File className="h-4 w-4 text-primary/60" />
                      <span className="text-sm font-medium text-foreground">{f.name}</span>
                    </div>
                  </td>
                  <td className="p-3"><span className="text-xs px-2 py-0.5 rounded bg-primary/10 text-primary font-medium">{f.type}</span></td>
                  <td className="p-3 text-sm text-muted-foreground">{f.size}</td>
                  <td className="p-3 text-sm text-muted-foreground">{f.date}</td>
                  <td className="p-3 text-center">
                    <button onClick={() => removeFile(i)} className="text-red-400 hover:text-red-600 transition-colors p-1">
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </td>
                </motion.tr>
              ))}
            </tbody>
          </table>
        </motion.div>
      )}

      {files.length === 0 && (
        <div className="rounded-lg border overflow-hidden">
          <table className="w-full">
            <thead>
              <tr className="bg-muted/30">
                <th className="text-left text-xs font-semibold text-muted-foreground p-3 w-1/3">Document</th>
                <th className="text-left text-xs font-semibold text-muted-foreground p-3 w-1/3">Original Name</th>
                <th className="text-left text-xs font-semibold text-muted-foreground p-3 w-1/3">Uploaded Name</th>
              </tr>
            </thead>
            <tbody>
              <tr className="border-t">
                <td className="p-3 text-sm text-muted-foreground" colSpan={3}>
                  <div className="flex items-center gap-2 justify-center py-4">
                    <Upload className="h-4 w-4 text-muted-foreground/50" />
                    <span>No documents uploaded yet</span>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

/* ───── Editable Data Entry Table ───── */
const EditableDataEntryTable = ({ headers, initialRows }: { headers: string[]; initialRows: (string | number)[][] }) => {
  const [rows, setRows] = useState(initialRows.map(r => [...r]));

  const updateCell = (rowIdx: number, colIdx: number, value: string) => {
    setRows(prev => {
      const updated = prev.map(r => [...r]);
      updated[rowIdx][colIdx] = value;
      return updated;
    });
  };

  const addRow = () => {
    setRows(prev => [...prev, Array(headers.length).fill("")]);
  };

  return (
    <div className="space-y-2">
      <div className="overflow-x-auto rounded-lg border">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-primary/5">
              {headers.map(h => (
                <th key={h} className="text-left text-xs font-semibold text-primary p-3 whitespace-nowrap">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row, i) => (
              <tr key={i} className="border-t hover:bg-muted/5">
                {row.map((cell, j) => (
                  <td key={j} className="p-1.5">
                    {j === 0 ? (
                      <span className="px-1.5 py-1 text-sm font-medium text-foreground">{cell}</span>
                    ) : j === 1 ? (
                      <span className="px-1.5 py-1 text-sm font-medium text-foreground">{cell}</span>
                    ) : (
                      <input
                        type="text"
                        value={String(cell)}
                        onChange={e => updateCell(i, j, e.target.value)}
                        className="w-full px-2 py-1.5 text-sm rounded border border-border/60 bg-white focus:border-primary focus:ring-1 focus:ring-primary/30 outline-none transition-all placeholder:text-muted-foreground/40"
                        placeholder="Enter value"
                      />
                    )}
                  </td>
                ))}
              </tr>
            ))}
            {/* Input row at bottom */}
            <tr className="border-t bg-green-50/30">
              {headers.map((_, j) => (
                <td key={j} className="p-1.5">
                  {j < 2 ? (
                    <span className="px-1.5 py-1 text-xs text-primary font-medium italic">{j === 0 ? "+" : "New entry..."}</span>
                  ) : (
                    <input
                      type="text"
                      className="w-full px-2 py-1.5 text-sm rounded border border-primary/30 bg-white focus:border-primary focus:ring-1 focus:ring-primary/30 outline-none transition-all placeholder:text-muted-foreground/40"
                      placeholder="—"
                    />
                  )}
                </td>
              ))}
            </tr>
          </tbody>
        </table>
      </div>
      <Button variant="outline" size="sm" onClick={addRow} className="gap-1.5 text-primary border-primary/30 hover:bg-primary/5">
        <Plus className="h-3.5 w-3.5" /> Add Row
      </Button>
    </div>
  );
};

/* ───── Credit Criteria Table ───── */
const CreditCriteriaTable = ({ creditNo, category, criteria }: { creditNo: string; category: string; criteria: { label: string; sub?: string; points?: number | string }[] }) => (
  <div className="overflow-x-auto rounded-lg border">
    <table className="w-full text-sm">
      <thead>
        <tr className="bg-muted/30">
          <th className="text-left text-xs font-semibold text-muted-foreground p-3 w-20">CREDITS</th>
          <th className="text-left text-xs font-semibold text-muted-foreground p-3">CRITERIA</th>
          <th className="text-right text-xs font-semibold text-muted-foreground p-3 w-28">CREDIT POINTS</th>
        </tr>
      </thead>
      <tbody>
        <tr className="border-t">
          <td className="p-3 text-sm font-medium" rowSpan={criteria.length + 1}>{creditNo}</td>
          <td className="p-3 text-sm font-semibold" colSpan={2}>{category}</td>
        </tr>
        {criteria.map((c, i) => (
          <tr key={i} className="border-t">
            <td className="p-3 text-sm text-muted-foreground">{c.sub && <span className="font-medium text-foreground">{c.sub}<br /></span>}{c.label}</td>
            <td className="p-3 text-sm text-right font-medium">{c.points ?? ""}</td>
          </tr>
        ))}
      </tbody>
    </table>
  </div>
);

/* ═══════════════════════════════════════════ */
const AdminURNDetails = () => {
  const { toast } = useToast();
  const router = useRouter();
  const params = useParams();
  const urnId = params.urnId as string | undefined;
  const [activeTab, setActiveTab] = useState("quick-view");
  const [remarks, setRemarks] = useState("");
  const [showRejectDialog, setShowRejectDialog] = useState(false);
  const [rejectRemarks, setRejectRemarks] = useState("");
  const [expandedSections, setExpandedSections] = useState<Record<string, boolean>>({});

  const toggleSection = (key: string) => setExpandedSections(prev => ({ ...prev, [key]: !prev[key] }));
  const isExpanded = (key: string) => expandedSections[key] !== false;

  const urnNumber = urnId || "URN-20260326162423";

  const currentTabIndex = allTabs.findIndex(t => t.value === activeTab);

  const handleSave = () => {
    toast({ title: "Draft saved successfully", description: `${allTabs[currentTabIndex]?.label} data saved.` });
  };

  const handleSaveAndContinue = () => {
    toast({ title: "Saved & moving to next section", description: `${allTabs[currentTabIndex]?.label} saved.` });
    if (currentTabIndex < allTabs.length - 1) {
      setActiveTab(allTabs[currentTabIndex + 1].value);
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const handleBack = () => {
    if (currentTabIndex > 0) {
      setActiveTab(allTabs[currentTabIndex - 1].value);
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const handleApprove = (section: string) => {
    toast({ title: `${section} approved successfully` });
  };
  const handleReject = () => {
    toast({ title: "Section rejected", variant: "destructive" });
    setShowRejectDialog(false);
    setRejectRemarks("");
  };

  /* ───── Tab Content Renderers ───── */

  const renderQuickView = () => (
    <motion.div {...fadeIn(0.05)} className="space-y-6">
      {/* Workflow Progress */}
      <div className="rounded-xl border bg-white p-6">
        <h3 className="text-sm font-semibold text-foreground mb-4">Certification Workflow Progress</h3>
        <div className="flex items-center justify-between relative">
          <div className="absolute top-5 left-8 right-8 h-0.5 bg-border" />
          <div className="absolute top-5 left-8 h-0.5 bg-primary" style={{ width: "45%" }} />
          {workflowSteps.map((step, i) => (
            <div key={step.label} className="relative z-10 flex flex-col items-center gap-2">
              <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: i * 0.08, type: "spring" }}
                className={`flex h-10 w-10 items-center justify-center rounded-full border-2 ${
                  step.status === "completed" ? "bg-primary border-primary text-white" :
                  step.status === "current" ? "bg-white border-primary text-primary ring-4 ring-primary/20" :
                  "bg-white border-border text-muted-foreground"
                }`}>
                {step.status === "completed" ? <Check className="h-4 w-4" /> :
                 step.status === "current" ? <Loader2 className="h-4 w-4 animate-spin" /> :
                 <Circle className="h-4 w-4" />}
              </motion.div>
              <span className={`text-xs font-medium text-center max-w-[80px] ${
                step.status === "completed" ? "text-primary" : step.status === "current" ? "text-foreground" : "text-muted-foreground"
              }`}>{step.label}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        {[
          { label: "Vendor", value: "Astral Limited", sub: "Construction Chemicals" },
          { label: "Products", value: "3", sub: "Under this URN" },
          { label: "Total Due", value: "₹25,000", sub: "₹15,000 paid" },
          { label: "Documents", value: "8/12", sub: "Sections submitted" },
          { label: "Site Visit", value: "Scheduled", sub: "28-03-2026" },
        ].map((card, i) => (
          <motion.div key={card.label} {...fadeIn(0.05 * i)}
            className="rounded-xl border bg-white p-4 hover:shadow-md transition-all">
            <p className="text-xs text-muted-foreground font-medium">{card.label}</p>
            <p className="text-lg font-bold text-foreground mt-1">{card.value}</p>
            <p className="text-xs text-muted-foreground mt-0.5">{card.sub}</p>
          </motion.div>
        ))}
      </div>

      {/* Two-column layout */}
      <div className="grid md:grid-cols-2 gap-6">
        <div className="rounded-xl border bg-white p-6 space-y-4">
          <h3 className="font-semibold flex items-center gap-2"><Package className="h-4 w-4 text-primary" /> Products List</h3>
          <div className="overflow-hidden rounded-lg border">
            <table className="w-full">
              <thead>
                <tr className="bg-primary/5">
                  <th className="text-left text-xs font-semibold text-primary p-3">Product EOI</th>
                  <th className="text-center text-xs font-semibold text-primary p-3">No of Units</th>
                  <th className="text-center text-xs font-semibold text-primary p-3">Status</th>
                </tr>
              </thead>
              <tbody>
                {[
                  { eoi: "GPRIL078001", product: "Hilux", units: 1, status: "Pending" },
                  { eoi: "GPRIL078002", product: "Hicem", units: 1, status: "Pending" },
                  { eoi: "GPRIL078003", product: "Greenco", units: 1, status: "Approved" },
                ].map(item => (
                  <tr key={item.eoi} className="border-t hover:bg-muted/10">
                    <td className="p-3">
                      <p className="text-sm font-medium">{item.eoi}</p>
                      <p className="text-xs text-muted-foreground">{item.product}</p>
                    </td>
                    <td className="p-3 text-center text-sm">{item.units}</td>
                    <td className="p-3 text-center">
                      <span className={`text-xs px-2.5 py-1 rounded-full font-medium ${item.status === "Approved" ? "bg-green-100 text-green-700" : "bg-yellow-100 text-yellow-700"}`}>{item.status}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="rounded-xl border bg-white p-6 space-y-4">
          <h3 className="font-semibold flex items-center gap-2"><MapPin className="h-4 w-4 text-primary" /> Vendor & Manufacturing Details</h3>
          <div className="space-y-3">
            {[
              ["Company", "Ramco Industries Limited"],
              ["Contact", "Chirag Kapadia"],
              ["Email", "chirag.kapadia@ramco.com"],
              ["Phone", "+91 9099003368"],
              ["State", "Tamil Nadu"],
              ["Category", "Construction Chemicals"],
            ].map(([label, value]) => (
              <div key={label} className="flex items-center justify-between py-2 border-b border-border/40 last:border-0">
                <span className="text-sm text-muted-foreground">{label}</span>
                <span className="text-sm font-medium">{value}</span>
              </div>
            ))}
          </div>

          <h4 className="text-sm font-semibold text-foreground pt-2">Manufacturing Unit Details</h4>
          <div className="rounded-lg border overflow-hidden">
            <table className="w-full">
              <thead>
                <tr className="bg-primary/5">
                  <th className="text-left text-xs font-semibold text-primary p-3">EOI Number</th>
                  <th className="text-left text-xs font-semibold text-primary p-3">Plant Name</th>
                  <th className="text-left text-xs font-semibold text-primary p-3">Plant Location</th>
                </tr>
              </thead>
              <tbody>
                <tr className="border-t">
                  <td className="p-3"><p className="text-sm font-semibold">GPRIL078001</p><p className="text-xs text-muted-foreground">Hilux</p></td>
                  <td className="p-3 text-sm">Ramco Plant</td>
                  <td className="p-3 text-sm">Tamil Nadu</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <SaveContinueFooter onSave={handleSave} onSaveAndContinue={handleSaveAndContinue} showBack={false} />
    </motion.div>
  );

  const renderPayment = () => (
    <motion.div {...fadeIn(0.05)} className="space-y-6">
      <div className="grid md:grid-cols-2 gap-6">
        {/* Registration Fee */}
        <div className="rounded-xl border bg-white p-6 space-y-4">
          <h3 className="text-lg font-semibold text-foreground">Registration Fee</h3>
          <div className="space-y-3">
            {[
              ["Proposal File Details", "1774524693GreenPro_Assessment_Report.pdf"],
              ["Quoted Amount", "285000.00"],
              ["GST Amount", "51300.00"],
              ["TDS Amount", "28500"],
              ["Total Amount", "307800.00"],
            ].map(([label, value]) => (
              <div key={label} className="flex items-start gap-2">
                <span className="text-sm font-semibold text-foreground min-w-[160px]">{label}</span>
                <span className="text-sm text-muted-foreground">: {value}</span>
              </div>
            ))}
            <div className="flex items-start gap-2">
              <span className="text-sm font-semibold text-foreground min-w-[160px]">Status</span>
              <span>: <span className="text-xs px-2.5 py-1 rounded-full bg-green-100 text-green-700 font-medium">APPROVED</span></span>
            </div>
            {[
              ["Payment Mode", "Neft_or_rtgs"],
              ["Reference No", "1111111111"],
              ["TDS File", "No File Uploaded!"],
            ].map(([label, value]) => (
              <div key={label} className="flex items-start gap-2">
                <span className="text-sm font-semibold text-foreground min-w-[160px]">{label}</span>
                <span className="text-sm text-muted-foreground">: {value}</span>
              </div>
            ))}
          </div>
        </div>
        {/* Certification Fee */}
        <div className="rounded-xl border bg-white p-6 space-y-4">
          <h3 className="text-lg font-semibold text-foreground">Certification Fee</h3>
          <div className="space-y-3">
            <div className="flex items-start gap-2">
              <span className="text-sm font-semibold text-foreground min-w-[180px]">Products To Be Certified</span>
              <span className="text-sm text-muted-foreground">: GPRIL078001 - Hilux,<br />GPRIL078002 - Hicem,<br />GPRIL078003 - Greenco</span>
            </div>
            {[
              ["Quoted Amount", "285000.00"],
              ["GST Amount", "51300.00"],
              ["TDS Amount", "28500"],
              ["Total Amount", "307800.00"],
            ].map(([label, value]) => (
              <div key={label} className="flex items-start gap-2">
                <span className="text-sm font-semibold text-foreground min-w-[180px]">{label}</span>
                <span className="text-sm text-muted-foreground">: {value}</span>
              </div>
            ))}
            <div className="flex items-start gap-2">
              <span className="text-sm font-semibold text-foreground min-w-[180px]">Status</span>
              <span>: <span className="text-xs px-2.5 py-1 rounded-full bg-green-100 text-green-700 font-medium">APPROVED</span></span>
            </div>
          </div>
        </div>
      </div>
      <SaveContinueFooter onSave={handleSave} onSaveAndContinue={handleSaveAndContinue} onBack={handleBack} />
    </motion.div>
  );

  const renderProductDesign = () => (
    <motion.div {...fadeIn(0.05)} className="space-y-4">
      <div className="space-y-4">
        <SectionHeader icon={Package} title="Product Design - Introduction" expanded={isExpanded("pd-intro")} onToggle={() => toggleSection("pd-intro")} />
        {isExpanded("pd-intro") && (
          <div className="rounded-xl border bg-white p-6 space-y-6">
            <div className="space-y-3">
              <h4 className="text-base font-semibold text-primary">Eco-Vision Statement</h4>
              <p className="text-xs text-muted-foreground">The vision can be a part of Quality / Environment / Energy / Sustainability policy of an organization (pdf / word / image / excel).</p>
              <DocumentUploadSection title="Upload: Eco-Vision Statement" />
            </div>
            <div className="space-y-3">
              <h4 className="text-base font-semibold text-foreground">Strategies</h4>
              <p className="text-xs text-muted-foreground">Highlight the strategies adopted at organization level to achieve Eco-vision goals.</p>
            </div>
          </div>
        )}
      </div>
      <div className="space-y-4">
        <SectionHeader title="Examples" expanded={isExpanded("pd-examples")} onToggle={() => toggleSection("pd-examples")} />
        {isExpanded("pd-examples") && (
          <div className="rounded-xl border bg-white p-6 space-y-6">
            <div>
              <h4 className="text-base font-bold text-foreground">1. Resource Allocation</h4>
              <p className="text-xs text-muted-foreground mt-1">Provide the details of resources allocated for product design.</p>
              <ul className="list-disc ml-5 mt-2 text-xs text-muted-foreground space-y-1">
                <li>Product design team or department details with the structure</li>
                <li>Details of financial allocation and utilization for design improvement in the last three years</li>
              </ul>
            </div>
            <div>
              <h4 className="text-base font-bold text-foreground">2. Employees & Stakeholder Engagement</h4>
              <ul className="list-disc ml-5 mt-2 text-xs text-muted-foreground space-y-1">
                <li>Details of employees and stakeholders engagement program</li>
                <li>List down the measures implemented through the engagement programs</li>
              </ul>
            </div>
            <Textarea placeholder="Enter details..." className="min-h-[80px]" />
            <div className="space-y-3">
              <h4 className="text-sm font-bold text-foreground">Measures Implemented And Their Benefits</h4>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label className="text-xs font-bold uppercase text-muted-foreground">Measures Implemented</Label>
                  <Input placeholder="Enter measures" className="h-10" />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs font-bold uppercase text-muted-foreground">Benefits Achieved</Label>
                  <Input placeholder="Enter benefits" className="h-10" />
                </div>
              </div>
            </div>
            <DocumentUploadSection />
          </div>
        )}
      </div>
      <FinalReviewSection />
      <SaveContinueFooter onSave={handleSave} onSaveAndContinue={handleSaveAndContinue} onBack={handleBack} />
    </motion.div>
  );

  const renderProductPerformance = () => (
    <motion.div {...fadeIn(0.05)} className="space-y-4">
      <div className="space-y-4">
        <SectionHeader icon={Zap} title="Product Performance - Introduction" expanded={isExpanded("pp-intro")} onToggle={() => toggleSection("pp-intro")} />
        {isExpanded("pp-intro") && (
          <div className="rounded-xl border bg-white p-6 space-y-6">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label className="text-xs font-bold uppercase text-muted-foreground">Product Name</Label>
                <Input placeholder="Enter Product Name" className="h-10" />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs font-bold uppercase text-muted-foreground">File Name of the Test Report</Label>
                <Input placeholder="Enter File Name" className="h-10" />
              </div>
            </div>
            <DocumentUploadSection title="Upload: Product Performance Test Reports" />
          </div>
        )}
      </div>
      <FinalReviewSection />
      <SaveContinueFooter onSave={handleSave} onSaveAndContinue={handleSaveAndContinue} onBack={handleBack} />
    </motion.div>
  );

  const renderRawMaterials = () => (
    <motion.div {...fadeIn(0.05)} className="space-y-4">
      <div className="space-y-4">
        <SectionHeader icon={Droplets} title="Raw Materials – Introduction" expanded={isExpanded("rm-intro")} onToggle={() => toggleSection("rm-intro")} />
        {isExpanded("rm-intro") && (
          <div className="rounded-xl border bg-white p-6 space-y-4">
            <p className="text-sm text-muted-foreground">Complete the following steps to document raw material disclosure for this product.</p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {[
                { n: 1, title: "Material Disclosure", desc: "Declare all raw materials used in the product." },
                { n: 2, title: "Hazardous Substances", desc: "Provide test reports and elimination data." },
                { n: 3, title: "Recycled Content", desc: "Document recycled material usage and sourcing." },
              ].map(s => (
                <div key={s.n} className="rounded-xl border border-border bg-muted/10 p-4 hover:border-primary/40 hover:bg-white hover:shadow-md transition-all">
                  <div className="flex items-center gap-3 mb-2">
                    <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10 text-primary text-sm font-bold">{s.n}</span>
                    <h5 className="text-sm font-semibold text-foreground">{s.title}</h5>
                  </div>
                  <p className="text-xs text-muted-foreground leading-relaxed">{s.desc}</p>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
      <div className="space-y-4">
        <SectionHeader icon={AlertCircle} title="Elimination Of Hazardous Substances – Introduction" expanded={isExpanded("rm-hazardous")} onToggle={() => toggleSection("rm-hazardous")} />
        {isExpanded("rm-hazardous") && (
          <div className="rounded-xl border bg-white p-6 space-y-6">
            <p className="text-sm text-muted-foreground">Provide the details of the test carried out</p>
            <Textarea placeholder="Enter details..." className="min-h-[80px]" />
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label className="text-xs font-bold uppercase text-muted-foreground">Product Name</Label>
                <Input placeholder="Enter Product Name" className="h-10" />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs font-bold uppercase text-muted-foreground">File Name of the Test Report</Label>
                <Input placeholder="Enter File Name" className="h-10" />
              </div>
            </div>
            <DocumentUploadSection title="Upload: Test Reports For Hazardous Substances" />
          </div>
        )}
      </div>
      <FinalReviewSection />
      <SaveContinueFooter onSave={handleSave} onSaveAndContinue={handleSaveAndContinue} onBack={handleBack} />
    </motion.div>
  );

  const renderManufacturingProcess = () => (
    <motion.div {...fadeIn(0.05)} className="space-y-4">
      {/* Energy Efficiency */}
      <div className="space-y-4">
        <SectionHeader icon={Zap} title="Energy Efficiency – Introduction" expanded={isExpanded("mfg-energy")} onToggle={() => toggleSection("mfg-energy")} />
        {isExpanded("mfg-energy") && (
          <div className="rounded-xl border bg-white p-6 space-y-5">
            <div><strong className="text-sm">Intent:</strong><p className="text-xs text-muted-foreground mt-1">Enhance energy efficiency in the manufacturing process of the product.</p></div>
            <div><strong className="text-sm">Award of Points:</strong><p className="text-xs text-muted-foreground mt-1">Points shall be awarded for energy consumption of the plant.</p></div>
            <CreditCriteriaTable creditNo="4" category="Manufacturing Process" criteria={[
              { label: "Energy Efficiency" },
              { label: "Reduction in specific energy consumption > 5%" },
              { label: "Reduction in specific energy consumption > 10%" },
              { label: "Reduction in specific energy consumption > 15%" },
              { label: "Reduction in specific energy consumption > 20%", points: "As per product standard" },
            ]} />
            <EditableDataEntryTable
              headers={["S.No", "Parameters", "Unit", "Year 1", "Year 2", "2026"]}
              initialRows={[
                [1, "Production", "M³", "", "", ""],
                [2, "Total Energy Consumed", "kWh", "", "", ""],
                [3, "Specific Energy Consumption", "kWh/M³", "", "", ""],
                [4, "Reduction in SEC", "%", "", "", ""],
              ]}
            />
            <DocumentUploadSection title="Upload: Energy Efficiency Documents" />
          </div>
        )}
      </div>
      {/* Water Efficiency */}
      <div className="space-y-4">
        <SectionHeader icon={Droplets} title="Water Efficiency – Introduction" expanded={isExpanded("mfg-water")} onToggle={() => toggleSection("mfg-water")} />
        {isExpanded("mfg-water") && (
          <div className="rounded-xl border bg-white p-6 space-y-5">
            <div><strong className="text-sm">Intent:</strong><p className="text-xs text-muted-foreground mt-1">Reduce water consumption in the manufacturing process.</p></div>
            <CreditCriteriaTable creditNo="4" category="Manufacturing Process" criteria={[
              { label: "Water Efficiency" },
              { label: "Reduction in specific water consumption > 5%" },
              { label: "Reduction in specific water consumption > 10%" },
              { label: "Reduction in specific water consumption > 15%" },
              { label: "Reduction in specific water consumption > 20%", points: "As per product standard" },
            ]} />
            <EditableDataEntryTable
              headers={["S.No", "Parameters", "Unit", "Year 1", "Year 2", "2026"]}
              initialRows={[
                [1, "Production", "M³", "", "", ""],
                [2, "Total Water Consumed", "KL", "", "", ""],
                [3, "Specific Water Consumption", "KL/M³", "", "", ""],
                [4, "Reduction in SWC", "%", "", "", ""],
              ]}
            />
            <DocumentUploadSection title="Upload: Water Efficiency Documents" />
          </div>
        )}
      </div>
      {/* Renewable Energy */}
      <div className="space-y-4">
        <SectionHeader icon={Wind} title="Renewable Energy – Introduction" expanded={isExpanded("mfg-renewable")} onToggle={() => toggleSection("mfg-renewable")} />
        {isExpanded("mfg-renewable") && (
          <div className="rounded-xl border bg-white p-6 space-y-5">
            <div><strong className="text-sm">Intent:</strong><p className="text-xs text-muted-foreground mt-1">Promote use of renewable energy sources.</p></div>
            <EditableDataEntryTable
              headers={["S.No", "Parameters", "Unit", "Year 1", "Year 2", "2026"]}
              initialRows={[
                [1, "Total Energy Consumed", "kWh", "", "", ""],
                [2, "Renewable Energy Consumed", "kWh", "", "", ""],
                [3, "Renewable Energy %", "%", "", "", ""],
              ]}
            />
            <DocumentUploadSection title="Upload: Renewable Energy Documents" />
          </div>
        )}
      </div>
      {/* Manufacturing Unit */}
      <div className="space-y-4">
        <button className="w-full flex items-center justify-between px-5 py-3.5 rounded-lg bg-primary text-primary-foreground font-medium text-sm hover:bg-primary-hover transition-colors"
          onClick={() => toggleSection("mfg-unit")}>
          <div className="flex items-center gap-2">
            <ChevronDown className={`h-4 w-4 transition-transform ${isExpanded("mfg-unit") ? "rotate-0" : "-rotate-90"}`} />
            Manufacturing Unit
          </div>
          <ChevronDown className={`h-4 w-4 transition-transform ${isExpanded("mfg-unit") ? "rotate-180" : ""}`} />
        </button>
        {isExpanded("mfg-unit") && (
          <div className="rounded-xl border bg-white p-6 space-y-6">
            <div className="space-y-1.5">
              <Label className="text-xs font-bold uppercase text-muted-foreground">Unit Name:</Label>
              <Input className="h-10" />
            </div>
            <div className="space-y-2">
              <h4 className="text-base font-bold">Overall Reduction in Specific Energy Consumption on Weighted Average basis</h4>
              <p className="text-sm text-muted-foreground">0</p>
            </div>
            <div className="space-y-2">
              <h4 className="text-base font-bold">Overall Reduction in Specific Water Consumption on Weighted Average basis</h4>
              <p className="text-sm text-muted-foreground">0</p>
            </div>
            <div className="space-y-2">
              <h4 className="text-base font-bold">Renewable Energy as % of total energy consumptions:</h4>
              <p className="text-xs text-muted-foreground">[(Sum of renewable energy) / (Sum of total Energy)] x 100</p>
              <p className="text-sm text-muted-foreground">0</p>
            </div>
            <Textarea placeholder="Provide details of best practices implemented..." className="min-h-[80px]" />
            <DocumentUploadSection />
          </div>
        )}
      </div>
      <FinalReviewSection />
      <SaveContinueFooter onSave={handleSave} onSaveAndContinue={handleSaveAndContinue} onBack={handleBack} />
    </motion.div>
  );

  const renderWasteManagement = () => (
    <motion.div {...fadeIn(0.05)} className="space-y-4">
      <div className="space-y-4">
        <SectionHeader icon={Recycle} title="Waste Management – Introduction" expanded={isExpanded("wm-intro")} onToggle={() => toggleSection("wm-intro")} />
        {isExpanded("wm-intro") && (
          <div className="rounded-xl border bg-white p-6 space-y-6">
            <button className="w-full flex items-center justify-between px-5 py-3.5 rounded-lg bg-primary text-primary-foreground font-medium text-sm hover:bg-primary-hover transition-colors"
              onClick={() => toggleSection("wm-mfg-unit")}>
              <div className="flex items-center gap-2">
                <ChevronDown className={`h-4 w-4 transition-transform ${isExpanded("wm-mfg-unit") ? "rotate-0" : "-rotate-90"}`} />
                Manufacturing Unit
              </div>
              <ChevronDown className={`h-4 w-4 transition-transform ${isExpanded("wm-mfg-unit") ? "rotate-180" : ""}`} />
            </button>
            {isExpanded("wm-mfg-unit") && (
              <div className="space-y-6">
                <div className="space-y-1.5">
                  <Label className="text-xs font-bold uppercase text-muted-foreground">Unit Name:</Label>
                  <Input className="h-10" />
                </div>
                <div className="space-y-3">
                  <h4 className="text-base font-bold">Hazardous Waste</h4>
                  <p className="text-xs text-muted-foreground">Provide the details of hazardous waste generated in the last three years.</p>
                  <EditableDataEntryTable
                    headers={["S.No", "Parameters", "Unit", "Year 1", "Year 2", "2026"]}
                    initialRows={[
                      [1, "Production", "M³", "", "", ""],
                      [2, "Qty of Hazardous Waste Generated", "Kgs", "", "", ""],
                      [3, "Specific Hazardous Waste Disposed", "kg/PU", "", "", ""],
                      [4, "Reduction in Specific HW Disposal", "%", "", "", ""],
                    ]}
                  />
                </div>
                <div className="space-y-3">
                  <h4 className="text-base font-bold">Non Hazardous Waste</h4>
                  <p className="text-xs text-muted-foreground">Provide the details of non hazardous waste generated in the last three years.</p>
                  <EditableDataEntryTable
                    headers={["S.No", "Parameters", "Unit", "Year 1", "Year 2", "2026"]}
                    initialRows={[
                      [1, "Production", "M³", "", "", ""],
                      [2, "Qty of Non Hazardous Waste Generated", "Kgs", "", "", ""],
                      [3, "Specific Non Hazardous Waste Disposed", "kg/PU", "", "", ""],
                      [4, "Reduction in Specific NHW Disposal", "%", "", "", ""],
                    ]}
                  />
                </div>
                <Textarea placeholder="Provide details of waste management related projects..." className="min-h-[80px]" />
              </div>
            )}
            <div className="space-y-2 pt-4 border-t">
              <h4 className="text-base font-bold">Sum of all Hazardous waste</h4>
              <p className="text-sm">0</p>
              <h4 className="text-base font-bold">Sum of all Non Hazardous waste</h4>
              <p className="text-sm">0</p>
              <h4 className="text-base font-bold">Overall Reduction in Specific Hazardous Waste Disposal</h4>
              <p className="text-sm">0</p>
              <h4 className="text-base font-bold">Overall Reduction in Specific Non Hazardous Waste Disposal</h4>
              <p className="text-sm">0</p>
            </div>
            <DocumentUploadSection />
          </div>
        )}
      </div>
      <FinalReviewSection />
      <SaveContinueFooter onSave={handleSave} onSaveAndContinue={handleSaveAndContinue} onBack={handleBack} />
    </motion.div>
  );

  const renderLifeCycleApproach = () => (
    <motion.div {...fadeIn(0.05)} className="space-y-4">
      <div className="space-y-4">
        <SectionHeader icon={Leaf} title="Life Cycle Approach - Introduction" expanded={isExpanded("lca-intro")} onToggle={() => toggleSection("lca-intro")} />
        {isExpanded("lca-intro") && (
          <div className="rounded-xl border bg-white p-6 space-y-6">
            <div className="space-y-3">
              <h4 className="text-sm font-bold">Upload: Life Cycle Assessment Report</h4>
              <p className="text-xs text-muted-foreground">Life cycle assessment shall be carried out considering appropriate boundary condition and using a validated LCA tool.</p>
              <DocumentUploadSection title="" />
            </div>
            <div className="rounded-xl border bg-muted/10 p-6 space-y-3">
              <p className="text-sm text-muted-foreground">Provide the details of the measures implemented to reduce environmental impact based on life cycle assessment.</p>
              <Textarea placeholder="Enter details..." className="min-h-[80px]" />
            </div>
            <DocumentUploadSection />
          </div>
        )}
      </div>
      <FinalReviewSection />
      <SaveContinueFooter onSave={handleSave} onSaveAndContinue={handleSaveAndContinue} onBack={handleBack} />
    </motion.div>
  );

  const renderProductStewardship = () => (
    <motion.div {...fadeIn(0.05)} className="space-y-4">
      <div className="space-y-4">
        <SectionHeader icon={Award} title="Product Stewardship – Introduction" expanded={isExpanded("ps-intro")} onToggle={() => toggleSection("ps-intro")} />
        {isExpanded("ps-intro") && (
          <div className="rounded-xl border bg-white p-6 space-y-6">
            <p className="text-xs text-muted-foreground">Provide the details of the education and awareness programs conducted.</p>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label className="text-xs font-bold uppercase text-muted-foreground">Product Name</Label>
                <Input placeholder="Enter Product Name" className="h-10" />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs font-bold uppercase text-muted-foreground">File Name of the Test Report</Label>
                <Input placeholder="Enter File Name" className="h-10" />
              </div>
            </div>
            <DocumentUploadSection />
          </div>
        )}
      </div>
      <div className="space-y-4">
        <SectionHeader icon={CheckCircle2} title="Quality Management System" expanded={isExpanded("ps-qms")} onToggle={() => toggleSection("ps-qms")} />
        {isExpanded("ps-qms") && (
          <div className="rounded-xl border bg-white p-6 space-y-6">
            <div><strong className="text-sm">Intent:</strong><p className="text-xs text-muted-foreground mt-1">Reduce rejection rate of products after dispatch.</p></div>
            <CreditCriteriaTable creditNo="7" category="Product Stewardship" criteria={[
              { label: "Quality Management System" },
              { label: "Minimize product rejection rate after dispatch", sub: "Credit 7.2", points: 1 },
            ]} />
            <Textarea placeholder="Provide the details of measures implemented..." className="min-h-[80px]" />
            <DocumentUploadSection />
          </div>
        )}
      </div>
      <div className="space-y-4">
        <SectionHeader icon={Recycle} title="Extended Producer Responsibility" expanded={isExpanded("ps-epr")} onToggle={() => toggleSection("ps-epr")} />
        {isExpanded("ps-epr") && (
          <div className="rounded-xl border bg-white p-6 space-y-6">
            <div><strong className="text-sm">Intent:</strong><p className="text-xs text-muted-foreground mt-1">Encourage manufacturers to institute a mechanism for product take-back.</p></div>
            <CreditCriteriaTable creditNo="7" category="Product Stewardship" criteria={[
              { label: "Extended Producer Responsibility" },
              { label: "Institute a system for product take-back", sub: "Credit 7.3", points: 1 },
              { label: "Use green/recycled packaging materials", points: 1 },
            ]} />
            <Textarea placeholder="Provide details of product take-back measures." className="min-h-[80px]" />
            <Textarea placeholder="Provide details of green packaging." className="min-h-[80px]" />
            <DocumentUploadSection />
          </div>
        )}
      </div>
      <FinalReviewSection />
      <SaveContinueFooter onSave={handleSave} onSaveAndContinue={handleSaveAndContinue} onBack={handleBack} />
    </motion.div>
  );

  const renderInnovation = () => (
    <motion.div {...fadeIn(0.05)} className="space-y-4">
      <div className="space-y-4">
        <SectionHeader icon={Lightbulb} title="Product Innovation - Introduction" expanded={isExpanded("inn-intro")} onToggle={() => toggleSection("inn-intro")} />
        {isExpanded("inn-intro") && (
          <div className="rounded-xl border bg-white p-6 space-y-6">
            <p className="text-sm text-muted-foreground">Provide the details of innovative measures implemented at any stage of the life cycle.</p>
            <Textarea placeholder="Enter details..." className="min-h-[80px]" />
            <DocumentUploadSection title="Upload: Supporting Documents" description="Provide any additional documentation such as calculations, images, etc." />
          </div>
        )}
      </div>
      <FinalReviewSection />
      <SaveContinueFooter onSave={handleSave} onSaveAndContinue={handleSaveAndContinue} onBack={handleBack} />
    </motion.div>
  );

  const tabContent: Record<string, () => JSX.Element> = {
    "quick-view": renderQuickView,
    "payment": renderPayment,
    "product-design": renderProductDesign,
    "product-performance": renderProductPerformance,
    "raw-materials": renderRawMaterials,
    "manufacturing-process": renderManufacturingProcess,
    "waste-management": renderWasteManagement,
    "life-cycle-approach": renderLifeCycleApproach,
    "product-stewardship": renderProductStewardship,
    "innovation": renderInnovation,
  };

  const approvedCount = allTabs.filter(t => t.status === "approved").length;
  const progress = Math.round((approvedCount / allTabs.length) * 100);
  const activeTabMeta = allTabs.find(t => t.value === activeTab);

  const stats = [
    { label: "Progress", value: `${progress}%`, sub: `${approvedCount}/${allTabs.length} sections`, icon: CheckCircle2, color: "text-primary", ring: "from-primary/20 to-primary/5" },
    { label: "Approved", value: String(approvedCount), sub: "Sections signed off", icon: Award, color: "text-success", ring: "from-success/20 to-success/5" },
    { label: "Downloads", value: "8", sub: "Documents available", icon: Download, color: "text-info", ring: "from-info/20 to-info/5" },
    { label: "Total Payment", value: "₹3.07L", sub: "₹1.5L received", icon: CreditCard, color: "text-warning", ring: "from-warning/20 to-warning/5" },
  ];

  return (
    <div className="space-y-6">
      {/* Breadcrumb */}
      <div className="flex items-center gap-2 text-sm">
        <button onClick={() => router.push("/admin/products?tab=uncertified")} className="flex items-center gap-1 text-muted-foreground hover:text-primary transition-colors">
          <Home className="h-4 w-4" />
        </button>
        <ChevronRight className="h-3.5 w-3.5 text-muted-foreground" />
        <button onClick={() => router.push("/admin/products?tab=uncertified")} className="text-muted-foreground hover:text-primary transition-colors">
          Un-certified Products List
        </button>
        <ChevronRight className="h-3.5 w-3.5 text-muted-foreground" />
        <span className="text-primary font-semibold">{urnNumber}</span>
      </div>

      {/* Header */}
      <motion.div {...fadeIn(0)} className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="icon" onClick={() => router.push("/admin/products?tab=uncertified")} className="hover:bg-muted/50">
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div>
            <h1 className="text-xl font-bold text-foreground">Process Review</h1>
            <p className="text-sm text-muted-foreground">{urnNumber} · Astral Limited</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" className="gap-2"><Download className="h-4 w-4" /> Download All</Button>
          <Button variant="outline" size="sm" onClick={() => setShowRejectDialog(true)} className="gap-2 border-destructive/30 text-destructive hover:bg-destructive/5">
            <X className="h-4 w-4" /> Reject
          </Button>
          <Button size="sm" className="gap-2 bg-primary hover:bg-primary/90 text-white shadow-md">
            <Check className="h-4 w-4" /> Approve URN
          </Button>
        </div>
      </motion.div>

      {/* Top Statistics Bar (glassmorphism) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((s, i) => (
          <motion.div key={s.label} {...fadeIn(0.05 * i)}
            className="glass-card rounded-2xl p-4 flex items-center gap-4 transition-all duration-300 hover:scale-[1.03] hover:shadow-lg">
            <div className="h-12 w-12 shrink-0 rounded-xl bg-[#F9FAFB] border border-black/[0.05] flex items-center justify-center">
              <s.icon className={`h-5 w-5 ${s.color}`} />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-medium text-muted-foreground">{s.label}</p>
              <p className="text-xl font-bold font-heading text-foreground leading-tight">{s.value}</p>
              <p className="text-[11px] text-muted-foreground truncate">{s.sub}</p>
            </div>
          </motion.div>
        ))}
      </div>

      {/* Main layout: fixed sidebar + content */}
      <div className="flex flex-col lg:flex-row gap-6 items-start">
        {/* Sidebar */}
        <aside className="w-full lg:w-72 shrink-0 lg:sticky lg:top-20">
          <motion.div {...fadeIn(0.1)} className="glass-panel rounded-2xl p-3 space-y-1">
            <p className="px-3 py-2 text-[11px] font-bold uppercase tracking-wider text-muted-foreground">Sections</p>
            {allTabs.map((tab) => {
              const active = activeTab === tab.value;
              const st = statusStyles[tab.status];
              return (
                <button key={tab.value} onClick={() => { setActiveTab(tab.value); window.scrollTo({ top: 0, behavior: "smooth" }); }}
                  className={`group w-full flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all duration-300 ${
                    active
                      ? "bg-primary text-white shadow-md"
                      : "text-foreground/70 hover:bg-primary/5 hover:text-foreground hover:translate-x-0.5"
                  }`}>
                  <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg transition-colors ${
                    active ? "bg-white/20" : "bg-muted/60 group-hover:bg-primary/10"
                  }`}>
                    <tab.icon className={`h-4 w-4 ${active ? "text-white" : "text-primary"}`} />
                  </span>
                  <span className="flex-1 text-left truncate">{tab.label}</span>
                  <span className={`h-2 w-2 shrink-0 rounded-full ${active ? "bg-white" : st.dot}`} />
                </button>
              );
            })}
          </motion.div>
        </aside>

        {/* Content area */}
        <div className="flex-1 min-w-0 space-y-4">
          {/* Active section header */}
          <motion.div {...fadeIn(0.12)} className="glass-panel rounded-2xl px-5 py-3.5 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              {activeTabMeta && (
                <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10">
                  <activeTabMeta.icon className="h-4 w-4 text-primary" />
                </span>
              )}
              <h2 className="text-base font-semibold text-foreground">{activeTabMeta?.label}</h2>
            </div>
            {activeTabMeta && (
              <span className={`text-xs px-3 py-1 rounded-full font-medium ${statusStyles[activeTabMeta.status].badge}`}>
                {statusStyles[activeTabMeta.status].label}
              </span>
            )}
          </motion.div>

          {/* Tab Content */}
          <AnimatePresence mode="wait">
            <div key={activeTab}>
              {tabContent[activeTab]?.()}
            </div>
          </AnimatePresence>
        </div>
      </div>

      {/* Reject Dialog */}
      <Dialog open={showRejectDialog} onOpenChange={setShowRejectDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Reject Submission</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="bg-red-50 border border-red-200 rounded-xl p-4 flex items-start gap-3">
              <AlertCircle className="h-5 w-5 text-red-500 mt-0.5 shrink-0" />
              <p className="text-sm text-red-700">This will send the submission back to the vendor for review and correction.</p>
            </div>
            <div className="space-y-2">
              <Label className="text-sm font-medium">Rejection Remarks *</Label>
              <Textarea value={rejectRemarks} onChange={e => setRejectRemarks(e.target.value)}
                placeholder="Provide specific feedback for the vendor..." className="min-h-[100px]" />
            </div>
            <div className="flex gap-3 justify-end">
              <Button variant="outline" onClick={() => setShowRejectDialog(false)}>Cancel</Button>
              <Button variant="destructive" onClick={handleReject} disabled={!rejectRemarks.trim()}>
                <X className="h-4 w-4 mr-1" /> Confirm Rejection
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default AdminURNDetails;
