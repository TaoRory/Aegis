import { mainMeta } from "@/components/demo3/MainMeta";
import { ToolsHubPage } from "@/components/demo3/pages/ToolsHubPage";
import { hubCopy } from "@/content/main/tools/hub";

const copy = hubCopy.en;

export const metadata = mainMeta(copy.metaTitle, copy.lead, "en", "tools");

export default function Page() {
  return <ToolsHubPage lang="en" />;
}
