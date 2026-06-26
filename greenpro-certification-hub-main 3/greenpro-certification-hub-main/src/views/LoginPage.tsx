"use client";

import { useState } from "react";
import { useRouter, useParams } from "next/navigation";
import { Link } from "@/components/Link";
import { motion } from "framer-motion";
import { Eye, EyeOff, ArrowLeft, Shield, Building2, Leaf, Mail, Lock, Loader2, CheckCircle2, Users, Award, BarChart3 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { useToast } from "@/hooks/use-toast";
import greenproLogo from "@/assets/greenpro-logo.png";

const LoginPage = () => {
  const params = useParams();
  const role = params.role as string;
  const isAdmin = role === "admin";
  const router = useRouter();
  const { toast } = useToast();
  const [showPassword, setShowPassword] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [focused, setFocused] = useState<string | null>(null);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) {
      toast({ title: "Please fill all fields", variant: "destructive" });
      return;
    }
    setLoading(true);
    await new Promise(r => setTimeout(r, 1200));
    setLoading(false);
    toast({ title: `Welcome to ${isAdmin ? "Admin" : "Vendor"} Panel` });
    router.push(isAdmin ? "/admin/dashboard" : "/vendor/dashboard");
  };

  const features = isAdmin
    ? [
        { icon: BarChart3, label: "Analytics Dashboard", desc: "Monitor certifications in real-time" },
        { icon: Users, label: "Manufacturer Management", desc: "Approve and manage vendors" },
        { icon: Award, label: "Certification Control", desc: "Full workflow management" },
      ]
    : [
        { icon: Leaf, label: "Product Registration", desc: "Submit products for certification" },
        { icon: CheckCircle2, label: "Track Progress", desc: "Monitor your certification status" },
        { icon: Award, label: "Get Certified", desc: "Download certificates instantly" },
      ];

  return (
    <div className="flex h-screen overflow-hidden bg-white">
      {/* Left panel — white-first */}
      <div className="hidden lg:flex lg:w-[48%] relative items-center justify-center p-12 overflow-hidden bg-[#F9FAFB] border-r border-black/[0.05]">
        <div className="relative z-10 max-w-md w-full">
          <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }}>
            <div className="flex items-center gap-3 mb-10">
              <img src={greenproLogo.src} alt="GreenPro" className="h-12 w-12" />
              <span className="text-2xl font-bold font-heading text-foreground tracking-tight">GreenPro</span>
            </div>

            <div className="flex h-16 w-16 items-center justify-center rounded-2xl glass-card mb-8">
              {isAdmin ? <Shield className="h-8 w-8 text-primary" /> : <Building2 className="h-8 w-8 text-primary" />}
            </div>

            <h2 className="text-4xl font-bold font-heading text-foreground leading-tight">
              {isAdmin ? "Admin Control Center" : "Vendor Portal"}
            </h2>
            <p className="mt-5 text-muted-foreground leading-relaxed text-lg">
              {isAdmin
                ? "Manage certifications, review submissions, and oversee the green product ecosystem."
                : "Register products, submit documents, and track your certification journey."}
            </p>

            <div className="mt-10 space-y-3">
              {features.map((feat, i) => (
                <motion.div
                  key={feat.label}
                  initial={{ opacity: 0, x: -16 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.2 + i * 0.1, duration: 0.4 }}
                  className="flex items-center gap-4 p-4 rounded-xl glass-card hover:scale-[1.01] transition-transform duration-200"
                >
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-white border border-black/[0.05]">
                    <feat.icon className="h-5 w-5 text-primary" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-foreground">{feat.label}</p>
                    <p className="text-xs text-muted-foreground">{feat.desc}</p>
                  </div>
                </motion.div>
              ))}
            </div>

            <div className="mt-8 grid grid-cols-3 gap-3">
              {[
                { label: "Products", value: "1,337" },
                { label: "Companies", value: "46" },
                { label: "Categories", value: "4" },
              ].map(stat => (
                <div key={stat.label} className="text-center p-3 rounded-xl glass-card">
                  <p className="text-xl font-bold text-foreground">{stat.value}</p>
                  <p className="text-[11px] text-muted-foreground mt-0.5 uppercase tracking-wider">{stat.label}</p>
                </div>
              ))}
            </div>
          </motion.div>
        </div>
      </div>

      {/* Right form panel */}
      <div className="flex w-full lg:w-[52%] items-center justify-center p-6 sm:p-12 bg-white">
        <motion.div
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.5 }}
          className="w-full max-w-[440px] space-y-8"
        >
          <div>
            <Link to="/" className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors mb-8 group">
              <ArrowLeft className="h-4 w-4 group-hover:-translate-x-0.5 transition-transform" /> Back to Home
            </Link>

            <div className="lg:hidden flex items-center gap-3 mb-6">
              <img src={greenproLogo.src} alt="GreenPro" className="h-10 w-10" />
              <span className="text-lg font-bold font-heading text-foreground">GreenPro</span>
            </div>

            <h1 className="text-3xl font-bold font-heading text-foreground">
              {isAdmin ? "Welcome Back" : "Vendor Sign In"}
            </h1>
            <p className="mt-2 text-muted-foreground">
              Enter your credentials to access the {isAdmin ? "admin" : "vendor"} dashboard
            </p>
          </div>

          <form onSubmit={handleLogin} className="space-y-5">
            <div className="space-y-2">
              <Label htmlFor="email" className="text-sm font-medium">Email Address</Label>
              <div className={`relative rounded-lg transition-all ${focused === "email" ? "ring-2 ring-primary/20" : ""}`}>
                <Mail className={`absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 ${focused === "email" ? "text-primary" : "text-muted-foreground"}`} />
                <Input
                  id="email"
                  type="email"
                  placeholder="you@company.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  onFocus={() => setFocused("email")}
                  onBlur={() => setFocused(null)}
                  className="h-12 pl-11 bg-white border-black/[0.08] focus:border-primary"
                />
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label htmlFor="password" className="text-sm font-medium">Password</Label>
                <button type="button" className="text-xs text-primary hover:text-primary-hover font-medium">Forgot password?</button>
              </div>
              <div className={`relative rounded-lg transition-all ${focused === "password" ? "ring-2 ring-primary/20" : ""}`}>
                <Lock className={`absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 ${focused === "password" ? "text-primary" : "text-muted-foreground"}`} />
                <Input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  onFocus={() => setFocused("password")}
                  onBlur={() => setFocused(null)}
                  className="h-12 pl-11 pr-11 bg-white border-black/[0.08] focus:border-primary"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <Checkbox id="remember" checked={rememberMe} onCheckedChange={(v) => setRememberMe(!!v)} />
              <Label htmlFor="remember" className="text-sm text-muted-foreground cursor-pointer">Remember me</Label>
            </div>

            <Button type="submit" className="w-full h-12 text-base font-semibold" disabled={loading}>
              {loading ? (
                <>
                  <Loader2 className="h-5 w-5 animate-spin" />
                  Signing in...
                </>
              ) : (
                "Sign In"
              )}
            </Button>
          </form>

          {!isAdmin && (
            <div className="text-center space-y-4">
              <div className="relative">
                <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-black/[0.05]" /></div>
                <div className="relative flex justify-center"><span className="bg-white px-4 text-xs text-muted-foreground">New to GreenPro?</span></div>
              </div>
              <Link to="/register">
                <Button variant="outline" className="w-full h-11 gap-2 border-primary/30 text-primary hover:border-primary">
                  <Leaf className="h-4 w-4" />
                  Register as Vendor
                </Button>
              </Link>
            </div>
          )}

          <p className="text-center text-xs text-muted-foreground pt-4">
            © 2026 GreenPro Certification. All rights reserved.
          </p>
        </motion.div>
      </div>
    </div>
  );
};

export default LoginPage;
