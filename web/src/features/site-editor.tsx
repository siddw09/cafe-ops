"use client";
import { useState } from "react";
import { type Site, days } from "@/lib/model";
import { useSave } from "./owner";
import { Photo } from "./photo";
function Hours({ value, set }: { value: string; set: (time: string) => void }) {
  const [a, b] = value.split("-");
  return (
    <div className="tools">
      <label>
        <input
          type="checkbox"
          checked={value === "Closed"}
          onChange={(e) => set(e.target.checked ? "Closed" : "07:00-22:00")}
        />{" "}
        Closed
      </label>
      {b && (
        <>
          <input
            aria-label="Opening time"
            type="time"
            value={a}
            onChange={(e) => {
              if (e.target.value) set(e.target.value + "-" + b);
            }}
          />{" "}
          to
          <input
            aria-label="Closing time"
            type="time"
            value={b}
            onChange={(e) => {
              if (e.target.value) set(a + "-" + e.target.value);
            }}
          />
        </>
      )}
    </div>
  );
}
export function SiteEditor({ site }: { site: Site }) {
  const { save, message, busy } = useSave("settings");
  const [v, set] = useState(site),
    [date, pick] = useState("");
  const patch = (p: Partial<Site>) => set((prev) => ({ ...prev, ...p }));
  const fields = {
    name: "Café name",
    headline: "Headline",
    tagline: "Second line",
    description: "Introduction",
    story: "Our story",
    location: "Neighbourhood",
    address: "Address for directions",
    phone: "Phone",
    instagram: "Instagram username",
  };
  return (
    <div className="stack">
      <div className="row">
        <h1>Website</h1>
        <button
          disabled={busy}
          className="pill"
          onClick={() => {
            const data: Partial<Site> = { ...v };
            delete data.ordering;
            void save(data);
          }}
        >
          Save website
        </button>
      </div>
      {message}
      <div className="duo">
        <div className="stack panel">
          <h2>About the café</h2>
          {(Object.keys(fields) as (keyof typeof fields)[]).map((k) => (
            <label key={k}>
              {fields[k]}
              {k === "story" || k === "description" ? (
                <textarea
                  rows={k === "story" ? 5 : 2}
                  value={v[k]}
                  onChange={(e) => patch({ [k]: e.target.value })}
                />
              ) : (
                <input
                  value={v[k]}
                  onChange={(e) => patch({ [k]: e.target.value })}
                />
              )}
            </label>
          ))}
          <Photo
            label="Hero photo"
            src={v.hero}
            set={(hero) => patch({ hero })}
          />
          <Photo
            label="Interior photo"
            src={v.interior}
            set={(interior) => patch({ interior })}
          />
        </div>
        <div className="stack panel">
          <h2>Opening hours</h2>
          <small>Local time · Asia/Kolkata</small>
          {days.map((d, i) => (
            <div className="line" key={d}>
              <b>{d}</b>
              <Hours
                value={v.hours[i]}
                set={(s) =>
                  patch({ hours: v.hours.map((h, j) => (j === i ? s : h)) })
                }
              />
            </div>
          ))}
          <h3>Special dates</h3>
          {Object.entries(v.exceptions).map(([d, h]) => (
            <div key={d}>
              <div className="row">
                {d}
                <button
                  className="subtle"
                  onClick={() => {
                    const exceptions = { ...v.exceptions };
                    delete exceptions[d];
                    patch({ exceptions });
                  }}
                >
                  Remove
                </button>
              </div>
              <Hours
                value={h}
                set={(s) => patch({ exceptions: { ...v.exceptions, [d]: s } })}
              />
            </div>
          ))}
          <div className="tools">
            <input
              type="date"
              aria-label="Exception date"
              value={date}
              onChange={(e) => pick(e.target.value)}
            />
            <button
              disabled={!date}
              className="chip"
              onClick={() =>
                patch({ exceptions: { ...v.exceptions, [date]: "Closed" } })
              }
            >
              Add date
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
