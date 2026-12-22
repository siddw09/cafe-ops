import { local } from "@/server/access";
import { settings } from "@/server/catalogue";
import { db } from "@/server/db";
import { Login } from "@/features/staff";
import { Logo } from "@/features/storefront";
import "../staff.css";
export const dynamic = "force-dynamic";
export default async function Page() {
  const profiles = local
    ? (
        await db().query(
          "select * from cafe.staff where active order by role='owner' desc,role desc,name",
        )
      ).rows
    : undefined;
  const sample = local
    ? (
        await db().query(
          "select code,label from cafe.tables where enabled order by label='Table 6' desc,label limit 1",
        )
      ).rows[0]
    : undefined;
  return (
    <main className="login">
      <Logo name={(await settings()).name} />
      <Login profiles={profiles} />
      {sample && (
        <a href={"/t/" + sample.code} className="chip">
          Try guest ordering at {sample.label} →
        </a>
      )}
    </main>
  );
}
