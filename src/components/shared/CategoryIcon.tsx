import {
  Award, Baby, BookOpen, Briefcase, Car, Coffee, Dog, Dumbbell, Gamepad2, Gift, GraduationCap,
  HeartPulse, Home, Landmark, Laptop, MoreHorizontal, Music, Percent, Plane, Repeat, RotateCcw,
  ShoppingBag, ShoppingCart, Smartphone, Tag, TrendingUp, Utensils, Wallet, Wrench, Zap,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";

export const CATEGORY_ICONS: Record<string, LucideIcon> = {
  home: Home, zap: Zap, "shopping-cart": ShoppingCart, utensils: Utensils, repeat: Repeat,
  car: Car, "heart-pulse": HeartPulse, "shopping-bag": ShoppingBag, "gamepad-2": Gamepad2,
  plane: Plane, "graduation-cap": GraduationCap, gift: Gift, landmark: Landmark,
  "more-horizontal": MoreHorizontal, briefcase: Briefcase, laptop: Laptop,
  "trending-up": TrendingUp, percent: Percent, award: Award, "rotate-ccw": RotateCcw,
  wallet: Wallet, tag: Tag, coffee: Coffee, dumbbell: Dumbbell, "book-open": BookOpen,
  music: Music, dog: Dog, baby: Baby, smartphone: Smartphone, wrench: Wrench,
};

export function CategoryIcon({ name, className }: { name: string; className?: string }) {
  const Icon = CATEGORY_ICONS[name] ?? Tag;
  return <Icon className={cn("size-3.5", className)} aria-hidden />;
}

export function CategoryChip({ name, color, icon }: { name: string; color: string; icon: string }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-xs whitespace-nowrap">
      <span style={{ color }}>
        <CategoryIcon name={icon} />
      </span>
      {name}
    </span>
  );
}
