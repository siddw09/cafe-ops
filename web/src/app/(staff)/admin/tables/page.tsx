import { headers } from "next/headers";
import QRCode from "qrcode";
import { db } from "@/server/db";
import { protect } from "@/server/access";
import { settings } from "@/server/catalogue";
import { Tables } from "@/features/tables";
export default async function TablesPage() {
  await protect();
  const h = await headers(),
    origin =
      process.env.APP_ORIGIN ||
      (h.get("x-forwarded-proto") || "http") + "://" + h.get("host");
  const tables = await Promise.all(
    (
      await db().query("select * from cafe.tables order by length(label),label")
    ).rows.map(async (t) => {
      const url = origin + "/t/" + t.code;
      return {
        ...t,
        url,
        qr: await QRCode.toDataURL(url, { width: 360, margin: 3 }),
      };
    }),
  );
  return <Tables name={(await settings()).name} tables={tables} />;
}
