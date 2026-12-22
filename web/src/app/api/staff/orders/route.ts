import { api } from "@/server/access";
import { queue } from "@/server/queue";
export function GET(req: Request) {
  return api(req, queue);
}
