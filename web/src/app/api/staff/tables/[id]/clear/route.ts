import { api } from "@/server/access";
import { clear } from "@/server/queue";
export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  return api(req, async () => clear((await params).id, await req.json()));
}
