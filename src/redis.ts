import Redis from "ioredis";
import { HotelOffer } from "./types";

const redisUrl = process.env.REDIS_URL || "redis://127.0.0.1:6379";
const cacheTtl = Number(process.env.CACHE_TTL_SECONDS || 300);

export const redis = new Redis(redisUrl);

redis.on("error", (err) => {
  console.error("Redis error:", err.message);
});

function getCityKey(city: string): string {
  return `hotels:${city.trim().toLowerCase()}`;
}

export async function saveOffersToRedis(city: string, offers: HotelOffer[]): Promise<void> {
  const key = getCityKey(city);
  await redis.del(key);

  if (offers.length === 0) {
    return;
  }

  const args: (string | number)[] = [];
  for (const offer of offers) {
    args.push(offer.price, JSON.stringify(offer));
  }

  await redis.zadd(key, ...args);
  await redis.expire(key, cacheTtl);
}

export async function getFilteredOffersFromRedis(
  city: string,
  minPrice?: number,
  maxPrice?: number
): Promise<HotelOffer[]> {
  const key = getCityKey(city);
  const min = minPrice !== undefined ? String(minPrice) : "-inf";
  const max = maxPrice !== undefined ? String(maxPrice) : "+inf";

  const results = await redis.zrangebyscore(key, min, max);
  return results.map((item) => JSON.parse(item) as HotelOffer);
}

export async function hasCityCache(city: string): Promise<boolean> {
  const exists = await redis.exists(getCityKey(city));
  return exists === 1;
}
