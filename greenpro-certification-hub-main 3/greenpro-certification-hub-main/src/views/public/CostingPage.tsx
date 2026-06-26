import { useState } from "react";
import { motion } from "framer-motion";
import {
  Package, Layers, Factory, Boxes, Building2, Globe,
  Beaker, RefreshCw, ChevronRight, CheckCircle2, IndianRupee,
} from "lucide-react";

interface CostCard {
  icon: React.ElementType;
  title: string;
  description: string;
  points: string[];
  details: { label: string; value: string }[];
  highlight?: boolean;
}

const costCards: CostCard[] = [
  {
    icon: Package,
    title: "Standard Product Certification",
    description: "Core certification fees based on firm size and product range.",
    points: [
      "Micro / Small: Single ₹1.5L, Multiple ₹2.0L",
      "Medium / Large: Single ₹4.0L, Multiple ₹5.2L",
      "100+ SKUs: Additional ₹1.0L per block",
    ],
    details: [
      { label: "Micro / Small – Single", value: "₹1.5 Lakhs" },
      { label: "Micro / Small – Up to 100", value: "₹2.0 Lakhs" },
      { label: "Medium / Large – Single", value: "₹4.0 Lakhs" },
      { label: "Medium / Large – Up to 100", value: "₹5.2 Lakhs" },
      { label: "Additional 100+ SKUs", value: "₹1.0 Lakhs" },
    ],
  },
  {
    icon: Layers,
    title: "Additional Products",
    description: "Expand your certified portfolio with add-on product bundles.",
    points: [
      "1 – 9 Products: ₹50,000 flat fee",
      "Up to 100 Products: ₹1 Lakh flat fee",
      "New manufacturing plant: ₹50,000",
    ],
    details: [
      { label: "1 – 9 Products", value: "₹50,000" },
      { label: "Up to 100 Products", value: "₹1 Lakh" },
      { label: "Additional Plant", value: "₹50,000" },
    ],
  },
  {
    icon: Factory,
    title: "Ready Mix Concrete (RMC)",
    description: "Dedicated pricing for RMC plant certifications.",
    points: [
      "Per-plant certification model",
      "Covers all product variants at site",
      "Re-audit every renewal cycle",
    ],
    details: [
      { label: "Per RMC Plant", value: "₹2.5 Lakhs" },
    ],
  },
  {
    icon: Boxes,
    title: "Steel Products",
    description: "Specialised fee structure for steel and metal product lines.",
    points: [
      "Base certification: ₹6.5 Lakhs",
      "Each extra plant: ₹1.0 Lakh",
      "Covers rolling mills and foundries",
    ],
    details: [
      { label: "Base Certification", value: "₹6.5 Lakhs" },
      { label: "Each Additional Plant", value: "₹1.0 Lakh" },
    ],
  },
  {
    icon: Building2,
    title: "Cement Products",
    description: "Tailored for integrated grinding units and cement facilities.",
    points: [
      "Single IG Unit: ₹8 Lakhs",
      "Additional IG Unit: ₹1.5 Lakhs",
      "Cement Grinding Unit: Free*",
    ],
    details: [
      { label: "Single Integrated Grinding Unit", value: "₹8 Lakhs" },
      { label: "Additional IG Unit", value: "₹1.5 Lakhs" },
      { label: "Cement Grinding Unit", value: "Free*" },
    ],
  },
  {
    icon: Globe,
    title: "International Projects",
    description: "Overseas manufacturing companies seeking GreenPro certification.",
    points: [
      "Flat overseas project fee",
      "Available in INR or USD",
      "Custom proposal on request",
    ],
    details: [
      { label: "International Projects", value: "₹10 Lakhs / USD $9,000 – 10,000" },
    ],
  },
  {
    icon: Beaker,
    title: "Industrial Products (LCA)",
    description: "Life Cycle Assessment-based industrial certification.",
    points: [
      "Case-to-case proposal basis",
      "Depends on scope & complexity",
      "Full LCA study included",
    ],
    details: [
      { label: "Pricing Model", value: "Proposal-based (contact us)" },
    ],
  },
  {
    icon: RefreshCw,
    title: "Renewal Fee",
    description: "Maintain your GreenPro Ecolabel every two years.",
    points: [
      "Valid for 2 years from award date",
      "Renewal = 35% of prevailing fees",
      "Re-audit and updated certificate",
    ],
    details: [
      { label: "Renewal Fee", value: "35% of prevailing certification fees" },
      { label: "Validity Period", value: "2 Years" },
    ],
    highlight: true,
  },
];

const containerVariants = {
  hidden: {},
  visible: {
    transition: { staggerChildren: 0.08, delayChildren: 0.15 },
  },
};

const itemVariants = {
  hidden: { opacity: 0, y: 28 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.45, ease: "easeOut" as const },
  },
};

function CostCardItem({ card }: { card: CostCard }) {
  const [hovered, setHovered] = useState(false);

  return (
    <motion.div
      variants={itemVariants}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      className={`
        relative rounded-2xl border p-6 md:p-7
        transition-all duration-300 ease-out cursor-default
        ${
          card.highlight
            ? "border-primary/20 bg-white ring-1 ring-primary/10"
            : "border-black/[0.05] bg-white"
        }
        ${hovered ? "shadow-elevated -translate-y-1.5" : "shadow-card"}
      `}
    >
      {/* Icon + Title */}
      <div className="flex items-center gap-3.5 mb-4">
        <div
          className={`
            flex h-12 w-12 shrink-0 items-center justify-center rounded-xl
            ${card.highlight ? "bg-primary text-primary-foreground" : "bg-[#F9FAFB] text-primary"}
            transition-colors duration-300
          `}
        >
          <card.icon className="h-5.5 w-5.5" />
        </div>
        <h3 className="text-base md:text-lg font-semibold font-heading text-card-foreground leading-snug">
          {card.title}
        </h3>
      </div>

      {/* Description */}
      <p className="text-sm text-muted-foreground leading-relaxed mb-4">
        {card.description}
      </p>

      {/* Key Points */}
      <ul className="space-y-2 mb-4">
        {card.points.map((pt) => (
          <li key={pt} className="flex items-start gap-2 text-sm text-card-foreground">
            <CheckCircle2 className="h-4 w-4 text-primary shrink-0 mt-0.5" />
            <span className="leading-relaxed">{pt}</span>
          </li>
        ))}
      </ul>

      {/* Hover reveal: details */}
      <motion.div
        initial={false}
        animate={{
          height: hovered ? "auto" : 0,
          opacity: hovered ? 1 : 0,
        }}
        transition={{ duration: 0.3, ease: "easeInOut" }}
        className="overflow-hidden"
      >
        <div className="pt-4 border-t border-border/60">
          <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-3">
            Detailed Breakdown
          </p>
          <div className="space-y-2">
            {card.details.map((d) => (
              <div
                key={d.label}
                className="flex items-center justify-between gap-3 text-sm"
              >
                <span className="text-muted-foreground">{d.label}</span>
                <span className="font-semibold text-primary whitespace-nowrap">
                  {d.value}
                </span>
              </div>
            ))}
          </div>
        </div>
      </motion.div>

      {/* Static hint when not hovered */}
      <motion.div
        initial={false}
        animate={{ opacity: hovered ? 0 : 1 }}
        transition={{ duration: 0.2 }}
        className="flex items-center gap-1 text-xs text-muted-foreground/70 mt-1"
      >
        <ChevronRight className="h-3.5 w-3.5" />
        <span>Hover for details</span>
      </motion.div>
    </motion.div>
  );
}

export default function CostingPage() {
  return (
    <div className="min-h-screen bg-white">
      <section className="border-b border-black/[0.05] bg-white py-16 md:py-20">
        <div className="container mx-auto px-4">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="max-w-3xl mx-auto text-center"
          >
            <span className="inline-flex items-center gap-2 rounded-full border border-black/[0.05] bg-[#F9FAFB] px-4 py-1.5 text-sm font-medium text-primary mb-5">
              <IndianRupee className="h-4 w-4" /> Fee Structure 2026
            </span>
            <h1 className="text-3xl md:text-5xl font-bold font-heading text-foreground mb-5 leading-tight">
              Project Costing
            </h1>
            <p className="text-base md:text-lg text-muted-foreground leading-relaxed max-w-2xl mx-auto">
              Transparent, structured certification fees across all product categories.
              All costs are exclusive of GST and subject to periodic revision.
              Final proposals may vary by project complexity and scope.
            </p>
          </motion.div>
        </div>
      </section>

      {/* Cards Grid */}
      <section className="container mx-auto px-4 py-14 md:py-20">
        <motion.div
          variants={containerVariants}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: "-60px" }}
          className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3"
        >
          {costCards.map((card) => (
            <CostCardItem key={card.title} card={card} />
          ))}
        </motion.div>

        {/* Additional Info */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-40px" }}
          transition={{ duration: 0.5, delay: 0.2 }}
          className="mt-12 rounded-2xl border border-border bg-card p-6 md:p-8 shadow-card"
        >
          <h3 className="text-lg font-semibold font-heading text-card-foreground mb-4">
            Additional Information
          </h3>
          <ul className="grid gap-3 sm:grid-cols-2">
            {[
              "GreenPro Ecolabelling Certification is valid for 2 years.",
              "All costs mentioned are exclusive of GST.",
              "Pricing is subject to periodic revision.",
              "Final commercial proposals may vary depending on project complexity and certification scope.",
            ].map((item) => (
              <li
                key={item}
                className="flex items-start gap-2.5 text-sm text-muted-foreground"
              >
                <CheckCircle2 className="h-4 w-4 text-primary shrink-0 mt-0.5" />
                {item}
              </li>
            ))}
          </ul>
        </motion.div>
      </section>
    </div>
  );
}
