import { notFound } from "next/navigation";
import { EXTRA_PAGE_DEFAULTS } from "@/lib/cms/page-content/extra-pages";
import ExtraPageEditor from "@/components/admin/continut/ExtraPageEditor";

export default async function AdminContinutExtraPage({ params }) {
  const { pagina } = await params;
  if (!(pagina in EXTRA_PAGE_DEFAULTS)) notFound();
  return <ExtraPageEditor pageId={pagina} />;
}
