import { useState } from "react";
import { Download, Upload, AlertCircle, FileSpreadsheet } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import { PortalPage, PortalDataCard } from "@/components/portal";
import { motion } from "framer-motion";
import { Link } from "@/components/Link";

const categories = ["Cement", "Steel", "Plumbing", "Electrical", "Insulation", "Paints", "Building Materials", "Energy"];

const VendorProductMultiple = () => {
  const { toast } = useToast();
  const [category, setCategory] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [rulesRead, setRulesRead] = useState(false);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    if (!f.name.endsWith(".xlsx") && !f.name.endsWith(".xls")) {
      toast({ title: "Only Excel files (.xlsx) are allowed", variant: "destructive" });
      return;
    }
    if (f.size > 5 * 1024 * 1024) {
      toast({ title: "File size must be under 5MB", variant: "destructive" });
      return;
    }
    setFile(f);
    toast({ title: "File uploaded successfully!" });
  };

  return (
    <PortalPage>
      {/* Breadcrumb */}
      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        <Link to="/vendor/dashboard" className="hover:text-primary">🏠</Link>
        <span>›</span>
        <span>Product Registration</span>
        <span>›</span>
        <span className="text-primary font-medium">Multiple Product</span>
      </div>

      <h1 className="text-2xl font-bold font-heading text-foreground">Multiple Product Registration</h1>

      <PortalDataCard className="p-6 space-y-6">
        {/* Notice */}
        <div className="flex items-start gap-3 p-4 rounded-lg bg-warning/5 border border-warning/20">
          <AlertCircle className="h-5 w-5 text-warning shrink-0 mt-0.5" />
          <p className="text-sm text-warning font-medium">
            Note: To enable select category you must read the bulk upload rules
          </p>
        </div>

        {/* Category + Buttons */}
        <div className="flex flex-col sm:flex-row items-start sm:items-end gap-4">
          <div className="space-y-1.5 flex-1 max-w-md">
            <Label className="text-xs font-semibold text-foreground uppercase tracking-wider">Select Category</Label>
            <Select value={category} onValueChange={setCategory} disabled={!rulesRead}>
              <SelectTrigger className="h-11 bg-card border-border/60 text-sm">
                <SelectValue placeholder="Select category" />
              </SelectTrigger>
              <SelectContent>
                {categories.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div className="flex items-center gap-3">
            <Button size="sm" className="gap-2 bg-primary hover:bg-primary/90 text-primary-foreground" onClick={() => toast({ title: "Sample Excel template downloaded!" })}>
              <Download className="h-4 w-4" /> Sample Excel
            </Button>
            <Button size="sm" className="gap-2 bg-info hover:bg-info/90 text-info-foreground" onClick={() => { setRulesRead(true); toast({ title: "Bulk upload rules acknowledged" }); }}>
              <Download className="h-4 w-4" /> Bulk Upload Rules
            </Button>
          </div>
        </div>

        {/* File Upload */}
        {category && (
          <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="space-y-3">
            <Label className="text-xs font-semibold text-foreground uppercase tracking-wider">Upload Excel File</Label>
            <label className="block border-2 border-dashed border-border/60 rounded-xl p-8 text-center hover:border-primary/40 transition-colors cursor-pointer group">
              <FileSpreadsheet className="h-10 w-10 mx-auto text-muted-foreground/30 group-hover:text-primary/50 transition-colors" />
              <p className="text-sm font-medium mt-3 text-muted-foreground group-hover:text-foreground transition-colors">
                {file ? file.name : "Click to upload Excel file"}
              </p>
              <p className="text-xs text-muted-foreground mt-1">xlsx format only, max 5MB</p>
              <input type="file" accept=".xlsx,.xls" className="hidden" onChange={handleFileChange} />
            </label>
            {file && (
              <Button className="bg-primary hover:bg-primary/90 text-primary-foreground px-8" onClick={() => toast({ title: "Products uploaded successfully!" })}>
                Upload Products
              </Button>
            )}
          </motion.div>
        )}
      </PortalDataCard>
    </PortalPage>
  );
};

export default VendorProductMultiple;
