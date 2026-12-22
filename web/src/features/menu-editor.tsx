"use client";
import { useState } from "react";
import { ArrowUp, ArrowDown, Plus } from "lucide-react";
import { type Item, rupees } from "@/lib/model";
import { Photo } from "./photo";
import { useSave } from "./owner";
import { Card } from "./storefront";
import { Dialog } from "./shared";
const empty: Item = {
  id: "",
  revision: 0,
  name: "",
  description: "",
  photo: "",
  category: "",
  price: 0,
  sold: false,
  featured: false,
  tags: [],
  groups: [],
  allergens: "",
  state: "draft",
};
function editorBody(item: Item) {
  return {
    action: "save",
    category: item.category,
    details: item,
    id: item.id || undefined,
    revision: item.revision,
  };
}
export function MenuEditor({
  items,
  categories,
}: {
  items: Item[];
  categories: string[];
}) {
  const [editing, edit] = useState<Item>(),
    [search, set] = useState(""),
    [name, setName] = useState("");
  const { save, message, busy } = useSave("menu");
  function move(i: number, d: number) {
    const names = categories.slice();
    names.splice(i + d, 0, ...names.splice(i, 1));
    void save({ action: "sort", names });
  }
  return (
    <div className="stack">
      <div className="row">
        <h1>Menu</h1>
        <button
          disabled={!categories.length}
          className="pill"
          onClick={() => edit({ ...empty, category: categories[0] })}
        >
          <Plus size={17} />
          New item
        </button>
      </div>
      <details className="panel">
        <summary>Categories · {categories.length}</summary>
        <div className="stack mt-4">
          {categories.map((cat, i) => (
            <div className="row" key={cat}>
              {cat}
              <div className="tools">
                {[-1, 1].map((d) => (
                  <button
                    key={d}
                    aria-label={cat + (d === 1 ? " down" : " up")}
                    className="circle"
                    disabled={busy || !categories[i + d]}
                    onClick={() => move(i, d)}
                  >
                    {d === 1 ? <ArrowDown size={16} /> : <ArrowUp size={16} />}
                  </button>
                ))}
              </div>
            </div>
          ))}
          <form
            className="tools"
            onSubmit={(e) => {
              e.preventDefault();
              void save({ action: "category", name }, () => setName(""));
            }}
          >
            <input
              placeholder="Category name"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
            <button className="chip" disabled={busy}>
              Add category
            </button>
          </form>
        </div>
      </details>
      {message}
      <input
        value={search}
        placeholder="Find a dish or category"
        type="search"
        onChange={(e) => set(e.target.value)}
      />
      <div className="panel">
        {items
          .filter((i) =>
            (i.name + " " + i.category)
              .toLowerCase()
              .includes(search.toLowerCase()),
          )
          .map((i) => (
            <div key={i.id} className="row line">
              <div>
                <b>
                  {i.name} · {rupees(i.price)}
                </b>
                <p className="muted">
                  {i.category} · {i.state}
                  {i.featured ? " · Featured" : ""}
                </p>
              </div>
              <div className="tools">
                {i.state === "published" && (
                  <button
                    className="chip"
                    disabled={busy}
                    onClick={() => save(editorBody({ ...i, sold: !i.sold }))}
                  >
                    {i.sold ? "Restock" : "Mark sold out"}
                  </button>
                )}
                <button className="chip" onClick={() => edit(i)}>
                  Edit
                </button>
              </div>
            </div>
          ))}
        {!items.length && <p>Add your first dish.</p>}
      </div>
      {editing && (
        <Editor
          categories={categories}
          item={editing}
          close={() => edit(undefined)}
        />
      )}
    </div>
  );
}
function Editor({
  item,
  close,
  categories,
}: {
  item: Item;
  close: () => void;
  categories: string[];
}) {
  const [v, set] = useState(item),
    [tags, setTags] = useState(item.tags.join(", ")),
    [preview, show] = useState(false);
  const { save, busy, message } = useSave("menu");
  const patch = (data: Partial<Item>) => set((s) => ({ ...s, ...data }));
  function groups(fn: (groups: Item["groups"]) => void) {
    const groups = structuredClone(v.groups);
    fn(groups);
    patch({ groups });
  }
  return (
    <Dialog title={item.id ? "Edit item" : "New item"} close={close}>
      {preview ? (
        <div className="stack">
          <Card item={v} onClick={() => show(false)} />
          <button className="chip" onClick={() => show(false)}>
            Continue editing
          </button>
        </div>
      ) : (
        <>
          <label>
            Item name
            <input
              value={v.name}
              maxLength={70}
              onChange={(e) => patch({ name: e.target.value })}
            />
          </label>
          <div className="duo">
            <label>
              Price (₹)
              <input
                type="number"
                step=".01"
                min={0}
                value={v.price / 100 || ""}
                onChange={(e) =>
                  patch({ price: Math.round(+e.target.value * 100) })
                }
              />
            </label>
            <label>
              Category
              <select
                value={v.category}
                onChange={(e) => patch({ category: e.target.value })}
              >
                {categories.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </label>
          </div>
          <label>
            Description
            <textarea
              value={v.description}
              maxLength={300}
              onChange={(e) => patch({ description: e.target.value })}
            />
          </label>
          <Photo
            label="Menu photo"
            src={v.photo}
            set={(photo) => patch({ photo })}
          />
          <label>
            Dietary tags, separated by commas
            <input value={tags} onChange={(e) => setTags(e.target.value)} />
          </label>
          <label>
            Allergens
            <input
              value={v.allergens}
              onChange={(e) => patch({ allergens: e.target.value })}
            />
          </label>
          {v.groups.map((g, i) => (
            <div className="stack panel" key={i}>
              <label>
                Option group
                <input
                  placeholder="Size or extras"
                  value={g.name}
                  onChange={(e) => groups((a) => (a[i].name = e.target.value))}
                />
              </label>
              <label>
                <input
                  type="checkbox"
                  checked={g.required}
                  onChange={(e) =>
                    groups((a) => (a[i].required = e.target.checked))
                  }
                />{" "}
                Required
              </label>
              {g.choices.map((c, j) => (
                <div className="flex gap-2 items-end" key={j}>
                  <label>
                    Choice
                    <input
                      value={c.name}
                      onChange={(e) =>
                        groups((a) => (a[i].choices[j].name = e.target.value))
                      }
                    />
                  </label>
                  <label>
                    Extra ₹
                    <input
                      type="number"
                      min="0"
                      step=".01"
                      value={c.price / 100}
                      onChange={(e) =>
                        groups(
                          (a) =>
                            (a[i].choices[j].price = Math.round(
                              +e.target.value * 100,
                            )),
                        )
                      }
                    />
                  </label>
                  <button
                    className="circle"
                    aria-label="Delete choice"
                    onClick={() => groups((a) => a[i].choices.splice(j, 1))}
                  >
                    ×
                  </button>
                </div>
              ))}
              <div className="tools">
                <button
                  className="chip"
                  onClick={() =>
                    groups((a) => a[i].choices.push({ name: "", price: 0 }))
                  }
                >
                  Add choice
                </button>
                <button
                  className="subtle"
                  onClick={() => groups((a) => a.splice(i, 1))}
                >
                  Remove group
                </button>
              </div>
            </div>
          ))}
          <button
            className="chip"
            onClick={() =>
              groups((a) =>
                a.push({
                  name: "",
                  required: false,
                  choices: [{ name: "", price: 0 }],
                }),
              )
            }
          >
            Add option group
          </button>
          <div className="tools">
            <label>
              <input
                type="checkbox"
                checked={v.featured}
                onChange={(e) => patch({ featured: e.target.checked })}
              />{" "}
              Featured
            </label>
            <label>
              <input
                type="checkbox"
                checked={v.sold}
                onChange={(e) => patch({ sold: e.target.checked })}
              />{" "}
              Sold out
            </label>
          </div>
          <label>
            Visibility
            <select
              value={v.state}
              onChange={(e) =>
                patch({ state: e.target.value as Item["state"] })
              }
            >
              <option value="draft">Draft</option>
              <option value="published">Published</option>
              <option value="archived">Archived</option>
            </select>
          </label>
          {message}
          <div className="row">
            <button className="chip" onClick={() => show(true)}>
              Preview
            </button>
            <button
              disabled={busy || !v.name.trim()}
              className="pill"
              onClick={() => {
                if (
                  item.state === "published" &&
                  !confirm("Apply these changes to the live menu?")
                )
                  return;
                void save(
                  editorBody({
                    ...v,
                    tags: tags
                      .split(",")
                      .map((t) => t.trim())
                      .filter(Boolean),
                  }),
                  close,
                );
              }}
            >
              {v.state === "published" ? "Save and publish" : "Save item"}
            </button>
          </div>
        </>
      )}
    </Dialog>
  );
}
