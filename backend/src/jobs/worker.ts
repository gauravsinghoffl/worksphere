
import { Worker, Job } from "bullmq";
import { Redis } from "ioredis";

const connection = new Redis(
  process.env.REDIS_URL || "redis://127.0.0.1:6379",
  { maxRetriesPerRequest: null }
);

const worker = new Worker(
  "worksphere-notifications",
  async (job: Job) => {
    const { organizationId, recipient, subject, message } = job.data;

    console.log("Notification job processed", {
      jobId: job.id,
      organizationId,
      recipient,
      subject,
      message,
    });

    // Email provider integration can be connected here.
    return { processed: true, jobId: job.id };
  },
  { connection, concurrency: 5 }
);

worker.on("completed", (job) => {
  console.log(`Job ${job.id} completed`);
});

worker.on("failed", (job, error) => {
  console.error(`Job ${job?.id} failed:`, error.message);
});

console.log("WorkSphere notification worker started");

async function shutdown() {
  await worker.close();
  await connection.quit();
  process.exit(0);
}

process.on("SIGTERM", shutdown);
process.on("SIGINT", shutdown);
