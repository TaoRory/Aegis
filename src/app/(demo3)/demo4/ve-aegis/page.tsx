import { mainMeta } from "@/components/demo3/MainMeta";
import { AboutPage } from "@/components/demo3/pages/AboutPage";
import { getMain } from "@/content/main";

const { about } = getMain("vi");

export const metadata = mainMeta(`${about.title} — Aegis`, about.statement, "vi", "about");

export default function Page() {
  return <AboutPage lang="vi" />;
}
