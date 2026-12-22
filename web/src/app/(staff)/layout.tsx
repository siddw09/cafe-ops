export const dynamic = "force-dynamic";
import { protect } from "@/server/access";
import { settings } from "@/server/catalogue";
import { StaffNav } from "@/features/staff";
import "../staff.css";
export const metadata = { robots: { index: false, follow: false } };
export default async function Layout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await protect("cook", "waiter");
  return (
    <>
      <StaffNav user={user} name={(await settings()).name} />
      <main className="desk">{children}</main>
    </>
  );
}
