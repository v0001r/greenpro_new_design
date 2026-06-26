import { motion } from "framer-motion";
import { Linkedin } from "lucide-react";
import { PageHero } from "@/components/ui/page-hero";

const fadeUp = {
  hidden: { opacity: 0, y: 30 },
  visible: (i: number) => ({ opacity: 1, y: 0, transition: { delay: i * 0.1, duration: 0.5 } }),
};

const teamMembers = [
  { name: "Dr. S. Raghupathy", role: "Chairman", bio: "Leading GreenPro's mission with 30+ years of sustainability expertise.", linkedin: "#" },
  { name: "Ar. Guruprakash S", role: "Program Director", bio: "Overseeing certification operations and strategic growth initiatives.", linkedin: "#" },
  { name: "Er. Priya Menon", role: "Technical Head", bio: "Heading standards development and product evaluation processes.", linkedin: "#" },
  { name: "Dr. Ankit Sharma", role: "Research Lead", bio: "Driving lifecycle assessment methodologies and sustainability research.", linkedin: "#" },
  { name: "Ms. Kavitha R", role: "Operations Manager", bio: "Managing vendor relationships and certification workflow efficiency.", linkedin: "#" },
  { name: "Mr. Rahul Verma", role: "Marketing Head", bio: "Building brand awareness and stakeholder engagement strategies.", linkedin: "#" },
  { name: "Ms. Deepa Nair", role: "Quality Assurance", bio: "Ensuring compliance and audit quality across all verticals.", linkedin: "#" },
  { name: "Mr. Arun Kumar", role: "IT & Systems", bio: "Architecting the digital platform and technology infrastructure.", linkedin: "#" },
];

const TeamPage = () => {
  return (
    <div>
      <PageHero
        title="Our Team"
        description="Meet the experts driving sustainable certification excellence"
      />

      {/* Team Grid */}
      <section className="container mx-auto px-4 py-16">
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {teamMembers.map((member, i) => (
            <motion.div
              key={member.name}
              initial="hidden" whileInView="visible" viewport={{ once: true }}
              variants={fadeUp} custom={i}
              className="group rounded-xl border border-border bg-card p-6 text-center hover:shadow-lg hover:border-primary/20 transition-all duration-300"
            >
              <div className="w-20 h-20 rounded-full bg-[#F9FAFB] border border-black/[0.05] mx-auto flex items-center justify-center text-2xl font-bold text-primary font-heading">
                {member.name.split(" ").map(n => n[0]).join("").slice(0, 2)}
              </div>
              <h3 className="mt-4 text-base font-semibold font-heading text-card-foreground">{member.name}</h3>
              <p className="text-sm font-medium text-primary mt-0.5">{member.role}</p>
              <p className="mt-3 text-sm text-muted-foreground leading-relaxed">{member.bio}</p>
              {member.linkedin && (
                <a
                  href={member.linkedin}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 mt-4 text-sm text-muted-foreground hover:text-primary transition-colors"
                >
                  <Linkedin className="h-4 w-4" /> Connect
                </a>
              )}
            </motion.div>
          ))}
        </div>
      </section>
    </div>
  );
};

export default TeamPage;
