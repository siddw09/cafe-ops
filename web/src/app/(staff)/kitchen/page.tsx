import { protect } from "@/server/access";
import { catalogue } from "@/server/catalogue";
import { Board } from "@/features/board";
export default async function Kitchen() {
  const user = await protect("cook");
  return <Board kitchen user={user} items={(await catalogue()).items} />;
}
