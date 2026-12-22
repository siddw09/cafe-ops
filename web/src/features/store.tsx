import { Menu } from "@/features/menu";
import { Header } from "@/features/storefront";
import { catalogue, settings } from "@/server/catalogue";
import { getTable } from "@/server/access";
import { today } from "@/lib/model";
export async function Store({
  detail,
  invalid,
  cartPage,
}: {
  detail?: string;
  invalid?: boolean;
  cartPage?: boolean;
}) {
  const [site, data, table] = await Promise.all([
    settings(),
    catalogue(),
    getTable(),
  ]);
  const accepting = site.ordering && today(site).open;
  return (
    <>
      <Header
        site={site}
        table={table}
        active="/menu"
        open={accepting ? "Open now" : "Ordering paused"}
      />
      <main>
        {invalid && (
          <p className="warn wrap">
            This QR code is inactive. Please ask a waiter.
          </p>
        )}
        <Menu
          {...data}
          table={table}
          accepting={accepting}
          detail={detail}
          cartPage={cartPage}
        />
      </main>
    </>
  );
}
