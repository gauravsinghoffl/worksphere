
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
    backoff: { type: "exponential", delay: 2000 },
    removeOnComplete: 1000,
    removeOnFail: 5000,
  },
});

export async function enqueueNotification(data: {
  organizationId: string;
  recipient: string;
  subject: string;
  message: string;
}) {
  return notificationQueue.add("notification", data, {
    jobId: `notification-${data.organizationId}-${Date.now()}`,
  });
}
