"use client";
import Image from "next/image";
import { useState } from "react";
export function Photo({
  label,
  src,
  set,
}: {
  label: string;
  src: string;
  set: (url: string) => void;
}) {
  const [note, status] = useState("");
  return (
    <div className="stack">
      {src && (
        <Image
          className="rounded-xl object-cover h-28"
          alt={label}
          src={src}
          width={190}
          height={110}
          unoptimized
        />
      )}
      <label>
        {label}
        <input
          type="file"
          accept="image/png,image/jpeg,image/webp"
          onChange={async (e) => {
            const file = e.target.files?.[0];
            if (!file) return;
            const data = new FormData();
            data.set("photo", file);
            status("Uploading…");
            try {
              const r = await fetch("/api/admin/photos", {
                method: "POST",
                body: data,
              });
              const result = await r.json();
              if (!r.ok) throw Error(result.error);
              set(result.path);
              status("Photo uploaded. Save to apply.");
            } catch (e) {
              status((e as Error).message);
            }
          }}
        />
      </label>
      {note && <small role="status">{note}</small>}
      {src && (
        <button className="subtle w-fit" type="button" onClick={() => set("")}>
          Remove photo
        </button>
      )}
    </div>
  );
}
