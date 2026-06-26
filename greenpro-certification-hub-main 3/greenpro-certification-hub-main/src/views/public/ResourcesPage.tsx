"use client";

import { motion } from "framer-motion";
import { Link } from "@/components/Link";
import { FileText, Download, BookOpen, Lightbulb, Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { PageHero } from "@/components/ui/page-hero";

const fadeUp = {
  hidden: { opacity: 0, y: 30 },
  visible: (i: number) => ({ opacity: 1, y: 0, transition: { delay: i * 0.08, duration: 0.4 } }),
};

const resources = [
  { title: "GreenPro Standards v4.0", type: "Standard", format: "PDF", size: "2.4 MB", tag: "Building" },
  { title: "Lifecycle Assessment Guide", type: "Whitepaper", format: "PDF", size: "1.8 MB", tag: "General" },
  { title: "Vendor Registration Manual", type: "Guide", format: "PDF", size: "850 KB", tag: "General" },
  { title: "Green Cement Case Study", type: "Case Study", format: "PDF", size: "1.2 MB", tag: "Building" },
  { title: "Energy Efficiency in Manufacturing", type: "Whitepaper", format: "PDF", size: "3.1 MB", tag: "Industrial" },
  { title: "Consumer Product Guidelines", type: "Guide", format: "PDF", size: "1.5 MB", tag: "Consumer" },
];

const ResourcesPage = () => {
  return (
    <div>
      <PageHero
        title="Resources"
        description="Standards, guides, case studies, and publications for your reference"
      />

      <section className="container mx-auto px-4 py-10">
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="mb-8">
          <div className="relative max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input placeholder="Search resources..." className="pl-9" />
          </div>
        </motion.div>

        <div className="space-y-3">
          {resources.map((r, i) => (
            <motion.div
              key={r.title}
              initial="hidden" whileInView="visible" viewport={{ once: true }}
              variants={fadeUp} custom={i}
              className="flex items-center gap-4 rounded-lg border border-border bg-card p-4 hover:shadow-sm hover:border-primary/20 transition-all"
            >
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 shrink-0">
                <FileText className="h-5 w-5 text-primary" />
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="text-sm font-semibold text-foreground truncate">{r.title}</h3>
                <div className="flex items-center gap-2 mt-1">
                  <Badge variant="outline" className="text-xs">{r.type}</Badge>
                  <span className="text-xs text-muted-foreground">{r.format} · {r.size}</span>
                  <Badge className="text-xs bg-accent text-accent-foreground border-0">{r.tag}</Badge>
                </div>
              </div>
              <Button variant="outline" size="sm" className="gap-1 shrink-0">
                <Download className="h-3.5 w-3.5" /> Download
              </Button>
            </motion.div>
          ))}
        </div>
      </section>
    </div>
  );
};

export default ResourcesPage;
