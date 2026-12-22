import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { randomBytes } from "node:crypto";
import { spawn } from "node:child_process";
import { resolve } from "node:path";
import EmbeddedPostgres from "embedded-postgres";
import { db } from "../src/server/db";
import { setup } from "./setup";

async function run() {
  if (process.env.CAFE_TEST) {
    delete process.env.DATABASE_URL;
    delete process.env.APP_ORIGIN;
  }
  if (!process.env.CAFE_TEST && existsSync(".env.local"))
    process.loadEnvFile(".env.local");
  if (process.argv[2] === "migrate") {
    await setup(false);
    await db().end();
    return;
  }
  let pg: EmbeddedPostgres | undefined;
  if (!process.env.DATABASE_URL) {
    const root = process.env.CAFE_TEST ? "./.local/test" : "./.local/dev";
    mkdirSync(root, { recursive: true, mode: 0o700 });
    const secret = root + "/password";
    if (!existsSync(secret))
      writeFileSync(secret, randomBytes(32).toString("hex"), { mode: 0o600 });
    const password = readFileSync(secret, "utf8");
    const port = process.env.CAFE_TEST ? 55442 : 55441;
    const databaseDir = resolve(root, "pg");
    pg = new EmbeddedPostgres({
      user: "postgres",
      password,
      port,
      databaseDir,
      authMethod: "scram-sha-256",
      postgresFlags: ["-h", "127.0.0.1"],
      autoRehydrateSymlinks: true,
      onLog: () => {},
    });
    if (!existsSync(databaseDir + "/PG_VERSION")) await pg.initialise();
    await pg.start();
    process.env.DATABASE_URL = `postgresql://postgres:${password}@127.0.0.1:${port}/postgres`;
    process.env.CAFE_LOCAL = "1";
    try {
      await setup(true);
      if (process.env.CAFE_TEST)
        await db().query("update cafe.settings set data=data||$1::jsonb", [
          JSON.stringify({
            ordering: true,
            hours: Array(7).fill("00:00-23:59"),
          }),
        ]);
    } catch (e) {
      await pg.stop();
      throw e;
    }
    await db().end();
  }
  const child = spawn(
    process.execPath,
    [
      "node_modules/next/dist/bin/next",
      "dev",
      ...(pg ? ["--hostname", "127.0.0.1"] : []),
      ...process.argv.slice(2),
    ],
    { stdio: "inherit" },
  );
  for (const signal of ["SIGINT", "SIGTERM"] as const)
    process.on(signal, () => child.kill(signal));
  child.once("exit", async (code) => {
    await pg?.stop();
    process.exit(code ?? 0);
  });
}
run().catch((e) => {
  console.error(e);
  process.exit(1);
});
