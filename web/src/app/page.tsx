import { ArrowRight, MapPin, ArrowUpRight } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { getTable } from "@/server/access";
import { catalogue, settings } from "@/server/catalogue";
import { schedule, maps, today, clock, days } from "@/lib/model";
import { Header, Hero, Card, Logo } from "@/features/storefront";
import "./store.css";
export const dynamic = "force-dynamic";
export async function generateMetadata() {
  const site = await settings();
  return {
    title: site.name + " Café | " + site.location,
    description: site.description,
  };
}
export default async function Home() {
  const [site, { items }, table] = await Promise.all([
    settings(),
    catalogue(),
    getTable(),
  ]);
  const { hours, open } = today(site);
  const featured = items.filter((i) => i.featured);
  return (
    <>
      <Header
        site={site}
        active="/"
        table={table}
        open={open ? "Open until " + clock(hours.split("-")[1]) : "Closed now"}
      />
      <main>
        <Hero site={site} />
        {featured.length > 0 && (
          <section className="wrap favourites">
            <div className="section-title">
              <h2>
                House favourites
                <svg
                  width="33"
                  height="35"
                  viewBox="0 0 33 35"
                  fill="none"
                  aria-hidden="true"
                >
                  <path
                    d="M4 18 8 3m4 19L25 8m-9 21 14-3"
                    stroke="currentColor"
                    strokeWidth="3.4"
                    strokeLinecap="round"
                  />
                </svg>
              </h2>
              <Link href="/menu">
                View full menu <ArrowRight size={18} />
              </Link>
            </div>
            <div className="food-grid">
              {featured.map((item) => (
                <Card key={item.id} item={item} />
              ))}
            </div>
          </section>
        )}
        <section className="story" id="story">
          <div className="wrap split">
            {site.interior && (
              <Image
                unoptimized
                src={site.interior}
                width={840}
                height={600}
                alt="Sunlit café seating"
              />
            )}
            <div>
              <p className="eyebrow">Our story</p>
              <h2>Inside {site.name}</h2>
              <p>{site.story}</p>
              <Link className="pill" href="/menu">
                Explore the menu <ArrowRight size={17} />
              </Link>
            </div>
          </div>
        </section>
        <section id="visit" className="wrap split">
          <div>
            <p className="eyebrow">
              <MapPin size={16} />
              {site.location}
            </p>
            <h2>Visit us</h2>
            <p>{site.address}</p>
            {site.phone && <a href={"tel:" + site.phone}>{site.phone}</a>}
            <a
              className="pill"
              target="_blank"
              rel="noreferrer"
              href={maps(site)}
            >
              Get directions <ArrowUpRight size={17} />
            </a>
          </div>
          <div>
            <h3>Opening hours</h3>
            {days.map((d, i) => (
              <div className="day" key={d}>
                {d}
                <span>{schedule(site.hours[i])}</span>
              </div>
            ))}
            {Object.entries(site.exceptions).map(([date, s]) => (
              <div className="day" key={date}>
                {date}
                <b>{schedule(s)}</b>
              </div>
            ))}
          </div>
        </section>
      </main>
      <footer className="wrap">
        <Logo name={site.name} />
        {site.instagram && (
          <a href={"https://instagram.com/" + site.instagram}>Instagram</a>
        )}
        <Link href="/login">Staff login</Link>
      </footer>
    </>
  );
}
