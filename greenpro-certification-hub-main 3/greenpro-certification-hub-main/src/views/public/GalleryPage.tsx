import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, Camera } from "lucide-react";
import { PageHero } from "@/components/ui/page-hero";

const fadeUp = {
  hidden: { opacity: 0, y: 30 },
  visible: (i: number) => ({ opacity: 1, y: 0, transition: { delay: i * 0.05, duration: 0.4 } }),
};

const albums = [
  { title: "GreenPro Summit 2025", category: "Summits", count: 6 },
  { title: "Awards Ceremony 2025", category: "Awards", count: 4 },
  { title: "Factory Audits", category: "Audits", count: 5 },
];

const categories = ["All", "Summits", "Awards", "Audits"];

const GalleryPage = () => {
  const [activeCategory, setActiveCategory] = useState("All");
  const filtered = activeCategory === "All" ? albums : albums.filter(a => a.category === activeCategory);

  return (
    <div>
      <PageHero
        title="Gallery"
        description="Moments from our events, audits, and award ceremonies"
      />

      <section className="container mx-auto px-4 py-16">
        {/* Filter */}
        <div className="flex gap-2 mb-10 flex-wrap">
          {categories.map(cat => (
            <button
              key={cat}
              onClick={() => setActiveCategory(cat)}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                activeCategory === cat
                  ? "bg-primary text-white"
                  : "bg-muted text-muted-foreground hover:bg-muted/80"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* Albums */}
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map((album, i) => (
            <motion.div
              key={album.title}
              initial="hidden" whileInView="visible" viewport={{ once: true }}
              variants={fadeUp} custom={i}
              className="group rounded-xl border border-border bg-card overflow-hidden hover:shadow-lg transition-all cursor-pointer"
            >
              <div className="aspect-video bg-[#F9FAFB] flex items-center justify-center">
                <Camera className="h-10 w-10 text-primary/40 group-hover:scale-110 transition-transform" />
              </div>
              <div className="p-5">
                <h3 className="font-semibold font-heading text-foreground">{album.title}</h3>
                <p className="text-sm text-muted-foreground mt-1">{album.count} photos · {album.category}</p>
              </div>
            </motion.div>
          ))}
        </div>
      </section>
    </div>
  );
};

export default GalleryPage;
