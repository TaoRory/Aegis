import { mainMeta } from "@/components/demo3/MainMeta";
import { ProductPage } from "@/components/demo3/pages/ProductPage";
import { productCopy } from "@/content/main/products";

const copy = productCopy.en.webapp;

export const metadata = mainMeta(`${copy.name} | Aegis`, copy.lead, "en", "webapp");

export default function Page() {
  return <ProductPage lang="en" id="webapp" />;
}
