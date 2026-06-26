import { useState } from "react";
import { Plus, Trash2, HelpCircle, AlertCircle } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import { PortalPage, PortalDataCard } from "@/components/portal";
import { Link } from "@/components/Link";

const states = ["Andhra Pradesh", "Delhi", "Gujarat", "Karnataka", "Maharashtra", "Tamil Nadu", "Telangana", "Uttar Pradesh"];
const categories = ["Cement", "Steel", "Plumbing", "Electrical", "Insulation", "Paints", "Building Materials", "Energy"];

interface PlantRow {
  id: number;
  name: string;
  address: string;
  state: string;
  city: string;
}

const VendorProductSingle = () => {
  const { toast } = useToast();
  const [productName, setProductName] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("");
  const [agreed, setAgreed] = useState(false);
  const [plants, setPlants] = useState<PlantRow[]>([
    { id: 1, name: "", address: "", state: "", city: "" },
  ]);

  const addRow = () => setPlants(prev => [...prev, { id: Date.now(), name: "", address: "", state: "", city: "" }]);
  const removeRow = (id: number) => setPlants(prev => prev.filter(p => p.id !== id));
  const updatePlant = (id: number, field: keyof PlantRow, value: string) => {
    if (field === "name" && !/^[a-zA-Z\s]*$/.test(value)) return;
    setPlants(prev => prev.map(p => p.id === id ? { ...p, [field]: value } : p));
  };

  const handleSubmit = () => {
    if (!productName || !category) {
      toast({ title: "Please fill required fields", variant: "destructive" });
      return;
    }
    if (!agreed) {
      toast({ title: "Please agree to terms and conditions", variant: "destructive" });
      return;
    }
    toast({ title: "Product registered successfully!" });
  };

  return (
    <PortalPage>
      {/* Breadcrumb */}
      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        <Link to="/vendor/dashboard" className="hover:text-primary">🏠</Link>
        <span>›</span>
        <span>Product Registration</span>
        <span>›</span>
        <span className="text-primary font-medium">Single Product</span>
      </div>

      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold font-heading text-foreground">Single Product Registration</h1>
        <Button variant="outline" size="sm" className="gap-2 border-primary text-primary hover:bg-primary/5">
          <HelpCircle className="h-4 w-4" /> How to fill form
        </Button>
      </div>

      <PortalDataCard className="p-6 space-y-6">
        {/* Product Name */}
        <div className="space-y-1.5">
          <Label className="text-xs font-semibold text-foreground uppercase tracking-wider">Product Name</Label>
          <Input placeholder="Product Name" value={productName} onChange={e => setProductName(e.target.value)} className="h-11 bg-card border-border/60 text-sm" />
        </div>

        {/* Description */}
        <div className="space-y-1.5">
          <Label className="text-xs font-semibold text-foreground uppercase tracking-wider">Product Description</Label>
          <Textarea placeholder="Enter product description" value={description} onChange={e => setDescription(e.target.value)} className="bg-card border-border/60 text-sm min-h-[100px]" />
        </div>

        {/* Category */}
        <div className="space-y-1.5">
          <Label className="text-xs font-semibold text-foreground uppercase tracking-wider">Category</Label>
          <Select value={category} onValueChange={setCategory}>
            <SelectTrigger className="h-11 bg-card border-border/60 text-sm"><SelectValue placeholder="Select your product category" /></SelectTrigger>
            <SelectContent>
              {categories.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>

        {/* Manufacturing Unit Details */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <Label className="text-xs font-semibold text-foreground uppercase tracking-wider">Manufacturing Unit Details</Label>
            <Button size="sm" variant="outline" className="gap-2 border-primary text-primary hover:bg-primary/5" onClick={addRow}>
              <Plus className="h-4 w-4" /> Add Row
            </Button>
          </div>

          {plants.map((plant, i) => (
            <div key={plant.id} className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="space-y-1">
                  <Label className="text-[11px] font-semibold text-muted-foreground uppercase">Plant Name</Label>
                  <Input placeholder="Enter plant name" value={plant.name} onChange={e => updatePlant(plant.id, "name", e.target.value)} className="h-10 border-border/60 text-sm" />
                </div>
                <div className="space-y-1">
                  <Label className="text-[11px] font-semibold text-muted-foreground uppercase">Plant Address</Label>
                  <Input placeholder="Enter plant address" value={plant.address} onChange={e => updatePlant(plant.id, "address", e.target.value)} className="h-10 border-border/60 text-sm" />
                </div>
                <div className="space-y-1">
                  <Label className="text-[11px] font-semibold text-muted-foreground uppercase">State</Label>
                  <Select value={plant.state} onValueChange={v => updatePlant(plant.id, "state", v)}>
                    <SelectTrigger className="h-10 border-border/60 text-sm"><SelectValue placeholder="Select state" /></SelectTrigger>
                    <SelectContent>{states.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
                <div className="space-y-1">
                  <Label className="text-[11px] font-semibold text-muted-foreground uppercase">City</Label>
                  <Input placeholder="Enter city" value={plant.city} onChange={e => updatePlant(plant.id, "city", e.target.value)} className="h-10 border-border/60 text-sm" />
                </div>
              </div>
              {i > 0 && (
                <Button variant="destructive" size="sm" className="gap-1.5" onClick={() => removeRow(plant.id)}>
                  <Trash2 className="h-3.5 w-3.5" /> Delete
                </Button>
              )}
            </div>
          ))}
        </div>

        {/* Terms */}
        <div className="flex items-center gap-2 pt-2">
          <Checkbox id="terms" checked={agreed} onCheckedChange={(c) => setAgreed(c === true)} />
          <label htmlFor="terms" className="text-sm text-foreground cursor-pointer">I agree to the terms and conditions</label>
        </div>

        <Button onClick={handleSubmit} className="bg-primary hover:bg-primary/90 text-primary-foreground px-8">Submit</Button>
      </PortalDataCard>
    </PortalPage>
  );
};

export default VendorProductSingle;
