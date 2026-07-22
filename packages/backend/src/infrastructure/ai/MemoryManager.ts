import IORedis from 'ioredis';
import { config } from '../../config';
import AIMemory from '../db/models/AIMemory';
import mongoose from 'mongoose';

export class MemoryManager {
  private redis: IORedis | null = null;
  private localShortTermMemory: Record<string, string[]> = {}; // Memory fallback map

  constructor() {
    if (config.redisUrl) {
      try {
        this.redis = new IORedis(config.redisUrl);
        this.redis.on('error', (err) => {
          console.warn('MemoryManager Redis connection failed, using local RAM fallback.', err.message);
          this.redis = null;
        });
      } catch (err) {
        console.warn('Failed to start Redis client inside MemoryManager.');
      }
    }
  }

  private getSessionKey(userId: string, projectId: string): string {
    return `ai-mem:${userId}:${projectId}`;
  }

  /**
   * Save transient chat interactions to the short term cache (Redis / RAM fallback)
   */
  public async saveShortTermMemory(userId: string, projectId: string, role: 'user' | 'assistant', text: string): Promise<void> {
    const key = this.getSessionKey(userId, projectId);
    const logItem = JSON.stringify({ role, text, timestamp: new Date().toISOString() });

    if (this.redis) {
      try {
        // Push message to list and keep only the last 20 messages
        await this.redis.rpush(key, logItem);
        await this.redis.ltrim(key, -20, -1);
        await this.redis.expire(key, 3600 * 2); // 2 hour TTL
        return;
      } catch (err) {
        console.warn('Redis short term memory push failed, falling back.');
      }
    }

    // Local RAM Cache fallback
    if (!this.localShortTermMemory[key]) {
      this.localShortTermMemory[key] = [];
    }
    this.localShortTermMemory[key].push(logItem);
    if (this.localShortTermMemory[key].length > 20) {
      this.localShortTermMemory[key].shift();
    }
  }

  /**
   * Fetch chat interactions from short term cache
   */
  public async getShortTermMemory(userId: string, projectId: string): Promise<Array<{ role: string; text: string }>> {
    const key = this.getSessionKey(userId, projectId);
    let rawMessages: string[] = [];

    if (this.redis) {
      try {
        rawMessages = await this.redis.lrange(key, 0, -1);
      } catch (err) {
        console.warn('Redis short term memory read failed, falling back.');
        rawMessages = this.localShortTermMemory[key] || [];
      }
    } else {
      rawMessages = this.localShortTermMemory[key] || [];
    }

    return rawMessages.map((msg) => {
      try {
        return JSON.parse(msg);
      } catch {
        return { role: 'user', text: msg };
      }
    });
  }

  /**
   * Clears short term cache
   */
  public async clearShortTermMemory(userId: string, projectId: string): Promise<void> {
    const key = this.getSessionKey(userId, projectId);
    if (this.redis) {
      try {
        await this.redis.del(key);
      } catch (err) {
        console.warn('Failed to delete Redis short term memory');
      }
    }
    delete this.localShortTermMemory[key];
  }

  /**
   * Save long-term memory key preferences or resolved bugs to MongoDB
   */
  public async saveLongTermMemory(
    userId: string,
    projectId: string,
    type: 'preference' | 'conversation' | 'resolved_bug',
    key: string,
    value: any
  ): Promise<void> {
    try {
      await AIMemory.findOneAndUpdate(
        {
          projectId: new mongoose.Types.ObjectId(projectId),
          userId: new mongoose.Types.ObjectId(userId),
          type,
          key
        },
        {
          value,
          timestamp: new Date()
        },
        { upsert: true, new: true }
      );
    } catch (err) {
      console.error('Failed to save long term memory in MongoDB:', err);
    }
  }

  /**
   * Retrieve all long term memories (preferences, styles, bug histories)
   */
  public async getLongTermMemories(userId: string, projectId: string): Promise<any[]> {
    try {
      return await AIMemory.find({
        projectId: new mongoose.Types.ObjectId(projectId),
        userId: new mongoose.Types.ObjectId(userId)
      });
    } catch (err) {
      console.error('Failed to get long term memories:', err);
      return [];
    }
  }
}

export default MemoryManager;
