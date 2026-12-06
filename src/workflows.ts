import { log, proxyActivities } from "@temporalio/workflow";
import type * as activities from "./activities";
import type { HotelOffer, SupplierHotel } from "./types";

const { fetchSupplierA, fetchSupplierB, saveCityOffers } = proxyActivities<typeof activities>({
  startToCloseTimeout: "10 seconds",
  retry: {
    maximumAttempts: 2,
    initialInterval: "200ms",
    maximumInterval: "1s",
  },
});

function dedupeHotels(listA: SupplierHotel[], listB: SupplierHotel[]): HotelOffer[] {
  const map = new Map<string, HotelOffer>();

  for (const h of listA) {
    const key = h.name.trim().toLowerCase();
    const offer: HotelOffer = {
      name: h.name,
      price: h.price,
      supplier: "Supplier A",
      commissionPct: h.commissionPct,
    };
    const existing = map.get(key);
    if (!existing || offer.price < existing.price) {
      map.set(key, offer);
    }
  }

  for (const h of listB) {
    const key = h.name.trim().toLowerCase();
    const offer: HotelOffer = {
      name: h.name,
      price: h.price,
      supplier: "Supplier B",
      commissionPct: h.commissionPct,
    };
    const existing = map.get(key);
    if (!existing || offer.price < existing.price) {
      map.set(key, offer);
    }
  }

  return Array.from(map.values()).sort((a, b) => a.price - b.price);
}

export async function hotelOfferWorkflow(city: string): Promise<HotelOffer[]> {
  log.info("Starting hotelOfferWorkflow", { city });

  const [resA, resB] = await Promise.allSettled([
    fetchSupplierA(city),
    fetchSupplierB(city),
  ]);

  const listA = resA.status === "fulfilled" ? resA.value : [];
  const listB = resB.status === "fulfilled" ? resB.value : [];

  if (resA.status === "rejected") {
    log.warn("Supplier A failed", { reason: String(resA.reason) });
  }
  if (resB.status === "rejected") {
    log.warn("Supplier B failed", { reason: String(resB.reason) });
  }

  if (resA.status === "rejected" && resB.status === "rejected") {
    throw new Error("Both suppliers failed");
  }

  const offers = dedupeHotels(listA, listB);
  await saveCityOffers(city, offers);

  log.info("Completed hotelOfferWorkflow", { city, total: offers.length });
  return offers;
}
