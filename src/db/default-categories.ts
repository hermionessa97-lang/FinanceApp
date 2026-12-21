type Seed = { name: string; color: string; icon: string; isSubscription?: boolean };

export const EXPENSE_CATEGORIES: Seed[] = [
  { name: "Housing", color: "#6366f1", icon: "home" },
  { name: "Utilities & Bills", color: "#0ea5e9", icon: "zap" },
  { name: "Groceries", color: "#10b981", icon: "shopping-cart" },
  { name: "Dining & Coffee", color: "#f59e0b", icon: "utensils" },
  { name: "Subscriptions & Digital", color: "#8b5cf6", icon: "repeat", isSubscription: true },
  { name: "Transportation", color: "#3b82f6", icon: "car" },
  { name: "Health & Wellness", color: "#ef4444", icon: "heart-pulse" },
  { name: "Shopping & Personal Care", color: "#ec4899", icon: "shopping-bag" },
  { name: "Entertainment & Leisure", color: "#14b8a6", icon: "gamepad-2" },
  { name: "Travel", color: "#06b6d4", icon: "plane" },
  { name: "Education", color: "#84cc16", icon: "graduation-cap" },
  { name: "Gifts & Donations", color: "#f97316", icon: "gift" },
  { name: "Financial & Debt", color: "#64748b", icon: "landmark" },
  { name: "Other / Misc", color: "#94a3b8", icon: "more-horizontal" },
];

export const INCOME_CATEGORIES: Seed[] = [
  { name: "Salary / Wages", color: "#16a34a", icon: "briefcase" },
  { name: "Freelance / Side Income", color: "#059669", icon: "laptop" },
  { name: "Dividends", color: "#0d9488", icon: "trending-up" },
  { name: "Interest", color: "#0284c7", icon: "percent" },
  { name: "Bonus / Commission", color: "#65a30d", icon: "award" },
  { name: "Refunds & Cashback", color: "#22c55e", icon: "rotate-ccw" },
  { name: "Gifts / Other Income", color: "#4ade80", icon: "wallet" },
];
