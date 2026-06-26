"use client";

import { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { User, Pencil, Lock, LogOut, ChevronDown } from "lucide-react";
import { logout } from "@/lib/api";
import { formStateFromStoredLoginUser } from "@/lib/vendorUserProfile";

const menuItems = [
  { href: "/dashboard/profile", label: "Edit Profile", icon: Pencil },
  { href: "/dashboard/change-password", label: "Change Password", icon: Lock },
];

function readStoredUser(): Record<string, unknown> | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem("user");
    if (!raw) return null;
    return JSON.parse(raw) as Record<string, unknown>;
  } catch {
    return null;
  }
}

export function UserProfileDropdown({
  variant = "default",
}: {
  variant?: "default" | "hub" | "vendor";
}) {
  const [open, setOpen] = useState(false);
  const [displayName, setDisplayName] = useState("Account");
  const [displayEmail, setDisplayEmail] = useState("");
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const user = readStoredUser();
    if (!user) return;
    const fields = formStateFromStoredLoginUser(user);
    const name = fields.name.trim();
    setDisplayName(name || "Account");
    setDisplayEmail(fields.email);
  }, []);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleLogout = async () => {
    setOpen(false);
    await logout({ reason: "manual" });
  };

  const initial = displayName.trim().charAt(0).toUpperCase() || "A";

  function userInitials(name: string): string {
    const parts = name.trim().split(/\s+/).filter(Boolean);
    if (parts.length === 0) return "A";
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
  }

  const initials = userInitials(displayName);

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className={
          variant === "vendor"
            ? "flex items-center gap-2 rounded-md border border-border-subtle py-0.5 pl-0.5 pr-2 transition-colors hover:shadow-[var(--shadow-ds-xs)]"
            : variant === "hub"
            ? "flex h-9 w-9 cursor-pointer items-center justify-center rounded-full bg-[#15803D] text-xs font-bold text-white transition-colors hover:bg-[#166534]"
            : "group flex items-center gap-3 rounded-lg px-3 py-2 transition-colors hover:bg-gray-50"
        }
        aria-label="User menu"
      >
        {variant === "vendor" ? (
          <>
            <div className="grid h-7 w-7 shrink-0 place-items-center rounded bg-primary text-xs font-semibold text-primary-foreground">
              {initials}
            </div>
            <div className="hidden text-left lg:block">
              <p className="text-sm font-semibold leading-tight text-foreground">{displayName}</p>
              <p className="text-xs leading-tight text-muted-foreground">Admin</p>
            </div>
            <ChevronDown className="hidden h-4 w-4 text-muted-foreground lg:block" />
          </>
        ) : variant === "hub" ? (
          initial
        ) : (
          <>
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-green-500 to-green-600 shadow-sm">
              <User size={18} className="text-white" />
            </div>
            <div className="flex flex-col items-start">
              <span className="text-sm font-semibold uppercase tracking-wide text-gray-900">
                {displayName}
              </span>
              <span className="text-xs text-gray-500">Account</span>
            </div>
            <ChevronDown
              size={16}
              className={`text-gray-400 transition-transform duration-200 ${
                open ? "rotate-180" : ""
              }`}
            />
          </>
        )}
      </button>

      {open && (
        <div
          className={
            variant === "vendor"
              ? "absolute right-0 z-50 mt-2 w-56 overflow-hidden rounded-lg border border-border-subtle bg-surface py-2 shadow-[var(--shadow-ds-elevated)]"
              : "absolute right-0 z-50 mt-2 w-56 overflow-hidden rounded-xl border border-gray-100 bg-white py-2 shadow-lg"
          }
        >
          <div
            className={
              variant === "vendor"
                ? "border-b border-border-subtle px-4 py-3"
                : "border-b border-gray-100 px-4 py-3"
            }
          >
            <p className="text-sm font-semibold text-foreground">{displayName}</p>
            {displayEmail ? (
              <p className="truncate text-xs text-muted-foreground">{displayEmail}</p>
            ) : null}
          </div>
          <div className="py-1">
            {menuItems.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setOpen(false)}
                className={
                  variant === "vendor"
                    ? "group flex w-full items-center gap-3 px-4 py-2.5 text-left text-foreground transition-colors hover:bg-active-muted"
                    : "group flex w-full items-center gap-3 px-4 py-2.5 text-left text-gray-700 transition-colors hover:bg-gray-50"
                }
              >
                <item.icon
                  size={18}
                  className={
                    variant === "vendor"
                      ? "text-muted-foreground transition-colors group-hover:text-primary"
                      : "text-gray-400 transition-colors group-hover:text-green-600"
                  }
                />
                <span className="text-sm font-medium">{item.label}</span>
              </Link>
            ))}
          </div>
          <div className={variant === "vendor" ? "border-t border-border-subtle pt-1" : "border-t border-gray-100 pt-1"}>
            <button
              type="button"
              onClick={handleLogout}
              className={
                variant === "vendor"
                  ? "group flex w-full items-center gap-3 px-4 py-2.5 text-left text-destructive transition-colors hover:bg-destructive/5"
                  : "group flex w-full items-center gap-3 px-4 py-2.5 text-left text-red-600 transition-colors hover:bg-red-50"
              }
            >
              <LogOut
                size={18}
                className={
                  variant === "vendor"
                    ? "text-destructive transition-colors"
                    : "text-red-500 transition-colors group-hover:text-red-600"
                }
              />
              <span className="text-sm font-medium">Logout</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
