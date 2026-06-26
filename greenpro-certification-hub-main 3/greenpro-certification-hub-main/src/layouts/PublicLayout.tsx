"use client";

import { useState, type ReactNode } from "react";
import { Link } from "@/components/Link";
import { usePathname } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { Menu, X, ChevronDown, Leaf } from "lucide-react";
import { Button } from "@/components/ui/button";
import greenproLogo from "@/assets/greenpro-logo.png";

const productVerticals = [
  { label: "Building Products", href: "/products/building" },
  { label: "Industrial Products", href: "/products/industrial" },
  { label: "Consumer Products", href: "/products/consumer" },
  { label: "Facility Services", href: "/products/facility" },
];

const resourceLinks = [
  { label: "Publications", href: "/resources/publications" },
  { label: "Case Studies", href: "/resources/case-studies" },
  { label: "Downloads", href: "/resources/downloads" },
];

const navItems = [
  { label: "Home", href: "/" },
  { label: "About", href: "/about" },
  { label: "Products", href: "/products", children: productVerticals },
  { label: "Events", href: "/events" },
  { label: "Resources", href: "/resources", children: resourceLinks },
  { label: "Costing", href: "/costing" },
  { label: "Gallery", href: "/gallery" },
  { label: "Credentials", href: "/credentials" },
  { label: "Team", href: "/team" },
  { label: "Contact", href: "/contact" },
];

const PublicLayout = ({ children }: { children: ReactNode }) => {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [openDropdown, setOpenDropdown] = useState<string | null>(null);
  const pathname = usePathname();

  const isActive = (href: string) => pathname === href || pathname.startsWith(href + "/");

  return (
    <div className="min-h-screen bg-white font-body">
      {/* Sticky Navbar */}
      <nav className="sticky top-0 z-50 border-b border-black/[0.05] bg-white/90 backdrop-blur-md">
        <div className="container mx-auto flex h-16 items-center justify-between px-4">
          <Link to="/" className="flex items-center gap-2.5">
            <img src={greenproLogo.src} alt="GreenPro" className="h-9 w-9" />
            <span className="text-xl font-bold font-heading text-foreground">GreenPro</span>
          </Link>

          {/* Desktop Nav */}
          <div className="hidden lg:flex items-center gap-1">
            {navItems.map((item) => (
              <div
                key={item.label}
                className="relative"
                onMouseEnter={() => item.children && setOpenDropdown(item.label)}
                onMouseLeave={() => setOpenDropdown(null)}
              >
                <Link
                  to={item.href}
                  className={`flex items-center gap-1 px-3 py-2 text-sm font-medium rounded-md transition-all duration-200 ${
                    isActive(item.href)
                      ? "text-primary bg-[#F9FAFB] font-semibold"
                      : "text-muted-foreground hover:text-foreground hover:bg-[#F9FAFB]"
                  }`}
                >
                  {item.label}
                  {item.children && <ChevronDown className="h-3.5 w-3.5" />}
                </Link>

                {/* Dropdown */}
                <AnimatePresence>
                  {item.children && openDropdown === item.label && (
                    <motion.div
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: 8 }}
                      transition={{ duration: 0.15 }}
                      className="absolute top-full left-0 mt-1 w-56 rounded-lg border border-black/[0.05] bg-white p-1.5 shadow-lg glass-panel"
                    >
                      {item.children.map((child) => (
                        <Link
                          key={child.href}
                          to={child.href}
                          className="block px-3 py-2 text-sm text-muted-foreground rounded-md hover:bg-[#F9FAFB] hover:text-primary transition-colors"
                        >
                          {child.label}
                        </Link>
                      ))}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            ))}
          </div>

          <div className="hidden lg:flex items-center gap-2">
            <Link to="/login/vendor">
              <Button variant="outline" size="sm">Vendor Login</Button>
            </Link>
            <Link to="/login/admin">
              <Button size="sm">Admin Login</Button>
            </Link>
          </div>

          {/* Mobile toggle */}
          <button
            className="lg:hidden p-2 text-foreground"
            onClick={() => setMobileOpen(!mobileOpen)}
          >
            {mobileOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
          </button>
        </div>

        {/* Mobile menu */}
        <AnimatePresence>
          {mobileOpen && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="lg:hidden overflow-hidden border-t border-border bg-card"
            >
              <div className="p-4 space-y-1">
                {navItems.map((item) => (
                  <div key={item.label}>
                    <Link
                      to={item.href}
                      onClick={() => setMobileOpen(false)}
                      className={`block px-3 py-2.5 text-sm font-medium rounded-md ${
                        isActive(item.href) ? "text-primary bg-[#F9FAFB] font-semibold" : "text-foreground hover:bg-[#F9FAFB]"
                      }`}
                    >
                      {item.label}
                    </Link>
                    {item.children && (
                      <div className="ml-4 space-y-0.5">
                        {item.children.map((child) => (
                          <Link
                            key={child.href}
                            to={child.href}
                            onClick={() => setMobileOpen(false)}
                            className="block px-3 py-2 text-sm text-muted-foreground rounded-md hover:bg-muted"
                          >
                            {child.label}
                          </Link>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
                <div className="pt-3 flex gap-2">
                  <Link to="/login/vendor" className="flex-1">
                    <Button variant="outline" size="sm" className="w-full">Vendor Login</Button>
                  </Link>
                  <Link to="/login/admin" className="flex-1">
                    <Button size="sm" className="w-full">Admin Login</Button>
                  </Link>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </nav>

      {/* Page content */}
      <main>
        {children}
      </main>

      {/* Footer */}
      <footer className="border-t border-black/[0.05] bg-[#F9FAFB]">
        <div className="container mx-auto px-4 py-12">
          <div className="grid md:grid-cols-4 gap-8">
            <div>
              <div className="flex items-center gap-2 mb-4">
                <img src={greenproLogo.src} alt="GreenPro" className="h-8 w-8" />
                <span className="text-lg font-bold font-heading text-foreground">GreenPro</span>
              </div>
              <p className="text-sm text-muted-foreground leading-relaxed">
                Certifying sustainable excellence through rigorous green product certification standards.
              </p>
            </div>
            <div>
              <h4 className="text-sm font-semibold text-foreground mb-3">Products</h4>
              <div className="space-y-2">
                {productVerticals.map((v) => (
                  <Link key={v.href} to={v.href} className="block text-sm text-muted-foreground hover:text-primary transition-colors">
                    {v.label}
                  </Link>
                ))}
              </div>
            </div>
            <div>
              <h4 className="text-sm font-semibold text-foreground mb-3">Company</h4>
              <div className="space-y-2">
                {["About", "Team", "Events", "Credentials"].map((item) => (
                  <Link key={item} to={`/${item.toLowerCase()}`} className="block text-sm text-muted-foreground hover:text-primary transition-colors">
                    {item}
                  </Link>
                ))}
              </div>
            </div>
            <div>
              <h4 className="text-sm font-semibold text-foreground mb-3">Contact</h4>
              <div className="space-y-2 text-sm text-muted-foreground">
                <p>marketing@greenpro.org</p>
                <p>technical@greenpro.org</p>
                <p>+91 80 2529 6700</p>
              </div>
            </div>
          </div>
          <div className="mt-10 pt-6 border-t border-border flex flex-col sm:flex-row items-center justify-between gap-4">
            <p className="text-xs text-muted-foreground">© {new Date().getFullYear()} GreenPro Certification. All rights reserved.</p>
            <div className="flex items-center gap-1 text-xs text-muted-foreground">
              <Leaf className="h-3.5 w-3.5 text-primary" />
              Committed to sustainable development
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default PublicLayout;
