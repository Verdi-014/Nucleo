import { BookOpen, CalendarCheck, Home, HeartPulse, User } from "lucide-react";

export const NAV_ITEMS = [
  { href: "/inicio", key: "inicio", icon: Home },
  { href: "/estudios", key: "estudios", icon: BookOpen },
  { href: "/organizacion", key: "organizacion", icon: CalendarCheck },
  { href: "/bienestar", key: "bienestar", icon: HeartPulse },
  { href: "/perfil", key: "perfil", icon: User },
] as const;
