import { notFound } from "next/navigation";

import { mainMeta } from "@/components/demo3/MainMeta";
import { ToolPage } from "@/components/demo3/pages/ToolPage";
import { isLive } from "@/content/main/shell";
import { hubCopy } from "@/content/main/tools/hub";

const entry = hubCopy.en.tools.tech;

export const metadata = mainMeta(`${entry.name} | Aegis`, entry.lead, "en", "toolTech");

/** Công cụ chưa mở (khoá chưa có trong SITE_LIVE) thì trang trả 404 */
export default function Page() {
  if (!isLive("toolTech")) notFound();
  return <ToolPage lang="en" tool="tech" />;
}
