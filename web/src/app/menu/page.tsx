export const dynamic = "force-dynamic";
import {Store} from "@/features/store"
export default async function MenuPage({
  searchParams,
}: {
  searchParams: Promise<{ item?: string; invalid?: string }>;
}) {
  const { item, invalid } = await searchParams;
  return <Store detail={item} invalid={!!invalid} />;
}
