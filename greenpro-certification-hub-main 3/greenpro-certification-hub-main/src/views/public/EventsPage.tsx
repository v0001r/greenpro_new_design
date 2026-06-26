import { motion } from "framer-motion";
import { Calendar, MapPin, Clock, ArrowRight, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { PageHero } from "@/components/ui/page-hero";

const fadeUp = {
  hidden: { opacity: 0, y: 30 },
  visible: (i: number) => ({ opacity: 1, y: 0, transition: { delay: i * 0.1, duration: 0.5 } }),
};

const upcomingEvents = [
  {
    title: "GreenPro Summit 2026",
    date: "15-16 August 2026",
    location: "Hyderabad International Convention Centre",
    desc: "India's largest green product certification summit bringing together industry leaders, manufacturers, and sustainability experts.",
    badge: "Featured",
    speakers: 25,
    attendees: "500+",
  },
  {
    title: "Sustainable Manufacturing Workshop",
    date: "22 September 2026",
    location: "IGBC Auditorium, Gurgaon",
    desc: "Hands-on workshop on integrating sustainability into manufacturing processes and supply chains.",
    badge: "Workshop",
    speakers: 8,
    attendees: "100+",
  },
];

const pastEvents = [
  { title: "GreenPro Summit 2025", date: "August 2025", attendees: "400+", location: "Bengaluru" },
  { title: "Ecolabelling Standards Conference", date: "March 2025", attendees: "200+", location: "New Delhi" },
  { title: "Green Building Materials Expo", date: "November 2024", attendees: "350+", location: "Mumbai" },
];

const EventsPage = () => {
  return (
    <div>
      <PageHero
        title="Events & Summits"
        description="Join us at our upcoming events and connect with sustainability leaders"
      />

      {/* Upcoming */}
      <section className="container mx-auto px-4 py-16">
        <h2 className="text-2xl font-bold font-heading text-foreground mb-8">Upcoming Events</h2>
        <div className="space-y-6">
          {upcomingEvents.map((event, i) => (
            <motion.div
              key={event.title}
              initial="hidden" whileInView="visible" viewport={{ once: true }}
              variants={fadeUp} custom={i}
              className="rounded-xl border border-border bg-card p-6 md:p-8 hover:shadow-lg hover:border-primary/20 transition-all"
            >
              <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-3">
                    <Badge className="bg-primary/10 text-primary hover:bg-primary/15 border-0">{event.badge}</Badge>
                  </div>
                  <h3 className="text-xl font-bold font-heading text-foreground">{event.title}</h3>
                  <p className="mt-2 text-sm text-muted-foreground leading-relaxed max-w-2xl">{event.desc}</p>
                  <div className="flex flex-wrap gap-4 mt-4 text-sm text-muted-foreground">
                    <span className="flex items-center gap-1.5"><Calendar className="h-4 w-4 text-primary" /> {event.date}</span>
                    <span className="flex items-center gap-1.5"><MapPin className="h-4 w-4 text-primary" /> {event.location}</span>
                    <span className="flex items-center gap-1.5"><Users className="h-4 w-4 text-primary" /> {event.attendees} expected</span>
                  </div>
                </div>
                <Button className="gap-2 bg-primary hover:bg-primary/90 shrink-0">
                  Register Now <ArrowRight className="h-4 w-4" />
                </Button>
              </div>
            </motion.div>
          ))}
        </div>
      </section>

      {/* Past */}
      <section className="bg-muted/50 py-16">
        <div className="container mx-auto px-4">
          <h2 className="text-2xl font-bold font-heading text-foreground mb-8">Past Events</h2>
          <div className="grid sm:grid-cols-3 gap-6">
            {pastEvents.map((event, i) => (
              <motion.div
                key={event.title}
                initial="hidden" whileInView="visible" viewport={{ once: true }}
                variants={fadeUp} custom={i}
                className="rounded-xl border border-border bg-card p-6 hover:shadow-md transition-all"
              >
                <h3 className="text-base font-semibold font-heading text-foreground">{event.title}</h3>
                <div className="mt-3 space-y-1.5 text-sm text-muted-foreground">
                  <p className="flex items-center gap-1.5"><Calendar className="h-3.5 w-3.5" /> {event.date}</p>
                  <p className="flex items-center gap-1.5"><MapPin className="h-3.5 w-3.5" /> {event.location}</p>
                  <p className="flex items-center gap-1.5"><Users className="h-3.5 w-3.5" /> {event.attendees} attendees</p>
                </div>
                <Button variant="outline" size="sm" className="mt-4 gap-1 text-xs">
                  View Gallery <ArrowRight className="h-3 w-3" />
                </Button>
              </motion.div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
};

export default EventsPage;
