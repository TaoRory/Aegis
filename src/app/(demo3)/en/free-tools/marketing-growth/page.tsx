import { notFound } from "next/navigation";

import { mainMeta } from "@/components/demo3/MainMeta";
import { ToolPage } from "@/components/demo3/pages/ToolPage";
import { isLive } from "@/content/main/shell";
import { hubCopy } from "@/content/main/tools/hub";

const entry = hubCopy.en.tools.plan;

export const metadata = mainMeta(`${entry.name} | Aegis`, entry.lead, "en", "toolPlan");

/** Công cụ chưa mở (khoá chưa có trong SITE_LIVE) thì trang trả 404 */
export default function Page() {
  if (!isLive("toolPlan")) notFound();
  return <ToolPage lang="en" tool="plan" />;
}
