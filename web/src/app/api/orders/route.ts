import { api } from "@/server/access";
import { submit } from "@/server/checkout";
export async function POST(req: Request) {
  return api(req, async () => submit(await req.json()));
}
