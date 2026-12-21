import { ArrowLeftRight, ChartPie, LayoutDashboard, Repeat, Settings } from "lucide-react";

export const NAV_ITEMS = [
  { href: "/", label: "Dashboard", icon: LayoutDashboard },
  { href: "/transactions", label: "Transactions", icon: ArrowLeftRight },
  { href: "/recurring", label: "Recurring", icon: Repeat },
  { href: "/portfolio", label: "Portfolio", icon: ChartPie },
  { href: "/settings", label: "Settings", icon: Settings },
];
