import { useCallback, useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Link } from "@/components/Link";
import {
  ArrowRight, Building2, Factory, ShoppingBag, Wrench,
  Shield, Leaf, Award, BarChart3, CheckCircle2, Users, Globe, FileCheck,
  ChevronLeft, ChevronRight, IndianRupee
} from "lucide-react";
import { Button } from "@/components/ui/button";
import CostingPanel from "@/components/CostingPanel";
import greenproLogo from "@/assets/greenpro-logo.png";
import banner1 from "@/assets/banner-1.jpg";
import banner2 from "@/assets/banner-2.jpg";
import banner3 from "@/assets/banner-3.jpg";

const banners = [
  {
    image: banner1.src,
    badge: "Trusted Certification Platform",
    title: "Certifying Sustainable Excellence",
    description: "India's premier green product certification platform. From registration to certified — streamline your sustainability journey with GreenPro.",
    primaryCta: { label: "Explore Products", href: "/products/building" },
    secondaryCta: { label: "Summit 2026", href: "/events" },
  },
  {
    image: banner2.src,
    badge: "Green Building Solutions",
    title: "Building a Sustainable Tomorrow",
    description: "Certified materials and intelligent design solutions that power the next generation of eco-friendly infrastructure.",
    primaryCta: { label: "View Standards", href: "/credentials" },
    secondaryCta: { label: "Learn More", href: "/about" },
  },
  {
    image: banner3.src,
    badge: "Clean Energy Future",
    title: "Powering Progress Responsibly",
    description: "Join 150+ manufacturers driving India's clean-energy revolution through globally recognized green certifications.",
    primaryCta: { label: "Get Certified", href: "/products/industrial" },
    secondaryCta: { label: "Our Process", href: "/about" },
  },
];

const verticals = [
  { icon: Building2, title: "Building Products", desc: "Green building materials & construction products", href: "/products/building", color: "bg-[#F9FAFB] text-foreground group-hover:text-primary" },
  { icon: Factory, title: "Industrial Products", desc: "Sustainable industrial equipment & materials", href: "/products/industrial", color: "bg-info/10 text-info" },
  { icon: ShoppingBag, title: "Consumer Products", desc: "Eco-friendly consumer goods & packaging", href: "/products/consumer", color: "bg-warning/10 text-warning" },
  { icon: Wrench, title: "Facility Services", desc: "Green facility management & maintenance", href: "/products/facility", color: "bg-success/10 text-success" },
];

const stats = [
  { value: "500+", label: "Certified Products" },
  { value: "150+", label: "Manufacturers" },
  { value: "12+", label: "Years of Trust" },
  { value: "25+", label: "Product Categories" },
];

const features = [
  { icon: Shield, title: "Rigorous Standards", desc: "Multi-stage certification with strict quality gates and compliance verification." },
  { icon: Leaf, title: "Sustainability First", desc: "Energy, water & lifecycle impact assessment following global best practices." },
  { icon: Award, title: "Trusted Certification", desc: "Globally recognized green product certification backed by IGBC." },
  { icon: BarChart3, title: "Real-time Tracking", desc: "Track certification progress with comprehensive dashboards and analytics." },
  { icon: FileCheck, title: "Product Passport", desc: "Complete sustainability profile for each certified product." },
  { icon: Globe, title: "Global Recognition", desc: "Certification recognized across international green building councils." },
];

const fadeUp = {
  hidden: { opacity: 0, y: 30 },
  visible: (i: number) => ({ opacity: 1, y: 0, transition: { delay: i * 0.1, duration: 0.5 } }),
};

const HomePage = () => {
  const [current, setCurrent] = useState(0);
  const [showCosting, setShowCosting] = useState(false);
  const costingRef = useRef<HTMLDivElement>(null);

  const next = useCallback(() => setCurrent((c) => (c + 1) % banners.length), []);
  const prev = useCallback(() => setCurrent((c) => (c - 1 + banners.length) % banners.length), []);

  useEffect(() => {
    const t = setInterval(next, 6000);
    return () => clearInterval(t);
  }, [next]);

  const toggleCosting = useCallback(() => {
    setShowCosting((s) => {
      const open = !s;
      if (open) {
        setTimeout(() => costingRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 120);
      }
      return open;
    });
  }, []);

  const closeCosting = useCallback(() => setShowCosting(false), []);

  const slide = banners[current];

  return (
    <div>
      {/* Hero Banner Carousel — edge-to-edge */}
      <section className="relative w-full h-[600px] md:h-[700px] overflow-hidden bg-neutral-900">
        <AnimatePresence mode="sync">
          <motion.div
            key={current}
            initial={{ opacity: 0, scale: 1.05 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 1.1, ease: "easeOut" }}
            className="absolute inset-0"
          >
            <img
              src={slide.image}
              alt={slide.title}
              className="w-full h-full object-cover"
              width={1920}
              height={800}
            />
            <div className="absolute inset-0 bg-black/50" />
          </motion.div>
        </AnimatePresence>

        {/* Centered content */}
        <div className="relative z-10 h-full flex items-center justify-center px-6">
          <motion.div
            key={`content-${current}`}
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.2 }}
            className="w-full max-w-4xl text-center text-white"
          >
            <span className="inline-flex items-center gap-2 rounded-full border border-white/30 bg-white/10 backdrop-blur-md px-4 py-1.5 text-xs md:text-sm font-medium mb-6">
              <CheckCircle2 className="h-4 w-4" /> {slide.badge}
            </span>
            <h1 className="text-4xl md:text-6xl lg:text-7xl font-bold font-heading leading-tight drop-shadow-lg">
              {slide.title}
            </h1>
            <p className="mt-6 text-base md:text-lg lg:text-xl text-white/90 max-w-2xl mx-auto leading-relaxed">
              {slide.description}
            </p>
            <div className="mt-9 flex flex-col sm:flex-row gap-4 justify-center">
              <Link to={slide.primaryCta.href}>
                <Button
                  size="lg"
                  variant="outline"
                  className="gap-2 bg-transparent border-2 border-white text-white hover:bg-primary hover:border-primary hover:text-white transition-all duration-300 px-8 font-semibold min-w-[200px]"
                >
                  {slide.primaryCta.label} <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
              <Link to={slide.secondaryCta.href}>
                <Button
                  size="lg"
                  variant="outline"
                  className="bg-transparent border-2 border-white text-white hover:bg-primary hover:border-primary hover:text-white transition-all duration-300 px-8 font-semibold min-w-[200px]"
                >
                  {slide.secondaryCta.label}
                </Button>
              </Link>
              <Button
                size="lg"
                onClick={toggleCosting}
                aria-expanded={showCosting}
                className="gap-2 px-8 font-semibold min-w-[200px]"
              >
                <IndianRupee className="h-4 w-4" /> Costing
              </Button>
            </div>
          </motion.div>
        </div>


        {/* Edge-pinned navigation */}
        <button
          onClick={prev}
          aria-label="Previous slide"
          className="absolute left-0 top-0 bottom-0 z-20 px-3 md:px-6 group flex items-center cursor-pointer bg-gradient-to-r from-black/30 to-transparent hover:from-black/50 transition-all"
        >
          <span className="flex h-12 w-12 md:h-14 md:w-14 items-center justify-center rounded-full border border-white/40 bg-white/10 backdrop-blur-md text-white transition-all duration-200 group-hover:scale-[1.02] group-hover:bg-primary group-hover:border-primary">
            <ChevronLeft className="h-6 w-6 md:h-7 md:w-7" />
          </span>
        </button>
        <button
          onClick={next}
          aria-label="Next slide"
          className="absolute right-0 top-0 bottom-0 z-20 px-3 md:px-6 group flex items-center cursor-pointer bg-gradient-to-l from-black/30 to-transparent hover:from-black/50 transition-all"
        >
          <span className="flex h-12 w-12 md:h-14 md:w-14 items-center justify-center rounded-full border border-white/40 bg-white/10 backdrop-blur-md text-white transition-all duration-200 group-hover:scale-[1.02] group-hover:bg-primary group-hover:border-primary">
            <ChevronRight className="h-6 w-6 md:h-7 md:w-7" />
          </span>
        </button>

        {/* Indicators */}
        <div className="absolute bottom-6 md:bottom-10 left-1/2 -translate-x-1/2 z-20 flex gap-3">
          {banners.map((_, i) => (
            <button
              key={i}
              onClick={() => setCurrent(i)}
              aria-label={`Go to slide ${i + 1}`}
              className={`h-1.5 rounded-full transition-all duration-300 ${
                i === current ? "w-10 bg-white" : "w-6 bg-white/40 hover:bg-white/70"
              }`}
            />
          ))}
        </div>
      </section>

      {/* Costing reveal panel */}
      <div ref={costingRef}>
        <AnimatePresence initial={false}>
          {showCosting && <CostingPanel key="costing" onClose={closeCosting} />}
        </AnimatePresence>
      </div>



      {/* Product Verticals */}
      <section className="container mx-auto px-4 py-20">
        <motion.div initial="hidden" whileInView="visible" viewport={{ once: true }} className="text-center mb-12">
          <motion.h2 variants={fadeUp} custom={0} className="text-3xl font-bold font-heading text-foreground">
            Product Verticals
          </motion.h2>
          <motion.p variants={fadeUp} custom={1} className="mt-3 text-muted-foreground max-w-lg mx-auto">
            Explore our certification programs across diverse product categories
          </motion.p>
        </motion.div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {verticals.map((v, i) => (
            <motion.div
              key={v.title}
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true }}
              variants={fadeUp}
              custom={i}
            >
              <Link
                to={v.href}
                className="group block rounded-xl border border-black/[0.05] bg-white p-6 shadow-card hover:shadow-elevated transition-all duration-200 hover:scale-[1.02]"
              >
                <div className={`flex h-12 w-12 items-center justify-center rounded-lg ${v.color} transition-transform group-hover:scale-110`}>
                  <v.icon className="h-6 w-6" />
                </div>
                <h3 className="mt-4 text-lg font-semibold font-heading text-card-foreground">{v.title}</h3>
                <p className="mt-2 text-sm text-muted-foreground leading-relaxed">{v.desc}</p>
                <div className="mt-4 flex items-center gap-1 text-sm font-medium text-primary opacity-0 group-hover:opacity-100 transition-opacity">
                  Learn more <ArrowRight className="h-3.5 w-3.5" />
                </div>
              </Link>
            </motion.div>
          ))}
        </div>
      </section>

      {/* Features */}
      <section className="bg-[#F9FAFB] py-20">
        <div className="container mx-auto px-4">
          <motion.div initial="hidden" whileInView="visible" viewport={{ once: true }} className="text-center mb-14">
            <motion.h2 variants={fadeUp} custom={0} className="text-3xl font-bold font-heading text-foreground">
              Why Choose GreenPro?
            </motion.h2>
            <motion.p variants={fadeUp} custom={1} className="mt-3 text-muted-foreground max-w-lg mx-auto">
              A complete ecosystem for green product certification and sustainability tracking
            </motion.p>
          </motion.div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {features.map((f, i) => (
              <motion.div
                key={f.title}
                initial="hidden"
                whileInView="visible"
                viewport={{ once: true }}
                variants={fadeUp}
                custom={i}
                className="rounded-xl border border-black/[0.05] bg-white p-6 shadow-card hover:shadow-md hover:scale-[1.01] transition-all duration-200"
              >
                <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-[#F9FAFB]">
                  <f.icon className="h-5 w-5 text-muted-foreground" />
                </div>
                <h3 className="mt-4 text-base font-semibold font-heading text-card-foreground">{f.title}</h3>
                <p className="mt-2 text-sm text-muted-foreground leading-relaxed">{f.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Banner */}
      <section className="container mx-auto px-4 py-20">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="rounded-2xl border border-black/[0.05] bg-white p-10 md:p-14 text-center shadow-card hover-lift"
        >
          <h2 className="text-3xl font-bold font-heading text-foreground">
            Ready to Certify Your Products?
          </h2>
          <p className="mt-4 text-muted-foreground max-w-lg mx-auto">
            Join 150+ manufacturers who trust GreenPro for their green product certification journey.
          </p>
          <div className="mt-8 flex flex-col sm:flex-row gap-3 justify-center">
            <Link to="/login/vendor">
              <Button size="lg" className="gap-2 px-8 font-semibold">
                <Building2 className="h-5 w-5" /> Vendor Portal
              </Button>
            </Link>
            <Link to="/contact">
              <Button size="lg" variant="outline" className="gap-2 px-8">
                Contact Us <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
          </div>
        </motion.div>
      </section>
    </div>
  );
};

export default HomePage;
