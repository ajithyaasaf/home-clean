import { neon, neonConfig } from '@neondatabase/serverless';
import { and, desc, eq, inArray } from 'drizzle-orm';
import { drizzle } from 'drizzle-orm/neon-http';
import * as schema from './schema.ts';

export * from './schema.ts';
export { and, desc, eq, inArray };

// In Node.js environments, resolve Neon via 8.8.8.8 / 1.1.1.1 with fallback IPs and
// single transient retry on ECONNRESET/timeout so ISP DNS/idle socket drops never fail requests.
if (typeof process !== 'undefined' && process.versions?.node) {
  try {
    const https = await import('node:https');
    const dns = await import('node:dns/promises');

    const resolver = new dns.Resolver();
    resolver.setServers(['8.8.8.8', '1.1.1.1']);

    const fallbackNeonIps = ['3.14.138.241', '77.112.129.102', '3.142.41.151'];
    const dnsCache = new Map<string, { ips: string[]; exp: number }>();

    async function resolveHost(hostname: string): Promise<string[]> {
      const now = Date.now();
      const cached = dnsCache.get(hostname);
      if (cached && cached.exp > now) return cached.ips;
      try {
        const addrs = await resolver.resolve4(hostname);
        if (addrs && addrs.length > 0) {
          dnsCache.set(hostname, { ips: addrs, exp: now + 300_000 });
          return addrs;
        }
      } catch (err) {
        if (cached?.ips.length) return cached.ips;
        if (hostname.includes('neon.tech')) return fallbackNeonIps;
        throw err;
      }
      return cached?.ips ?? fallbackNeonIps;
    }

    const agent = new https.Agent({
      keepAlive: false,
      maxSockets: 25,
      lookup: async (hostname, options, callback) => {
        try {
          const addrs = await resolveHost(hostname);
          if (options && options.all) {
            (callback as any)(null, addrs.map((a) => ({ address: a, family: 4 })));
          } else {
            (callback as any)(null, addrs[0]!, 4);
          }
        } catch (err) {
          (callback as any)(err as Error, '', 4);
        }
      },
    });

    const singleHttpsFetch = (url: unknown, init: Record<string, unknown> = {}) =>
      new Promise<Response>((resolve, reject) => {
        const u = new URL(typeof url === 'string' ? url : String(url));
        const headers: Record<string, string> = {};
        if (init.headers) {
          if (typeof (init.headers as Headers).forEach === 'function') {
            (init.headers as Headers).forEach((v, k) => {
              headers[k] = v;
            });
          } else {
            Object.assign(headers, init.headers);
          }
        }

        const req = https.request(
          u,
          {
            method: (init.method as string) || 'POST',
            headers,
            agent,
            servername: u.hostname,
            timeout: 15000,
          },
          (res) => {
            const chunks: Buffer[] = [];
            res.on('data', (c) => chunks.push(Buffer.isBuffer(c) ? c : Buffer.from(c)));
            res.on('end', () => {
              const body = Buffer.concat(chunks).toString();
              resolve(
                new Response(body, {
                  status: res.statusCode || 200,
                  statusText: res.statusMessage || '',
                  headers: res.headers as Record<string, string>,
                })
              );
            });
          }
        );
        req.on('timeout', () => {
          req.destroy(new Error('Database query timed out after 15s'));
        });
        req.on('error', reject);
        if (init.body) {
          req.write(init.body);
        }
        req.end();
      });

    neonConfig.fetchFunction = async (url: unknown, init: Record<string, unknown> = {}) => {
      let lastErr: unknown;
      for (let attempt = 0; attempt < 2; attempt++) {
        try {
          return await singleHttpsFetch(url, init);
        } catch (err) {
          lastErr = err;
          if (attempt === 0) continue;
        }
      }
      throw lastErr;
    };
  } catch {
    // Edge/browser environments
  }
}

export function createDb(databaseUrl: string) {
  const sql = neon(databaseUrl);
  return drizzle(sql, { schema });
}

export async function syncCatalogFromNeon(databaseUrl: string) {
  const db = createDb(databaseUrl);
  const [activeZones, activeServices] = await Promise.all([
    db.select().from(schema.zones).where(eq(schema.zones.isActive, true)),
    db.select().from(schema.services).where(eq(schema.services.isActive, true)),
  ]);
  return { activeZones, activeServices };
}

export type HomeCleanDb = ReturnType<typeof createDb>;
