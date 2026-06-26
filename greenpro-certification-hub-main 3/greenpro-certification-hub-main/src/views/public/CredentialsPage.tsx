import { motion } from "framer-motion";
import { Award, Shield, Star, Globe } from "lucide-react";
import { PageHero } from "@/components/ui/page-hero";

const fadeUp = {
  hidden: { opacity: 0, y: 30 },
  visible: (i: number) => ({ opacity: 1, y: 0, transition: { delay: i * 0.1, duration: 0.5 } }),
};

const awards = [
  { title: "Best Ecolabel Program 2025", org: "Global Ecolabelling Network", year: "2025" },
  { title: "Sustainability Leadership Award", org: "CII-IGBC", year: "2024" },
  { title: "Green Innovation Award", org: "Bureau of Indian Standards", year: "2024" },
  { title: "Environmental Excellence", org: "Ministry of Environment", year: "2023" },
];

const partners = [
  "Indian Green Building Council (IGBC)",
  "Confederation of Indian Industry (CII)",
  "Global Ecolabelling Network (GEN)",
  "Bureau of Energy Efficiency (BEE)",
  "TERI (The Energy and Resources Institute)",
  "World Green Building Council",
  "GRIHA Council",
  "National Productivity Council",
];

const CredentialsPage = () => {
  return (
    <div>
      <PageHero
        title="Credentials"
        description="Awards, certifications, and partnerships that validate our commitment"
      />

      {/* Awards */}
      <section className="container mx-auto px-4 py-16">
        <h2 className="text-2xl font-bold font-heading text-foreground mb-8">Awards & Recognition</h2>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {awards.map((award, i) => (
            <motion.div
              key={award.title}
              initial="hidden" whileInView="visible" viewport={{ once: true }}
              variants={fadeUp} custom={i}
              className="rounded-xl border border-border bg-card p-6 text-center hover:shadow-md hover:border-primary/20 transition-all"
            >
              <div className="w-14 h-14 rounded-full bg-warning/10 mx-auto flex items-center justify-center">
                <Award className="h-7 w-7 text-warning" />
              </div>
              <h3 className="mt-4 text-sm font-semibold font-heading text-foreground">{award.title}</h3>
              <p className="text-xs text-muted-foreground mt-1">{award.org}</p>
              <p className="text-xs text-primary font-medium mt-2">{award.year}</p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* Partners */}
      <section className="bg-muted/50 py-16">
        <div className="container mx-auto px-4">
          <h2 className="text-2xl font-bold font-heading text-foreground mb-8">Our Partners & Affiliations</h2>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {partners.map((partner, i) => (
              <motion.div
                key={partner}
                initial="hidden" whileInView="visible" viewport={{ once: true }}
                variants={fadeUp} custom={i}
                className="rounded-lg border border-border bg-card px-5 py-4 flex items-center gap-3 hover:shadow-sm transition-all"
              >
                <Globe className="h-5 w-5 text-primary shrink-0" />
                <span className="text-sm text-foreground font-medium">{partner}</span>
              </motion.div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
};

export default CredentialsPage;
