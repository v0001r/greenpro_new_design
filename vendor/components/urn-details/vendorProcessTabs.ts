import {
  Eye,
  CreditCard,
  Package,
  Zap,
  Droplets,
  Factory,
  Recycle,
  Leaf,
  Award,
  Lightbulb,
  MapPin,
  type LucideIcon,
} from 'lucide-react';

export type VendorProcessTab = {
  id: string;
  label: string;
  icon: LucideIcon;
};

export const vendorProcessTabs: VendorProcessTab[] = [
  { id: 'quick-view', label: 'Quick View', icon: Eye },
  { id: 'payment', label: 'Payment', icon: CreditCard },
  { id: 'product-design', label: 'Product Design', icon: Package },
  { id: 'product-performance', label: 'Product Performance', icon: Zap },
  { id: 'raw-materials', label: 'Raw Materials', icon: Droplets },
  { id: 'manufacturing-process', label: 'Manufacturing Process', icon: Factory },
  { id: 'waste-management', label: 'Waste Management', icon: Recycle },
  { id: 'life-cycle-approach', label: 'Life Cycle Approach', icon: Leaf },
  { id: 'product-stewardship', label: 'Product Stewardship', icon: Award },
  { id: 'innovation', label: 'Innovation', icon: Lightbulb },
  { id: 'site-visits', label: 'Site Visits', icon: MapPin },
];
