import { mainMeta } from "@/components/demo3/MainMeta";
import { AboutPage } from "@/components/demo3/pages/AboutPage";
import { getMain } from "@/content/main";

const { about } = getMain("en");

export const metadata = mainMeta(`${about.title} | Aegis`, about.statement, "en", "about");

export default function Page() {
  return <AboutPage lang="en" />;
}
