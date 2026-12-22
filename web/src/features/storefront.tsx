"use client";
import Image from "next/image";
import Link from "next/link";
import { useState, useSyncExternalStore } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  ArrowLeft,
  MapPin,
  ShoppingBag,
  Menu,
  X,
  Plus,
  Coffee,
} from "lucide-react";
import { type Site, type Item, type Table, rupees } from "@/lib/model";
export function Logo({ name }: { name: string }) {
  return (
    <Link href="/" className="brand">
      <Image unoptimized src="/icon.svg" alt="" width={43} height={40} />
      {name}
    </Link>
  );
}
function subscribe(cb: () => void) {
  window.addEventListener("storage", cb);
  window.addEventListener("cart", cb);
  return () => {
    window.removeEventListener("storage", cb);
    window.removeEventListener("cart", cb);
  };
}
function count() {
  try {
    return Number(localStorage.getItem("daybreak-count")) || 0;
  } catch {
    return 0;
  }
}
export function Header({
  site,
  table,
  open,
  active = "",
}: {
  site: Site;
  table: Table | null;
  open: string;
  active?: string;
}) {
  const [show, toggle] = useState(false);
  const qty = useSyncExternalStore(subscribe, count, () => 0);
  return (
    <header className="top">
      <div className="wrap head">
        <Logo name={site.name} />
        <nav className={show ? "expanded" : ""}>
          {Object.entries({
            Home: "/",
            Menu: "/menu",
            "Our story": "/#story",
            "Visit us": "/#visit",
          }).map(([label, url]) => (
            <Link
              key={url}
              href={url}
              onClick={() => toggle(false)}
              aria-current={active === url ? "page" : undefined}
            >
              {label}
            </Link>
          ))}
        </nav>
        <div className="head-end">
          <span className="status">{table?.label || open}</span>
          <Link className="pill" href="/cart">
            <ShoppingBag size={17} /> Cart <span>{qty}</span>
          </Link>
          <button
            type="button"
            className="hamburger"
            aria-expanded={show}
            aria-label="Toggle navigation"
            onClick={() => toggle(!show)}
          >
            {show ? <X /> : <Menu />}
          </button>
        </div>
      </div>
    </header>
  );
}
import { maps } from "@/lib/model";
export function Hero({ site }: { site: Site }) {
  const [slide, set] = useState(0);
  const slides = [site.hero, site.interior].filter(Boolean);
  return (
    <section className="hero">
      {slides.map((src, i) => (
        <Image
          unoptimized
          key={i}
          src={src}
          alt={i ? "Inside our café" : "Latte art in a ceramic cup"}
          fill
          priority={!i}
          style={{ opacity: i === slide ? 1 : 0 }}
        />
      ))}
      <div className="wrap relative">
        <div className="hero-copy">
          <p className="eyebrow">
            <MapPin size={16} />
            {site.location}
          </p>
          <h1>
            {site.headline}
            <br />
            <em>{site.tagline}</em>
          </h1>
          <p className="intro">{site.description}</p>
          <div className="hero-links">
            <Link className="pill sun" href="/menu">
              View menu <ArrowRight size={19} />
            </Link>
            <a href={maps(site)} target="_blank" rel="noreferrer">
              Get directions <ArrowUpRight size={18} />
            </a>
          </div>
        </div>
        {slides.length > 1 && (
          <div className="slides">
            <span aria-live="polite">0{slide + 1}</span>
            <div>
              <i style={{ left: slide * 50 + "%" }} />
            </div>
            02
            <button aria-label="Previous photo" onClick={() => set(1 - slide)}>
              <ArrowLeft size={17} />
            </button>
            <button aria-label="Next photo" onClick={() => set(1 - slide)}>
              <ArrowRight size={17} />
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
export function Card({ item, onClick }: { item: Item; onClick?: () => void }) {
  const content = (
    <>
      <div className="food">
        {item.photo ? (
          <Image unoptimized src={item.photo} fill alt="" />
        ) : (
          <Coffee size={50} />
        )}
        {item.sold ? (
          <span className="flag">Sold out</span>
        ) : (
          <span className="add">
            <Plus size={21} />
          </span>
        )}
      </div>
      <div className="food-name">
        <h3>{item.name}</h3>
        <b>{rupees(item.price)}</b>
      </div>
      <p>{item.description}</p>
    </>
  );
  return onClick ? (
    <button className="dish" onClick={onClick}>
      {content}
    </button>
  ) : (
    <Link className="dish" href={"/menu?item=" + item.id}>
      {content}
    </Link>
  );
}
