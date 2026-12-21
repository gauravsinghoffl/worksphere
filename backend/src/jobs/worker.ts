
import { Worker, Job } from "bullmq";
import { Redis } from "ioredis";
import { randomUUID } from "crypto";
import { deadLetterQueue } from "./queue.js";
import { sendEmail } from "../services/email.service.js";

const connection = new Redis(
  process.env.REDIS_URL || "redis://127.0.0.1:6379",
  { maxRetriesPerRequest: null }
);

const DONE_TTL_SECONDS = 30 * 24 * 60 * 60;
const LOCK_TTL_SECONDS = 300;

const worker = new Worker(
  "worksphere-notifications",
  async (job: Job) => {
    const jobId = String(job.id ?? "");

    if (!jobId) {
      throw new Error("Missing notification job ID");
    }

    const doneKey = `worksphere:notification:done:${jobId}`;
    const lockKey = `worksphere:notification:lock:${jobId}`;

    // Redis remembers completed jobs even after worker restarts.
    const alreadyCompleted = await connection.get(doneKey);

    if (alreadyCompleted) {
      console.log("Skipping previously completed notification", { jobId });
      return { processed: true, duplicate: true, jobId };
    }

    const { organizationId, recipient, subject, message } = job.data ?? {};

    if (!organizationId || !recipient || !subject || !message) {
      throw new Error("Notification job has missing required fields");
    }

    // Prevent two workers from processing the same notification simultaneously.
    const lockToken = randomUUID();

    const lockAcquired = await connection.set(
      lockKey,
      lockToken,
      "EX",
      LOCK_TTL_SECONDS,
      "NX"
    );

    if (lockAcquired !== "OK") {
      throw new Error(`Notification job ${jobId} is already being processed`);
    }

    try {
      // Check again after acquiring the lock.
      const completedAfterLock = await connection.get(doneKey);

      if (completedAfterLock) {
        return { processed: true, duplicate: true, jobId };
      }

      await sendEmail({
        to: recipient,
        subject,
        text: message,
      });

      // Persist completion so retries and restarted workers can skip the job.
      await connection.set(
        doneKey,
        "1",
        "EX",
        DONE_TTL_SECONDS
      );

      console.log("Notification email sent", {
        jobId,
        organizationId,
        recipient,
      });

      return { processed: true, jobId };
    } finally {
      // Release only the lock owned by this worker.
      await connection.eval(
        `if redis.call("get", KEYS[1]) == ARGV[1] then
           return redis.call("del", KEYS[1])
         else
           return 0
         end`,
        1,
        lockKey,
        lockToken
      );
    }
  },
  {
    connection,
    concurrency: 5,
    limiter: {
      max: 50,
      duration: 60000,
    },
  }
);

worker.on("completed", (job) => {
  console.log(`Notification job ${job.id} completed`);
});

worker.on("failed", async (job, error) => {
  console.error("Notification job failed", {
    jobId: job?.id,
    attemptsMade: job?.attemptsMade,
    error: error.message,
  });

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
        {
          jobId: `dead-${job.id}`,
        }
      );

      console.error(`Job ${job.id} moved to dead-letter queue`);
    } catch (dlqError) {
      console.error("Failed to transfer job to DLQ:", dlqError);
    }
  }
});

worker.on("error", (error) => {
  console.error("Notification worker error:", error.message);
});

console.log("WorkSphere notification worker started");

let shuttingDown = false;

async function shutdown() {
  if (shuttingDown) return;
  shuttingDown = true;

  console.log("Shutting down notification worker...");

  try {
    await worker.close();
    await connection.quit();
    await deadLetterQueue.close();

    console.log("Notification worker shut down safely");
    process.exit(0);
  } catch (error) {
    console.error("Worker shutdown failed:", error);
    process.exit(1);
  }
}

process.on("SIGTERM", shutdown);
process.on("SIGINT", shutdown);
