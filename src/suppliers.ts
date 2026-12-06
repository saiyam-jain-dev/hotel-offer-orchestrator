import { SupplierHotel } from "./types";

export const supplierAHotels: SupplierHotel[] = [
  {
    hotelId: "a1",
    name: "Holtin",
    price: 6000,
    city: "delhi",
    commissionPct: 10,
  },
  {
    hotelId: "a2",
    name: "Radison",
    price: 5900,
    city: "delhi",
    commissionPct: 13,
  },
  {
    hotelId: "a3",
    name: "Taj Palace",
    price: 8500,
    city: "delhi",
    commissionPct: 15,
  },
  {
    hotelId: "a4",
    name: "Oberoi",
    price: 11200,
    city: "delhi",
    commissionPct: 12,
  },
  {
    hotelId: "a5",
    name: "Trident",
    price: 7100,
    city: "mumbai",
    commissionPct: 11,
  },
  {
    hotelId: "a6",
    name: "Marriott",
    price: 9200,
    city: "mumbai",
    commissionPct: 14,
  },
];

export const supplierBHotels: SupplierHotel[] = [
  {
    hotelId: "b1",
    name: "Holtin",
    price: 5340,
    city: "delhi",
    commissionPct: 20,
  },
  {
    hotelId: "b2",
    name: "Radison",
    price: 6400,
    city: "delhi",
    commissionPct: 18,
  },
  {
    hotelId: "b3",
    name: "Taj Palace",
    price: 8200,
    city: "delhi",
    commissionPct: 16,
  },
  {
    hotelId: "b4",
    name: "ITC Maurya",
    price: 9400,
    city: "delhi",
    commissionPct: 17,
  },
  {
    hotelId: "b5",
    name: "Trident",
    price: 7600,
    city: "mumbai",
    commissionPct: 19,
  },
  {
    hotelId: "b6",
    name: "Four Seasons",
    price: 12400,
    city: "mumbai",
    commissionPct: 22,
  },
];

export const supplierStatus = {
  supplierA: process.env.SUPPLIER_A_DOWN !== "true",
  supplierB: process.env.SUPPLIER_B_DOWN !== "true",
};

export function filterByCity(hotels: SupplierHotel[], city?: string): SupplierHotel[] {
  if (!city || !city.trim()) {
    return hotels;
  }
  const target = city.trim().toLowerCase();
  return hotels.filter((h) => h.city.toLowerCase() === target);
}
