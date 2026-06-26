"use client";

import { useState } from "react";
import { Link } from "@/components/Link";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowLeft, ArrowRight, Building2, User, Mail, Phone, Lock, Eye, EyeOff, Check, Loader2, Leaf } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import greenproLogo from "@/assets/greenpro-logo.png";

const steps = ["Company Info", "Contact Details", "Security"];

const RegisterPage = () => {
  const router = useRouter();
  const { toast } = useToast();
  const [step, setStep] = useState(0);
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [success, setSuccess] = useState(false);
  const [form, setForm] = useState({
    companyName: "", fullName: "", email: "", phone: "", companySize: "",
    password: "", confirmPassword: "",
  });

  const update = (key: string, value: string) => setForm(prev => ({ ...prev, [key]: value }));

  const canNext = () => {
    if (step === 0) return form.companyName && form.companySize;
    if (step === 1) return form.fullName && form.email && form.phone;
    if (step === 2) return form.password && form.confirmPassword && form.password === form.confirmPassword && form.password.length >= 8;
    return false;
  };

  const handleSubmit = async () => {
    setLoading(true);
    await new Promise(r => setTimeout(r, 1500));
    setLoading(false);
    setSuccess(true);
  };

  const passwordStrength = () => {
    const p = form.password;
    if (!p) return 0;
    let s = 0;
    if (p.length >= 8) s++;
    if (/[A-Z]/.test(p)) s++;
    if (/[0-9]/.test(p)) s++;
    if (/[^A-Za-z0-9]/.test(p)) s++;
    return s;
  };

  const strengthLabel = ["", "Weak", "Fair", "Good", "Strong"];
  const strengthColor = ["", "bg-destructive", "bg-warning", "bg-info", "bg-success"];

  if (success) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-white p-6">
        <motion.div initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="text-center max-w-md">
          <div className="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-full bg-primary/10">
            <Check className="h-10 w-10 text-primary" />
          </div>
          <h1 className="text-2xl font-bold font-heading text-foreground">Registration Submitted!</h1>
          <p className="mt-3 text-muted-foreground leading-relaxed">
            Your registration has been submitted successfully. You'll receive login credentials via email once approved by the admin team.
          </p>
          <Link to="/login/vendor">
            <Button className="mt-8 gap-2">
              Go to Login <ArrowRight className="h-4 w-4" />
            </Button>
          </Link>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen">
      {/* Left panel */}
      <div className="hidden lg:flex lg:w-[45%] relative items-center justify-center p-12 overflow-hidden bg-[#F9FAFB] border-r border-black/[0.05]">
        <div className="relative z-10 max-w-md">
          <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }}>
            <div className="flex items-center gap-3 mb-10">
              <img src={greenproLogo.src} alt="GreenPro" className="h-12 w-12" />
              <span className="text-xl font-bold font-heading text-foreground">GreenPro</span>
            </div>
            <div className="flex h-20 w-20 items-center justify-center rounded-2xl glass-card mb-8">
              <Leaf className="h-10 w-10 text-primary" />
            </div>
            <h2 className="text-4xl font-bold font-heading text-foreground leading-tight">
              Join the Green<br />Revolution
            </h2>
            <p className="mt-5 text-muted-foreground leading-relaxed text-lg">
              After successful verification from our admin team, you can start managing your account, apply for certifications, and get notified about your products.
            </p>
          </motion.div>
        </div>
      </div>

      {/* Right form */}
      <div className="flex w-full lg:w-[55%] items-center justify-center p-6 sm:p-12 bg-white">
        <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} className="w-full max-w-[460px] space-y-8">
          <div>
            <Link to="/" className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors mb-8">
              <ArrowLeft className="h-4 w-4" /> Back to Home
            </Link>
            <div className="lg:hidden flex items-center gap-3 mb-6">
              <img src={greenproLogo.src} alt="GreenPro" className="h-10 w-10" />
              <span className="text-lg font-bold font-heading text-foreground">GreenPro</span>
            </div>
            <h1 className="text-2xl font-bold font-heading text-foreground">Vendor Registration</h1>
            <p className="mt-2 text-sm text-muted-foreground">Create your account to start the certification process</p>
          </div>

          {/* Step indicator */}
          <div className="flex items-center gap-2">
            {steps.map((s, i) => (
              <div key={s} className="flex-1 flex items-center gap-2">
                <div className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-bold transition-all duration-300 ${
                  i < step ? "bg-primary text-primary-foreground" :
                  i === step ? "bg-primary text-primary-foreground ring-4 ring-primary/20" :
                  "bg-muted text-muted-foreground"
                }`}>
                  {i < step ? <Check className="h-4 w-4" /> : i + 1}
                </div>
                <span className={`text-xs font-medium hidden sm:block ${i <= step ? "text-foreground" : "text-muted-foreground"}`}>{s}</span>
                {i < steps.length - 1 && <div className={`flex-1 h-0.5 rounded transition-colors ${i < step ? "bg-primary" : "bg-border"}`} />}
              </div>
            ))}
          </div>

          <AnimatePresence mode="wait">
            <motion.div key={step} initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} transition={{ duration: 0.25 }} className="space-y-4">
              {step === 0 && (
                <>
                  <div className="space-y-2">
                    <Label className="text-sm font-medium">Company Name *</Label>
                    <div className="relative">
                      <Building2 className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                      <Input placeholder="Your Company Pvt Ltd" value={form.companyName} onChange={e => update("companyName", e.target.value)} className="h-12 pl-10 bg-muted/30 focus:bg-card" />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label className="text-sm font-medium">Company Size *</Label>
                    <Select value={form.companySize} onValueChange={v => update("companySize", v)}>
                      <SelectTrigger className="h-12 bg-muted/30 focus:bg-card"><SelectValue placeholder="Select company size" /></SelectTrigger>
                      <SelectContent>
                        {["1-10 employees", "11-50 employees", "51-200 employees", "201-500 employees", "500+ employees"].map(s => (
                          <SelectItem key={s} value={s}>{s}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </>
              )}
              {step === 1 && (
                <>
                  <div className="space-y-2">
                    <Label className="text-sm font-medium">Full Name *</Label>
                    <div className="relative">
                      <User className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                      <Input placeholder="John Doe" value={form.fullName} onChange={e => update("fullName", e.target.value)} className="h-12 pl-10 bg-muted/30 focus:bg-card" />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label className="text-sm font-medium">Email Address *</Label>
                    <div className="relative">
                      <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                      <Input type="email" placeholder="john@company.com" value={form.email} onChange={e => update("email", e.target.value)} className="h-12 pl-10 bg-muted/30 focus:bg-card" />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label className="text-sm font-medium">Phone Number *</Label>
                    <div className="relative">
                      <Phone className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                      <Input type="tel" placeholder="+91 98765 43210" value={form.phone} onChange={e => update("phone", e.target.value)} className="h-12 pl-10 bg-muted/30 focus:bg-card" />
                    </div>
                  </div>
                </>
              )}
              {step === 2 && (
                <>
                  <div className="space-y-2">
                    <Label className="text-sm font-medium">Password *</Label>
                    <div className="relative">
                      <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                      <Input type={showPassword ? "text" : "password"} placeholder="Min 8 characters" value={form.password} onChange={e => update("password", e.target.value)} className="h-12 pl-10 pr-10 bg-muted/30 focus:bg-card" />
                      <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground">
                        {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                    {form.password && (
                      <div className="space-y-1.5">
                        <div className="flex gap-1">
                          {[1,2,3,4].map(i => (
                            <div key={i} className={`h-1.5 flex-1 rounded-full transition-colors ${i <= passwordStrength() ? strengthColor[passwordStrength()] : "bg-border"}`} />
                          ))}
                        </div>
                        <p className="text-xs text-muted-foreground">Password strength: <span className="font-medium">{strengthLabel[passwordStrength()]}</span></p>
                      </div>
                    )}
                  </div>
                  <div className="space-y-2">
                    <Label className="text-sm font-medium">Confirm Password *</Label>
                    <div className="relative">
                      <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                      <Input type={showConfirm ? "text" : "password"} placeholder="Re-enter password" value={form.confirmPassword} onChange={e => update("confirmPassword", e.target.value)} className="h-12 pl-10 pr-10 bg-muted/30 focus:bg-card" />
                      <button type="button" onClick={() => setShowConfirm(!showConfirm)} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground">
                        {showConfirm ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                    {form.confirmPassword && form.password !== form.confirmPassword && (
                      <p className="text-xs text-destructive">Passwords do not match</p>
                    )}
                  </div>
                </>
              )}
            </motion.div>
          </AnimatePresence>

          <div className="flex gap-3">
            {step > 0 && (
              <Button variant="outline" onClick={() => setStep(step - 1)} className="h-12 px-6">
                <ArrowLeft className="h-4 w-4 mr-2" /> Back
              </Button>
            )}
            {step < steps.length - 1 ? (
              <Button onClick={() => setStep(step + 1)} disabled={!canNext()} className="flex-1 h-12 gap-2">
                Next <ArrowRight className="h-4 w-4" />
              </Button>
            ) : (
              <Button onClick={handleSubmit} disabled={!canNext() || loading} className="flex-1 h-12 gap-2">
                {loading ? <><Loader2 className="h-4 w-4 animate-spin" /> Submitting...</> : "Submit Registration"}
              </Button>
            )}
          </div>

          <p className="text-center text-sm text-muted-foreground">
            Already have an account?{" "}
            <Link to="/login/vendor" className="font-medium text-primary hover:underline">Sign In</Link>
          </p>
        </motion.div>
      </div>
    </div>
  );
};

export default RegisterPage;
