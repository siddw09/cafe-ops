import { randomUUID } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import sharp from "sharp";
import { api, local, permit, supabase } from "@/server/access";
import { check } from "@/lib/model";
export function POST(req: Request) {
  return api(req, async () => {
    await permit([]);
    const limit = 4000000;
    check(
      Number(req.headers.get("content-length")) <= limit,
      "Choose an image below 4 MB.",
    );
    const file = (await req.formData()).get("photo");
    check(
      file instanceof File &&
        file.size < limit &&
        ["image/png", "image/jpeg", "image/webp"].includes(file.type),
      "Choose a JPEG, PNG or WebP below 4 MB.",
    );
    const image = sharp(await file.arrayBuffer(), {
      limitInputPixels: 25000000,
    });
    const meta = await image.metadata().catch(() => null);
    check(
      meta && ["jpeg", "png", "webp"].includes(meta.format),
      "Invalid image.",
    );
    const bytes = await image
      .rotate()
      .resize({ width: 1800, withoutEnlargement: true })
      .webp({ quality: 86 })
      .toBuffer();
    const id = randomUUID();
    if (local) {
      await mkdir(".local/photos", { recursive: true });
      await writeFile(".local/photos/" + id, bytes);
    } else {
      const { error } = await supabase(true)
        .storage.from("cafe-photos")
        .upload(id, bytes, { contentType: "image/webp" });
      check(!error, "Unable to upload to café storage.", 503);
    }
    return { path: "/api/photos/" + id };
  });
}
