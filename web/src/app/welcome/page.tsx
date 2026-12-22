"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { call } from "@/lib/http";
export default function Welcome() {
  const [error, set] = useState(""),
    router = useRouter();
  return (
    <form
      className="narrow stack frame"
      onSubmit={async (e) => {
        e.preventDefault();
        try {
          await call("/api/invite", {
            token: new URLSearchParams(location.hash.slice(1)).get("token"),
            password: new FormData(e.currentTarget).get("password"),
          });
          router.replace("/login");
        } catch (e) {
          set((e as Error).message);
        }
      }}
    >
      <h1>Join the team</h1>
      <label>
        Choose a password
        <input
          type="password"
          required
          minLength={12}
          name="password"
          autoComplete="new-password"
        />
      </label>
      {error && <p className="warn">{error}</p>}
      <button className="pill">Set password</button>
    </form>
  );
}
