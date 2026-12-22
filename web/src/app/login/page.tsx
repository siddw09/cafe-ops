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
  return (
    <main className="login">
      <Logo name={(await settings()).name} />
      <Login profiles={profiles} />
    </main>
  );
}
