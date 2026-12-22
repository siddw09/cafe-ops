"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import {
  LogOut,
  ChevronRight,
  ChefHat,
  ConciergeBell,
  Store,
} from "lucide-react";
import { call } from "@/lib/http";
import { type Staff } from "@/lib/model";
import { Logo } from "./storefront";
export type Profile = Staff & { email: string; active: boolean };
export function Login({ profiles }: { profiles?: Profile[] }) {
  const [error, set] = useState(""),
    [busy, lock] = useState(false);
  const router = useRouter();
  async function login(email: string, password = "") {
    lock(true);
    try {
      const r = await call<{ path: string }>("/api/session", {
        email,
        password,
      });
      router.replace(r.path);
      router.refresh();
    } catch (e) {
      set((e as Error).message);
      lock(false);
    }
  }
  return (
    <div className="panel stack">
      <h1>Staff sign in</h1>
      {error && <p className="warn">{error}</p>}
      {profiles ? (
        <>
          <p className="muted">Local café · Choose a test account</p>
          {profiles.map((p) => {
            const Icon =
              p.role === "cook"
                ? ChefHat
                : p.role === "owner"
                  ? Store
                  : ConciergeBell;
            return (
              <button
                disabled={busy}
                className="row signin"
                key={p.id}
                onClick={() => login(p.email)}
              >
                <span className="tools">
                  <Icon color="var(--accent)" size={20} />
                  {p.name} · {p.role}
                </span>
                <ChevronRight size={18} />
              </button>
            );
          })}
        </>
      ) : (
        <form
          className="stack"
          onSubmit={(e) => {
            e.preventDefault();
            const data = new FormData(e.currentTarget);
            login(String(data.get("email")), String(data.get("password")));
          }}
        >
          <label>
            Email
            <input type="email" name="email" required autoComplete="email" />
          </label>
          <label>
            Password
            <input
              type="password"
              name="password"
              required
              autoComplete="current-password"
            />
          </label>
          <button disabled={busy} className="pill">
            Sign in
          </button>
        </form>
      )}
    </div>
  );
}
export function StaffNav({ user, name }: { user: Staff; name: string }) {
  const pathname = usePathname(),
    router = useRouter();
  const [error, set] = useState("");
  const links =
    user.role === "owner"
      ? {
          Overview: "/admin",
          Menu: "/admin/menu",
          Website: "/admin/site",
          Tables: "/admin/tables",
          Staff: "/admin/staff",
          Orders: "/admin/orders",
          Kitchen: "/kitchen",
          Service: "/service",
        }
      : user.role === "cook"
        ? { Kitchen: "/kitchen" }
        : { Service: "/service", "New order": "/service/new" };
  return (
    <>
      <header className="staff-head">
        <div className="row">
          <Logo name={name} />
          <div className="tools">
            <span>
              {user.name} · {user.role}
            </span>
            <button
              className="circle"
              aria-label="Sign out"
              onClick={async () => {
                try {
                  await call("/api/session", undefined, "DELETE");
                  router.replace("/login");
                  router.refresh();
                } catch (e) {
                  set((e as Error).message);
                }
              }}
            >
              <LogOut size={17} />
            </button>
          </div>
        </div>
        {error && <p role="alert">{error}</p>}
        <nav className="tools">
          {Object.entries(links).map(([name, url]) => (
            <Link
              key={url}
              className={"chip " + (pathname === url ? "active" : "")}
              href={url}
            >
              {name}
            </Link>
          ))}
        </nav>
      </header>
    </>
  );
}
