import { mainMeta } from "@/components/demo3/MainMeta";
import { ProductPage } from "@/components/demo3/pages/ProductPage";
import { productCopy } from "@/content/main/products";

const copy = productCopy.vi.marketing;

export const metadata = mainMeta(`${copy.name} — Aegis`, copy.lead, "vi", "marketing");

export default function Page() {
  return <ProductPage lang="vi" id="marketing" />;
}
