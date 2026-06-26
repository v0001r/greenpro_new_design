import { useState } from "react";
import { motion } from "framer-motion";
import { Mail, Phone, MapPin, Send, Building2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { PageHero } from "@/components/ui/page-hero";

const fadeUp = {
  hidden: { opacity: 0, y: 30 },
  visible: (i: number) => ({ opacity: 1, y: 0, transition: { delay: i * 0.1, duration: 0.5 } }),
};

const contacts = [
  { dept: "Marketing", email: "marketing@greenpro.org", phone: "+91 80 2529 6701" },
  { dept: "Technical", email: "technical@greenpro.org", phone: "+91 80 2529 6702" },
  { dept: "Certification", email: "certification@greenpro.org", phone: "+91 80 2529 6703" },
  { dept: "General Enquiry", email: "info@greenpro.org", phone: "+91 80 2529 6700" },
];

const ContactPage = () => {
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setTimeout(() => {
      setLoading(false);
      toast({ title: "Message Sent!", description: "We'll get back to you within 24 hours." });
    }, 1000);
  };

  return (
    <div>
      <PageHero
        title="Contact Us"
        description="Get in touch with our team for any queries about green product certification"
      />

      <section className="container mx-auto px-4 py-16">
        <div className="grid lg:grid-cols-5 gap-10">
          {/* Form */}
          <motion.div
            initial="hidden" whileInView="visible" viewport={{ once: true }}
            variants={fadeUp} custom={0}
            className="lg:col-span-3"
          >
            <div className="rounded-xl border border-border bg-card p-8">
              <h2 className="text-2xl font-bold font-heading text-foreground mb-6">Send us a Message</h2>
              <form onSubmit={handleSubmit} className="space-y-5">
                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <label className="text-sm font-medium text-foreground mb-1.5 block">Full Name</label>
                    <Input placeholder="Your full name" required />
                  </div>
                  <div>
                    <label className="text-sm font-medium text-foreground mb-1.5 block">Email Address</label>
                    <Input type="email" placeholder="you@company.com" required />
                  </div>
                </div>
                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <label className="text-sm font-medium text-foreground mb-1.5 block">Phone Number</label>
                    <Input placeholder="+91 98765 43210" />
                  </div>
                  <div>
                    <label className="text-sm font-medium text-foreground mb-1.5 block">Product Vertical</label>
                    <Select>
                      <SelectTrigger><SelectValue placeholder="Select vertical" /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="building">Building Products</SelectItem>
                        <SelectItem value="industrial">Industrial Products</SelectItem>
                        <SelectItem value="consumer">Consumer Products</SelectItem>
                        <SelectItem value="facility">Facility Services</SelectItem>
                        <SelectItem value="general">General Enquiry</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <div>
                  <label className="text-sm font-medium text-foreground mb-1.5 block">Message</label>
                  <Textarea placeholder="Tell us about your enquiry..." rows={5} required />
                </div>
                <Button type="submit" className="gap-2 bg-primary hover:bg-primary/90" disabled={loading}>
                  <Send className="h-4 w-4" /> {loading ? "Sending..." : "Send Message"}
                </Button>
              </form>
            </div>
          </motion.div>

          {/* Contact Info */}
          <motion.div
            initial="hidden" whileInView="visible" viewport={{ once: true }}
            variants={fadeUp} custom={1}
            className="lg:col-span-2 space-y-6"
          >
            {/* Office Address */}
            <div className="rounded-xl border border-border bg-card p-6">
              <div className="flex items-center gap-3 mb-4">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
                  <MapPin className="h-5 w-5 text-primary" />
                </div>
                <h3 className="text-lg font-semibold font-heading text-foreground">Office Address</h3>
              </div>
              <p className="text-sm text-muted-foreground leading-relaxed">
                GreenPro Certification<br />
                IGBC Building, Survey No. 113/1<br />
                TERI Gram, Gual Pahari<br />
                Gurgaon – 122001, Haryana, India
              </p>
            </div>

            {/* Department Contacts */}
            <div className="rounded-xl border border-border bg-card p-6">
              <h3 className="text-lg font-semibold font-heading text-foreground mb-4">Department Contacts</h3>
              <div className="space-y-4">
                {contacts.map((c) => (
                  <div key={c.dept} className="pb-4 border-b border-border last:border-0 last:pb-0">
                    <p className="text-sm font-semibold text-foreground">{c.dept}</p>
                    <div className="mt-1.5 space-y-1">
                      <a href={`mailto:${c.email}`} className="flex items-center gap-2 text-sm text-muted-foreground hover:text-primary transition-colors">
                        <Mail className="h-3.5 w-3.5" /> {c.email}
                      </a>
                      <a href={`tel:${c.phone.replace(/\s/g, "")}`} className="flex items-center gap-2 text-sm text-muted-foreground hover:text-primary transition-colors">
                        <Phone className="h-3.5 w-3.5" /> {c.phone}
                      </a>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Map placeholder */}
            <div className="rounded-xl border border-border bg-muted/50 h-48 flex items-center justify-center">
              <div className="text-center text-muted-foreground">
                <Building2 className="h-8 w-8 mx-auto mb-2 opacity-50" />
                <p className="text-sm">Google Maps Integration</p>
              </div>
            </div>
          </motion.div>
        </div>
      </section>
    </div>
  );
};

export default ContactPage;
