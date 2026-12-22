import { protect } from "@/server/access";
import { catalogue, settings } from "@/server/catalogue";
import { Overview } from "@/features/overview";
export default async function Admin() {
  await protect();
  return <Overview site={await settings()} items={(await catalogue()).items} />;
}
