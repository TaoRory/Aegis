import { mainMeta } from "@/components/demo3/MainMeta";
import { ContactPage } from "@/components/demo3/pages/ContactPage";
import { contactCopy } from "@/content/main/pages";

export const metadata = mainMeta(`${contactCopy.vi.title} | Aegis`, contactCopy.vi.lead, "vi", "contact");

export default function Page() {
  return <ContactPage lang="vi" />;
}
