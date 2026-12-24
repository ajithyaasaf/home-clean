import { neon, neonConfig } from '@neondatabase/serverless';
import { and, desc, eq, inArray } from 'drizzle-orm';
import { drizzle } from 'drizzle-orm/neon-http';
import * as schema from './schema.ts';

export * from './schema.ts';
export { and, desc, eq, inArray };

// In Node.js environments, resolve Neon hostnames via 8.8.8.8 / 1.1.1.1 with fallback to
// OS DNS and a single transient retry on ECONNRESET/timeout (supports any Neon AWS region).
if (typeof process !== 'undefined' && process.versions?.node) {
  try {
    const https = await import('node:https');
    const dnsPromises = await import('node:dns/promises');
    const dnsCallback = await import('node:dns');

    const resolver = new dnsPromises.Resolver();
    resolver.setServers(['8.8.8.8', '1.1.1.1']);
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
      } catch {
        if (cached?.ips.length) return cached.ips;
      }
      const fallback = await new Promise<string>((resolve, reject) => {
        dnsCallback.lookup(hostname, { family: 4 }, (err, addr) => {
          if (err || !addr) reject(err ?? new Error(`DNS lookup failed for ${hostname}`));
          else resolve(addr);
        });
      });
      dnsCache.set(hostname, { ips: [fallback], exp: now + 60_000 });
      return [fallback];
    }

    const agent = new https.Agent({
      keepAlive: false,
      maxSockets: 25,
      lookup: (hostname, options, callback) => {
        resolveHost(hostname)
          .then((addrs) => {
            if (options && (options as { all?: boolean }).all) {
              (callback as Function)(null, addrs.map((a) => ({ address: a, family: 4 })));
            } else {
              (callback as Function)(null, addrs[0]!, 4);
            }
          })
          .catch((err) => {
            (callback as Function)(err as Error, '', 4);
          });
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
