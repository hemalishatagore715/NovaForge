import { Queue, Worker, Job } from 'bullmq';
import IORedis from 'ioredis';
import { executeCode, ExecutionRequest, ExecutionResult } from '../sandbox/runner';
import { config } from '../../config';

let executionQueue: Queue | null = null;
let isRedisConnected = false;

// Initialize Redis client safely
const createRedisClient = () => {
  try {
    const client = new IORedis(config.redisUrl, {
      maxRetriesPerRequest: null,
      enableOfflineQueue: false
    });
    
    client.on('error', (err) => {
      console.warn('Redis connection failed. BullMQ will run in local fallback mode.', err.message);
      isRedisConnected = false;
    });

    client.on('connect', () => {
      console.log('Redis connected successfully for BullMQ.');
      isRedisConnected = true;
    });

    return client;
  } catch (error) {
    console.warn('Failed to construct Redis client.');
    return null;
  }
};

const redisClient = createRedisClient();

if (redisClient) {
  try {
    executionQueue = new Queue('code-execution', {
      connection: redisClient
    });

    // Start Worker
    const worker = new Worker('code-execution', async (job: Job) => {
      console.log(`Processing execution job ${job.id}`);
      const request: ExecutionRequest = job.data;
      return await executeCode(request);
    }, {
      connection: redisClient
    });

    worker.on('completed', (job, result) => {
      console.log(`Job ${job.id} completed successfully.`);
    });

    worker.on('failed', (job, err) => {
      console.error(`Job ${job?.id} failed:`, err.message);
    });

  } catch (error: any) {
    console.warn('Could not initialize BullMQ queues:', error.message);
  }
}

export const addExecutionJob = async (request: ExecutionRequest): Promise<ExecutionResult> => {
  if (executionQueue && isRedisConnected) {
    try {
      const job = await executionQueue.add('execute-task', request, {
        removeOnComplete: true,
        removeOnFail: true
      });
      
      // Wait for job completion and read result
      const result = await job.waitUntilFinished(new Queue('code-execution', { connection: redisClient! }).token as any);
      return result as ExecutionResult;
    } catch (error: any) {
      console.warn('BullMQ job add failed, falling back to direct sandbox run.', error.message);
      return await executeCode(request);
    }
  } else {
    // Local fallback when Redis/BullMQ is down
    return await executeCode(request);
  }
};
