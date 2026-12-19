import "server-only";
import { todayISO } from "@/lib/domain/dates";
import type { Profile } from "@/lib/auth/session";

export const userToday = (profile: Pick<Profile, "timezone">) => todayISO(profile.timezone || "Europe/Madrid");
