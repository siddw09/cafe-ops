import { readFile } from "node:fs/promises";
import { z } from "zod";
import { supabase, local } from "@/server/access";
export async function GET(
  _: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  if (!z.uuid().safeParse(id).success)
    return new Response(null, { status: 404 });
  const file = local
    ? await readFile(".local/photos/" + id)
        .then((f) => new Uint8Array(f))
        .catch(() => null)
    : (await supabase(true).storage.from("cafe-photos").download(id)).data;
  return file
    ? new Response(file, {
        headers: {
          "Content-Type": "image/webp",
          "Cache-Control": "public,max-age=31536000,immutable",
        },
      })
    : new Response(null, { status: 404 });
}
