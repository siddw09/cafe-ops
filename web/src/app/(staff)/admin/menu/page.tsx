import { protect } from "@/server/access";
import { catalogue } from "@/server/catalogue";
import { MenuEditor } from "@/features/menu-editor";
export default async function Page() {
  await protect();
  return <MenuEditor {...await catalogue(true)} />;
}
