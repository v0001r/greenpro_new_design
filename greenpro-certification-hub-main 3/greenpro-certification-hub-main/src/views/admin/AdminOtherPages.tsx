import { Button } from "@/components/ui/button";
import {
  Plus, Download, Pencil, Eye, EyeOff, Trash2,
  User, Mail, Phone, Lock, Camera, Shield, Briefcase, Building,
  Save, Clock, LogIn, CheckCircle, XCircle, Calendar, BarChart3, Monitor,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useToast } from "@/hooks/use-toast";
import { CategoryStatusSwitch } from "@/components/admin/category-status-switch";
import {
  PortalPage,
  PortalDataCard,
  PortalToolbar,
  ACTIVE_STATUS_OPTIONS,
  INQUIRY_READ_OPTIONS,
  INQUIRY_SUBJECT_OPTIONS,
  PortalTableWrap,
  PortalTableHead,
  PortalTableTh,
  PortalTableRow,
  PortalTableIndexCell,
  PortalRowActions,
  PortalActionCell,
  PortalStatusCell,
  PortalTableFooter,
} from "@/components/portal";
import { useListFilters, matchesActiveFilter } from "@/hooks/use-list-filters";

const events = [
  { id: 1, title: "6th Edition of CII GreenPro Summit 2023 Second", date: "13-08-2023", status: true, location: "Hyderabad" },
  { id: 2, title: "8th Edition of CII GreenPro Summit 2025", date: "13-08-2025", status: true, location: "ITC Grand Chola - Chennai" },
  { id: 3, title: "GreenPro EcoLabel Workshop", date: "15-09-2025", status: true, location: "Mumbai Convention Center" },
  { id: 4, title: "Sustainability Conference 2025", date: "20-10-2025", status: false, location: "Le Meridian, New Delhi" },
];

export const AdminEvents = () => {
  const [search, setSearch] = useState("");
  const { filters, setFilter, clearFilters, activeFilterCount } = useListFilters({
    status: "all",
  });
  const filtered = useMemo(
    () =>
      events.filter(
        (e) =>
          e.title.toLowerCase().includes(search.toLowerCase()) &&
          matchesActiveFilter(e.status, filters.status)
      ),
    [search, filters.status]
  );

  return (
    <PortalPage>
      <PortalDataCard>
        <PortalToolbar
          title="Events"
          subtitle="Manage platform events"
          searchValue={search}
          onSearchChange={setSearch}
          searchPlaceholder="Search events..."
          activeFilterCount={activeFilterCount}
          onClearFilters={clearFilters}
          filterFields={[
                {
                  id: "status",
                  label: "Status",
                  value: filters.status,
                  onChange: (v) => setFilter("status", v),
                  options: ACTIVE_STATUS_OPTIONS,
                },
              ]}
          addLabel="Add Event"
          onAdd={() => {}}
        />
        <PortalTableWrap minWidth="960px">
          <PortalTableHead>
            {["#", "Event Name", "Date & Time", "Location", "Status", "Actions"].map(h => (
              <PortalTableTh key={h} align={h === "Status" || h === "Actions" ? "center" : "left"}>{h}</PortalTableTh>
            ))}
          </PortalTableHead>
          <tbody>
            {filtered.map((e, i) => (
              <PortalTableRow key={e.id}>
                <PortalTableIndexCell index={i} />
                <td className="px-4 py-3.5 text-sm font-semibold text-[#111827]">{e.title}</td>
                <td className="px-4 py-3.5 text-sm text-[#6B7280]">{e.date}</td>
                <td className="px-4 py-3.5 text-sm text-[#6B7280]">{e.location}</td>
                <PortalStatusCell><CategoryStatusSwitch checked={e.status} onCheckedChange={() => {}} /></PortalStatusCell>
                <PortalActionCell><PortalRowActions /></PortalActionCell>
              </PortalTableRow>
            ))}
          </tbody>
        </PortalTableWrap>
        <PortalTableFooter summary={`Showing ${filtered.length} of ${events.length} entries`} />
      </PortalDataCard>
    </PortalPage>
  );
};

const inquiries = [
  { id: 1, name: "Rajesh Kumar", email: "rajesh@example.com", phone: "9876543210", subject: "Certification", message: "Interested in certification for our steel products", date: "25-03-2026", read: false },
  { id: 2, name: "Priya Sharma", email: "priya@eco.com", phone: "9876543211", subject: "Standards", message: "Need information about GreenPro standards for cement", date: "22-03-2026", read: true },
  { id: 3, name: "Abhishek", email: "abhi@build.com", phone: "9876543212", subject: "General", message: "Requesting callback for product listing", date: "20-03-2026", read: false },
];

export const AdminInquiries = () => {
  const [search, setSearch] = useState("");
  const { filters, setFilter, clearFilters, activeFilterCount } = useListFilters({
    read: "all",
    subject: "all",
  });
  const filtered = useMemo(
    () =>
      inquiries.filter(
        (q) =>
          (q.name.toLowerCase().includes(search.toLowerCase()) ||
            q.email.toLowerCase().includes(search.toLowerCase()) ||
            q.message.toLowerCase().includes(search.toLowerCase())) &&
          (filters.read === "all" ||
            (filters.read === "read" && q.read) ||
            (filters.read === "unread" && !q.read)) &&
          (filters.subject === "all" || q.subject === filters.subject)
      ),
    [search, filters.read, filters.subject]
  );

  return (
    <PortalPage>
      <PortalDataCard>
        <PortalToolbar
          title="Inquiries"
          subtitle="View and manage contact inquiries"
          searchValue={search}
          onSearchChange={setSearch}
          searchPlaceholder="Search by name, email, phone, message"
          activeFilterCount={activeFilterCount}
          onClearFilters={clearFilters}
          filterFields={[
                {
                  id: "read",
                  label: "Read status",
                  value: filters.read,
                  onChange: (v) => setFilter("read", v),
                  options: INQUIRY_READ_OPTIONS,
                },
                {
                  id: "subject",
                  label: "Subject",
                  value: filters.subject,
                  onChange: (v) => setFilter("subject", v),
                  options: INQUIRY_SUBJECT_OPTIONS,
                },
              ]}
          exportLabel="Export"
        />
        <PortalTableWrap minWidth="1000px">
          <PortalTableHead>
            {["#", "Name", "Email", "Phone No", "Subject", "Message", "Action"].map(h => (
              <PortalTableTh key={h} align={h === "Actions" ? "center" : "left"}>{h}</PortalTableTh>
            ))}
          </PortalTableHead>
          <tbody>
            {filtered.map((q, i) => (
              <PortalTableRow key={q.id} className={!q.read ? "bg-[#F0FDF4]/50" : undefined}>
                <PortalTableIndexCell index={i} />
                <td className="px-4 py-3.5 text-sm font-semibold text-[#111827]">{q.name}</td>
                <td className="px-4 py-3.5 text-sm text-[#6B7280]">{q.email}</td>
                <td className="text-[#8E8E93]">{q.phone}</td>
                <td className="text-[#8E8E93]">{q.subject}</td>
                <td className="max-w-xs text-[#8E8E93]">
                  <span className="line-clamp-1">{q.message}</span>{" "}
                  <button type="button" className="text-[#15803D] font-medium hover:underline">Read more</button>
                </td>
                <PortalActionCell>
                  <PortalRowActions showView={false} showEdit={false} showDelete={false} />
                </PortalActionCell>
              </PortalTableRow>
            ))}
          </tbody>
        </PortalTableWrap>
        <PortalTableFooter summary={`Showing ${filtered.length} of ${inquiries.length} entries`} />
      </PortalDataCard>
    </PortalPage>
  );
};

const banners = [
  { id: 1, heading: "GreenPro Summit 2025", description: "Join industry leaders at the annual sustainability summit...", status: true },
  { id: 2, heading: "New Certification Standards", description: "Updated criteria for construction materials certification...", status: true },
  { id: 3, heading: "Sustainability Week", description: "Celebrate green building initiatives across India...", status: false },
];

export const AdminBanners = () => {
  const [search, setSearch] = useState("");
  const { filters, setFilter, clearFilters, activeFilterCount } = useListFilters({
    status: "all",
  });
  const filtered = useMemo(
    () =>
      banners.filter(
        (b) =>
          b.heading.toLowerCase().includes(search.toLowerCase()) &&
          matchesActiveFilter(b.status, filters.status)
      ),
    [search, filters.status]
  );

  return (
    <PortalPage>
      <PortalDataCard>
        <PortalToolbar
          title="Banners"
          subtitle="Manage website banners"
          searchValue={search}
          onSearchChange={setSearch}
          searchPlaceholder="Search by heading, URL, description"
          activeFilterCount={activeFilterCount}
          onClearFilters={clearFilters}
          filterFields={[
                {
                  id: "status",
                  label: "Status",
                  value: filters.status,
                  onChange: (v) => setFilter("status", v),
                  options: ACTIVE_STATUS_OPTIONS,
                },
              ]}
          exportLabel="Export"
          addLabel="Add Banner"
          onAdd={() => {}}
        />
        <PortalTableWrap minWidth="900px">
          <PortalTableHead>
            {["#", "Heading", "Banner Description", "Status", "Actions"].map(h => (
              <PortalTableTh key={h} align={h === "Status" || h === "Actions" ? "center" : "left"}>{h}</PortalTableTh>
            ))}
          </PortalTableHead>
          <tbody>
            {filtered.map((b, i) => (
              <PortalTableRow key={b.id}>
                <PortalTableIndexCell index={i} />
                <td className="font-semibold text-[#1C1C1E]">{b.heading}</td>
                <td className="max-w-md text-[#8E8E93] line-clamp-2">
                  {b.description}{" "}
                  <button type="button" className="text-[#15803D] font-medium hover:underline">Read more</button>
                </td>
                <PortalStatusCell><CategoryStatusSwitch checked={b.status} onCheckedChange={() => {}} /></PortalStatusCell>
                <PortalActionCell><PortalRowActions /></PortalActionCell>
              </PortalTableRow>
            ))}
          </tbody>
        </PortalTableWrap>
        <PortalTableFooter summary={`Showing ${filtered.length} of ${banners.length} entries`} />
      </PortalDataCard>
    </PortalPage>
  );
};

export const AdminProfile = () => {
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState<"profile" | "security" | "activity">("profile");
  const [showOldPw, setShowOldPw] = useState(false);
  const [showNewPw, setShowNewPw] = useState(false);
  const [showConfirmPw, setShowConfirmPw] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [profileImage, setProfileImage] = useState<string | null>(null);

  const [profile, setProfile] = useState({
    fullName: "Admin User",
    email: "admin@greenpro.org",
    phone: "+91 98765 43210",
    designation: "Super Admin",
    department: "Administration",
    mobile: "+91 98765 43210",
  });

  const [passwords, setPasswords] = useState({ old: "", new: "", confirm: "" });

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => setProfileImage(reader.result as string);
      reader.readAsDataURL(file);
    }
  };

  const handleSaveProfile = () => {
    setIsEditing(false);
    toast({ title: "Profile Updated", description: "Your profile has been saved successfully." });
  };

  const handleChangePassword = () => {
    if (!passwords.old || !passwords.new || !passwords.confirm) {
      toast({ title: "Error", description: "Please fill all password fields.", variant: "destructive" });
      return;
    }
    if (passwords.new !== passwords.confirm) {
      toast({ title: "Error", description: "Passwords do not match.", variant: "destructive" });
      return;
    }
    if (passwords.new.length < 8) {
      toast({ title: "Error", description: "Password must be at least 8 characters.", variant: "destructive" });
      return;
    }
    setPasswords({ old: "", new: "", confirm: "" });
    toast({ title: "Password Changed", description: "Your password has been updated successfully." });
  };

  const tabs = [
    { id: "profile" as const, label: "Profile Info", icon: User },
    { id: "security" as const, label: "Security", icon: Lock },
    { id: "activity" as const, label: "Activity", icon: Clock },
  ];

  const activities = [
    { action: "Logged in", time: "Today, 9:15 AM", icon: LogIn, color: "text-primary" },
    { action: "Updated profile details", time: "Yesterday, 4:30 PM", icon: Pencil, color: "text-blue-500" },
    { action: "Changed password", time: "Apr 2, 2026", icon: Lock, color: "text-amber-500" },
    { action: "Approved URN #GPC-2026-0042", time: "Apr 1, 2026", icon: CheckCircle, color: "text-primary" },
    { action: "Rejected manufacturer request", time: "Mar 30, 2026", icon: XCircle, color: "text-destructive" },
    { action: "Exported payment report", time: "Mar 28, 2026", icon: Download, color: "text-blue-500" },
    { action: "Added new category", time: "Mar 25, 2026", icon: Plus, color: "text-primary" },
    { action: "Logged in from new device", time: "Mar 20, 2026", icon: Shield, color: "text-amber-500" },
  ];

  const glassCard = "rounded-2xl border border-black/[0.05] bg-white shadow-[0_1px_3px_rgba(0,0,0,0.06),0_8px_24px_-12px_rgba(0,0,0,0.08)]";

  return (
    <PortalPage>
      <div>
        <h1 className="text-2xl font-bold font-heading text-[#111827]">My Profile</h1>
        <p className="mt-0.5 text-sm text-[#6B7280]">Manage your account settings and preferences</p>
      </div>

      {/* Profile Card */}
      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}
        className={`${glassCard} overflow-hidden`}>
        <div className="h-32 relative bg-[#F9FAFB] border-b border-black/[0.05]">
          <div className="absolute inset-0 opacity-20" style={{ backgroundImage: "url(\"data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23ffffff' fill-opacity='0.15'%3E%3Cpath d='M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E\")" }} />
        </div>
        <div className="px-6 md:px-8 pb-6 -mt-14 flex flex-col sm:flex-row items-start sm:items-end gap-5">
          <div className="relative group">
            <div className="h-28 w-28 rounded-2xl bg-card shadow-lg border-4 border-card flex items-center justify-center overflow-hidden">
              {profileImage ? (
                <img src={profileImage} alt="Profile" className="h-full w-full object-cover" />
              ) : (
                <span className="text-4xl font-bold text-primary">A</span>
              )}
            </div>
            <label className="absolute inset-0 rounded-2xl bg-foreground/0 group-hover:bg-foreground/40 flex items-center justify-center cursor-pointer transition-all opacity-0 group-hover:opacity-100">
              <Camera className="h-6 w-6 text-primary-foreground" />
              <input type="file" accept="image/*" className="hidden" onChange={handleImageUpload} />
            </label>
          </div>
          <div className="flex-1 pt-2 sm:pb-1">
            <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4">
              <h2 className="text-xl font-bold font-heading text-foreground">{profile.fullName}</h2>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium bg-accent text-primary" style={{ border: "1px solid hsl(var(--primary) / 0.2)" }}>
                <span className="h-1.5 w-1.5 rounded-full bg-primary" />
                Active
              </span>
            </div>
            <p className="text-sm text-muted-foreground mt-0.5">{profile.designation} • {profile.email}</p>
            <p className="text-xs text-muted-foreground mt-0.5">{profile.phone}</p>
          </div>
          <Button onClick={() => setIsEditing(!isEditing)} size="sm" className="gap-2 text-primary-foreground mt-2 sm:mt-0">
            <Pencil className="h-3.5 w-3.5" /> {isEditing ? "Cancel Edit" : "Edit Profile"}
          </Button>
        </div>
      </motion.div>

      {/* Tabs */}
      <div className="flex gap-1 p-1 bg-muted rounded-xl w-fit">
        {tabs.map(tab => (
          <button key={tab.id} onClick={() => setActiveTab(tab.id)}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all ${
              activeTab === tab.id
                ? "bg-card text-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground"
            }`}>
            <tab.icon className="h-4 w-4" />
            {tab.label}
          </button>
        ))}
      </div>

      {/* Tab Content */}
      <AnimatePresence mode="wait">
        {activeTab === "profile" && (
          <motion.div key="profile" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -12 }}
            className="grid lg:grid-cols-3 gap-6">
            {/* Personal Details */}
            <div className="lg:col-span-2 space-y-6">
              <div className={`${glassCard} p-6`}>
                <div className="flex items-center justify-between mb-5">
                  <h3 className="text-sm font-semibold font-heading flex items-center gap-2">
                    <User className="h-4 w-4 text-primary" /> Personal Details
                  </h3>
                </div>
                <div className="grid sm:grid-cols-2 gap-4">
                  {[
                    { label: "Full Name", key: "fullName" as const, icon: User, editable: true },
                    { label: "Email Address", key: "email" as const, icon: Mail, editable: false },
                    { label: "Phone Number", key: "phone" as const, icon: Phone, editable: true },
                    { label: "Mobile Number", key: "mobile" as const, icon: Phone, editable: true },
                    { label: "Designation / Role", key: "designation" as const, icon: Briefcase, editable: true },
                    { label: "Department", key: "department" as const, icon: Building, editable: true },
                  ].map(field => (
                    <div key={field.label} className="space-y-1.5">
                      <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide flex items-center gap-1.5">
                        <field.icon className="h-3 w-3" /> {field.label}
                      </label>
                      {isEditing && field.editable ? (
                        <Input
                          value={profile[field.key]}
                          onChange={(e) => setProfile(prev => ({ ...prev, [field.key]: e.target.value }))}
                          className="h-10 bg-muted/30 border-border focus:border-primary focus:ring-primary/20"
                        />
                      ) : (
                        <div className={`h-10 flex items-center px-3 rounded-md text-sm ${!field.editable ? 'bg-muted/40 text-muted-foreground' : 'bg-muted/20 text-foreground'}`}>
                          {profile[field.key]}
                          {!field.editable && <Lock className="h-3 w-3 ml-auto text-muted-foreground/50" />}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
                {isEditing && (
                  <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} className="mt-5 flex gap-3">
                    <Button onClick={handleSaveProfile} className="gap-2 text-primary-foreground">
                      <Save className="h-4 w-4" /> Save Changes
                    </Button>
                    <Button variant="outline" onClick={() => setIsEditing(false)}>Cancel</Button>
                  </motion.div>
                )}
              </div>
            </div>

            {/* Right Panel: Quick Info */}
            <div className="space-y-6">
              <div className={`${glassCard} p-6`}>
                <h3 className="text-sm font-semibold font-heading flex items-center gap-2 mb-4">
                  <Clock className="h-4 w-4 text-primary" /> Account Info
                </h3>
                <div className="space-y-4">
                  {[
                    { label: "Last Login", value: "Today, 9:15 AM", icon: LogIn },
                    { label: "Last Password Change", value: "Apr 2, 2026", icon: Lock },
                    { label: "Account Created", value: "Jan 15, 2024", icon: Calendar },
                    { label: "Role", value: "Super Admin", icon: Shield },
                    { label: "Two-Factor Auth", value: "Enabled", icon: Shield },
                  ].map(item => (
                    <div key={item.label} className="flex items-start gap-3 pb-3 border-b border-border last:border-0 last:pb-0">
                      <div className="h-8 w-8 rounded-lg bg-accent flex items-center justify-center shrink-0">
                        <item.icon className="h-4 w-4 text-primary" />
                      </div>
                      <div>
                        <p className="text-xs text-muted-foreground">{item.label}</p>
                        <p className="text-sm font-medium text-foreground">{item.value}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Quick Stats */}
              <div className={`${glassCard} p-6`}>
                <h3 className="text-sm font-semibold font-heading flex items-center gap-2 mb-4">
                  <BarChart3 className="h-4 w-4 text-primary" /> Quick Stats
                </h3>
                <div className="grid grid-cols-2 gap-3">
                  {[
                    { label: "URNs Reviewed", value: "142", color: "bg-primary/10 text-primary" },
                    { label: "Approvals", value: "98", color: "bg-accent text-primary" },
                    { label: "Rejections", value: "27", color: "bg-destructive/10 text-destructive" },
                    { label: "Pending", value: "17", color: "bg-warning/10 text-warning" },
                  ].map(stat => (
                    <div key={stat.label} className={`rounded-xl p-3 text-center ${stat.color}`}>
                      <p className="text-lg font-bold">{stat.value}</p>
                      <p className="text-[10px] font-medium opacity-80">{stat.label}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </motion.div>
        )}

        {activeTab === "security" && (
          <motion.div key="security" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -12 }}
            className="grid lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2">
              <div className={`${glassCard} p-6`}>
                <h3 className="text-sm font-semibold font-heading flex items-center gap-2 mb-5">
                  <Lock className="h-4 w-4 text-primary" /> Change Password
                </h3>
                <div className="space-y-4 max-w-md">
                  {[
                    { label: "Current Password", key: "old" as const, show: showOldPw, toggle: () => setShowOldPw(!showOldPw) },
                    { label: "New Password", key: "new" as const, show: showNewPw, toggle: () => setShowNewPw(!showNewPw) },
                    { label: "Confirm New Password", key: "confirm" as const, show: showConfirmPw, toggle: () => setShowConfirmPw(!showConfirmPw) },
                  ].map(field => (
                    <div key={field.label} className="space-y-1.5">
                      <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">{field.label}</label>
                      <div className="relative">
                        <Input
                          type={field.show ? "text" : "password"}
                          placeholder={`Enter ${field.label.toLowerCase()}`}
                          value={passwords[field.key]}
                          onChange={(e) => setPasswords(prev => ({ ...prev, [field.key]: e.target.value }))}
                          className="h-11 pr-10 bg-muted/30 border-border focus:border-primary"
                        />
                        <button type="button" onClick={field.toggle}
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors">
                          {field.show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                        </button>
                      </div>
                    </div>
                  ))}
                  {passwords.new && passwords.new.length > 0 && (
                    <div className="space-y-2">
                      <p className="text-xs text-muted-foreground">Password strength:</p>
                      <div className="flex gap-1">
                        {[1, 2, 3, 4].map(i => (
                          <div key={i} className={`h-1.5 flex-1 rounded-full transition-colors ${
                            passwords.new.length >= i * 3
                              ? passwords.new.length >= 12 ? 'bg-primary' : passwords.new.length >= 8 ? 'bg-warning' : 'bg-destructive'
                              : 'bg-muted'
                          }`} />
                        ))}
                      </div>
                      <ul className="text-[11px] text-muted-foreground space-y-0.5">
                        <li className={passwords.new.length >= 8 ? 'text-primary' : ''}>
                          {passwords.new.length >= 8 ? '✓' : '○'} At least 8 characters
                        </li>
                        <li className={/[A-Z]/.test(passwords.new) ? 'text-primary' : ''}>
                          {/[A-Z]/.test(passwords.new) ? '✓' : '○'} One uppercase letter
                        </li>
                        <li className={/[0-9]/.test(passwords.new) ? 'text-primary' : ''}>
                          {/[0-9]/.test(passwords.new) ? '✓' : '○'} One number
                        </li>
                        <li className={/[^A-Za-z0-9]/.test(passwords.new) ? 'text-primary' : ''}>
                          {/[^A-Za-z0-9]/.test(passwords.new) ? '✓' : '○'} One special character
                        </li>
                      </ul>
                    </div>
                  )}
                  <Button onClick={handleChangePassword} className="gap-2 text-primary-foreground">
                    <Lock className="h-4 w-4" /> Update Password
                  </Button>
                </div>
              </div>
            </div>

            {/* Security Info */}
            <div className="space-y-6">
              <div className={`${glassCard} p-6`}>
                <h3 className="text-sm font-semibold font-heading flex items-center gap-2 mb-4">
                  <Shield className="h-4 w-4 text-primary" /> Security Settings
                </h3>
                <div className="space-y-4">
                  <div className="flex items-center justify-between py-3 border-b border-border">
                    <div>
                      <p className="text-sm font-medium text-foreground">Two-Factor Authentication</p>
                      <p className="text-xs text-muted-foreground">Add extra security to your account</p>
                    </div>
                    <Switch checked={true} />
                  </div>
                  <div className="flex items-center justify-between py-3 border-b border-border">
                    <div>
                      <p className="text-sm font-medium text-foreground">Login Notifications</p>
                      <p className="text-xs text-muted-foreground">Get alerted on new logins</p>
                    </div>
                    <Switch checked={true} />
                  </div>
                  <div className="flex items-center justify-between py-3">
                    <div>
                      <p className="text-sm font-medium text-foreground">Session Timeout</p>
                      <p className="text-xs text-muted-foreground">Auto logout after inactivity</p>
                    </div>
                    <span className="text-xs font-medium text-muted-foreground bg-muted px-2 py-1 rounded">30 min</span>
                  </div>
                </div>
              </div>

              <div className={`${glassCard} p-6`}>
                <h3 className="text-sm font-semibold font-heading flex items-center gap-2 mb-4">
                  <Monitor className="h-4 w-4 text-primary" /> Active Sessions
                </h3>
                <div className="space-y-3">
                  {[
                    { device: "Chrome on MacOS", location: "Mumbai, IN", time: "Current session", active: true },
                    { device: "Safari on iPhone", location: "Mumbai, IN", time: "2 hours ago", active: false },
                  ].map((session, i) => (
                    <div key={i} className="flex items-start gap-3 pb-3 border-b border-border last:border-0 last:pb-0">
                      <div className={`h-2 w-2 rounded-full mt-1.5 ${session.active ? 'bg-primary' : 'bg-muted-foreground/30'}`} />
                      <div className="flex-1">
                        <p className="text-sm font-medium text-foreground">{session.device}</p>
                        <p className="text-xs text-muted-foreground">{session.location} • {session.time}</p>
                      </div>
                      {!session.active && (
                        <Button variant="ghost" size="sm" className="text-xs text-destructive h-7">Revoke</Button>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </motion.div>
        )}

        {activeTab === "activity" && (
          <motion.div key="activity" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -12 }}>
            <div className={`${glassCard} p-6`}>
              <h3 className="text-sm font-semibold font-heading flex items-center gap-2 mb-5">
                <Clock className="h-4 w-4 text-primary" /> Recent Activity
              </h3>
              <div className="space-y-0">
                {activities.map((activity, i) => (
                  <motion.div key={i} initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.04 }}
                    className="flex items-start gap-4 py-3.5 border-b border-border last:border-0 hover:bg-muted/30 -mx-3 px-3 rounded-lg transition-colors">
                    <div className={`h-9 w-9 rounded-xl bg-muted flex items-center justify-center shrink-0 ${activity.color}`}>
                      <activity.icon className="h-4 w-4" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-foreground">{activity.action}</p>
                      <p className="text-xs text-muted-foreground mt-0.5">{activity.time}</p>
                    </div>
                  </motion.div>
                ))}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </PortalPage>
  );
};