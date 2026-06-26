"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { useRouter } from "next/navigation";
import {
  ArrowLeft, FileText, Upload, Download, Check, X, Clock, Eye,
  Package, CreditCard, MapPin, Zap, Droplets, Wind, Recycle,
  Factory, Leaf, Award, Lightbulb, Save, AlertCircle, ChevronRight,
  CheckCircle2, Circle, Loader2
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { PageHeader } from "@/components/ui/page-header";
import { useToast } from "@/hooks/use-toast";

const fadeIn = (delay = 0) => ({
  initial: { opacity: 0, y: 12 },
  animate: { opacity: 1, y: 0 },
  transition: { delay, duration: 0.35 },
});

type WorkflowStep = {
  label: string;
  status: "completed" | "current" | "upcoming";
};

const workflowSteps: WorkflowStep[] = [
  { label: "EOI Submitted", status: "completed" },
  { label: "Proposal", status: "completed" },
  { label: "Payment", status: "completed" },
  { label: "Site Visit", status: "current" },
  { label: "Document Review", status: "upcoming" },
  { label: "Certified", status: "upcoming" },
];

const documentSections = [
  { key: "product-design", label: "Product Design", icon: Package, status: "uploaded" },
  { key: "product-performance", label: "Product Performance", icon: Award, status: "uploaded" },
  { key: "production", label: "Production", icon: Factory, status: "pending" },
  { key: "raw-materials", label: "Raw Materials", icon: Leaf, status: "pending" },
  { key: "energy-efficiency", label: "Energy Efficiency", icon: Zap, status: "pending" },
  { key: "water-efficiency", label: "Water Efficiency", icon: Droplets, status: "pending" },
  { key: "renewable-energy", label: "Renewable Energy", icon: Wind, status: "uploaded" },
  { key: "waste-management", label: "Waste Management", icon: Recycle, status: "not-started" },
  { key: "manufacturing", label: "Manufacturing Process", icon: Factory, status: "not-started" },
  { key: "lifecycle", label: "Life Cycle Approach", icon: Leaf, status: "not-started" },
  { key: "stewardship", label: "Product Stewardship", icon: Award, status: "not-started" },
  { key: "innovation", label: "Innovation", icon: Lightbulb, status: "not-started" },
];

const statusColors: Record<string, string> = {
  "uploaded": "bg-green-100 text-green-700",
  "pending": "bg-yellow-100 text-yellow-700",
  "not-started": "bg-gray-100 text-gray-500",
  "rejected": "bg-red-100 text-red-700",
};

const VendorURNDetails = () => {
  const { toast } = useToast();
  const router = useRouter();
  const [activeTab, setActiveTab] = useState("overview");
  const [activeDocSection, setActiveDocSection] = useState("product-design");
  const [saving, setSaving] = useState(false);

  const handleUpload = (sectionName: string) => {
    toast({ title: `Document uploaded to ${sectionName}` });
  };

  const handleSave = async () => {
    setSaving(true);
    await new Promise(r => setTimeout(r, 800));
    setSaving(false);
    toast({ title: "Data saved successfully!" });
  };

  const handleSubmit = async () => {
    setSaving(true);
    await new Promise(r => setTimeout(r, 1200));
    setSaving(false);
    toast({ title: "Submitted for review!" });
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="icon" onClick={() => router.push("/vendor/urns")} className="hover:bg-muted/50">
          <ArrowLeft className="h-5 w-5" />
        </Button>
        <PageHeader title="URN-20260325115842" description="Astral Limited • Construction Chemicals" />
      </div>

      {/* Workflow Progress */}
      <motion.div {...fadeIn(0)} className="rounded-2xl border bg-white shadow-sm p-6">
        <h3 className="text-sm font-semibold text-foreground mb-4">Certification Workflow</h3>
        <div className="flex items-center justify-between relative">
          {/* Progress line */}
          <div className="absolute top-5 left-8 right-8 h-0.5 bg-border" />
          <div className="absolute top-5 left-8 h-0.5 bg-primary" style={{ width: "45%" }} />
          
          {workflowSteps.map((step, i) => (
            <div key={step.label} className="relative z-10 flex flex-col items-center gap-2">
              <motion.div
                initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: i * 0.1, type: "spring" }}
                className={`flex h-10 w-10 items-center justify-center rounded-full border-2 transition-all ${
                  step.status === "completed" ? "bg-primary border-primary text-white" :
                  step.status === "current" ? "bg-white border-primary text-primary ring-4 ring-primary/20" :
                  "bg-white border-border text-muted-foreground"
                }`}>
                {step.status === "completed" ? <Check className="h-4 w-4" /> :
                 step.status === "current" ? <Loader2 className="h-4 w-4 animate-spin" /> :
                 <Circle className="h-4 w-4" />}
              </motion.div>
              <span className={`text-xs font-medium text-center max-w-[80px] ${
                step.status === "completed" ? "text-primary" :
                step.status === "current" ? "text-foreground" :
                "text-muted-foreground"
              }`}>{step.label}</span>
            </div>
          ))}
        </div>
      </motion.div>

      {/* URN Summary Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: "Products", value: "3", icon: Package, color: "bg-blue-50 text-blue-600 border-blue-100" },
          { label: "Payments", value: "₹25,000", icon: CreditCard, color: "bg-green-50 text-green-600 border-green-100" },
          { label: "Documents", value: "8/12", icon: FileText, color: "bg-purple-50 text-purple-600 border-purple-100" },
          { label: "Site Visit", value: "Scheduled", icon: MapPin, color: "bg-orange-50 text-orange-600 border-orange-100" },
        ].map((card, i) => (
          <motion.div key={card.label} {...fadeIn(0.05 * i)}
            className={`rounded-xl border p-4 ${card.color} transition-all hover:shadow-md`}>
            <card.icon className="h-5 w-5 mb-2" />
            <p className="text-2xl font-bold">{card.value}</p>
            <p className="text-xs mt-1 opacity-70">{card.label}</p>
          </motion.div>
        ))}
      </div>

      {/* Main Content Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="bg-white border shadow-sm p-1 h-auto rounded-xl flex-wrap">
          {[
            { value: "overview", label: "Overview" },
            { value: "proposal", label: "Proposal" },
            { value: "payments", label: "Payments" },
            { value: "site-visit", label: "Site Visit" },
            { value: "documents", label: "Documents & Data" },
            { value: "eoi", label: "EOI List" },
          ].map(tab => (
            <TabsTrigger key={tab.value} value={tab.value}
              className="px-4 py-2 rounded-lg data-[state=active]:bg-primary/10 data-[state=active]:text-primary transition-all">
              {tab.label}
            </TabsTrigger>
          ))}
        </TabsList>

        {/* Overview */}
        <TabsContent value="overview">
          <motion.div {...fadeIn(0.1)} className="grid md:grid-cols-2 gap-6">
            <div className="rounded-2xl border bg-white shadow-sm p-6 space-y-4">
              <h3 className="font-semibold text-foreground flex items-center gap-2">
                <Package className="h-4 w-4 text-primary" /> Products
              </h3>
              {["FILLX SFEG", "BONDTITE UNIWELD", "BONDTITE EDGE 787"].map((product, i) => (
                <div key={product} className="flex items-center justify-between p-3 rounded-lg bg-muted/20 hover:bg-muted/30 transition-colors">
                  <div className="flex items-center gap-3">
                    <span className="text-xs font-mono text-muted-foreground">GPASL1390{82-i}</span>
                    <span className="text-sm font-medium">{product}</span>
                  </div>
                  <span className={`text-xs px-2 py-0.5 rounded-full ${i < 2 ? "bg-yellow-100 text-yellow-700" : "bg-green-100 text-green-700"}`}>
                    {i < 2 ? "Pending" : "Approved"}
                  </span>
                </div>
              ))}
            </div>
            <div className="rounded-2xl border bg-white shadow-sm p-6 space-y-4">
              <h3 className="font-semibold text-foreground flex items-center gap-2">
                <MapPin className="h-4 w-4 text-primary" /> Manufacturing Units
              </h3>
              {[
                { name: "Santej Plant", location: "Gujarat, India" },
                { name: "Kanpur Plant", location: "Uttar Pradesh, India" },
              ].map(unit => (
                <div key={unit.name} className="flex items-center gap-3 p-3 rounded-lg bg-muted/20">
                  <Factory className="h-4 w-4 text-muted-foreground" />
                  <div>
                    <p className="text-sm font-medium">{unit.name}</p>
                    <p className="text-xs text-muted-foreground">{unit.location}</p>
                  </div>
                </div>
              ))}
            </div>
          </motion.div>
        </TabsContent>

        {/* Proposal */}
        <TabsContent value="proposal">
          <motion.div {...fadeIn(0.1)} className="rounded-2xl border bg-white shadow-sm p-6 space-y-6">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold flex items-center gap-2">
                <FileText className="h-4 w-4 text-primary" /> Proposal
              </h3>
              <span className="text-xs px-3 py-1 rounded-full bg-green-100 text-green-700 font-medium">Accepted</span>
            </div>
            <div className="bg-green-50 border border-green-200 rounded-xl p-4 flex items-start gap-3">
              <CheckCircle2 className="h-5 w-5 text-green-600 mt-0.5 shrink-0" />
              <div>
                <p className="text-sm font-medium text-green-800">Proposal Accepted</p>
                <p className="text-xs text-green-600 mt-1">You accepted the proposal on 20-03-2026. Payment section is now unlocked.</p>
              </div>
            </div>
            <div className="flex items-center gap-3 p-4 rounded-xl bg-muted/20">
              <FileText className="h-8 w-8 text-primary/60" />
              <div className="flex-1">
                <p className="text-sm font-medium">Certification_Proposal_URN20260325.pdf</p>
                <p className="text-xs text-muted-foreground">Uploaded by Admin on 18-03-2026</p>
              </div>
              <Button variant="outline" size="sm" className="gap-1.5">
                <Download className="h-3.5 w-3.5" /> Download
              </Button>
            </div>
          </motion.div>
        </TabsContent>

        {/* Payments */}
        <TabsContent value="payments">
          <motion.div {...fadeIn(0.1)} className="rounded-2xl border bg-white shadow-sm p-6 space-y-6">
            <h3 className="font-semibold flex items-center gap-2">
              <CreditCard className="h-4 w-4 text-primary" /> Payment Details
            </h3>
            <div className="grid md:grid-cols-2 gap-4">
              <div className="rounded-xl border p-4 bg-green-50 border-green-100">
                <p className="text-xs text-green-600 font-medium">Registration Fee</p>
                <p className="text-2xl font-bold text-green-700 mt-1">₹15,000</p>
                <span className="text-xs px-2 py-0.5 rounded-full bg-green-200 text-green-800 mt-2 inline-block">Paid</span>
              </div>
              <div className="rounded-xl border p-4 bg-yellow-50 border-yellow-100">
                <p className="text-xs text-yellow-600 font-medium">Certification Fee</p>
                <p className="text-2xl font-bold text-yellow-700 mt-1">₹10,000</p>
                <span className="text-xs px-2 py-0.5 rounded-full bg-yellow-200 text-yellow-800 mt-2 inline-block">Pending</span>
              </div>
            </div>
            <div className="space-y-3">
              <Label className="text-sm font-medium">Upload Payment Proof</Label>
              <div className="border-2 border-dashed border-border/60 rounded-xl p-6 text-center hover:border-primary/40 transition-colors cursor-pointer group">
                <label className="cursor-pointer">
                  <Upload className="h-8 w-8 mx-auto text-muted-foreground/40 group-hover:text-primary/60 transition-colors" />
                  <p className="text-sm font-medium mt-3 text-muted-foreground">Click to upload payment proof</p>
                  <p className="text-xs text-muted-foreground mt-1">PDF, JPG, or PNG, max 5MB</p>
                  <input type="file" accept=".pdf,.jpg,.jpeg,.png" className="hidden" />
                </label>
              </div>
            </div>
          </motion.div>
        </TabsContent>

        {/* Site Visit */}
        <TabsContent value="site-visit">
          <motion.div {...fadeIn(0.1)} className="rounded-2xl border bg-white shadow-sm p-6 space-y-6">
            <h3 className="font-semibold flex items-center gap-2">
              <MapPin className="h-4 w-4 text-primary" /> Site Visit Status
            </h3>
            <div className="bg-blue-50 border border-blue-200 rounded-xl p-5">
              <div className="flex items-center gap-3 mb-3">
                <div className="h-10 w-10 rounded-full bg-blue-100 flex items-center justify-center">
                  <Clock className="h-5 w-5 text-blue-600" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-blue-800">Scheduled</p>
                  <p className="text-xs text-blue-600">Visit scheduled for 28-03-2026</p>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3 mt-4">
                <div className="p-3 rounded-lg bg-white/80">
                  <p className="text-xs text-muted-foreground">Reviewer</p>
                  <p className="text-sm font-medium">Dr. C. Velan</p>
                </div>
                <div className="p-3 rounded-lg bg-white/80">
                  <p className="text-xs text-muted-foreground">Location</p>
                  <p className="text-sm font-medium">Santej Plant, Gujarat</p>
                </div>
              </div>
            </div>
          </motion.div>
        </TabsContent>

        {/* Documents & Data */}
        <TabsContent value="documents">
          <motion.div {...fadeIn(0.1)} className="grid md:grid-cols-[280px_1fr] gap-6">
            {/* Section Sidebar */}
            <div className="rounded-2xl border bg-white shadow-sm p-3 space-y-1 h-fit">
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider px-3 py-2">Sections</p>
              {documentSections.map(section => (
                <button key={section.key}
                  onClick={() => setActiveDocSection(section.key)}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-left text-sm transition-all ${
                    activeDocSection === section.key
                      ? "bg-primary/10 text-primary font-medium"
                      : "text-muted-foreground hover:bg-muted/30 hover:text-foreground"
                  }`}>
                  <section.icon className="h-4 w-4 shrink-0" />
                  <span className="flex-1 truncate">{section.label}</span>
                  <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-medium ${statusColors[section.status]}`}>
                    {section.status === "uploaded" ? "✓" : section.status === "pending" ? "⏳" : "—"}
                  </span>
                </button>
              ))}
            </div>

            {/* Section Content */}
            <div className="rounded-2xl border bg-white shadow-sm p-6 space-y-6">
              <div className="flex items-center justify-between">
                <h3 className="font-semibold text-foreground">
                  {documentSections.find(s => s.key === activeDocSection)?.label}
                </h3>
                <span className={`text-xs px-2.5 py-1 rounded-full font-medium ${
                  statusColors[documentSections.find(s => s.key === activeDocSection)?.status || "not-started"]
                }`}>
                  {documentSections.find(s => s.key === activeDocSection)?.status.replace("-", " ")}
                </span>
              </div>

              {/* Admin remarks (if any) */}
              <div className="bg-yellow-50 border border-yellow-200 rounded-xl p-4 flex items-start gap-3">
                <AlertCircle className="h-5 w-5 text-yellow-600 mt-0.5 shrink-0" />
                <div>
                  <p className="text-sm font-medium text-yellow-800">Admin Remarks</p>
                  <p className="text-xs text-yellow-600 mt-1">Please re-upload with updated data for FY 2025-26. Previous submission had inconsistencies in Column D.</p>
                </div>
              </div>

              {/* Data entry table (Excel-like) */}
              {["production", "raw-materials", "energy-efficiency", "water-efficiency", "renewable-energy", "waste-management"].includes(activeDocSection) && (
                <div className="space-y-4">
                  <p className="text-sm text-muted-foreground">Enter data in the table below. Calculations are auto-computed.</p>
                  <div className="overflow-x-auto rounded-xl border">
                    <table className="w-full">
                      <thead>
                        <tr className="bg-primary/5">
                          <th className="text-left text-xs font-semibold text-primary p-3 border-b">Parameter</th>
                          <th className="text-center text-xs font-semibold text-primary p-3 border-b">FY 2023-24</th>
                          <th className="text-center text-xs font-semibold text-primary p-3 border-b">FY 2024-25</th>
                          <th className="text-center text-xs font-semibold text-primary p-3 border-b">FY 2025-26</th>
                          <th className="text-center text-xs font-semibold text-primary p-3 border-b">Calculated</th>
                        </tr>
                      </thead>
                      <tbody>
                        {["Total Consumption", "Production Volume", "Specific Rate", "Reduction %"].map((param, i) => (
                          <tr key={param} className="border-b last:border-0 hover:bg-muted/10 transition-colors">
                            <td className="p-3 text-sm font-medium">{param}</td>
                            <td className="p-2"><Input className="h-9 text-center bg-muted/10 border-border/40" placeholder="0" /></td>
                            <td className="p-2"><Input className="h-9 text-center bg-muted/10 border-border/40" placeholder="0" /></td>
                            <td className="p-2"><Input className="h-9 text-center bg-muted/10 border-border/40" placeholder="0" /></td>
                            <td className="p-3 text-center text-sm font-mono text-primary font-semibold">{i === 3 ? "12.5%" : "—"}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* File Upload Area */}
              <div className="space-y-3">
                <Label className="text-sm font-medium">Upload Supporting Document (Optional)</Label>
                <div className="border-2 border-dashed border-border/60 rounded-xl p-6 text-center hover:border-primary/40 transition-colors cursor-pointer group">
                  <label className="cursor-pointer">
                    <Upload className="h-8 w-8 mx-auto text-muted-foreground/40 group-hover:text-primary/60 transition-colors" />
                    <p className="text-sm font-medium mt-3 text-muted-foreground group-hover:text-foreground transition-colors">
                      Click to upload document
                    </p>
                    <p className="text-xs text-muted-foreground mt-1">PDF or Excel, max 5MB</p>
                    <input type="file" accept=".pdf,.xlsx,.xls" className="hidden"
                      onChange={() => handleUpload(documentSections.find(s => s.key === activeDocSection)?.label || "")} />
                  </label>
                </div>
              </div>

              {/* Previously uploaded files */}
              <div className="space-y-2">
                <p className="text-sm font-medium text-foreground">Uploaded Documents</p>
                {["Product_Design_v2.pdf", "Product_Design_v1.pdf"].map((file, i) => (
                  <div key={file} className="flex items-center gap-3 p-3 rounded-lg bg-muted/15 hover:bg-muted/25 transition-colors">
                    <FileText className="h-5 w-5 text-primary/60 shrink-0" />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate">{file}</p>
                      <p className="text-xs text-muted-foreground">{i === 0 ? "Latest • 24 Mar 2026" : "Version 1 • 20 Mar 2026"}</p>
                    </div>
                    <Button variant="ghost" size="icon" className="h-8 w-8 shrink-0">
                      <Download className="h-4 w-4" />
                    </Button>
                  </div>
                ))}
              </div>

              {/* Action Buttons */}
              <div className="flex gap-3 pt-2">
                <Button onClick={handleSave} variant="outline" className="gap-2" disabled={saving}>
                  <Save className="h-4 w-4" /> Save Draft
                </Button>
                <Button onClick={handleSubmit} className="gap-2 text-white shadow-lg"
                  className="bg-primary"
                  disabled={saving}>
                  {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}
                  Submit for Review
                </Button>
              </div>
            </div>
          </motion.div>
        </TabsContent>

        {/* EOI List */}
        <TabsContent value="eoi">
          <motion.div {...fadeIn(0.1)} className="rounded-2xl border bg-white shadow-sm overflow-hidden">
            <div className="p-6 border-b">
              <h3 className="font-semibold flex items-center gap-2">
                <FileText className="h-4 w-4 text-primary" /> Expression of Interest (EOI)
              </h3>
            </div>
            <table className="w-full">
              <thead>
                <tr className="bg-muted/20">
                  {["EOI No.", "Product Name", "Date", "Remarks", "Status"].map(h => (
                    <th key={h} className="text-left text-xs font-semibold text-muted-foreground uppercase p-4">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {[
                  { eoi: "GPASL139082", product: "FILLX SFEG", date: "25-03-2026", remarks: "Initial submission", status: "Submitted" },
                  { eoi: "GPASL139078", product: "BONDTITE UNIWELD", date: "25-03-2026", remarks: "Awaiting approval", status: "Submitted" },
                  { eoi: "GPASL139067", product: "BONDTITE EDGE 787", date: "24-03-2026", remarks: "Approved by admin", status: "Approved" },
                ].map(item => (
                  <tr key={item.eoi} className="border-b last:border-0 hover:bg-muted/10 transition-colors">
                    <td className="p-4 text-sm font-mono font-medium">{item.eoi}</td>
                    <td className="p-4 text-sm font-medium">{item.product}</td>
                    <td className="p-4 text-sm text-muted-foreground">{item.date}</td>
                    <td className="p-4 text-sm text-muted-foreground">{item.remarks}</td>
                    <td className="p-4">
                      <span className={`text-xs px-2.5 py-1 rounded-full font-medium ${
                        item.status === "Approved" ? "bg-green-100 text-green-700" : "bg-yellow-100 text-yellow-700"
                      }`}>{item.status}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </motion.div>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default VendorURNDetails;
