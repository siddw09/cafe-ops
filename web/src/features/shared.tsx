"use client";
import { useEffect, useRef } from "react";
import { Minus, Plus, X } from "lucide-react";
import { type Snapshot } from "@/lib/orders";
import { rupees } from "@/lib/model";
export function Dialog({
  children,
  title,
  close,
}: {
  children: React.ReactNode;
  title: string;
  close: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = ref.current!;
    el.showModal();
    return () => el.close();
  }, []);
  return (
    <dialog
      aria-label={title}
      ref={ref}
      onCancel={close}
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
    >
      <div className="stack">
        <div className="row">
          <h2>{title}</h2>
          <button className="circle" aria-label="Close" onClick={close}>
            <X size={19} />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}
export function Quantity({
  value,
  set,
}: {
  value: number;
  set: (n: number) => void;
}) {
  return (
    <div className="stepper">
      <button
        aria-label="Decrease quantity"
        disabled={value <= 1}
        onClick={() => set(value - 1)}
      >
        <Minus size={16} />
      </button>
      {value}
      <button
        aria-label="Increase quantity"
        disabled={value >= 20}
        onClick={() => set(value + 1)}
      >
        <Plus size={16} />
      </button>
    </div>
  );
}
export function Lines({
  lines,
  prices = false,
}: {
  lines: Snapshot[];
  prices?: boolean;
}) {
  return lines.map((l, i) => (
    <div className="line" key={i}>
      <div className="row">
        <b>
          {l.qty} × {l.name}
        </b>
        {prices && rupees(l.unit * l.qty)}
      </div>
      <small>{l.options.join(" · ")}</small>
      {l.note && <p className="note">{l.note}</p>}
    </div>
  ));
}
