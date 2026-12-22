"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { call } from "@/lib/http";
export function useSave(path: string) {
  const router = useRouter();
  const [error, fail] = useState(""),
    [busy, lock] = useState(false),
    [saved, set] = useState("");
  async function save(input: unknown, success?: () => void) {
    let ok = false;
    try {
      lock(true);
      fail("");
      set("");
      await call("/api/admin/" + path, input);
      ok = true;
      router.refresh();
      success?.();
      set("Changes saved");
    } catch (e) {
      fail((e as Error).message);
    } finally {
      lock(false);
    }
    return ok;
  }
  const message = error ? (
    <p role="alert" className="warn">
      {error}
    </p>
  ) : saved ? (
    <p className="hint" role="status">
      {saved}
    </p>
  ) : null;
  return { save, busy, message };
}
