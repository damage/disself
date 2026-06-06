import { sleep } from "../utils/snowflake.js";

interface PendingRequest<T> {
  run: () => Promise<T>;
  resolve: (value: T) => void;
  reject: (err: unknown) => void;
}

interface BucketState {
  remaining: number;
  reset: number; 
  limit: number;
  queue: PendingRequest<unknown>[];
  processing: boolean;
}

export class RateLimitManager {
  private buckets = new Map<string, BucketState>();
  private routeToBucket = new Map<string, string>();
  private globalReset = 0;

  async run<T>(routeKey: string, fn: () => Promise<T>): Promise<T> {
    const bucketKey = this.routeToBucket.get(routeKey) ?? routeKey;
    let bucket = this.buckets.get(bucketKey);
    if (!bucket) {
      bucket = {
        remaining: 1,
        reset: 0,
        limit: 1,
        queue: [],
        processing: false,
      };
      this.buckets.set(bucketKey, bucket);
    }

    return new Promise<T>((resolve, reject) => {
      bucket!.queue.push({
        run: fn as () => Promise<unknown>,
        resolve: resolve as (v: unknown) => void,
        reject,
      });
      void this.process(bucketKey);
    });
  }

  applyHeaders(routeKey: string, headers: Headers): void {
    const bucketHeader = headers.get("x-ratelimit-bucket");
    const remaining = headers.get("x-ratelimit-remaining");
    const reset = headers.get("x-ratelimit-reset");
    const limit = headers.get("x-ratelimit-limit");
    const isGlobal = headers.get("x-ratelimit-global");
    const retryAfter = headers.get("retry-after");

    const bucketKey = bucketHeader ?? routeKey;
    if (bucketHeader) this.routeToBucket.set(routeKey, bucketHeader);

    let bucket = this.buckets.get(bucketKey);
    if (!bucket) {
      bucket = {
        remaining: 1,
        reset: 0,
        limit: 1,
        queue: [],
        processing: false,
      };
      this.buckets.set(bucketKey, bucket);
    }

    if (remaining !== null) bucket.remaining = Number(remaining);
    if (reset !== null) bucket.reset = Number(reset) * 1000;
    if (limit !== null) bucket.limit = Number(limit);

    if (isGlobal === "true" && retryAfter) {
      this.globalReset = Date.now() + Number(retryAfter) * 1000;
    }
  }

  private async process(bucketKey: string): Promise<void> {
    const bucket = this.buckets.get(bucketKey);
    if (!bucket || bucket.processing) return;
    bucket.processing = true;

    try {
      while (bucket.queue.length > 0) {
        const now = Date.now();

        if (this.globalReset > now) {
          await sleep(this.globalReset - now);
          continue;
        }
        if (bucket.remaining <= 0 && bucket.reset > now) {
          await sleep(bucket.reset - now);
        }

        const job = bucket.queue.shift()!;
        try {
          const result = await job.run();
          job.resolve(result);
        } catch (err) {
          job.reject(err);
        }
      }
    } finally {
      bucket.processing = false;
    }
  }
}
