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
