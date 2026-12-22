import { local, protect } from "@/server/access";
import { db } from "@/server/db";
import { Team } from "@/features/team";
export default async function StaffPage() {
  await protect();
  return (
    <Team
      local={local}
      people={
        (await db().query("select * from cafe.staff order by active desc,name"))
          .rows
      }
    />
  );
}
