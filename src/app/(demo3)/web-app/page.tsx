import { mainMeta } from "@/components/demo3/MainMeta";
import { ProductPage } from "@/components/demo3/pages/ProductPage";
import { productCopy } from "@/content/main/products";

const copy = productCopy.vi.webapp;

export const metadata = mainMeta(`${copy.name} | Aegis`, copy.lead, "vi", "webapp");

export default function Page() {
  return <ProductPage lang="vi" id="webapp" />;
}
