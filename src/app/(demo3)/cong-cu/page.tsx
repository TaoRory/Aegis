import { mainMeta } from "@/components/demo3/MainMeta";
import { ToolsHubPage } from "@/components/demo3/pages/ToolsHubPage";
import { hubCopy } from "@/content/main/tools/hub";

const copy = hubCopy.vi;

export const metadata = mainMeta(copy.metaTitle, copy.lead, "vi", "tools");

export default function Page() {
  return <ToolsHubPage lang="vi" />;
}
