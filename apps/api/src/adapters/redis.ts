export interface UpstashRedisConfig {
  url?: string;
  token?: string;
}

/**
 * Lightweight Upstash REST Redis client (zero Node socket dependencies,
 * works identically in Cloudflare Workers and Node).
 */
export class UpstashRedisClient {
  private readonly url?: string;
  private readonly token?: string;

  constructor(config: UpstashRedisConfig) {
    this.url = config.url;
    this.token = config.token;
  }

  get isConfigured(): boolean {
    return Boolean(this.url && this.token);
  }

  private async exec<T>(command: Array<string | number>): Promise<T | null> {
    if (!this.url || !this.token) return null;
    const res = await fetch(this.url, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${this.token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(command),
    });
    if (!res.ok) {
      throw new Error(`Upstash Redis error: ${res.status}`);
    }
    const json = (await res.json()) as { result: T };
    return json.result;
  }

  async geoAddPartner(zoneId: string, lng: number, lat: number, partnerId: string): Promise<void> {
    await this.exec(['GEOADD', `geo:partners:${zoneId}`, lng, lat, partnerId]);
  }

  async geoSearchPartners(
    zoneId: string,
    lng: number,
    lat: number,
    radiusKm = 5
  ): Promise<string[]> {
    const result = await this.exec<string[]>([
      'GEOSEARCH',
      `geo:partners:${zoneId}`,
      'FROMLONLAT',
      lng,
      lat,
      'BYRADIUS',
      radiusKm,
      'km',
      'ASC',
    ]);
    return result ?? [];
  }

  async acquireLock(lockKey: string, ttlSeconds = 30): Promise<boolean> {
    if (!this.isConfigured) return true;
    const res = await this.exec<string | null>(['SET', lockKey, '1', 'NX', 'EX', ttlSeconds]);
    return res === 'OK';
  }

  async releaseLock(lockKey: string): Promise<void> {
    if (!this.isConfigured) return;
    await this.exec(['DEL', lockKey]);
  }
}
