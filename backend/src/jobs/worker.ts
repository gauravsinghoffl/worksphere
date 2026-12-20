
import { Worker, Job } from "bullmq";
import { Redis } from "ioredis";
import { deadLetterQueue } from "./queue.js";

const connection = new Redis(
  process.env.REDIS_URL || "redis://127.0.0.1:6379",
  { maxRetriesPerRequest: null }
);

const processedJobs = new Set<string>();

const worker = new Worker(
  "worksphere-notifications",
  async (job: Job) => {
    const jobId = String(job.id ?? "");

    if (!jobId) throw new Error("Missing notification job ID");

    if (processedJobs.has(jobId)) {
      return { processed: true, duplicate: true, jobId };
    }

    const { organizationId, recipient, subject, message } = job.data ?? {};

    if (!organizationId || !recipient || !subject || !message) {
      throw new Error("Notification job has missing required fields");
    }

    console.log("Notification job processed", {
      jobId,
      organizationId,
      recipient,
      subject,
    });

    // Email provider integration is not connected yet.
    processedJobs.add(jobId);

    return { processed: true, jobId };
  },
  {
    connection,
    concurrency: 5,
    limiter: { max: 50, duration: 60000 },
  }
);

worker.on("completed", (job) => {
  console.log(`Job ${job.id} completed`);
});

worker.on("failed", async (job, error) => {
  console.error(`Job ${job?.id} failed: ${error.message}`);

  if (!job) return;

  const maxAttempts = job.opts.attempts ?? 1;

  if (job.attemptsMade >= maxAttempts) {
    try {
      await deadLetterQueue.add(
        "failed-notification",
        {
          originalJobId: job.id,
          originalName: job.name,
          originalData: job.data,
          error: error.message,
          failedAt: new Date().toISOString(),
        },
        { jobId: `dead-${job.id}` }
      );

      console.error(`Job ${job.id} moved to dead-letter queue`);
    } catch (dlqError) {
      console.error("Failed to transfer job to DLQ:", dlqError);
    }
  }
});

worker.on("error", (error) => {
  console.error("Worker error:", error.message);
});

console.log("WorkSphere notification worker started");

let shuttingDown = false;

async function shutdown() {
  if (shuttingDown) return;
  shuttingDown = true;

  console.log("Shutting down worker...");

  try {
    await worker.close();
    await connection.quit();
    console.log("Worker shut down safely");
    process.exit(0);
  } catch (error) {
    console.error("Shutdown failed:", error);
    process.exit(1);
  }
}

process.on("SIGTERM", shutdown);
process.on("SIGINT", shutdown);
