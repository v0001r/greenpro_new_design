import { motion } from "framer-motion";
import { Link } from "@/components/Link";
import { Shield, Building2, ArrowRight, CheckCircle2, Leaf, Award, BarChart3 } from "lucide-react";
import { Button } from "@/components/ui/button";
import greenproLogo from "@/assets/greenpro-logo.png";
import heroPattern from "@/assets/hero-pattern.png";

const features = [
  { icon: Shield, title: "Rigorous Standards", desc: "Multi-stage certification with strict quality gates" },
  { icon: Leaf, title: "Sustainability First", desc: "Energy, water & lifecycle impact assessment" },
  { icon: Award, title: "Trusted Certification", desc: "Globally recognized green product certification" },
  { icon: BarChart3, title: "Real-time Analytics", desc: "Track progress with comprehensive dashboards" },
];

const Index = () => {
  return (
    <div className="min-h-screen bg-white">
      {/* Navbar */}
      <nav className="sticky top-0 z-50 border-b border-black/[0.05] bg-white/90 backdrop-blur-md">
        <div className="container mx-auto flex h-16 items-center justify-between px-4">
          <div className="flex items-center gap-3">
            <img src={greenproLogo.src} alt="GreenPro" className="h-10 w-10" />
            <span className="text-xl font-bold font-heading text-foreground">GreenPro</span>
          </div>
          <div className="flex items-center gap-3">
            <Link to="/login/vendor">
              <Button variant="outline" size="sm">Vendor Login</Button>
            </Link>
            <Link to="/login/admin">
              <Button size="sm">Admin Login</Button>
            </Link>
          </div>
        </div>
      </nav>

      {/* Hero */}
      <section className="relative overflow-hidden border-b border-black/[0.05] bg-[#F9FAFB]">
        <img
          src={heroPattern.src}
          alt=""
          className="absolute inset-0 w-full h-full object-cover opacity-[0.03]"
          width={1920}
          height={1080}
        />
        <div className="container relative mx-auto px-4 py-20 md:py-32">
          <div className="max-w-3xl">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6 }}
            >
              <span className="inline-flex items-center gap-2 rounded-full border border-black/[0.05] bg-white px-4 py-1.5 text-sm font-medium text-primary mb-6">
                <CheckCircle2 className="h-4 w-4" /> Trusted Certification Platform
              </span>
              <h1 className="text-4xl md:text-6xl font-bold font-heading text-foreground leading-tight">
                Green Product
                <br />
                <span className="text-muted-foreground">Certification Platform</span>
              </h1>
              <p className="mt-6 text-lg text-muted-foreground max-w-xl leading-relaxed">
                Streamline your green product certification journey with our comprehensive platform. 
                From registration to certified — all in one place.
              </p>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.2 }}
              className="mt-10 flex flex-col sm:flex-row gap-4"
            >
              <Link to="/login/vendor">
                <Button size="lg" className="gap-2 px-8">
                  <Building2 className="h-5 w-5" />
                  Vendor Portal
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
              <Link to="/login/admin">
                <Button size="lg" variant="outline" className="gap-2 px-8">
                  <Shield className="h-5 w-5" />
                  Admin Portal
                </Button>
              </Link>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="container mx-auto px-4 py-20">
        <motion.div
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true }}
          className="text-center mb-14"
        >
          <h2 className="text-3xl font-bold font-heading text-foreground">Why GreenPro?</h2>
          <p className="mt-3 text-muted-foreground max-w-lg mx-auto">
            A complete ecosystem for green product certification and sustainability tracking
          </p>
        </motion.div>

        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
          {features.map((f, i) => (
            <motion.div
              key={f.title}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.1 }}
              className="group rounded-xl border bg-card p-6 shadow-card hover:shadow-elevated transition-all hover:-translate-y-1"
            >
              <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-[#F9FAFB] group-hover:text-primary transition-colors">
                <f.icon className="h-6 w-6 text-muted-foreground group-hover:text-primary transition-colors" />
              </div>
              <h3 className="mt-4 text-lg font-semibold font-heading text-card-foreground">{f.title}</h3>
              <p className="mt-2 text-sm text-muted-foreground leading-relaxed">{f.desc}</p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* Role Selection Cards */}
      <section className="container mx-auto px-4 pb-20">
        <div className="grid md:grid-cols-2 gap-8 max-w-4xl mx-auto">
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            className="rounded-2xl border-2 border-primary/20 bg-card p-8 shadow-card hover:shadow-elevated transition-all"
          >
            <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-primary">
              <Building2 className="h-7 w-7 text-primary-foreground" />
            </div>
            <h3 className="mt-5 text-xl font-bold font-heading text-card-foreground">Vendor / Manufacturer</h3>
            <p className="mt-2 text-sm text-muted-foreground leading-relaxed">
              Register products, upload compliance documents, track certification progress, and manage your green portfolio.
            </p>
            <ul className="mt-4 space-y-2">
              {["Product Registration", "Document Upload", "Certification Tracking", "Team Management"].map(item => (
                <li key={item} className="flex items-center gap-2 text-sm text-muted-foreground">
                  <CheckCircle2 className="h-4 w-4 text-primary shrink-0" />
                  {item}
                </li>
              ))}
            </ul>
            <Link to="/login/vendor" className="block mt-6">
              <Button className="w-full gap-2">
                Access Vendor Portal <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, x: 20 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            className="rounded-2xl border-2 border-border bg-card p-8 shadow-card hover:shadow-elevated transition-all"
          >
            <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-foreground">
              <Shield className="h-7 w-7 text-background" />
            </div>
            <h3 className="mt-5 text-xl font-bold font-heading text-card-foreground">Administrator</h3>
            <p className="mt-2 text-sm text-muted-foreground leading-relaxed">
              Manage manufacturers, review certifications, configure categories, and oversee the entire certification process.
            </p>
            <ul className="mt-4 space-y-2">
              {["Manufacturer Management", "URN Review & Approval", "Payment Tracking", "Reports & Analytics"].map(item => (
                <li key={item} className="flex items-center gap-2 text-sm text-muted-foreground">
                  <CheckCircle2 className="h-4 w-4 text-primary shrink-0" />
                  {item}
                </li>
              ))}
            </ul>
            <Link to="/login/admin" className="block mt-6">
              <Button variant="outline" className="w-full gap-2">
                Access Admin Portal <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
          </motion.div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t bg-card">
        <div className="container mx-auto px-4 py-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <img src={greenproLogo.src} alt="GreenPro" className="h-7 w-7" loading="lazy" />
            <span className="text-sm font-medium text-foreground">GreenPro Certification</span>
          </div>
          <p className="text-xs text-muted-foreground">© {new Date().getFullYear()} GreenPro. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
};

export default Index;
