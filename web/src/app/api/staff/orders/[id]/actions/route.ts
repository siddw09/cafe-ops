import { api } from "@/server/access";
import { update } from "@/server/queue";
export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  return api(req, async () => update((await params).id, await req.json()));
}
