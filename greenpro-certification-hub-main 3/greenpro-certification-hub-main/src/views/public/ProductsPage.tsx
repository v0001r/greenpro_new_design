"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useParams } from "next/navigation";
import { Link } from "@/components/Link";
import {
  Search, Filter, ArrowRight, Download, Building2, Factory,
  ShoppingBag, Wrench, SlidersHorizontal, X, Eye, Star,
  ChevronDown, Grid3X3, LayoutList, Sparkles
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

const fadeUp = {
  hidden: { opacity: 0, y: 30 },
  visible: (i: number) => ({ opacity: 1, y: 0, transition: { delay: i * 0.06, duration: 0.4 } }),
};

const verticalInfo: Record<string, { title: string; icon: any; desc: string }> = {
  building: { title: "Building Products", icon: Building2, desc: "Green-certified building materials, construction products, and building systems." },
  industrial: { title: "Industrial Products", icon: Factory, desc: "Sustainable industrial equipment, machinery, and raw materials." },
  consumer: { title: "Consumer Products", icon: ShoppingBag, desc: "Eco-friendly consumer goods, packaging, and household products." },
  facility: { title: "Facility Services", icon: Wrench, desc: "Green facility management, maintenance, and operational services." },
};

type ImageFilter = "none" | "warm" | "cool" | "grayscale" | "vintage" | "bright";

const filterStyles: Record<ImageFilter, string> = {
  none: "",
  warm: "sepia(0.3) saturate(1.4) brightness(1.05)",
  cool: "saturate(0.8) brightness(1.1) hue-rotate(15deg)",
  grayscale: "grayscale(1)",
  vintage: "sepia(0.5) contrast(0.9) brightness(0.95) saturate(1.2)",
  bright: "brightness(1.25) contrast(1.1) saturate(1.15)",
};

const filterLabels: { key: ImageFilter; label: string; color: string }[] = [
  { key: "none", label: "Original", color: "bg-muted text-muted-foreground" },
  { key: "warm", label: "Warm", color: "bg-orange-50 text-orange-600 border-orange-200" },
  { key: "cool", label: "Cool", color: "bg-blue-50 text-blue-600 border-blue-200" },
  { key: "grayscale", label: "B&W", color: "bg-gray-100 text-gray-600 border-gray-300" },
  { key: "vintage", label: "Vintage", color: "bg-amber-50 text-amber-700 border-amber-200" },
  { key: "bright", label: "Bright", color: "bg-accent text-accent-foreground" },
];

const categories = ["All", "Cement & Concrete", "Glass & Glazing", "Flooring", "Plumbing", "Insulation", "Tiles", "Paints"];
const statuses = ["All", "Certified", "Renewed", "Pending"];
const manufacturers = ["All", "UltraTech Cement", "Saint-Gobain India", "GreenLam Industries", "Jaquar Group", "Lloyd Insulations", "Kajaria Ceramics", "Asian Paints", "Havells India"];

const sampleProducts = [
  { name: "EcoCrete Green Cement", manufacturer: "UltraTech Cement", category: "Cement & Concrete", status: "Certified", urn: "GP-BLD-2025-001", rating: 4.8, image: "https://images.unsplash.com/photo-1504307651254-35680f356dfd?w=400&h=300&fit=crop" },
  { name: "SolarShield Glass Panel", manufacturer: "Saint-Gobain India", category: "Glass & Glazing", status: "Certified", urn: "GP-BLD-2025-012", rating: 4.6, image: "https://images.unsplash.com/photo-1497366216548-37526070297c?w=400&h=300&fit=crop" },
  { name: "BambooCore Flooring", manufacturer: "GreenLam Industries", category: "Flooring", status: "Certified", urn: "GP-BLD-2025-034", rating: 4.9, image: "https://images.unsplash.com/photo-1558618666-fcd25c85f82e?w=400&h=300&fit=crop" },
  { name: "AquaSave Faucet Series", manufacturer: "Jaquar Group", category: "Plumbing", status: "Renewed", urn: "GP-BLD-2024-089", rating: 4.5, image: "https://images.unsplash.com/photo-1585704032915-c3400ca199e7?w=400&h=300&fit=crop" },
  { name: "ThermoWall Insulation", manufacturer: "Lloyd Insulations", category: "Insulation", status: "Certified", urn: "GP-BLD-2025-056", rating: 4.7, image: "https://images.unsplash.com/photo-1504328345606-18bbc8c9d7d1?w=400&h=300&fit=crop" },
  { name: "EcoTile Ceramic Range", manufacturer: "Kajaria Ceramics", category: "Tiles", status: "Certified", urn: "GP-BLD-2025-078", rating: 4.4, image: "https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?w=400&h=300&fit=crop" },
  { name: "GreenGuard Wall Paint", manufacturer: "Asian Paints", category: "Paints", status: "Pending", urn: "GP-BLD-2025-091", rating: 4.3, image: "https://images.unsplash.com/photo-1562259929-b4e1fd3aef09?w=400&h=300&fit=crop" },
  { name: "EcoLux LED Panel", manufacturer: "Havells India", category: "Insulation", status: "Certified", urn: "GP-BLD-2025-103", rating: 4.8, image: "https://images.unsplash.com/photo-1565814329452-e1432bc13c05?w=400&h=300&fit=crop" },
  { name: "BioPlast Pipe System", manufacturer: "Jaquar Group", category: "Plumbing", status: "Renewed", urn: "GP-BLD-2024-115", rating: 4.2, image: "https://images.unsplash.com/photo-1558618666-fcd25c85f82e?w=400&h=300&fit=crop" },
];

const ProductCard = ({ product, index }: { product: typeof sampleProducts[0]; index: number }) => {
  const [activeFilter, setActiveFilter] = useState<ImageFilter>("none");

  const statusColor = product.status === "Certified"
    ? "bg-accent text-accent-foreground border-primary/20"
    : product.status === "Renewed"
      ? "bg-blue-50 text-blue-700 border-blue-200"
      : "bg-warning/10 text-warning border-warning/30";

  return (
    <motion.div
      initial="hidden" whileInView="visible" viewport={{ once: true }}
      variants={fadeUp} custom={index}
      className="group rounded-2xl border border-border bg-card overflow-hidden hover:shadow-xl hover:border-primary/30 transition-all duration-300"
    >
      {/* Image with filter */}
      <div className="relative overflow-hidden bg-muted">
        <motion.img
          src={product.image}
          alt={product.name}
          className="w-full h-48 object-cover transition-all duration-500 group-hover:scale-105"
          style={{ filter: filterStyles[activeFilter] }}
        />
        <div className="absolute top-3 right-3">
          <Badge className={`text-xs border ${statusColor}`}>
            {product.status}
          </Badge>
        </div>
        <div className="absolute top-3 left-3 flex items-center gap-1 bg-card/90 backdrop-blur-sm rounded-full px-2 py-1">
          <Star className="h-3 w-3 fill-warning text-warning" />
          <span className="text-xs font-medium text-foreground">{product.rating}</span>
        </div>
      </div>

      {/* Filter buttons */}
      <div className="px-4 pt-3 flex flex-wrap gap-1.5">
        {filterLabels.map((f) => (
          <button
            key={f.key}
            onClick={() => setActiveFilter(f.key)}
            className={`text-[10px] font-medium px-2.5 py-1 rounded-full border transition-all duration-200 ${
              activeFilter === f.key
                ? "bg-primary text-primary-foreground border-primary shadow-sm scale-105"
                : `${f.color} hover:scale-105 border-border`
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {/* Product details */}
      <div className="p-4 pt-3">
        <Badge variant="outline" className="text-[10px] mb-2">{product.category}</Badge>
        <h3 className="text-sm font-semibold text-foreground leading-tight">{product.name}</h3>
        <p className="text-xs text-muted-foreground mt-1">{product.manufacturer}</p>
        <p className="text-[10px] text-muted-foreground mt-1.5 font-mono tracking-wide">{product.urn}</p>
        <div className="flex items-center justify-between mt-3 pt-3 border-t border-border">
          <Button variant="ghost" size="sm" className="gap-1 text-primary p-0 h-auto text-xs hover:bg-transparent hover:gap-2 transition-all">
            View Passport <ArrowRight className="h-3 w-3" />
          </Button>
          <Button variant="ghost" size="sm" className="p-0 h-auto text-muted-foreground hover:text-primary hover:bg-transparent">
            <Eye className="h-3.5 w-3.5" />
          </Button>
        </div>
      </div>
    </motion.div>
  );
};

const ProductsPage = () => {
  const params = useParams();
  const vertical = params.vertical as string | undefined;
  const info = verticalInfo[vertical || "building"] || verticalInfo.building;
  const Icon = info.icon;

  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [selectedStatus, setSelectedStatus] = useState("All");
  const [selectedManufacturer, setSelectedManufacturer] = useState("All");
  const [showFilters, setShowFilters] = useState(false);
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");

  const filtered = sampleProducts.filter((p) => {
    const matchSearch = p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.manufacturer.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.urn.toLowerCase().includes(searchQuery.toLowerCase());
    const matchCategory = selectedCategory === "All" || p.category === selectedCategory;
    const matchStatus = selectedStatus === "All" || p.status === selectedStatus;
    const matchMfg = selectedManufacturer === "All" || p.manufacturer === selectedManufacturer;
    return matchSearch && matchCategory && matchStatus && matchMfg;
  });

  const activeFilterCount = [selectedCategory, selectedStatus, selectedManufacturer].filter(f => f !== "All").length;

  const clearFilters = () => {
    setSelectedCategory("All");
    setSelectedStatus("All");
    setSelectedManufacturer("All");
    setSearchQuery("");
  };

  return (
    <div className="min-h-screen bg-white">
      <section className="border-b border-black/[0.05] bg-white py-14 md:py-16">
        <div className="container mx-auto px-4">
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="flex items-center gap-4">
            <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-[#F9FAFB] border border-black/[0.05]">
              <Icon className="h-7 w-7 text-primary" />
            </div>
            <div>
              <h1 className="text-3xl md:text-4xl font-bold font-heading text-foreground">{info.title}</h1>
              <p className="mt-1 text-muted-foreground">{info.desc}</p>
            </div>
          </motion.div>
        </div>
      </section>

      <section className="container mx-auto px-4 py-8">
        {/* Search + Controls */}
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-4 mb-8">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search by name, manufacturer, or URN..."
                className="pl-9 bg-card"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
            <div className="flex gap-2">
              <Button
                variant={showFilters ? "default" : "outline"}
                className="gap-2"
                onClick={() => setShowFilters(!showFilters)}
              >
                <SlidersHorizontal className="h-4 w-4" />
                Filters
                {activeFilterCount > 0 && (
                  <span className="ml-1 h-5 w-5 rounded-full bg-primary-foreground text-primary text-xs flex items-center justify-center font-bold">
                    {activeFilterCount}
                  </span>
                )}
              </Button>
              <div className="flex border border-border rounded-lg overflow-hidden">
                <button
                  onClick={() => setViewMode("grid")}
                  className={`p-2 transition-colors ${viewMode === "grid" ? "bg-primary text-primary-foreground" : "bg-card text-muted-foreground hover:bg-muted"}`}
                >
                  <Grid3X3 className="h-4 w-4" />
                </button>
                <button
                  onClick={() => setViewMode("list")}
                  className={`p-2 transition-colors ${viewMode === "list" ? "bg-primary text-primary-foreground" : "bg-card text-muted-foreground hover:bg-muted"}`}
                >
                  <LayoutList className="h-4 w-4" />
                </button>
              </div>
              <Button variant="outline" className="gap-2 hidden sm:flex">
                <Download className="h-4 w-4" /> Export
              </Button>
            </div>
          </div>

          {/* Expandable filter panel */}
          <AnimatePresence>
            {showFilters && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: "auto", opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.25 }}
                className="overflow-hidden"
              >
                <div className="grid sm:grid-cols-3 gap-3 p-4 bg-card rounded-xl border border-border">
                  <div>
                    <label className="text-xs font-medium text-muted-foreground mb-1.5 block">Category</label>
                    <Select value={selectedCategory} onValueChange={setSelectedCategory}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {categories.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <label className="text-xs font-medium text-muted-foreground mb-1.5 block">Status</label>
                    <Select value={selectedStatus} onValueChange={setSelectedStatus}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {statuses.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <label className="text-xs font-medium text-muted-foreground mb-1.5 block">Manufacturer</label>
                    <Select value={selectedManufacturer} onValueChange={setSelectedManufacturer}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {manufacturers.map(m => <SelectItem key={m} value={m}>{m}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                  {activeFilterCount > 0 && (
                    <div className="sm:col-span-3 flex justify-end">
                      <Button variant="ghost" size="sm" onClick={clearFilters} className="text-destructive gap-1">
                        <X className="h-3.5 w-3.5" /> Clear All Filters
                      </Button>
                    </div>
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Results count + active filters */}
          <div className="flex items-center justify-between">
            <p className="text-sm text-muted-foreground">
              Showing <span className="font-semibold text-foreground">{filtered.length}</span> of {sampleProducts.length} products
            </p>
            {activeFilterCount > 0 && (
              <div className="flex gap-2 flex-wrap">
                {selectedCategory !== "All" && (
                  <Badge variant="outline" className="gap-1 text-xs">
                    {selectedCategory}
                    <X className="h-3 w-3 cursor-pointer" onClick={() => setSelectedCategory("All")} />
                  </Badge>
                )}
                {selectedStatus !== "All" && (
                  <Badge variant="outline" className="gap-1 text-xs">
                    {selectedStatus}
                    <X className="h-3 w-3 cursor-pointer" onClick={() => setSelectedStatus("All")} />
                  </Badge>
                )}
                {selectedManufacturer !== "All" && (
                  <Badge variant="outline" className="gap-1 text-xs">
                    {selectedManufacturer}
                    <X className="h-3 w-3 cursor-pointer" onClick={() => setSelectedManufacturer("All")} />
                  </Badge>
                )}
              </div>
            )}
          </div>
        </motion.div>

        {/* Product Grid / List */}
        {filtered.length === 0 ? (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-center py-20">
            <Sparkles className="h-12 w-12 text-muted-foreground/40 mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-foreground">No products found</h3>
            <p className="text-sm text-muted-foreground mt-1">Try adjusting your filters or search query</p>
            <Button variant="outline" className="mt-4" onClick={clearFilters}>Clear Filters</Button>
          </motion.div>
        ) : viewMode === "grid" ? (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {filtered.map((product, i) => (
              <ProductCard key={product.urn} product={product} index={i} />
            ))}
          </div>
        ) : (
          <div className="space-y-3">
            {filtered.map((product, i) => (
              <ListProductCard key={product.urn} product={product} index={i} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
};

const ListProductCard = ({ product, index }: { product: typeof sampleProducts[0]; index: number }) => {
  const [activeFilter, setActiveFilter] = useState<ImageFilter>("none");

  const statusColor = product.status === "Certified"
    ? "bg-accent text-accent-foreground"
    : product.status === "Renewed"
      ? "bg-blue-50 text-blue-700"
      : "bg-warning/10 text-warning";

  return (
    <motion.div
      initial="hidden" whileInView="visible" viewport={{ once: true }}
      variants={fadeUp} custom={index}
      className="group flex flex-col sm:flex-row rounded-xl border border-border bg-card overflow-hidden hover:shadow-lg hover:border-primary/20 transition-all duration-300"
    >
      <div className="relative w-full sm:w-48 h-36 sm:h-auto flex-shrink-0 overflow-hidden bg-muted">
        <img
          src={product.image}
          alt={product.name}
          className="w-full h-full object-cover transition-all duration-500 group-hover:scale-105"
          style={{ filter: filterStyles[activeFilter] }}
        />
      </div>
      <div className="flex-1 p-4 flex flex-col justify-between">
        <div>
          <div className="flex items-start justify-between gap-2">
            <div>
              <h3 className="text-sm font-semibold text-foreground">{product.name}</h3>
              <p className="text-xs text-muted-foreground">{product.manufacturer}</p>
            </div>
            <Badge className={`text-[10px] border-0 flex-shrink-0 ${statusColor}`}>{product.status}</Badge>
          </div>
          <div className="flex items-center gap-2 mt-2">
            <Badge variant="outline" className="text-[10px]">{product.category}</Badge>
            <span className="text-[10px] font-mono text-muted-foreground">{product.urn}</span>
            <span className="flex items-center gap-0.5 text-[10px]">
              <Star className="h-3 w-3 fill-warning text-warning" /> {product.rating}
            </span>
          </div>
          <div className="flex flex-wrap gap-1 mt-2">
            {filterLabels.map((f) => (
              <button
                key={f.key}
                onClick={() => setActiveFilter(f.key)}
                className={`text-[10px] px-2 py-0.5 rounded-full border transition-all ${
                  activeFilter === f.key
                    ? "bg-primary text-primary-foreground border-primary"
                    : "bg-muted text-muted-foreground border-border hover:border-primary/30"
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>
        <div className="mt-3 flex justify-end">
          <Button variant="ghost" size="sm" className="gap-1 text-primary text-xs p-0 h-auto hover:bg-transparent">
            View Passport <ArrowRight className="h-3 w-3" />
          </Button>
        </div>
      </div>
    </motion.div>
  );
};

export default ProductsPage;
