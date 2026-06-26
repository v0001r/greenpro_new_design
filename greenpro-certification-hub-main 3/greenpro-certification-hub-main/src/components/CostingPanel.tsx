import { motion } from "framer-motion";
import { Link } from "@/components/Link";
import {
  X, Package, Layers, Factory, Building2, Boxes, Globe,
  Beaker, RefreshCw, Info, ArrowRight, IndianRupee, CheckCircle2,
} from "lucide-react";
import { Button } from "@/components/ui/button";

type Row = { label: string; values: string[] };
type FeeTable = {
  icon: React.ElementType;
  title: string;
  note?: string;
  headers?: string[];
  rows: Row[];
};

const tables: FeeTable[] = [
  {
    icon: Package,
    title: "Standard Product Certification",
    headers: ["Firm Size", "Single Product", "Up to 100 SKUs", "100+ SKUs (add'l)"],
    rows: [
      { label: "Micro / Small", values: ["₹1.5 Lakhs", "₹2.0 Lakhs", "₹1.0 Lakhs"] },
      { label: "Medium / Large", values: ["₹4.0 Lakhs", "₹5.2 Lakhs", "₹1.0 Lakhs"] },
    ],
  },
  {
    icon: Layers,
    title: "Additional Products",
    headers: ["Particulars", "Cost (INR)"],
    rows: [
      { label: "1 – 9 Products", values: ["₹50,000"] },
      { label: "Up to 100 Products", values: ["₹1 Lakh"] },
      { label: "Additional Plant", values: ["₹50,000"] },
    ],
  },
  {
    icon: Factory,
    title: "Ready Mix Concrete (RMC) Plant",
    headers: ["Particulars", "Cost (INR)"],
    rows: [{ label: "Per Plant", values: ["₹2.5 Lakhs"] }],
  },
  {
    icon: Boxes,
    title: "Steel Products",
    headers: ["Particulars", "Cost (INR)"],
    rows: [
      { label: "Base Cost", values: ["₹6.5 Lakhs"] },
      { label: "Each Additional Plant", values: ["₹1.0 Lakh"] },
    ],
  },
  {
    icon: Building2,
    title: "Cement Products",
    headers: ["Particulars", "Cost (INR)"],
    rows: [
      { label: "Single Integrated Grinding (IG) Unit", values: ["₹8 Lakhs"] },
      { label: "Additional IG Unit", values: ["₹1.5 Lakhs"] },
      { label: "Cement Grinding Unit", values: ["Free*"] },
    ],
  },
  {
    icon: Globe,
    title: "International Projects",
    note: "For manufacturing companies located overseas.",
    headers: ["Particulars", "Cost"],
    rows: [{ label: "International Projects", values: ["₹10 Lakhs OR USD $9,000 – 10,000"] }],
  },
];

const containerVariants = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.06, delayChildren: 0.1 } },
};

const cardVariants = {
  hidden: { opacity: 0, y: 24 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.4, ease: "easeOut" as const } },
};

const CostingPanel = ({ onClose }: { onClose: () => void }) => {
  return (
    <motion.section
      initial={{ opacity: 0, height: 0 }}
      animate={{ opacity: 1, height: "auto" }}
      exit={{ opacity: 0, height: 0 }}
      transition={{ duration: 0.45, ease: "easeInOut" }}
      className="overflow-hidden bg-[#F9FAFB] border-y border-black/[0.05]"
    >
      <div className="container mx-auto px-4 py-12 md:py-16">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.05 }}
          className="flex items-start justify-between gap-4 mb-10"
        >
          <div>
            <span className="inline-flex items-center gap-2 rounded-full bg-primary/10 px-4 py-1.5 text-xs md:text-sm font-medium text-primary mb-4">
              <IndianRupee className="h-4 w-4" /> Fee Structure 2026
            </span>
            <h2 className="text-2xl md:text-4xl font-bold font-heading text-foreground">
              GreenPro Ecolabel Costing Overview
            </h2>
            <p className="mt-3 text-sm md:text-base text-muted-foreground max-w-2xl leading-relaxed">
              Transparent certification fees across product categories. All costs are exclusive of GST
              and subject to periodic revision. Final proposals may vary by project complexity and scope.
            </p>
          </div>
          <Button
            variant="outline"
            size="icon"
            onClick={onClose}
            aria-label="Close costing"
            className="shrink-0 rounded-full hover:border-primary hover:text-primary transition-all"
          >
            <X className="h-5 w-5" />
          </Button>
        </motion.div>

        {/* Fee cards */}
        <motion.div
          variants={containerVariants}
          initial="hidden"
          animate="visible"
          className="grid gap-6 md:grid-cols-2 lg:grid-cols-3"
        >
          {tables.map((t) => (
            <motion.div
              key={t.title}
              variants={cardVariants}
              className="rounded-2xl border border-border bg-card p-6 shadow-sm hover:shadow-lg hover:-translate-y-1 transition-all duration-300"
            >
              <div className="flex items-center gap-3 mb-4">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <t.icon className="h-5.5 w-5.5" />
                </div>
                <h3 className="text-base md:text-lg font-semibold font-heading text-card-foreground leading-tight">
                  {t.title}
                </h3>
              </div>
              {t.note && <p className="text-xs text-muted-foreground mb-3">{t.note}</p>}

              <div className="overflow-hidden rounded-lg border border-border">
                <table className="w-full text-left text-sm">
                  {t.headers && (
                    <thead>
                      <tr className="bg-muted/60">
                        {t.headers.map((h) => (
                          <th key={h} className="px-3 py-2 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                            {h}
                          </th>
                        ))}
                      </tr>
                    </thead>
                  )}
                  <tbody>
                    {t.rows.map((r, ri) => (
                      <tr key={r.label} className={ri % 2 ? "bg-muted/20" : ""}>
                        <td className="px-3 py-2 font-medium text-card-foreground">{r.label}</td>
                        {r.values.map((v, vi) => (
                          <td key={vi} className="px-3 py-2 text-primary font-semibold whitespace-nowrap">
                            {v}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </motion.div>
          ))}

          {/* Industrial Products (LCA) */}
          <motion.div
            variants={cardVariants}
            className="rounded-2xl border border-border bg-card p-6 shadow-sm hover:shadow-lg hover:-translate-y-1 transition-all duration-300"
          >
            <div className="flex items-center gap-3 mb-4">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <Beaker className="h-5.5 w-5.5" />
              </div>
              <h3 className="text-base md:text-lg font-semibold font-heading text-card-foreground leading-tight">
                Industrial Products (LCA)
              </h3>
            </div>
            <p className="text-sm text-muted-foreground leading-relaxed">
              For Life Cycle Assessment (LCA)-based industrial projects, proposals are shared on a
              case-to-case basis depending on product category, scope, complexity, and assessment requirements.
            </p>
          </motion.div>

          {/* Renewal Fee */}
          <motion.div
            variants={cardVariants}
            className="rounded-2xl border border-black/[0.05] bg-white p-6 shadow-card hover:shadow-elevated hover:scale-[1.01] transition-all duration-200"
          >
            <div className="flex items-center gap-3 mb-4">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary text-primary-foreground">
                <RefreshCw className="h-5.5 w-5.5" />
              </div>
              <h3 className="text-base md:text-lg font-semibold font-heading text-card-foreground leading-tight">
                Renewal Fee
              </h3>
            </div>
            <p className="text-sm text-muted-foreground leading-relaxed">
              The GreenPro Ecolabel is valid for <strong className="text-foreground">two (2) years</strong> from the
              date of award. Renewal is undertaken every two years to maintain certification status.
            </p>
            <div className="mt-4 rounded-lg bg-card border border-primary/20 px-4 py-3 text-sm font-semibold text-primary">
              Renewal Fee = 35% of prevailing certification fees
            </div>
          </motion.div>
        </motion.div>

        {/* Additional info */}
        <motion.div
          variants={cardVariants}
          initial="hidden"
          animate="visible"
          className="mt-8 rounded-2xl border border-border bg-card p-6"
        >
          <div className="flex items-center gap-2 mb-4">
            <Info className="h-5 w-5 text-primary" />
            <h3 className="text-base font-semibold font-heading text-card-foreground">Additional Information</h3>
          </div>
          <ul className="grid gap-3 sm:grid-cols-2">
            {[
              "GreenPro Ecolabelling Certification is valid for 2 years.",
              "All costs mentioned are exclusive of GST.",
              "Pricing is subject to periodic revision.",
              "Final commercial proposals may vary depending on project complexity and certification scope.",
            ].map((item) => (
              <li key={item} className="flex items-start gap-2 text-sm text-muted-foreground">
                <CheckCircle2 className="h-4 w-4 text-primary shrink-0 mt-0.5" />
                {item}
              </li>
            ))}
          </ul>
        </motion.div>

        {/* Contact + CTA */}
        <motion.div
          variants={cardVariants}
          initial="hidden"
          animate="visible"
          className="mt-8 flex flex-col md:flex-row md:items-center justify-between gap-6 rounded-2xl border border-black/[0.05] bg-white p-8 shadow-card"
        >
          <div>
            <h3 className="text-lg md:text-xl font-bold font-heading text-foreground">Need a detailed quote?</h3>
            <p className="mt-2 text-sm text-muted-foreground max-w-xl leading-relaxed">
              For enquiries, registration support, and payment terms, contact{" "}
              <strong>Mr. Sheshikumar Bheemreddy</strong> —{" "}
              <a href="mailto:sheshikumar.bheemreddy@cii.in" className="underline hover:text-white">
                sheshikumar.bheemreddy@cii.in
              </a>
            </p>
          </div>
          <Link to="/contact" className="shrink-0">
            <Button size="lg" className="gap-2 px-8 font-semibold">
              Get Detailed Quote <ArrowRight className="h-4 w-4" />
            </Button>
          </Link>
        </motion.div>
      </div>
    </motion.section>
  );
};

export default CostingPanel;
