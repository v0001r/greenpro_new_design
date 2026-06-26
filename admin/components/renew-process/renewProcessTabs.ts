import {
  Eye,
  CreditCard,
  Zap,
  Factory,
  Recycle,
  Lightbulb,
  Award,
  Ban,
  type LucideIcon,
} from "lucide-react";
import { RENEW_PROCESS_TABS, type RenewTabId } from "@/lib/renew/constants";

export type RenewProcessTab = {
  id: RenewTabId;
  label: string;
  icon: LucideIcon;
};

const RENEW_TAB_ICONS: Record<RenewTabId, LucideIcon> = {
  "quick-view": Eye,
  payment: CreditCard,
  "product-performance": Zap,
  manufacturing: Factory,
  "waste-management": Recycle,
  innovation: Lightbulb,
  "product-stewardship": Award,
  discontinue: Ban,
};

export const renewProcessTabs: RenewProcessTab[] = RENEW_PROCESS_TABS.map((tab) => ({
  id: tab.id,
  label: tab.label
    .split(" ")
    .map((w) => w.charAt(0) + w.slice(1).toLowerCase())
    .join(" "),
  icon: RENEW_TAB_ICONS[tab.id],
}));

export function getRenewProcessTabMeta(tabId: string): RenewProcessTab {
  return renewProcessTabs.find((t) => t.id === tabId) ?? renewProcessTabs[0];
}
