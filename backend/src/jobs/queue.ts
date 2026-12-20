
import { Queue } from "bullmq";
import { Redis } from "ioredis";

const connection = new Redis(
  process.env.REDIS_URL || "redis://127.0.0.1:6379",
  { maxRetriesPerRequest: null }
);

export const notificationQueue = new Queue("worksphere-notifications", {
  connection,
  defaultJobOptions: {
    attempts: 3,
    backoff: {
      type: "exponential",
      delay: 2000,
    },
    removeOnComplete: 1000,
    removeOnFail: 5000,
  },
});

// Stores jobs that exhaust their retry attempts.
export const deadLetterQueue = new Queue("worksphere-notifications-dlq", {
  connection,
  defaultJobOptions: {
    removeOnComplete: false,
    removeOnFail: false,
  },
});

export async function enqueueNotification(
  data: {
    organizationId: string;
    recipient: string;
    subject: string;
    message: string;
  },
  idempotencyKey?: string
) {
  return notificationQueue.add("notification", data, {
    jobId: idempotencyKey
      ? `notification-${idempotencyKey}`
      : `notification-${data.organizationId}-${Date.now()}`,
  });
}
