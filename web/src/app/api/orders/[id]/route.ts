import { api, cookieKey } from "@/server/access";
import { db } from "@/server/db";
import { expire } from "@/server/checkout";
import { check } from "@/lib/model";
import { z } from "zod";
export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  return api(req, async () => {
    await expire();
    const receipt = (
      await db().query(
        `select id,number,label,status,lines,total,created from cafe.orders o where id=$1 and actor=$2 and source='qr'
 and exists(select 1 from cafe.sessions where digest=$2 and expires>now())`,
        [z.uuid().parse((await params).id), await cookieKey("guest")],
      )
    ).rows[0];
    check(receipt, "Receipt unavailable on this device.", 404);
    return receipt;
  });
}
