import { useState } from "react";
import { motion } from "framer-motion";
import {
  Package, FileText, Award, CreditCard, Clock, CheckCircle2,
  AlertCircle, TrendingUp, ArrowUpRight, ArrowDownRight, Eye,
  Calendar, Bell, BarChart3,
} from "lucide-react";
import { PortalPage, PortalStatsGrid, PortalStatCard, PortalDataCard, PortalTableWrap, PortalTableHead, PortalTableTh, PortalTableRow, PortalActionCell, PortalRowActions } from "@/components/portal";
import { StatusBadge } from "@/components/ui/status-badge";
import { Button } from "@/components/ui/button";
import { Link } from "@/components/Link";
import { cn } from "@/lib/utils";
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip,
  ResponsiveContainer, PieChart, Pie, Cell, BarChart, Bar,
} from "recharts";

const kpiCards = [
  { title: "Total Products", value: "124", icon: Package, trend: 12, trendUp: true, desc: "Registered products", color: "bg-primary/10 text-primary" },
  { title: "Pending Approvals", value: "18", icon: Clock, trend: -3, trendUp: false, desc: "Awaiting review", color: "bg-warning/10 text-warning" },
  { title: "EOIs Submitted", value: "67", icon: FileText, trend: 8, trendUp: true, desc: "Total EOIs", color: "bg-info/10 text-info" },
  { title: "URNs Generated", value: "52", icon: Award, trend: 15, trendUp: true, desc: "Active URNs", color: "bg-success/10 text-success" },
  { title: "Certified Products", value: "38", icon: CheckCircle2, trend: 5, trendUp: true, desc: "Active certifications", color: "bg-primary/10 text-primary" },
  { title: "Payments Due", value: "₹1,45,000", icon: CreditCard, trend: 0, trendUp: false, desc: "3 pending invoices", color: "bg-destructive/10 text-destructive" },
];

const monthlyData = [
  { month: "Jan", registrations: 8, certifications: 3, revenue: 45000 },
  { month: "Feb", registrations: 12, certifications: 5, revenue: 62000 },
  { month: "Mar", registrations: 15, certifications: 7, revenue: 78000 },
  { month: "Apr", registrations: 10, certifications: 4, revenue: 55000 },
  { month: "May", registrations: 18, certifications: 9, revenue: 92000 },
  { month: "Jun", registrations: 22, certifications: 11, revenue: 110000 },
  { month: "Jul", registrations: 14, certifications: 8, revenue: 85000 },
  { month: "Aug", registrations: 20, certifications: 10, revenue: 98000 },
];

const statusDistribution = [
  { name: "Certified", value: 38, color: "#16A34A" },
  { name: "Under Review", value: 18, color: "#F59E0B" },
  { name: "Pending", value: 24, color: "#2563EB" },
  { name: "Rejected", value: 6, color: "#EF4444" },
];

const categoryData = [
  { name: "Cement", count: 32 },
  { name: "Steel", count: 28 },
  { name: "Plumbing", count: 22 },
  { name: "Electrical", count: 18 },
  { name: "Insulation", count: 14 },
  { name: "Paints", count: 10 },
];

const recentEOIs = [
  { eoi: "EOI-2024-0045", product: "Eco Cement Grade A", category: "Cement", date: "2024-03-15", status: "Under Review" },
  { eoi: "EOI-2024-0044", product: "Green Steel Bar 10mm", category: "Steel", date: "2024-03-14", status: "Approved" },
  { eoi: "EOI-2024-0043", product: "Bio Plaster Mix", category: "Building Materials", date: "2024-03-13", status: "Rejected" },
  { eoi: "EOI-2024-0042", product: "Solar Panel SP-200", category: "Energy", date: "2024-03-12", status: "Certified" },
  { eoi: "EOI-2024-0041", product: "LED Tube Light T8", category: "Electrical", date: "2024-03-11", status: "Under Review" },
];

const recentActivity = [
  { icon: CheckCircle2, text: "Product 'Eco Cement Grade A' approved", time: "2 hours ago", type: "success" },
  { icon: FileText, text: "EOI-2024-0045 submitted for review", time: "5 hours ago", type: "info" },
  { icon: CreditCard, text: "Payment of ₹25,000 received", time: "1 day ago", type: "success" },
  { icon: AlertCircle, text: "Document re-upload required for URN-0032", time: "2 days ago", type: "warning" },
  { icon: Bell, text: "Certification renewal due for 3 products", time: "3 days ago", type: "warning" },
];

const statusMap: Record<string, "warning" | "success" | "destructive" | "primary" | "info"> = {
  "Under Review": "warning",
  "Approved": "success",
  "Rejected": "destructive",
  "Certified": "primary",
};

const activityColors: Record<string, string> = {
  success: "text-success bg-success/10",
  info: "text-info bg-info/10",
  warning: "text-warning bg-warning/10",
};

const VendorDashboard = () => {
  const chartCardClass = "rounded-2xl border border-black/[0.05] bg-white p-5 shadow-[0_1px_3px_rgba(0,0,0,0.06),0_8px_24px_-12px_rgba(0,0,0,0.08)]";

  return (
    <PortalPage>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold font-heading text-[#111827]">Dashboard</h1>
          <p className="mt-0.5 text-sm text-[#6B7280]">Welcome back, Bhushan. Here&apos;s your overview.</p>
        </div>
        <Link to="/vendor/products/single">
          <Button className="h-11 gap-2 rounded-full px-6 font-semibold">
            <Package className="h-4 w-4" /> Register Product
          </Button>
        </Link>
      </div>

      <PortalStatsGrid className="sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        {kpiCards.map((card, i) => (
          <PortalStatCard
            key={card.title}
            label={card.title}
            value={card.value}
            change={card.trend !== 0 ? `${card.trendUp ? "+" : ""}${card.trend}%` : card.desc}
            changePositive={card.trendUp}
            icon={card.icon}
            iconWrapperClassName={card.color.split(" ")[0] || "bg-[#DCFCE7]"}
            iconClassName={card.color.split(" ")[1] || "text-[#15803D]"}
           
          />
        ))}
      </PortalStatsGrid>

      {/* Charts Row */}
      <div className="grid lg:grid-cols-3 gap-6">
        {/* Registration Trend */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className={`lg:col-span-2 ${chartCardClass}`}
        >
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-semibold font-heading text-foreground">Registration & Certification Trend</h3>
              <p className="text-xs text-muted-foreground mt-0.5">Monthly overview for current year</p>
            </div>
            <div className="flex items-center gap-4 text-xs">
              <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-primary" /> Registrations</span>
              <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-info" /> Certifications</span>
            </div>
          </div>
          <ResponsiveContainer width="100%" height={260}>
            <AreaChart data={monthlyData}>
              <defs>
                <linearGradient id="gradReg" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#16A34A" stopOpacity={0.15} />
                  <stop offset="95%" stopColor="#16A34A" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="gradCert" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#2563EB" stopOpacity={0.15} />
                  <stop offset="95%" stopColor="#2563EB" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
              <XAxis dataKey="month" tick={{ fontSize: 12 }} stroke="#6B7280" />
              <YAxis tick={{ fontSize: 12 }} stroke="#6B7280" />
              <RechartsTooltip contentStyle={{ borderRadius: 8, border: "1px solid #E5E7EB", fontSize: 12 }} />
              <Area type="monotone" dataKey="registrations" stroke="#16A34A" strokeWidth={2} fill="url(#gradReg)" />
              <Area type="monotone" dataKey="certifications" stroke="#2563EB" strokeWidth={2} fill="url(#gradCert)" />
            </AreaChart>
          </ResponsiveContainer>
        </motion.div>

        {/* Status Distribution */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.35 }}
          className={chartCardClass}
        >
          <h3 className="text-sm font-semibold font-heading text-foreground mb-1">Product Status</h3>
          <p className="text-xs text-muted-foreground mb-4">Distribution overview</p>
          <ResponsiveContainer width="100%" height={180}>
            <PieChart>
              <Pie data={statusDistribution} cx="50%" cy="50%" innerRadius={50} outerRadius={75} paddingAngle={3} dataKey="value">
                {statusDistribution.map((entry, i) => (
                  <Cell key={i} fill={entry.color} />
                ))}
              </Pie>
              <RechartsTooltip contentStyle={{ borderRadius: 8, border: "1px solid #E5E7EB", fontSize: 12 }} />
            </PieChart>
          </ResponsiveContainer>
          <div className="grid grid-cols-2 gap-2 mt-2">
            {statusDistribution.map(s => (
              <div key={s.name} className="flex items-center gap-2 text-xs">
                <span className="h-2.5 w-2.5 rounded-full shrink-0" style={{ backgroundColor: s.color }} />
                <span className="text-muted-foreground">{s.name}</span>
                <span className="font-semibold text-foreground ml-auto">{s.value}</span>
              </div>
            ))}
          </div>
        </motion.div>
      </div>

      {/* Category Bar + Activity */}
      <div className="grid lg:grid-cols-3 gap-6">
        {/* Category Distribution */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className={chartCardClass}
        >
          <h3 className="text-sm font-semibold font-heading text-foreground mb-1">Products by Category</h3>
          <p className="text-xs text-muted-foreground mb-4">Top product categories</p>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={categoryData} layout="vertical">
              <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" horizontal={false} />
              <XAxis type="number" tick={{ fontSize: 11 }} stroke="#6B7280" />
              <YAxis dataKey="name" type="category" tick={{ fontSize: 11 }} stroke="#6B7280" width={70} />
              <RechartsTooltip contentStyle={{ borderRadius: 8, border: "1px solid #E5E7EB", fontSize: 12 }} />
              <Bar dataKey="count" fill="#16A34A" radius={[0, 4, 4, 0]} barSize={16} />
            </BarChart>
          </ResponsiveContainer>
        </motion.div>

        {/* Recent EOI Table */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.45 }}
          className="lg:col-span-2"
        >
          <PortalDataCard delay={0.45} className="overflow-hidden">
            <div className="flex items-center justify-between border-b border-black/[0.05] p-5 pb-3">
              <div>
                <h3 className="text-sm font-semibold font-heading text-[#111827]">Recent EOIs</h3>
                <p className="text-xs text-[#6B7280] mt-0.5">Latest expression of interest submissions</p>
              </div>
              <Link to="/vendor/eoi" className="text-xs text-[#15803D] hover:underline font-medium">View All →</Link>
            </div>
            <PortalTableWrap>
              <PortalTableHead>
                <PortalTableTh>EOI Number</PortalTableTh>
                <PortalTableTh>Product</PortalTableTh>
                <PortalTableTh className="hidden md:table-cell">Category</PortalTableTh>
                <PortalTableTh className="hidden sm:table-cell">Date</PortalTableTh>
                <PortalTableTh>Status</PortalTableTh>
                <PortalTableTh align="center">Action</PortalTableTh>
              </PortalTableHead>
              <tbody>
                {recentEOIs.map((eoi, i) => (
                  <PortalTableRow key={eoi.eoi}>
                    <td className="px-4 py-3.5 text-sm font-mono font-medium text-[#15803D]">{eoi.eoi}</td>
                    <td className="px-4 py-3.5 text-sm font-semibold text-[#111827]">{eoi.product}</td>
                    <td className="px-4 py-3.5 text-sm text-[#6B7280] hidden md:table-cell">{eoi.category}</td>
                    <td className="px-4 py-3.5 text-sm text-[#6B7280] hidden sm:table-cell">{eoi.date}</td>
                    <td className="px-4 py-3.5"><StatusBadge variant={statusMap[eoi.status] || "primary"}>{eoi.status}</StatusBadge></td>
                    <PortalActionCell><PortalRowActions showEdit={false} showDelete={false} /></PortalActionCell>
                  </PortalTableRow>
                ))}
              </tbody>
            </PortalTableWrap>
          </PortalDataCard>
        </motion.div>
      </div>

      {/* Recent Activity */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.5 }}
        className="rounded-xl border border-border/60 bg-card p-5"
      >
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-sm font-semibold font-heading text-foreground">Recent Activity</h3>
          <span className="text-xs text-muted-foreground">Last 7 days</span>
        </div>
        <div className="space-y-3">
          {recentActivity.map((a, i) => (
            <div key={i} className="flex items-start gap-3 p-3 rounded-lg hover:bg-muted/30 transition-colors">
              <div className={cn("h-8 w-8 rounded-lg flex items-center justify-center shrink-0", activityColors[a.type])}>
                <a.icon className="h-4 w-4" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm text-foreground">{a.text}</p>
                <p className="text-xs text-muted-foreground mt-0.5">{a.time}</p>
              </div>
            </div>
          ))}
        </div>
      </motion.div>
    </PortalPage>
  );
};

export default VendorDashboard;
