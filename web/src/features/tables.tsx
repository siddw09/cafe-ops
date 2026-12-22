"use client";
import { useState } from "react";
import Image from "next/image";
import { Printer } from "lucide-react";
import type { Table } from "@/lib/model";
import { useSave } from "./owner";
export function Tables({
  name,
  tables,
}: {
  name: string;
  tables: (Table & { qr: string; url: string })[];
}) {
  const { save, busy, message } = useSave("tables"),
    [label, set] = useState("");
  return (
    <div className="stack">
      <div className="row">
        <h1>Tables</h1>
        <button className="pill" onClick={() => window.print()}>
          <Printer size={16} />
          Print active cards
        </button>
      </div>
      <form
        className="tools"
        onSubmit={(e) => {
          e.preventDefault();
          void save({ action: "new", label }, () => set(""));
        }}
      >
        <input
          placeholder="Table name"
          aria-label="Table name"
          required
          maxLength={40}
          value={label}
          onChange={(e) => set(e.target.value)}
        />
        <button disabled={busy} className="chip">
          Add table
        </button>
      </form>
      {message}
      {tables[0] &&
        /^https?:\/\/(localhost|127\.0\.0\.1)/.test(tables[0].url) && (
          <p className="hint">
            Local preview only. Test links in this browser. Set the deployed
            café address before printing for guests.
          </p>
        )}
      <div className="deck print-grid">
        {tables.map((t) => (
          <section
            className={
              "panel stack text-center " + (t.enabled ? "" : "disabled-card")
            }
            key={t.id}
          >
            <div className="eyebrow justify-center">{name}</div>
            <h2>{t.label}</h2>
            {t.enabled ? (
              <>
                <Image
                  className="mx-auto"
                  alt={"QR code for " + t.label}
                  src={t.qr}
                  unoptimized
                  width={200}
                  height={200}
                />
                <b>Scan to order</b>
                <a
                  className="subtle"
                  href={t.url}
                  target="_blank"
                  rel="noreferrer"
                >
                  Test {t.label}
                </a>
              </>
            ) : (
              <p>Disabled</p>
            )}
            <div className="tools justify-center">
              <button
                disabled={busy}
                className="chip"
                onClick={() => {
                  const label = prompt("New table name", t.label);
                  if (label) void save({ action: "rename", id: t.id, label });
                }}
              >
                Rename
              </button>
              <button
                disabled={busy}
                className="chip"
                onClick={() =>
                  save({ action: "enable", id: t.id, enabled: !t.enabled })
                }
              >
                {t.enabled ? "Disable" : "Enable"}
              </button>
              <button
                disabled={busy}
                className="chip"
                onClick={() =>
                  confirm("Invalidate the old code and generate a new one?") &&
                  save({ action: "rotate", id: t.id })
                }
              >
                Rotate QR
              </button>
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
