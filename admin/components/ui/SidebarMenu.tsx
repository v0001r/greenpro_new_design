"use client";

import { useState, useEffect } from "react";
import Image from "next/image";
import { publicPath } from "@/lib/publicPath";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  FiChevronRight,
  FiUser,
  FiHome,
  FiBox,
  FiBell,
  FiTruck,
  FiSidebar,
  FiTag,
  FiLayers,
  FiFileText,
  FiCreditCard,
  FiDownload,
  FiLogOut,
  FiLayout,
} from "react-icons/fi";
import { BsHourglassSplit } from "react-icons/bs";
import { useVerticalNav } from "@/components/contexts/VerticalNavContext";

export function SidebarMenu() {
  const pathname = usePathname();
  const [profileOpen, setProfileOpen] = useState(false);
  const [productsOpen, setProductsOpen] = useState(false);
  const [vendorsOpen, setVendorsOpen] = useState(false);
  const [cmsOpen, setCmsOpen] = useState(false);
  const [hasUserToggledCollapse, setHasUserToggledCollapse] = useState(false);
  const navRef = useState<HTMLElement | null>(null);
  const profileButtonRef = useState<HTMLButtonElement | null>(null);

  const {
    isCollapsed,
    isHovered,
    toggleCollapse,
    setHovered,
    collapsedWidth,
    expandedWidth,
  } = useVerticalNav();

  const showLabels = !isCollapsed || isHovered;
  const sidebarWidth = isCollapsed && !isHovered ? collapsedWidth : expandedWidth;
  const isSidebarOpen = sidebarWidth === expandedWidth;
  const anyAccordionOpen = profileOpen || productsOpen || vendorsOpen || cmsOpen;

  const collapseIndicator =
    hasUserToggledCollapse && isCollapsed ? (
      // user-collapsed → circle + dot
      <span className="relative h-4 w-4 rounded-full border-2 border-current" aria-hidden>
        <span className="absolute left-1/2 top-1/2 h-1.5 w-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-current" />
      </span>
    ) : (
      // default → circle only
      <span className="h-4 w-4 rounded-full border-2 border-current" aria-hidden />
    );

  const handleToggleCollapse = () => {
    setHasUserToggledCollapse(true);
    toggleCollapse();
  };

  const handleTemporaryExpandStart = () => {
    if (isCollapsed) setHovered(true);
  };

  const handleTemporaryExpandEnd = () => {
    if (isCollapsed) setHovered(false);
  };

  const handleNavSelection = () => {
    // When sidebar is collapsed, it behaves like a hover-to-peek menu:
    // collapse it back after a selection click.
    if (isCollapsed) setHovered(false);
  };

  const subLinks = [
    { href: "/profile", label: "Edit Profile" },
    { href: "/change-password", label: "Change Password" },
    { href: "/settings", label: "Social Media Links" },
  ];

  const productLinks = [
    { href: "/dashboard/products/certified", label: "Certified Products" },
    { href: "/dashboard/products/un-certified", label: "Un-certified Products" },
    { href: "/dashboard/products/expired", label: "Expired Products" },
    { href: "/dashboard/products/rejected", label: "Rejected Products" },
    { href: "/dashboard/products/certificate-correction", label: "Certificate Correction" },
    { href: "/dashboard/products/test-renewal", label: "Test Renewal (Temp)" },
  ];

  const vendorLinks = [
    { href: "/dashboard/vendors/verified", label: "Verified Vendors" },
    { href: "/dashboard/vendors/unverified", label: "Un-verified Vendors" },
  ];

  const cmsLinks = [
    { href: "/dashboard/events", label: "Events" },
    { href: "/dashboard/summit", label: "Summit" },
    { href: "/dashboard/banners", label: "Banners" },
    { href: "/dashboard/gallery", label: "Gallery" },
    { href: "/dashboard/articles", label: "Articles" },
    { href: "/dashboard/team-management", label: "Team Members" },
    { href: "/dashboard/contacts", label: "Inquiries" },
    { href: "/dashboard/subscribers", label: "Subscribers List" },
  ];

  // Dashboard home: exact match. Other routes: exact match for submenu, startsWith for parent.
  const isActive = (href: string) => {
    if (href === "/dashboard") return pathname === "/dashboard";
    return pathname.startsWith(href);
  };

  // Profile section: any of the sub-routes → keep Profile expanded and show one as selected
  const isInProfileSection = subLinks.some(
    (link) => pathname === link.href || pathname === link.href + "/"
  );
  const hasActiveChild = isInProfileSection;

  const isInProductsSection = productLinks.some(
    (link) => pathname === link.href || pathname === link.href + "/"
  );

  const isInVendorsSection = vendorLinks.some(
    (link) => pathname === link.href || pathname === link.href + "/"
  );

  const isInCmsSection = cmsLinks.some((link) => isActive(link.href));

  // Keep Profile / Products / Vendors collapsed on route change.
  // CMS stays open on CMS routes so active child remains visible.
  useEffect(() => {
    setProfileOpen(false);
    setProductsOpen(false);
    setVendorsOpen(false);
    setCmsOpen(isInCmsSection);
  }, [pathname, isInCmsSection]);

  // When Profile submenu opens, ensure it is visible in the scroll area.
  useEffect(() => {
    if (!profileOpen) return;
    const btn = profileButtonRef[0];
    if (!btn) return;
    // Defer until after submenu render/layout.
    requestAnimationFrame(() => {
      btn.scrollIntoView({ block: "start", inline: "nearest", behavior: "smooth" });
    });
  }, [profileOpen]);

  const handleToggleProfile = () => {
    setProductsOpen(false);
    setVendorsOpen(false);
    setCmsOpen(false);
    setProfileOpen((prev) => !prev);
  };

  const handleToggleProducts = () => {
    setProfileOpen(false);
    setVendorsOpen(false);
    setCmsOpen(false);
    setProductsOpen((prev) => !prev);
  };

  const handleToggleVendors = () => {
    setProfileOpen(false);
    setProductsOpen(false);
    setCmsOpen(false);
    setVendorsOpen((prev) => !prev);
  };

  const handleToggleCms = () => {
    setProfileOpen(false);
    setProductsOpen(false);
    setVendorsOpen(false);
    setCmsOpen((prev) => !prev);
  };

  return (
    <aside
      className="sticky top-0 z-40 flex h-dvh shrink-0 flex-col border-r border-black/10 bg-[#eef4ee] text-[#0b1a12] transition-[width] duration-300 ease-in-out will-change-[width] dark:border-white/10 dark:bg-[#062715] dark:text-[#e8f3eb]"
      style={{ width: sidebarWidth }}
      onMouseEnter={handleTemporaryExpandStart}
      onMouseLeave={handleTemporaryExpandEnd}
    >
      {/* Nav Header - showLabels: when expanded or hovered, show text; when collapsed, icons only */}
      <div
        className={`flex min-h-[72px] items-center border-b border-black/10 dark:border-white/10 ${
          showLabels ? "justify-between pl-3 pr-3" : "justify-center px-0"
        }`}
      >
        <div
          className={`flex min-w-0 flex-1 flex-nowrap items-center gap-3 overflow-hidden ${
            showLabels ? "" : "justify-center"
          }`}
        >
          <div className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white/70 ring-1 ring-black/5 dark:bg-white/10 dark:ring-white/10">
            <Image
              src={publicPath("/logo.png")}
              alt="Green Pro"
              width={40}
              height={40}
              className="object-contain"
            />
          </div>
          {showLabels && (
            <span className="min-w-0 truncate whitespace-nowrap text-base font-semibold text-[#0b1a12] dark:text-[#e8f3eb]">
              Green Pro
            </span>
          )}
        </div>
        {showLabels ? (
          <button
            type="button"
            onClick={handleToggleCollapse}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[#1b2b22] transition-colors duration-200 ease-out hover:bg-black/5 hover:text-[#28a745] focus:outline-none focus:ring-0 focus-visible:outline-none focus-visible:ring-0 dark:text-[#d7eadb] dark:hover:bg-white/10 dark:hover:text-[#7ee2a8]"
            aria-label={isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
          >
            {collapseIndicator}
          </button>
        ) : null}
      </div>

      {/* Nav Content */}
      <nav
        ref={(el) => navRef[1](el)}
        className={
          "flex min-h-0 flex-1 flex-col gap-1 p-3 " +
          (anyAccordionOpen
            ? "sidebar-scroll overflow-y-auto"
            : "overflow-y-hidden")
        }
      >
        {showLabels ? (
          <div className="px-2 pt-1 text-[11px] font-semibold uppercase tracking-[0.18em] text-black/50 dark:text-white/50">
            Main menus
          </div>
        ) : null}

        {/* Dashboard */}
        <Link
          href="/dashboard"
          onClick={handleNavSelection}
          className={`flex flex-nowrap items-center gap-3 rounded-xl px-2.5 py-2 text-left transition-colors ${
            pathname === "/dashboard" || pathname === "/dashboard/"
              ? "bg-[#d7f1de] text-[#0b1a12] dark:bg-white/10 dark:text-[#e8f3eb]"
              : "text-[#0b1a12] hover:bg-black/5 dark:text-[#e8f3eb] dark:hover:bg-white/10"
          } ${!showLabels ? "mx-auto h-11 w-11 justify-center px-0" : ""}`}
        >
          <span className="flex h-9 w-9 shrink-0 items-center justify-center">
            <FiHome
              size={20}
              className={
                pathname === "/dashboard" || pathname === "/dashboard/"
                  ? "text-[#28a745] dark:text-[#7ee2a8]"
                  : "text-[#1b2b22] dark:text-[#d7eadb]"
              }
            />
          </span>
          {showLabels ? (
            <span className="min-w-0 truncate whitespace-nowrap font-medium">
              Dashboard
            </span>
          ) : null}
        </Link>

        {/* Notifications - direct link */}
        <Link
          href="/dashboard/notifications"
          onClick={handleNavSelection}
          className={`order-[299] flex flex-nowrap items-center gap-2 rounded-xl text-left transition-colors ${
            !showLabels
              ? "mx-auto h-11 w-11 justify-center px-0"
              : "w-full gap-3 px-2.5 py-2 hover:bg-black/5"
          } ${
            isActive("/dashboard/notifications")
              ? "bg-[#d7f1de] text-[#0b1a12] dark:bg-white/10 dark:text-[#e8f3eb]"
              : "text-[#0b1a12] hover:bg-black/5 dark:text-[#e8f3eb] dark:hover:bg-white/10"
          }`}
        >
          <span
            className={`flex min-w-0 flex-1 flex-nowrap items-center gap-3 overflow-hidden ${
              !showLabels ? "justify-center" : ""
            }`}
          >
            <span className="flex h-9 w-9 shrink-0 items-center justify-center">
              <FiBell
                size={20}
                className={
                  isActive("/dashboard/notifications")
                    ? "text-[#28a745] dark:text-[#7ee2a8]"
                    : "text-[#1b2b22] dark:text-[#d7eadb]"
                }
              />
            </span>
            {showLabels ? (
              <span className="min-w-0 truncate whitespace-nowrap font-medium">
                Notifications
              </span>
            ) : null}
          </span>
        </Link>

        <button
          type="button"
          onClick={handleToggleProfile}
          ref={(el) => profileButtonRef[1](el)}          className={`order-[300] flex flex-nowrap items-center gap-2 rounded-xl text-left transition-colors ${
            !showLabels
              ? "mx-auto h-11 w-11 justify-center px-0"
              : "w-full justify-between px-2.5 py-2"
          } ${
            hasActiveChild
              ? "bg-[#d7f1de] text-[#0b1a12] dark:bg-white/10 dark:text-[#e8f3eb]"
              : "text-[#0b1a12] hover:bg-black/5 dark:text-[#e8f3eb] dark:hover:bg-white/10"
          }`}
        >
          <span
            className={`flex min-w-0 flex-1 flex-nowrap items-center gap-3 overflow-hidden ${
              !showLabels ? "justify-center" : ""
            }`}
          >
            <span className="flex h-8 w-8 shrink-0 items-center justify-center">
              <FiUser
                size={20}
                className={`shrink-0 ${
                  hasActiveChild ? "text-[#28a745] dark:text-[#7ee2a8]" : "text-[#1b2b22] dark:text-[#d7eadb]"
                }`}
              />
            </span>
            {showLabels && (
              <span className="min-w-0 truncate whitespace-nowrap font-medium">
                Profile
              </span>
            )}
          </span>
          {showLabels && (
<span
            className={`flex h-6 w-6 shrink-0 items-center justify-center ${
              hasActiveChild ? "text-[#28a745] dark:text-[#7ee2a8]" : "text-[#1b2b22] dark:text-[#d7eadb]"
            }`}
          >
            <span
              className={`inline-flex transition-transform duration-200 ease-out ${
                profileOpen ? "rotate-90" : "rotate-0"
              }`}
            >
              <FiChevronRight size={16} />
              </span>
            </span>
          )}
        </button>

        {/* Submenu with Tailwind transition */}
        <div
          className={`order-[301] transition-opacity duration-300 ease-in-out ${
            profileOpen ? "opacity-100" : "opacity-0 hidden"
          }`}
        >
          <ul className="space-y-0.5 pt-0.5">
            {subLinks.map((link) => {
              const active = pathname === link.href || pathname === link.href + "/";
              return (
                <li key={link.href}>
                <Link
                  href={link.href}
                  className={`flex flex-nowrap items-center gap-2 overflow-hidden rounded-xl px-2.5 py-1.5 text-sm transition-colors ${
                    active
                      ? "bg-black/5 text-[#28a745] dark:bg-white/10 dark:text-[#7ee2a8]"
                      : "text-[#0b1a12] hover:bg-black/5 hover:text-[#28a745] dark:text-[#e8f3eb] dark:hover:bg-white/10 dark:hover:text-[#7ee2a8]"
                  } ${
                    !showLabels ? "w-10 min-w-10 mx-auto justify-center px-0" : "w-full pl-6"
                  }`}
                >
                  <span
                    className={`shrink-0 text-sm font-medium ${
                      active ? "text-[#28a745] opacity-100" : "text-black/70"
                    }`}
                    aria-hidden
                  >
                    →
                  </span>
                  {showLabels && (
                    <span className="min-w-0 truncate whitespace-nowrap">
                      {link.label}
                    </span>
                  )}
                </Link>
              </li>
              );
            })}
          </ul>
        </div>

        {/* Products section */}
        <button
          type="button"
          onClick={handleToggleProducts}
          className={`order-[70] flex flex-nowrap items-center gap-2 rounded-md text-left transition-all duration-200 ease-out origin-left hover:scale-[1.03] ${
            !showLabels && isInProductsSection
              ? "mx-auto aspect-square w-10 justify-center bg-black/5 p-0"
              : !showLabels
                ? "w-full justify-center px-2 py-2 hover:bg-black/5"
                : isInProductsSection
                  ? "w-full justify-between bg-black/5 px-3 py-2"
                  : "w-full justify-between px-3 py-2 hover:bg-black/5"
          }`}
        >
          <span
            className={`flex min-w-0 flex-1 flex-nowrap items-center gap-3 overflow-hidden ${
              !showLabels ? "justify-center" : ""
            }`}
          >
            <span className="flex h-8 w-8 shrink-0 items-center justify-center">
              <FiBox
                size={20}
                className={`shrink-0 ${isInProductsSection ? "text-[#28a745]" : "text-black dark:text-white"} group-hover:text-[#28a745]`}
              />
            </span>
            {showLabels && (
              <span
                className={`min-w-0 truncate whitespace-nowrap font-medium ${
                  isInProductsSection ? "text-[#28a745]" : "text-black dark:text-white"
                } group-hover:text-[#28a745]`}
              >
                Products
              </span>
            )}
          </span>
          {showLabels && (
            <span
              className={`flex h-6 w-6 shrink-0 items-center justify-center ${
                isInProductsSection ? "text-[#28a745]" : "text-black dark:text-white"
              } group-hover:text-[#28a745]`}
            >
              <span
                className={`inline-flex transition-transform duration-200 ease-out ${
                  productsOpen ? "rotate-90" : "rotate-0"
                }`}
              >
                <FiChevronRight size={16} />
              </span>
            </span>
          )}
        </button>

        <div
          className={`order-[71] transition-opacity duration-300 ease-in-out ${
            productsOpen ? "opacity-100" : "opacity-0 hidden"
          }`}
        >
          <ul className="space-y-0.5 pt-0.5">
            {productLinks.map((link) => {
              const active = pathname === link.href || pathname === link.href + "/";
              return (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className={`flex flex-nowrap items-center gap-2 overflow-hidden rounded-md px-3 py-1.5 text-base transition-all duration-200 ease-out origin-left hover:scale-[1.03] ${
                      active
                        ? "bg-black/5 text-[#28a745]"
                        : "text-black dark:text-white hover:bg-black/5 hover:text-[#28a745]"
                    } ${!showLabels ? "w-10 min-w-10 mx-auto justify-center px-0" : "w-full pl-6"}`}
                  >
                    <span
                      className={`shrink-0 text-sm font-medium ${
                        active ? "text-[#28a745] opacity-100" : "text-black/70 dark:text-white/70"
                      }`}
                      aria-hidden
                    >
                      →
                    </span>
                    {showLabels && (
                      <span className="min-w-0 truncate whitespace-nowrap">
                        {link.label}
                      </span>
                    )}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>

        {/* Vendors section */}
        <button
          type="button"
          onClick={handleToggleVendors}
          className={`order-[60] flex flex-nowrap items-center gap-2 rounded-md text-left transition-all duration-200 ease-out origin-left hover:scale-[1.03] ${
            !showLabels && isInVendorsSection
              ? "mx-auto aspect-square w-10 justify-center bg-black/5 p-0"
              : !showLabels
                ? "w-full justify-center px-2 py-2 hover:bg-black/5"
                : isInVendorsSection
                  ? "w-full justify-between bg-black/5 px-3 py-2"
                  : "w-full justify-between px-3 py-2 hover:bg-black/5"
          }`}
        >
          <span
            className={`flex min-w-0 flex-1 flex-nowrap items-center gap-3 overflow-hidden ${
              !showLabels ? "justify-center" : ""
            }`}
          >
            <span className="flex h-8 w-8 shrink-0 items-center justify-center">
              <FiTruck
                size={20}
                className={`shrink-0 ${isInVendorsSection ? "text-[#28a745]" : "text-black dark:text-white"} group-hover:text-[#28a745]`}
              />
            </span>
            {showLabels && (
              <span
                className={`min-w-0 truncate whitespace-nowrap font-medium ${
                  isInVendorsSection ? "text-[#28a745]" : "text-black dark:text-white"
                } group-hover:text-[#28a745]`}
              >
                Vendors
              </span>
            )}
          </span>
          {showLabels && (
            <span
              className={`flex h-8 w-8 shrink-0 items-center justify-center ${
                isInVendorsSection ? "text-[#28a745]" : "text-black dark:text-white"
              } group-hover:text-[#28a745]`}
            >
              <span
                className={`inline-flex transition-transform duration-200 ease-out ${
                  vendorsOpen ? "rotate-90" : "rotate-0"
                }`}
              >
                <FiChevronRight size={18} />
              </span>
            </span>
          )}
        </button>

        <div
          className={`order-[61] transition-opacity duration-300 ease-in-out ${
            vendorsOpen ? "opacity-100" : "opacity-0 hidden"
          }`}
        >
          <ul className="space-y-0.5 pt-0.5">
            {vendorLinks.map((link) => {
              const active = pathname === link.href || pathname === link.href + "/";
              return (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className={`flex flex-nowrap items-center gap-2 overflow-hidden rounded-md px-3 py-1.5 text-base transition-all duration-200 ease-out origin-left hover:scale-[1.03] ${
                      active
                        ? "bg-black/5 text-[#28a745]"
                        : "text-black dark:text-white hover:bg-black/5 hover:text-[#28a745]"
                    } ${!showLabels ? "w-10 min-w-10 mx-auto justify-center px-0" : "w-full pl-6"}`}
                  >
                    <span
                      className={`shrink-0 text-sm font-medium ${
                        active ? "text-[#28a745] opacity-100" : "text-black/70 dark:text-white/70"
                      }`}
                      aria-hidden
                    >
                      →
                    </span>
                    {showLabels && (
                      <span className="min-w-0 truncate whitespace-nowrap">
                        {link.label}
                      </span>
                    )}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>

        {/* Manage Sectors - direct link */}
        <Link
          href="/dashboard/sectors"
          className={`order-[20] flex flex-nowrap items-center gap-2 rounded-md text-left transition-all duration-200 ease-out origin-left hover:scale-[1.03] ${
            !showLabels
              ? "w-full justify-center px-2 py-2 hover:bg-black/5"
              : "w-full gap-3 px-3 py-2 hover:bg-black/5"
          } ${pathname === "/dashboard/sectors" || pathname === "/dashboard/sectors/" ? "bg-black/5" : ""}`}
        >
          <span
            className={`flex min-w-0 flex-1 flex-nowrap items-center gap-3 overflow-hidden ${
              !showLabels ? "justify-center" : ""
            }`}
          >
            <span className="flex h-8 w-8 shrink-0 items-center justify-center">
              <FiLayers
                size={20}
                className={`shrink-0 ${
                  pathname === "/dashboard/sectors" || pathname === "/dashboard/sectors/"
                    ? "text-[#28a745]"
                    : "text-black dark:text-white"
                }`}
              />
            </span>
            {showLabels && (
              <span
                className={`min-w-0 truncate whitespace-nowrap font-medium ${
                  pathname === "/dashboard/sectors" || pathname === "/dashboard/sectors/"
                    ? "text-[#28a745]"
                    : "text-black dark:text-white"
                }`}
              >
                Manage Sectors
              </span>
            )}
          </span>
        </Link>

        {/* Renew Products - direct link */}
        <Link
          href="/dashboard/products/renew"
          className={`order-[90] flex flex-nowrap items-center gap-2 rounded-md text-left transition-all duration-200 ease-out origin-left hover:scale-[1.03] ${
            !showLabels
              ? "w-full justify-center px-2 py-2 hover:bg-black/5"
              : "w-full gap-3 px-3 py-2 hover:bg-black/5"
          } ${
            pathname === "/dashboard/products/renew" ||
            pathname === "/dashboard/products/renew/"
              ? "bg-black/5"
              : ""
          }`}
        >
          <span
            className={`flex min-w-0 flex-1 flex-nowrap items-center gap-3 overflow-hidden ${
              !showLabels ? "justify-center" : ""
            }`}
          >
            <span className="flex h-8 w-8 shrink-0 items-center justify-center">
              <BsHourglassSplit
                size={20}
                className={`shrink-0 ${
                  pathname === "/dashboard/products/renew" ||
                  pathname === "/dashboard/products/renew/"
                    ? "text-[#28a745]"
                    : "text-black dark:text-white"
                }`}
              />
            </span>
            {showLabels && (
              <span
                className={`min-w-0 truncate whitespace-nowrap font-medium ${
                  pathname === "/dashboard/products/renew" ||
                  pathname === "/dashboard/products/renew/"
                    ? "text-[#28a745]"
                    : "text-black dark:text-white"
                }`}
              >
                Renew Products
              </span>
            )}
          </span>
        </Link>

        {/* Product Exports - direct link */}
        <Link
          href="/dashboard/product-exports"
          className={`order-[100] flex flex-nowrap items-center gap-2 rounded-md text-left transition-all duration-200 ease-out origin-left hover:scale-[1.03] ${
            !showLabels
              ? "w-full justify-center px-2 py-2 hover:bg-black/5"
              : "w-full gap-3 px-3 py-2 hover:bg-black/5"
          } ${
            pathname === "/dashboard/product-exports" ||
            pathname === "/dashboard/product-exports/"
              ? "bg-black/5"
              : ""
          }`}
        >
          <span
            className={`flex min-w-0 flex-1 flex-nowrap items-center gap-3 overflow-hidden ${
              !showLabels ? "justify-center" : ""
            }`}
          >
            <span className="flex h-8 w-8 shrink-0 items-center justify-center">
              <FiDownload
                size={20}
                className={`shrink-0 ${
                  pathname === "/dashboard/product-exports" ||
                  pathname === "/dashboard/product-exports/"
                    ? "text-[#28a745]"
                    : "text-black dark:text-white"
                }`}
              />
            </span>
            {showLabels && (
              <span
                className={`min-w-0 truncate whitespace-nowrap font-medium ${
                  pathname === "/dashboard/product-exports" ||
                  pathname === "/dashboard/product-exports/"
                    ? "text-[#28a745]"
                    : "text-black dark:text-white"
                }`}
              >
                Product Exports
              </span>
            )}
          </span>
        </Link>

        {/* CMS - grouped content pages */}
        <button
          type="button"
          onClick={handleToggleCms}
          className={`order-[108] flex flex-nowrap items-center gap-2 rounded-md text-left transition-all duration-200 ease-out origin-left hover:scale-[1.03] ${
            !showLabels && isInCmsSection
              ? "mx-auto aspect-square w-10 justify-center bg-black/5 p-0"
              : !showLabels
                ? "w-full justify-center px-2 py-2 hover:bg-black/5"
                : isInCmsSection
                  ? "w-full justify-between bg-black/5 px-3 py-2"
                  : "w-full justify-between px-3 py-2 hover:bg-black/5"
          }`}
        >
          <span
            className={`flex min-w-0 flex-1 flex-nowrap items-center gap-3 overflow-hidden ${
              !showLabels ? "justify-center" : ""
            }`}
          >
            <span className="flex h-8 w-8 shrink-0 items-center justify-center">
              <FiLayout
                size={20}
                className={`shrink-0 ${isInCmsSection ? "text-[#28a745]" : "text-black dark:text-white"}`}
              />
            </span>
            {showLabels && (
              <span
                className={`min-w-0 truncate whitespace-nowrap font-medium ${
                  isInCmsSection ? "text-[#28a745]" : "text-black dark:text-white"
                }`}
              >
                CMS
              </span>
            )}
          </span>
          {showLabels && (
            <span
              className={`flex h-6 w-6 shrink-0 items-center justify-center ${
                isInCmsSection ? "text-[#28a745]" : "text-black dark:text-white"
              }`}
            >
              <span
                className={`inline-flex transition-transform duration-200 ease-out ${
                  cmsOpen ? "rotate-90" : "rotate-0"
                }`}
              >
                <FiChevronRight size={16} />
              </span>
            </span>
          )}
        </button>
        <div
          className={`order-[109] transition-opacity duration-300 ease-in-out ${
            cmsOpen ? "opacity-100" : "opacity-0 hidden"
          }`}
        >
          <ul className="space-y-0.5 pt-0.5">
            {cmsLinks.map((link) => {
              const active = pathname === link.href || pathname === link.href + "/";
              return (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    onClick={handleNavSelection}
                    className={`flex flex-nowrap items-center gap-2 overflow-hidden rounded-md px-3 py-1.5 text-base transition-all duration-200 ease-out origin-left hover:scale-[1.03] ${
                      active
                        ? "bg-black/5 text-[#28a745]"
                        : "text-black dark:text-white hover:bg-black/5 hover:text-[#28a745]"
                    } ${!showLabels ? "w-10 min-w-10 mx-auto justify-center px-0" : "w-full pl-6"}`}
                  >
                    <span
                      className={`shrink-0 text-sm font-medium ${
                        active ? "text-[#28a745] opacity-100" : "text-black/70 dark:text-white/70"
                      }`}
                      aria-hidden
                    >
                      →
                    </span>
                    {showLabels && <span className="min-w-0 truncate whitespace-nowrap">{link.label}</span>}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>

        {/* Category - direct link */}
        <Link
          href="/dashboard/category"
          className={`order-[10] flex flex-nowrap items-center gap-2 rounded-md text-left transition-all duration-200 ease-out origin-left hover:scale-[1.03] ${
            !showLabels
              ? "w-full justify-center px-2 py-2 hover:bg-black/5"
              : "w-full gap-3 px-3 py-2 hover:bg-black/5"
          } ${pathname === "/dashboard/category" || pathname === "/dashboard/category/" ? "bg-black/5" : ""}`}
        >
          <span
            className={`flex min-w-0 flex-1 flex-nowrap items-center gap-3 overflow-hidden ${
              !showLabels ? "justify-center" : ""
            }`}
          >
            <span className="flex h-8 w-8 shrink-0 items-center justify-center">
              <FiTag
                size={20}
                className={`shrink-0 ${
                  pathname === "/dashboard/category" || pathname === "/dashboard/category/"
                    ? "text-[#28a745]"
                    : "text-black dark:text-white"
                }`}
              />
            </span>
            {showLabels && (
              <span
                className={`min-w-0 truncate whitespace-nowrap font-medium ${
                  pathname === "/dashboard/category" || pathname === "/dashboard/category/"
                    ? "text-[#28a745]"
                    : "text-black dark:text-white"
                }`}
              >
                Category
              </span>
            )}
          </span>
        </Link>

        {/* Manage Standards - direct link */}
        <Link
          href="/dashboard/manage-standards"
          className={`order-[30] flex flex-nowrap items-center gap-2 rounded-md text-left transition-all duration-200 ease-out origin-left hover:scale-[1.03] ${
            !showLabels
              ? "w-full justify-center px-2 py-2 hover:bg-black/5"
              : "w-full gap-3 px-3 py-2 hover:bg-black/5"
          } ${
            pathname === "/dashboard/manage-standards" ||
            pathname === "/dashboard/manage-standards/"
              ? "bg-black/5"
              : ""
          }`}
        >
          <span
            className={`flex min-w-0 flex-1 flex-nowrap items-center gap-3 overflow-hidden ${
              !showLabels ? "justify-center" : ""
            }`}
          >
            <span className="flex h-8 w-8 shrink-0 items-center justify-center">
              <FiFileText
                size={20}
                className={`shrink-0 ${
                  pathname === "/dashboard/manage-standards" ||
                  pathname === "/dashboard/manage-standards/"
                    ? "text-[#28a745]"
                    : "text-black dark:text-white"
                }`}
              />
            </span>
            {showLabels && (
              <span
                className={`min-w-0 truncate whitespace-nowrap font-medium ${
                  pathname === "/dashboard/manage-standards" ||
                  pathname === "/dashboard/manage-standards/"
                    ? "text-[#28a745]"
                    : "text-black dark:text-white"
                }`}
              >
                Manage Standards
              </span>
            )}
          </span>
        </Link>

        {/* Payment History - direct link */}
        <Link
          href="/dashboard/payment-history"
          className={`order-[80] flex flex-nowrap items-center gap-2 rounded-md text-left transition-all duration-200 ease-out origin-left hover:scale-[1.03] ${
            !showLabels
              ? "w-full justify-center px-2 py-2 hover:bg-black/5"
              : "w-full gap-3 px-3 py-2 hover:bg-black/5"
          } ${
            pathname === "/dashboard/payment-history" ||
            pathname === "/dashboard/payment-history/"
              ? "bg-black/5"
              : ""
          }`}
        >
          <span
            className={`flex min-w-0 flex-1 flex-nowrap items-center gap-3 overflow-hidden ${
              !showLabels ? "justify-center" : ""
            }`}
          >
            <span className="flex h-8 w-8 shrink-0 items-center justify-center">
              <FiCreditCard
                size={20}
                className={`shrink-0 ${
                  pathname === "/dashboard/payment-history" ||
                  pathname === "/dashboard/payment-history/"
                    ? "text-[#28a745]"
                    : "text-black dark:text-white"
                }`}
              />
            </span>
            {showLabels && (
              <span
                className={`min-w-0 truncate whitespace-nowrap font-medium ${
                  pathname === "/dashboard/payment-history" ||
                  pathname === "/dashboard/payment-history/"
                    ? "text-[#28a745]"
                    : "text-black dark:text-white"
                }`}
              >
                Payment History
              </span>
            )}
          </span>
        </Link>

        {/* Requests - direct link */}
        <Link
          href="/dashboard/requests"
          className={`order-[85] flex flex-nowrap items-center gap-2 rounded-md text-left transition-all duration-200 ease-out origin-left hover:scale-[1.03] ${
            !showLabels
              ? "w-full justify-center px-2 py-2 hover:bg-black/5"
              : "w-full gap-3 px-3 py-2 hover:bg-black/5"
          } ${
            pathname === "/dashboard/requests" ||
            pathname === "/dashboard/requests/"
              ? "bg-black/5"
              : ""
          }`}
        >
          <span
            className={`flex min-w-0 flex-1 flex-nowrap items-center gap-3 overflow-hidden ${
              !showLabels ? "justify-center" : ""
            }`}
          >
            <span className="flex h-8 w-8 shrink-0 items-center justify-center">
              <FiFileText
                size={20}
                className={`shrink-0 ${
                  pathname === "/dashboard/requests" ||
                  pathname === "/dashboard/requests/"
                    ? "text-[#28a745]"
                    : "text-black dark:text-white"
                }`}
              />
            </span>
            {showLabels && (
              <span
                className={`min-w-0 truncate whitespace-nowrap font-medium ${
                  pathname === "/dashboard/requests" ||
                  pathname === "/dashboard/requests/"
                    ? "text-[#28a745]"
                    : "text-black dark:text-white"
                }`}
              >
                Request
              </span>
            )}
          </span>
        </Link>

        {/* Removed: Upload Offline Products, Manufacturers */}
      </nav>

      {/* Footer (fixed, not scrollable) */}
      <div className="border-t border-black/10 p-3 dark:border-white/10">
        <Link
          href="/login"
            onClick={handleNavSelection}
          className={`flex flex-nowrap items-center gap-2 rounded-xl text-left transition-colors ${
            !showLabels
              ? "mx-auto h-11 w-11 justify-center px-0"
              : "w-full gap-3 px-2.5 py-2 hover:bg-black/5"
          } text-[#0b1a12] hover:bg-black/5 hover:text-[#28a745] dark:text-[#e8f3eb] dark:hover:bg-white/10 dark:hover:text-[#7ee2a8]`}
        >
          <span
            className={`flex min-w-0 flex-1 flex-nowrap items-center gap-3 overflow-hidden ${
              !showLabels ? "justify-center" : ""
            }`}
          >
            <span className="flex h-8 w-8 shrink-0 items-center justify-center">
              <FiLogOut
                size={20}
                className="text-[#1b2b22] dark:text-[#d7eadb]"
              />
            </span>
            {showLabels && (
              <span className="min-w-0 truncate whitespace-nowrap font-medium">
                Logout
              </span>
            )}
          </span>
        </Link>
      </div>
    </aside>
  );
}
