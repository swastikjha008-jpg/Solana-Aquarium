export class ServiceError extends Error {
  constructor(
    public status: number,
    public code: string,
  ) {
    super(code);
  }
}
export class Cache<T> {
  private entries = new Map<string, { value: T; until: number }>();
  private pending = new Map<string, Promise<T>>();
  hits = 0;
  misses = 0;
  constructor(
    private capacity: number,
    private clock = Date.now,
  ) {}
  get(key: string): T | undefined {
    const item = this.entries.get(key);
    if (!item) return undefined;
    this.entries.delete(key);
    if (item.until <= this.clock()) return undefined;
    this.entries.set(key, item);
    return item.value;
  }
  set(key: string, value: T, ttl: number) {
    this.entries.delete(key);
    this.entries.set(key, { value, until: this.clock() + ttl });
    if (this.entries.size > this.capacity) this.entries.delete(this.entries.keys().next().value!);
  }
  async load(key: string, ttl: number, fetcher: () => Promise<T>, nullTtl = ttl): Promise<T> {
    const value = this.get(key);
    if (value !== undefined) {
      this.hits++;
      return value;
    }
    const pending = this.pending.get(key);
    if (pending) {
      this.hits++;
      return pending;
    }
    if (this.pending.size >= 32) throw new ServiceError(503, 'BUSY');
    this.misses++;
    const job = Promise.resolve()
      .then(fetcher)
      .then((v) => {
        this.set(key, v, v === null ? nullTtl : ttl);
        return v;
      });
    this.pending.set(key, job);
    try {
      return await job;
    } finally {
      this.pending.delete(key);
    }
  }
}
