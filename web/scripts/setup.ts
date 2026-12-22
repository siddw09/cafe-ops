import { readFileSync, readdirSync } from "node:fs";
import { transaction } from "../src/server/db";
import { setting, product } from "../src/lib/model";
const entries = [
  [
    "vanilla",
    "Iced Vanilla Latte",
    "Coffee",
    240,
    "Double espresso, vanilla and chilled milk over ice.",
    "Milk",
  ],
  [
    "croissant",
    "Butter Croissant",
    "Bakery",
    165,
    "Hand-rolled, flaky layers with cultured butter.",
    "Wheat, milk, egg",
  ],
  [
    "avocado",
    "Avocado Toast",
    "Breakfast",
    320,
    "Lemon, microgreens and a poached egg on sourdough.",
    "Wheat, egg",
  ],
  [
    "matcha",
    "Iced Matcha",
    "Tea",
    260,
    "Stone-ground matcha, whisked and poured over milk.",
    "Milk",
  ],
  [
    "latte",
    "Oat Latte",
    "Coffee",
    220,
    "A double shot with silky steamed oat milk.",
    "Oats",
  ],
  [
    "brew",
    "Cold Brew",
    "Coffee",
    195,
    "Slow-steeped coffee, served over ice.",
    "",
  ],
  [
    "banana",
    "Banana Bread",
    "Bakery",
    150,
    "Toasted walnut and ripe banana loaf.",
    "Wheat, nuts, egg",
  ],
  [
    "sandwich",
    "Pesto Melt",
    "Breakfast",
    275,
    "Basil pesto and melted mozzarella on toasted sourdough.",
    "Wheat, milk, nuts",
  ],
  [
    "cookie",
    "Chocolate Chunk Cookie",
    "Bakery",
    125,
    "Dark chocolate, brown butter and flaky sea salt.",
    "Milk, wheat, egg",
  ],
] as const;
export async function setup(local: boolean) {
  await transaction(async (c) => {
    for (const f of readdirSync("supabase/migrations")
      .filter((f) => f.endsWith(".sql"))
      .sort())
      await c.query(readFileSync("supabase/migrations/" + f, "utf8"));
    const site = setting.parse({
      name: "Daybreak",
      location: "Koregaon Park, Pune",
      address: "Lane 5, Koregaon Park, Pune",
      headline: "Good coffee.",
      tagline: "Slow mornings.",
      description:
        "Specialty coffee, fresh bakes and all-day breakfast in the heart of Koregaon Park.",
      story:
        "Daybreak began with a small espresso machine and a long wooden table. We still start each morning the same way, dialling in beans from the hills of Chikmagalur while the first trays of croissants turn golden.",
      phone: "",
      instagram: "",
      hours: Array(7).fill("07:00-22:00"),
      exceptions: {},
      ordering: local,
      hero: "/images/coffee.webp",
      interior: "/images/cafe.webp",
    });
    const created = await c.query(
      "insert into cafe.settings values(1,$1) on conflict do nothing",
      [site],
    );
    if (!local) {
      if (!process.env.OWNER_EMAIL)
        throw Error("Set OWNER_EMAIL to a verified Supabase user");
      await c.query(
        "insert into cafe.staff(email,name,role) values ($1,'Owner','owner') on conflict do nothing",
        [process.env.OWNER_EMAIL.toLowerCase()],
      );
    }
    if (!created.rowCount) return;
    for (const [i, name] of ["Coffee", "Tea", "Breakfast", "Bakery"].entries())
      await c.query("insert into cafe.categories values($1,$2)", [name, i]);
    if (!local) return;
    for (const [
      i,
      [key, name, category, price, description, allergens],
    ] of entries.entries()) {
      const groups =
        category === "Coffee" || category === "Tea"
          ? [
              {
                name: "Size",
                required: true,
                choices: [
                  { name: "Regular", price: 0 },
                  { name: "Large", price: 5000 },
                ],
              },
            ]
          : [];
      if (category === "Coffee")
        groups.push({
          name: "Extra shot",
          required: false,
          choices: [{ name: "Add espresso", price: 4000 }],
        });
      const tags = ["latte", "brew"].includes(key)
        ? ["Vegan"]
        : ["croissant", "avocado", "cookie", "banana"].includes(key)
          ? ["Contains egg"]
          : ["Vegetarian"];
      await c.query(
        "insert into cafe.items(category,details,created) values($1,$2,clock_timestamp())",
        [
          category,
          product.parse({
            name,
            price: price * 100,
            description,
            photo: "/images/" + key + ".webp",
            allergens,
            featured: i < 4,
            sold: false,
            state: "published",
            groups,
            tags,
          }),
        ],
      );
    }
    for (const [name, role] of [
      ["Mira", "owner"],
      ["Asha", "waiter"],
      ["Dev", "waiter"],
      ["Ravi", "cook"],
      ["Neha", "cook"],
    ])
      await c.query(
        "insert into cafe.staff(name,role,email) values($1,$2,$3)",
        [name, role, name.toLowerCase() + "@daybreak.test"],
      );
    await c.query(
      "insert into cafe.tables(label) select 'Table '||n from generate_series(1,8) n",
    );
  });
}
