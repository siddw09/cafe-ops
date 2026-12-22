"use client";
import { useSave } from "./owner";
import { type Profile } from "./staff";
export function Team({ local, people }: { local: boolean; people: Profile[] }) {
  const { save, message, busy } = useSave("staff");
  return (
    <div className="stack">
      <h1>Staff</h1>
      <form
        className="panel stack"
        onSubmit={(e) => {
          e.preventDefault();
          const form = e.currentTarget;
          const data = Object.fromEntries(new FormData(form));
          if (
            local ||
            confirm("Email a staff invitation to " + data.email + "?")
          )
            void save(data, () => form.reset());
        }}
      >
        <h2>{local ? "Add test account" : "Invite staff"}</h2>
        <div className="tools">
          <input
            placeholder="Name"
            aria-label="Name"
            name="name"
            required
            maxLength={60}
          />
          <input
            placeholder="Email"
            aria-label="Email"
            name="email"
            required
            type="email"
          />
          <select aria-label="Role" name="role">
            <option value="waiter">Waiter</option>
            <option value="cook">Cook</option>
          </select>
          <button className="pill" disabled={busy}>
            {local ? "Add account" : "Send invitation"}
          </button>
        </div>
      </form>
      {message}
      <div className="panel">
        {people.map((p) => (
          <div key={p.id} className="line row">
            <div>
              <b>{p.name}</b>
              <p className="muted">{p.email}</p>
            </div>
            {p.role === "owner" ? (
              <span>Owner</span>
            ) : (
              <div className="tools">
                <select
                  aria-label={p.name + " role"}
                  value={p.role}
                  disabled={busy}
                  onChange={(e) =>
                    save({ id: p.id, role: e.target.value, active: p.active })
                  }
                >
                  <option value="cook">Cook</option>
                  <option value="waiter">Waiter</option>
                </select>
                <button
                  disabled={busy}
                  className="chip"
                  onClick={() =>
                    save({ id: p.id, role: p.role, active: !p.active })
                  }
                >
                  {p.active ? "Disable" : "Enable"}
                </button>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
