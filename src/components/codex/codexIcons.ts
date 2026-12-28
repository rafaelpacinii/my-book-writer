import {
  Building2, Cpu, Flame, Gem, Landmark, Languages,
  MapPin, Shield, Sparkles, UserRound, Users, WandSparkles,
  type LucideIcon,
} from "lucide-react";

const iconMap: Record<string, LucideIcon> = {
  "user-round": UserRound,
  "map-pin": MapPin,
  "building-2": Building2,
  users: Users,
  landmark: Landmark,
  flame: Flame,
  languages: Languages,
  gem: Gem,
  "wand-sparkles": WandSparkles,
  cpu: Cpu,
  sparkles: Sparkles,
  shield: Shield,
};

export const codexIconChoices = Object.keys(iconMap);

export function getCodexTypeIcon(name?: string | null): LucideIcon {
  if (!name) return Sparkles;
  return iconMap[name] ?? Sparkles;
}
