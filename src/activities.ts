import { saveOffersToRedis } from "./redis";
import { HotelOffer, SupplierHotel } from "./types";

const supplierBaseUrl = (
  process.env.SUPPLIER_BASE_URL || `http://127.0.0.1:${process.env.PORT || 3000}`
).replace(/\/$/, "");

export async function fetchSupplierA(city: string): Promise<SupplierHotel[]> {
  const url = `${supplierBaseUrl}/supplierA/hotels?city=${encodeURIComponent(city)}`;
  console.log("Fetching Supplier A:", url);

  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`Supplier A failed with status ${res.status}`);
  }
  return (await res.json()) as SupplierHotel[];
}

export async function fetchSupplierB(city: string): Promise<SupplierHotel[]> {
  const url = `${supplierBaseUrl}/supplierB/hotels?city=${encodeURIComponent(city)}`;
  console.log("Fetching Supplier B:", url);

  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`Supplier B failed with status ${res.status}`);
  }
  return (await res.json()) as SupplierHotel[];
}

export async function saveCityOffers(city: string, offers: HotelOffer[]): Promise<void> {
  console.log(`Saving ${offers.length} offers to Redis for ${city}`);
  await saveOffersToRedis(city, offers);
}
