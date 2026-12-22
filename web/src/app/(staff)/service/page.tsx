import { protect } from "@/server/access";
import { Board } from "@/features/board";
export default async function Service({
  searchParams,
}: {
  searchParams: Promise<{ sent?: string }>;
}) {
  return (
    <Board user={await protect("waiter")} sent={(await searchParams).sent} />
  );
}
