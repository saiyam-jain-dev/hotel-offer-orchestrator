import { Client, Connection } from "@temporalio/client";
import express from "express";
import { getFilteredOffersFromRedis, hasCityCache, redis } from "./redis";
import { filterByCity, supplierAHotels, supplierBHotels, supplierStatus } from "./suppliers";
import { HotelOffer } from "./types";
import { hotelOfferWorkflow } from "./workflows";

const app = express();
app.use(express.json());

const port = Number(process.env.PORT || 3000);
const temporalAddress = process.env.TEMPORAL_ADDRESS || "127.0.0.1:7233";
const supplierBaseUrl = (
  process.env.SUPPLIER_BASE_URL || `http://127.0.0.1:${port}`
).replace(/\/$/, "");

let temporalClient: Client | null = null;

async function getTemporalClient(): Promise<Client> {
  if (!temporalClient) {
    const connection = await Connection.connect({ address: temporalAddress });
    temporalClient = new Client({ connection });
  }
  return temporalClient;
}

async function runWorkflow(city: string): Promise<HotelOffer[]> {
  const client = await getTemporalClient();
  const handle = await client.workflow.start(hotelOfferWorkflow, {
    taskQueue: "hotel-offers",
    workflowId: `hotels-${city.toLowerCase()}-${Date.now()}`,
    args: [city.toLowerCase()],
  });
  return handle.result();
}

app.get("/supplierA/hotels", (req, res) => {
  if (!supplierStatus.supplierA) {
    return res.status(503).json({ error: "Supplier A is down" });
  }
  const city = typeof req.query.city === "string" ? req.query.city : undefined;
  res.json(filterByCity(supplierAHotels, city));
});

app.get("/supplierB/hotels", (req, res) => {
  if (!supplierStatus.supplierB) {
    return res.status(503).json({ error: "Supplier B is down" });
  }
  const city = typeof req.query.city === "string" ? req.query.city : undefined;
  res.json(filterByCity(supplierBHotels, city));
});

app.get("/suppliers/status", (_req, res) => {
  res.json(supplierStatus);
});

app.post("/suppliers/status", (req, res) => {
  if (typeof req.body?.supplierA === "boolean") {
    supplierStatus.supplierA = req.body.supplierA;
  }
  if (typeof req.body?.supplierB === "boolean") {
    supplierStatus.supplierB = req.body.supplierB;
  }
  res.json(supplierStatus);
});

app.get("/api/hotels", async (req, res) => {
  const city = typeof req.query.city === "string" ? req.query.city.trim() : "";
  if (!city) {
    return res.status(400).json({ error: "city is required" });
  }

  const minPrice = req.query.minPrice !== undefined && req.query.minPrice !== ""
    ? Number(req.query.minPrice)
    : undefined;
  const maxPrice = req.query.maxPrice !== undefined && req.query.maxPrice !== ""
    ? Number(req.query.maxPrice)
    : undefined;

  if (
    (minPrice !== undefined && (Number.isNaN(minPrice) || minPrice < 0)) ||
    (maxPrice !== undefined && (Number.isNaN(maxPrice) || maxPrice < 0))
  ) {
    return res.status(400).json({ error: "Invalid price filter" });
  }

  if (minPrice !== undefined && maxPrice !== undefined && minPrice > maxPrice) {
    return res.status(400).json({ error: "minPrice cannot be greater than maxPrice" });
  }

  try {
    if (minPrice !== undefined || maxPrice !== undefined) {
      const cached = await hasCityCache(city);
      if (!cached) {
        await runWorkflow(city);
      }
      const filtered = await getFilteredOffersFromRedis(city, minPrice, maxPrice);
      return res.json(filtered);
    }

    const offers = await runWorkflow(city);
    res.json(offers);
  } catch (err) {
    console.error("Failed to get hotels:", err);
    res.status(502).json({
      error: err instanceof Error ? err.message : "Failed to fetch hotel offers",
    });
  }
});

app.get("/health", async (_req, res) => {
  const checkSupplier = async (path: string) => {
    try {
      const r = await fetch(`${supplierBaseUrl}${path}`);
      return r.ok ? "up" : "down";
    } catch {
      return "down";
    }
  };

  const [supplierA, supplierB] = await Promise.all([
    checkSupplier("/supplierA/hotels"),
    checkSupplier("/supplierB/hotels"),
  ]);

  let redisStatus = "down";
  try {
    if ((await redis.ping()) === "PONG") {
      redisStatus = "up";
    }
  } catch {
    redisStatus = "down";
  }

  const ok = supplierA === "up" || supplierB === "up";
  res.status(ok ? 200 : 503).json({
    status: supplierA === "up" && supplierB === "up" && redisStatus === "up" ? "ok" : "degraded",
    suppliers: { supplierA, supplierB },
    redis: redisStatus,
  });
});

app.listen(port, () => {
  console.log(`Server running on port ${port}`);
});
