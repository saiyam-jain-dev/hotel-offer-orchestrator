# Hotel Offer Orchestrator

Simple backend service using Node.js, TypeScript, Express, Temporal, and Redis to compare hotel prices from two mock suppliers and filter offers by price range in Redis.

## Run with Docker

```bash
docker compose up --build
```

This starts:
- API on `http://localhost:3000`
- Temporal server on `localhost:7233` (Temporal UI on `http://localhost:8233`)
- Redis on `localhost:6379`

## Endpoints

- `GET /supplierA/hotels` - Mock Supplier A hotel list (`?city=delhi` optional)
- `GET /supplierB/hotels` - Mock Supplier B hotel list (`?city=delhi` optional)
- `GET /api/hotels?city=delhi` - Runs Temporal workflow, calls both suppliers in parallel, picks cheaper price per hotel, caches in Redis
- `GET /api/hotels?city=delhi&minPrice=5000&maxPrice=6000` - Filters cached offers by price directly in Redis (`ZRANGEBYSCORE`)
- `GET /health` - Shows health of Supplier A, Supplier B, and Redis
- `POST /suppliers/status` - Toggle supplier availability for outage testing (e.g. `{"supplierB": false}`)

## Run Locally Without Docker

```bash
npm install
npm run build
npm run dev:worker
npm run dev
```

Make sure Redis (`localhost:6379`) and Temporal (`localhost:7233`) are running first.

## Postman

Import `postman_collection.json` in Postman to test all endpoints (`baseUrl` is `http://localhost:3000`).
