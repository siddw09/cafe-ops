import { protect } from "@/server/access";
import { settings } from "@/server/catalogue";
import { SiteEditor } from "@/features/site-editor";
export default async function SitePage() {
  await protect();
  return <SiteEditor site={await settings()} />;
}
