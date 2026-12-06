import { NativeConnection, Worker } from "@temporalio/worker";
import * as activities from "./activities";

const temporalAddress = process.env.TEMPORAL_ADDRESS || "127.0.0.1:7233";

async function connectWithRetry(): Promise<NativeConnection> {
  for (let i = 1; i <= 20; i++) {
    try {
      return await NativeConnection.connect({ address: temporalAddress });
    } catch (err) {
      console.log(`Waiting for Temporal (${i}/20)...`);
      await new Promise((r) => setTimeout(r, 2000));
    }
  }
  throw new Error("Could not connect to Temporal");
}

async function run() {
  const connection = await connectWithRetry();
  const worker = await Worker.create({
    connection,
    namespace: "default",
    taskQueue: "hotel-offers",
    workflowsPath: require.resolve("./workflows"),
    activities,
  });

  console.log("Temporal worker started on queue: hotel-offers");
  await worker.run();
}

run().catch((err) => {
  console.error("Worker error:", err);
  process.exit(1);
});
