import { test, expect, type Browser } from "@playwright/test";
async function signIn(browser: Browser, name: string) {
  const page = await browser.newPage();
  await page.goto("/login");
  await page.getByRole("button", { name: new RegExp(name) }).click();
  await expect(page).not.toHaveURL(/login/);
  return page;
}
test("table 6, one-tap confirmation and private live receipt", async ({
  browser,
}) => {
  const owner = await signIn(browser, "Mira");
  await owner.goto("/admin/tables");
  const url = await owner
    .getByText("Test Table 6", { exact: true })
    .getAttribute("href");
  const guest = await browser.newPage({
    viewport: { width: 390, height: 844 },
  });
  await guest.goto(url!);
  await guest.getByRole("button", { name: /Oat Latte/ }).click();
  await guest.getByLabel("Increase quantity").click();
  await guest.getByText(/Add to cart/).click();
  await guest.getByRole("button", { name: /View cart/ }).click();
  await guest.getByRole("button", { name: "Request order" }).click();
  await expect(
    guest.getByRole("heading", { name: "Awaiting confirmation" }),
  ).toBeVisible();
  const id = guest.url().split("/").pop()!;
  const num = (await guest.locator(".eyebrow").innerText()).split("#")[1];
  const cook = await signIn(browser, "Ravi"),
    waiter = await signIn(browser, "Asha");
  const receipt = await cook.request.get("/api/orders/" + id);
  expect(receipt.status()).toBe(404);
  const kitchenTicket = cook
    .getByRole("article")
    .filter({ hasText: "#" + num });
  const waiterTicket = waiter
    .getByRole("article")
    .filter({ hasText: "#" + num });
  await expect(cook.getByText(/Last synced/)).toBeVisible();
  await expect(kitchenTicket).toHaveCount(0);
  await waiterTicket.getByText("Confirm", { exact: true }).click();
  await kitchenTicket.getByText("Start preparing").click();
  await kitchenTicket.getByText("Mark ready").click();
  await waiterTicket.getByText("Claim ticket").click();
  await waiterTicket.getByText("Served at Table 6").click();
  await expect(guest.getByRole("heading", { name: "Served" })).toBeVisible();
});

test("counter pickup skips confirmation and only one waiter can claim", async ({
  browser,
}) => {
  const waiter = await signIn(browser, "Asha"),
    second = await signIn(browser, "Dev"),
    cook = await signIn(browser, "Ravi");
  await waiter.goto("/service/new");
  await waiter.getByText("Counter pickup", { exact: true }).click();
  await waiter.getByRole("button", { name: /Butter Croissant/ }).click();
  await waiter.getByText(/Add to cart/).click();
  await waiter.getByRole("button", { name: /View cart/ }).click();
  const sent = waiter.waitForResponse(
    (r) => r.url().endsWith("/api/orders") && r.request().method() === "POST",
  );
  await waiter.getByText("Send to kitchen").click();
  const req = await sent,
    { id, number } = await req.json();
  const headers = { Origin: "http://127.0.0.1:3110" };
  const retry = await waiter.request.post("/api/orders", {
    data: req.request().postDataJSON(),
    headers,
  });
  expect((await retry.json()).id).toBe(id);
  const path = "/api/staff/orders/" + id + "/actions";
  const kitchenTicket = cook
    .getByRole("article")
    .filter({ hasText: "Counter #" + number });
  await kitchenTicket.getByText("Start preparing").click();
  await kitchenTicket.getByText("Mark ready").click();
  await expect(
    waiter
      .getByRole("article")
      .filter({ hasText: "Counter #" + number })
      .getByText("Claim ticket"),
  ).toBeVisible();
  const contenders = [waiter, second];
  const claims = await Promise.all(
    contenders.map((p) =>
      p.request.post(path, { data: { action: "claim", version: 3 }, headers }),
    ),
  );
  expect(claims.map((c) => c.status()).sort()).toEqual([200, 409]);
  const winner = claims.findIndex((c) => c.ok());
  const denied = await contenders[1 - winner].request.post(path, {
    data: { action: "serve", version: 4 },
    headers,
  });
  expect(denied.status()).toBe(403);
  await contenders[winner]
    .getByRole("article")
    .filter({ hasText: "Counter #" + number })
    .getByText("Handed over at counter")
    .click();
  await expect(kitchenTicket).toHaveCount(0);
});
test("owner publishes, previews, sells out and archives an item", async ({
  browser,
}) => {
  const owner = await signIn(browser, "Mira");
  const title = "Mocha " + Date.now();
  await owner.goto("/admin/menu");
  await owner.getByText("New item", { exact: true }).click();
  await owner.getByLabel("Item name").fill(title);
  await owner.getByLabel("Price (₹)").fill("210");
  await owner.getByLabel("Featured").check();
  await owner.getByLabel("Visibility").selectOption("published");
  await owner.getByText("Preview", { exact: true }).click();
  await expect(owner.getByRole("dialog").getByText(title)).toBeVisible();
  await owner.getByText("Continue editing").click();
  await owner.getByText("Save and publish").click();
  const row = owner.locator(".line").filter({ hasText: title });
  await expect(row).toBeVisible();
  const customer = await browser.newPage();
  await customer.goto("/");
  await expect(customer.getByText(title)).toBeVisible();
  await row.getByText("Mark sold out").click();
  await expect(row.getByText("Restock")).toBeVisible();
  await customer.goto("/menu");
  await expect(
    customer.getByRole("button", { name: new RegExp(title) }),
  ).toContainText("Sold out");
  await row.getByText("Edit").click();
  await owner.getByLabel("Visibility").selectOption("archived");
  owner.once("dialog", (d) => d.accept());
  await owner.getByText("Save item").click();
  await expect(row).toContainText("archived");
  await customer.reload();
  await expect(customer.getByText(title)).toHaveCount(0);
  for (const section of ["staff", "site", "orders"])
    expect((await owner.goto("/admin/" + section))?.status()).toBe(200);
});

test("a sold-out pending order cannot be confirmed and table turnover blocks stale requests", async ({
  browser,
}) => {
  const waiter = await signIn(browser, "Asha");
  const cook = await signIn(browser, "Ravi");
  const guest = await browser.newPage();
  await guest.goto("/login");
  await guest.getByText(/Try guest ordering/).click();
  await guest.getByRole("button", { name: /Cold Brew/ }).click();
  await guest.getByText(/Add to cart/).click();
  await guest.getByRole("button", { name: /View cart/ }).click();
  const submission = guest.waitForResponse(
    (r) => r.url().endsWith("/api/orders") && r.request().method() === "POST",
  );
  await guest.getByText("Request order").click();
  const response = await submission;
  const { id } = await response.json();
  const payload = response.request().postDataJSON();
  const headers = { Origin: "http://127.0.0.1:3110" };
  const change = (action: string) =>
    waiter.request.post("/api/staff/orders/" + id + "/actions", {
      data: { action, version: 1 },
      headers,
    });
  const item = payload.lines[0];
  const availability = (sold: boolean) =>
    cook.request.post("/api/staff/availability", {
      data: { id: item.id, sold, revision: item.revision + (sold ? 0 : 1) },
      headers,
    });
  expect((await availability(true)).ok()).toBeTruthy();
  try {
    expect((await change("confirm")).status()).toBe(409);
    expect((await guest.request.get("/api/staff/orders")).status()).toBe(401);
    expect(
      (
        await waiter.request.post("/api/admin/settings", {
          data: { ordering: false },
          headers,
        })
      ).status(),
    ).toBe(403);
  } finally {
    await availability(false);
  }
  const cleared = await waiter.request.post(
    "/api/staff/tables/" + payload.table + "/clear",
    { data: { seating: payload.seating }, headers },
  );
  expect(cleared.status()).toBe(200);
  expect((await change("confirm")).status()).toBe(409);
  const receipt = await guest.request.get("/api/orders/" + id);
  expect((await receipt.json()).status).toBe("DECLINED");
  const repeat = await guest.request.post("/api/orders", {
    data: { ...payload, key: crypto.randomUUID() },
    headers,
  });
  expect(repeat.status()).toBe(409);
  expect((await repeat.json()).error).toContain("table changed");
});
