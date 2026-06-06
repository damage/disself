
export type Job = () => unknown | Promise<unknown>;

interface ScheduledTimer {
  type: "timeout" | "interval";
  handle: NodeJS.Timeout;
}

export class Scheduler {
  private jobs = new Map<string, ScheduledTimer>();

  setTimeout(id: string, delayMs: number, job: Job): void {
    this.cancel(id);
    const handle = setTimeout(async () => {
      this.jobs.delete(id);
      try {
        await job();
      } catch (err) {
        
        console.error(`[scheduler] job ${id} failed:`, err);
      }
    }, delayMs);
    this.jobs.set(id, { type: "timeout", handle });
  }

  setInterval(id: string, intervalMs: number, job: Job): void {
    this.cancel(id);
    const handle = setInterval(async () => {
      try {
        await job();
      } catch (err) {
        
        console.error(`[scheduler] job ${id} failed:`, err);
      }
    }, intervalMs);
    this.jobs.set(id, { type: "interval", handle });
  }

  cancel(id: string): boolean {
    const j = this.jobs.get(id);
    if (!j) return false;
    if (j.type === "timeout") clearTimeout(j.handle);
    else clearInterval(j.handle);
    this.jobs.delete(id);
    return true;
  }

  cancelAll(): void {
    for (const id of Array.from(this.jobs.keys())) this.cancel(id);
  }

  has(id: string): boolean {
    return this.jobs.has(id);
  }
}
