"use client";
import Image from "next/image";
import { useState } from "react";
import { rupees, type Item } from "@/lib/model";
import { price, type Line, type Snapshot } from "@/lib/orders";
import { Dialog, Quantity } from "./shared";
export function Picker({
  item,
  edit,
  close,
  save,
}: {
  item: Item;
  edit?: Line;
  close: () => void;
  save: (l: Snapshot) => void;
}) {
  const [qty, setQty] = useState(edit?.qty || 1),
    [note, setNote] = useState(edit?.note || "");
  const [choices, set] = useState(
    item.groups.map((g, i) =>
      edit?.revision === item.revision ? edit.choices[i] : g.required ? 0 : -1,
    ),
  );
  const line = item.sold
    ? null
    : price(item, { qty, note, choices, id: item.id, revision: item.revision });
  return (
    <Dialog title={item.name} close={close}>
      {item.photo && (
        <Image
          className="picker-photo"
          alt=""
          src={item.photo}
          unoptimized
          width={410}
          height={220}
        />
      )}
      <div>
        <p>{item.description}</p>
        <small>
          {item.tags.join(" · ")}
          {item.allergens ? " · Contains " + item.allergens : ""}
        </small>
      </div>
      {line ? (
        <>
          {item.groups.map((g, i) => (
            <fieldset key={i}>
              <legend className="mb-2">
                {g.name}
                {g.required ? " · Required" : ""}
              </legend>
              <div className="tools">
                {g.choices.map((o, n) => (
                  <button
                    className="chip"
                    key={n}
                    aria-pressed={n === choices[i]}
                    onClick={() =>
                      set(
                        choices.map((x, j) =>
                          i === j ? (x === n && !g.required ? -1 : n) : x,
                        ),
                      )
                    }
                  >
                    {o.name}
                    {o.price > 0 ? " +" + rupees(o.price) : ""}
                  </button>
                ))}
              </div>
            </fieldset>
          ))}
          <label>
            Preparation note
            <textarea
              value={note}
              placeholder="e.g. Less ice"
              rows={2}
              maxLength={160}
              onChange={(e) => setNote(e.target.value)}
            />
          </label>
          <div className="row">
            <Quantity value={qty} set={setQty} />
            <button className="pill" onClick={() => save(line)}>
              {edit ? "Update" : "Add to cart"} · {rupees(line.unit * qty)}
            </button>
          </div>
        </>
      ) : (
        <p className="hint">Sold out · {rupees(item.price)}</p>
      )}
    </Dialog>
  );
}
