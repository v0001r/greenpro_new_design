"use client";

import React, { useState } from "react";
import Image from "next/image";
import { publicPath } from "@/lib/publicPath";
import Link from "next/link";
import {
  FiBarChart2,
  FiBell,
  FiChevronDown,
  FiFileText,
  FiGrid,
  FiLock,
  FiLogOut,
  FiMenu,
  FiSettings,
  FiShield,
  FiTrendingUp,
  FiUser,
  FiUsers,
  FiX,
  FiZap,
} from "react-icons/fi";
import { cn } from "@/lib/cn";

interface MenuItem {
  id: string;
  label: string;
  icon: React.ReactNode;
  href?: string;
  submenu?: MenuItem[];
}

const GREEN = "#28a745";

const menuItems: MenuItem[] = [
  {
    id: "dashboard",
    label: "Dashboard",
    icon: <FiGrid className="h-5 w-5" />,
    href: "#",
  },
  {
    id: "users",
    label: "Users",
    icon: <FiUsers className="h-5 w-5" />,
    submenu: [
      { id: "users-list", label: "User List", icon: <FiUsers className="h-4 w-4" />, href: "#" },
      {
        id: "users-roles",
        label: "Roles & Permissions",
        icon: <FiShield className="h-4 w-4" />,
        href: "#",
      },
      { id: "users-activity", label: "Activity Log", icon: <FiTrendingUp className="h-4 w-4" />, href: "#" },
    ],
  },
  {
    id: "content",
    label: "Content",
    icon: <FiFileText className="h-5 w-5" />,
    submenu: [
      { id: "content-posts", label: "Posts & Articles", icon: <FiFileText className="h-4 w-4" />, href: "#" },
      { id: "content-media", label: "Media Library", icon: <FiZap className="h-4 w-4" />, href: "#" },
      { id: "content-comments", label: "Comments", icon: <FiBell className="h-4 w-4" />, href: "#" },
    ],
  },
  {
    id: "analytics",
    label: "Analytics",
    icon: <FiBarChart2 className="h-5 w-5" />,
    href: "#",
  },
  {
    id: "security",
    label: "Security",
    icon: <FiLock className="h-5 w-5" />,
    submenu: [
      { id: "security-access", label: "Access Control", icon: <FiLock className="h-4 w-4" />, href: "#" },
      { id: "security-audit", label: "Audit Logs", icon: <FiBarChart2 className="h-4 w-4" />, href: "#" },
    ],
  },
  {
    id: "settings",
    label: "Settings",
    icon: <FiSettings className="h-5 w-5" />,
    submenu: [
      { id: "settings-general", label: "General Config", icon: <FiSettings className="h-4 w-4" />, href: "#" },
      { id: "settings-integration", label: "Integrations", icon: <FiZap className="h-4 w-4" />, href: "#" },
      { id: "settings-preferences", label: "Preferences", icon: <FiBell className="h-4 w-4" />, href: "#" },
    ],
  },
];

interface SidebarItemProps {
  item: MenuItem;
  isExpanded: boolean;
  level?: number;
}

function SidebarItem({ item, isExpanded, level = 0 }: SidebarItemProps) {
  const [isOpen, setIsOpen] = useState(false);
  const hasSubmenu = !!item.submenu?.length;
  const isLevel0 = level === 0;

  const triggerClass = cn(
    "group relative w-full overflow-hidden rounded-xl px-3 py-2.5 transition-all duration-300",
    "flex items-center justify-between gap-3",
    isLevel0 && "mb-2",
    !isExpanded && "justify-center px-2",
    "text-black",
    `hover:text-[${GREEN}] hover:before:opacity-100`,
    `before:absolute before:inset-0 before:bg-gradient-to-r before:from-[${GREEN}]/20 before:to-[${GREEN}]/5`,
    "before:rounded-xl before:opacity-0 before:transition-opacity before:duration-300 before:z-0",
    isOpen && isLevel0 && `text-[${GREEN}] before:opacity-100`,
    `focus:outline-none focus:ring-2 focus:ring-[${GREEN}]/50`
  );

  return (
    <div>
      <button onClick={() => hasSubmenu && setIsOpen(!isOpen)} className={triggerClass}>
        <div className="relative z-10 flex items-center gap-3">
          <span className={cn("flex-shrink-0 transition-transform duration-300", "group-hover:scale-110")}>
            {item.icon}
          </span>
          {isExpanded && <span className="text-sm font-bold tracking-tight">{item.label}</span>}
        </div>

        {hasSubmenu && isExpanded && (
          <FiChevronDown
            className={cn(
              "relative z-10 h-4 w-4 flex-shrink-0 transition-all duration-300",
              `group-hover:text-[${GREEN}]`,
              isOpen && "rotate-180"
            )}
          />
        )}
      </button>

      {hasSubmenu && isOpen && isExpanded && (
        <div className="relative mb-3 ml-4 mt-1 space-y-1 overflow-hidden pl-3">
          <div
            className={cn(
              "absolute left-0 top-0 h-full w-0.5 bg-gradient-to-b",
              `from-[${GREEN}] via-[${GREEN}]/50 to-transparent`
            )}
          />

          {item.submenu!.map((subitem, idx) => (
            <Link
              key={subitem.id}
              href={subitem.href ?? "#"}
              className={cn(
                "group/item relative flex items-center gap-2.5 overflow-hidden rounded-lg px-3 py-2 text-xs font-bold transition-all duration-300",
                "text-black",
                `hover:text-[${GREEN}] hover:bg-[${GREEN}]/15 hover:pl-4`,
                `before:absolute before:inset-0 before:bg-gradient-to-r before:from-[${GREEN}]/10 before:to-transparent`,
                "before:z-0 before:opacity-0 before:transition-opacity before:duration-300 before:group-hover/item:opacity-100",
                `focus:outline-none focus:ring-2 focus:ring-[${GREEN}]/40`
              )}
              style={{ animationDelay: `${idx * 50}ms` }}
            >
              <span className="relative z-10 flex-shrink-0 transition-transform duration-300 group-hover/item:scale-110">
                {subitem.icon}
              </span>
              <span className="relative z-10 line-clamp-1">{subitem.label}</span>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

export function AdminSidebar() {
  const [isExpanded, setIsExpanded] = useState(true);

  return (
    <aside
      className={cn(
        "sticky top-0 h-screen shrink-0 transition-all duration-300 ease-out",
        `bg-gradient-to-b from-[${GREEN}]/5 via-[${GREEN}]/5 to-[${GREEN}]/10`,
        "shadow-lg",
        isExpanded ? "w-72" : "w-24"
      )}
    >
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className={cn("absolute right-0 top-0 h-40 w-40 rounded-full blur-3xl", `bg-[${GREEN}]/15`)} />
        <div className={cn("absolute bottom-32 left-0 h-32 w-32 rounded-full blur-3xl", `bg-[${GREEN}]/10`)} />
      </div>

      <div className={cn("relative z-10 flex items-center gap-3 px-4 py-6", `bg-gradient-to-r from-transparent to-[${GREEN}]/10`)}>
        <div className={cn("flex flex-1 items-center gap-2", !isExpanded && "justify-center")}>
          <div className={cn("relative flex h-10 w-10 shrink-0 items-center justify-center")}>
            <Image
              src={publicPath("/logo.png")}
              alt="Green Pro"
              width={40}
              height={40}
              className="object-contain"
              priority
            />
          </div>
        </div>
        <button
          onClick={() => setIsExpanded(!isExpanded)}
          className={cn(
            "group rounded-xl p-2 text-black transition-all duration-300",
            `hover:bg-[${GREEN}]/15 hover:text-[${GREEN}]`,
            `focus:outline-none focus:ring-2 focus:ring-[${GREEN}]/50`
          )}
          aria-label={isExpanded ? "Collapse sidebar" : "Expand sidebar"}
        >
          {isExpanded ? (
            <FiX className="h-5 w-5 transition-transform duration-300 group-hover:rotate-90" />
          ) : (
            <FiMenu className="h-5 w-5 transition-transform duration-300 group-hover:-rotate-90" />
          )}
        </button>
      </div>

      <nav className="custom-scrollbar relative z-10 flex-1 space-y-2 overflow-y-auto px-3 py-6">
        {menuItems.map((item) => (
          <SidebarItem key={item.id} item={item} isExpanded={isExpanded} level={0} />
        ))}
      </nav>

      <div className={cn("relative z-10 bg-gradient-to-t p-4", `from-[${GREEN}]/10 to-transparent`)}>
        <button
          className={cn(
            "group relative w-full overflow-hidden rounded-xl px-3 py-2.5 transition-all duration-300",
            "flex items-center justify-between gap-3",
            "text-black",
            `hover:text-[${GREEN}] hover:bg-[${GREEN}]/15`,
            `before:absolute before:inset-0 before:bg-gradient-to-r before:from-[${GREEN}]/20 before:to-transparent`,
            "before:z-0 before:opacity-0 before:transition-opacity before:duration-300 before:group-hover:opacity-100",
            `focus:outline-none focus:ring-2 focus:ring-[${GREEN}]/50`,
            !isExpanded && "justify-center px-2"
          )}
        >
          <div className="relative z-10 flex items-center gap-3">
            <span className="flex-shrink-0 transition-transform duration-300 group-hover:scale-110">
              <FiLogOut className="h-5 w-5" />
            </span>
            {isExpanded && <span className="text-sm font-bold">Logout</span>}
          </div>
        </button>
      </div>

      <style>{`
        .custom-scrollbar::-webkit-scrollbar { width: 6px; }
        .custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: rgba(40, 167, 69, 0.4); border-radius: 3px; }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover { background: rgba(40, 167, 69, 0.6); }
      `}</style>
    </aside>
  );
}

