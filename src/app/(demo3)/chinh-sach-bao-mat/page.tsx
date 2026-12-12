import { mainMeta } from "@/components/demo3/MainMeta";
import { PrivacyPage } from "@/components/demo3/pages/PrivacyPage";
import { privacyCopy } from "@/content/main/tools/privacy";

const copy = privacyCopy.vi;

export const metadata = mainMeta(copy.metaTitle, copy.lead, "vi", "privacy");

export default function Page() {
  return <PrivacyPage lang="vi" />;
}
