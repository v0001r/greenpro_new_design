import { motion } from "framer-motion";
import { Leaf, Recycle, ShieldCheck, Target, Eye, CheckCircle2 } from "lucide-react";
import { PageHero } from "@/components/ui/page-hero";

const fadeUp = {
  hidden: { opacity: 0, y: 30 },
  visible: (i: number) => ({ opacity: 1, y: 0, transition: { delay: i * 0.1, duration: 0.5 } }),
};

const lifecycleSteps = [
  { icon: Recycle, title: "Raw Material", desc: "Assessment of raw material sourcing and environmental impact" },
  { icon: Leaf, title: "Manufacturing", desc: "Energy efficiency, emissions, and waste management during production" },
  { icon: ShieldCheck, title: "Product Performance", desc: "Durability, safety, and functional performance evaluation" },
  { icon: Target, title: "End of Life", desc: "Recyclability, biodegradability, and disposal impact analysis" },
];

const ecolabelSteps = [
  "Application & Registration",
  "Document Submission",
  "Preliminary Assessment",
  "Factory Audit & Testing",
  "Expert Review Committee",
  "Certification & Labelling",
  "Surveillance & Renewal",
];

const AboutPage = () => {
  return (
    <div>
      <PageHero
        title="About GreenPro"
        description="Driving sustainability through rigorous product certification and lifecycle assessment"
      />

      {/* Mission & Vision */}
      <section className="container mx-auto px-4 py-16">
        <div className="grid md:grid-cols-2 gap-8">
          <motion.div
            initial="hidden" whileInView="visible" viewport={{ once: true }} variants={fadeUp} custom={0}
            className="rounded-xl border border-border bg-card p-8"
          >
            <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-primary/10 mb-4">
              <Target className="h-6 w-6 text-primary" />
            </div>
            <h2 className="text-2xl font-bold font-heading text-foreground">Our Mission</h2>
            <p className="mt-3 text-muted-foreground leading-relaxed">
              To promote sustainable development by enabling manufacturers to certify their products against 
              comprehensive environmental and performance standards. We bridge the gap between sustainability 
              goals and market-ready green products.
            </p>
          </motion.div>

          <motion.div
            initial="hidden" whileInView="visible" viewport={{ once: true }} variants={fadeUp} custom={1}
            className="rounded-xl border border-border bg-card p-8"
          >
            <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-info/10 mb-4">
              <Eye className="h-6 w-6 text-info" />
            </div>
            <h2 className="text-2xl font-bold font-heading text-foreground">Our Vision</h2>
            <p className="mt-3 text-muted-foreground leading-relaxed">
              To be the most trusted and widely adopted green product certification platform in Asia, 
              empowering every manufacturer to contribute to a sustainable built environment and 
              circular economy.
            </p>
          </motion.div>
        </div>
      </section>

      {/* LifeCycle Approach */}
      <section className="bg-muted/50 py-16">
        <div className="container mx-auto px-4">
          <motion.div initial="hidden" whileInView="visible" viewport={{ once: true }} className="text-center mb-12">
            <motion.h2 variants={fadeUp} custom={0} className="text-3xl font-bold font-heading text-foreground">
              LifeCycle Approach
            </motion.h2>
            <motion.p variants={fadeUp} custom={1} className="mt-3 text-muted-foreground max-w-lg mx-auto">
              Our certification evaluates products across every stage of their lifecycle
            </motion.p>
          </motion.div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {lifecycleSteps.map((step, i) => (
              <motion.div
                key={step.title}
                initial="hidden" whileInView="visible" viewport={{ once: true }}
                variants={fadeUp} custom={i}
                className="rounded-xl border border-border bg-card p-6 text-center hover:shadow-md transition-all"
              >
                <div className="flex h-14 w-14 items-center justify-center rounded-full bg-primary/10 mx-auto">
                  <step.icon className="h-7 w-7 text-primary" />
                </div>
                <h3 className="mt-4 text-lg font-semibold font-heading text-card-foreground">{step.title}</h3>
                <p className="mt-2 text-sm text-muted-foreground leading-relaxed">{step.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Ecolabelling Process */}
      <section className="container mx-auto px-4 py-16">
        <motion.div initial="hidden" whileInView="visible" viewport={{ once: true }} className="text-center mb-12">
          <motion.h2 variants={fadeUp} custom={0} className="text-3xl font-bold font-heading text-foreground">
            Ecolabelling Process
          </motion.h2>
          <motion.p variants={fadeUp} custom={1} className="mt-3 text-muted-foreground max-w-lg mx-auto">
            A transparent, step-by-step journey from application to certification
          </motion.p>
        </motion.div>

        <div className="max-w-3xl mx-auto">
          {ecolabelSteps.map((step, i) => (
            <motion.div
              key={step}
              initial="hidden" whileInView="visible" viewport={{ once: true }}
              variants={fadeUp} custom={i}
              className="flex items-start gap-4 mb-6 last:mb-0"
            >
              <div className="flex flex-col items-center">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary text-white font-bold text-sm shrink-0">
                  {i + 1}
                </div>
                {i < ecolabelSteps.length - 1 && (
                  <div className="w-0.5 h-8 bg-primary/20 mt-1" />
                )}
              </div>
              <div className="pt-1.5">
                <h3 className="text-base font-semibold text-foreground">{step}</h3>
              </div>
            </motion.div>
          ))}
        </div>
      </section>
    </div>
  );
};

export default AboutPage;
