import { mainMeta } from "@/components/demo3/MainMeta";
import { HomePage } from "@/components/demo3/pages/HomePage";
import { homeCopy } from "@/content/main/home";

const { hero } = homeCopy.en;

export const metadata = mainMeta(`Aegis — ${hero.h1.join(" ")}`, hero.lead, "en", "home");

export default function Page() {
  return <HomePage lang="en" />;
}
