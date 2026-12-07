import { mainMeta } from "@/components/demo3/MainMeta";
import { ContactPage } from "@/components/demo3/pages/ContactPage";
import { contactCopy } from "@/content/main/pages";

export const metadata = mainMeta(`${contactCopy.en.title} — Aegis`, contactCopy.en.lead, "en", "contact");

export default function Page() {
  return <ContactPage lang="en" />;
}
