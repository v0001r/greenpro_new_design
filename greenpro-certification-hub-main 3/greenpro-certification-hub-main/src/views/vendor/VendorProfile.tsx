"use client";

import { useEffect, useState } from "react";
import { User, Lock, Eye, EyeOff, Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import { PortalPage, PortalDataCard } from "@/components/portal";
import { Link } from "@/components/Link";

const VendorProfile = () => {
  const { toast } = useToast();
  const [tab, setTab] = useState<"profile" | "password">("profile");
  const [showPw, setShowPw] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  useEffect(() => {
    if (typeof window !== "undefined" && window.location.hash === "#password") {
      setTab("password");
    }
  }, []);

  const [profile, setProfile] = useState({
    companyName: "EcoBuild Corp Pvt Ltd",
    contactName: "Rajesh Kumar",
    email: "rajesh@ecobuild.com",
    mobile: "9876543210",
    gstin: "29AABCU9603R1ZM",
    address: "Hyderabad, Telangana",
  });

  const [passwords, setPasswords] = useState({ current: "", new: "", confirm: "" });

  const handleSaveProfile = () => {
    toast({ title: "Profile updated successfully" });
  };

  const handleChangePassword = () => {
    if (!passwords.current || !passwords.new || !passwords.confirm) {
      toast({ title: "Fill all password fields", variant: "destructive" });
      return;
    }
    if (passwords.new !== passwords.confirm) {
      toast({ title: "Passwords do not match", variant: "destructive" });
      return;
    }
    setPasswords({ current: "", new: "", confirm: "" });
    toast({ title: "Password changed successfully" });
  };

  return (
    <PortalPage>
      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        <Link to="/vendor/dashboard" className="hover:text-primary">
          🏠
        </Link>
        <span>›</span>
        <span className="text-primary font-medium">Profile</span>
      </div>

      <div>
        <h1 className="text-2xl font-bold font-heading text-foreground">My Profile</h1>
        <p className="mt-0.5 text-sm text-muted-foreground">Manage your company and account settings</p>
      </div>

      <div className="flex gap-1 w-fit rounded-xl bg-muted p-1">
        <button
          type="button"
          onClick={() => setTab("profile")}
          className={cn(
            "flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-all",
            tab === "profile" ? "bg-white text-primary shadow-sm" : "text-muted-foreground"
          )}
        >
          <User className="h-4 w-4" />
          Profile
        </button>
        <button
          type="button"
          onClick={() => setTab("password")}
          className={cn(
            "flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-all",
            tab === "password" ? "bg-white text-primary shadow-sm" : "text-muted-foreground"
          )}
        >
          <Lock className="h-4 w-4" />
          Password
        </button>
      </div>

      {tab === "profile" ? (
        <PortalDataCard className="p-6 space-y-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5 sm:col-span-2">
              <Label>Company name</Label>
              <Input
                value={profile.companyName}
                onChange={(e) => setProfile((p) => ({ ...p, companyName: e.target.value }))}
              />
            </div>
            <div className="space-y-1.5">
              <Label>Contact person</Label>
              <Input
                value={profile.contactName}
                onChange={(e) => setProfile((p) => ({ ...p, contactName: e.target.value }))}
              />
            </div>
            <div className="space-y-1.5">
              <Label>Email</Label>
              <Input
                type="email"
                value={profile.email}
                onChange={(e) => setProfile((p) => ({ ...p, email: e.target.value }))}
              />
            </div>
            <div className="space-y-1.5">
              <Label>Mobile</Label>
              <Input
                value={profile.mobile}
                onChange={(e) => setProfile((p) => ({ ...p, mobile: e.target.value }))}
              />
            </div>
            <div className="space-y-1.5">
              <Label>GSTIN</Label>
              <Input
                value={profile.gstin}
                onChange={(e) => setProfile((p) => ({ ...p, gstin: e.target.value }))}
              />
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <Label>Address</Label>
              <Input
                value={profile.address}
                onChange={(e) => setProfile((p) => ({ ...p, address: e.target.value }))}
              />
            </div>
          </div>
          <Button onClick={handleSaveProfile} className="gap-2 bg-primary">
            <Save className="h-4 w-4" />
            Save profile
          </Button>
        </PortalDataCard>
      ) : (
        <PortalDataCard className="p-6 space-y-5 max-w-lg">
          <div className="space-y-1.5">
            <Label>Current password</Label>
            <div className="relative">
              <Input
                type={showPw ? "text" : "password"}
                value={passwords.current}
                onChange={(e) => setPasswords((p) => ({ ...p, current: e.target.value }))}
              />
              <button
                type="button"
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground"
                onClick={() => setShowPw(!showPw)}
              >
                {showPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>
          <div className="space-y-1.5">
            <Label>New password</Label>
            <Input
              type="password"
              value={passwords.new}
              onChange={(e) => setPasswords((p) => ({ ...p, new: e.target.value }))}
            />
          </div>
          <div className="space-y-1.5">
            <Label>Confirm password</Label>
            <div className="relative">
              <Input
                type={showConfirm ? "text" : "password"}
                value={passwords.confirm}
                onChange={(e) => setPasswords((p) => ({ ...p, confirm: e.target.value }))}
              />
              <button
                type="button"
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground"
                onClick={() => setShowConfirm(!showConfirm)}
              >
                {showConfirm ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>
          <Button onClick={handleChangePassword} className="gap-2 bg-primary">
            <Lock className="h-4 w-4" />
            Change password
          </Button>
        </PortalDataCard>
      )}
    </PortalPage>
  );
};

export default VendorProfile;
