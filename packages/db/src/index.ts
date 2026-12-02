import { neon, neonConfig } from '@neondatabase/serverless';
import { and, desc, eq, inArray } from 'drizzle-orm';
import { drizzle } from 'drizzle-orm/neon-http';
import * as schema from './schema.ts';

export * from './schema.ts';
export { and, desc, eq, inArray };

// In Node.js environments, use an explicit DNS Resolver with Google & Cloudflare DNS (8.8.8.8, 1.1.1.1)
// with in-memory caching and persistent HTTP keepAlive agent to eliminate ISP router DNS timeouts.
if (typeof process !== 'undefined' && process.versions?.node) {
  try {
    const https = await import('node:https');
    const dns = await import('node:dns/promises');

    const resolver = new dns.Resolver();
    resolver.setServers(['8.8.8.8', '1.1.1.1']);

    // Pre-seed known Neon AWS Ohio IPs and cache lookups for 30 minutes
    const staticNeonIps = ['3.14.138.241', '77.112.129.102', '3.142.41.151'];
    const dnsCache = new Map<string, { ips: string[]; exp: number }>([
      ['api.c-8.us-east-2.aws.neon.tech', { ips: staticNeonIps, exp: Date.now() + 1800_000 }],
      ['c-8.us-east-2.aws.neon.tech', { ips: staticNeonIps, exp: Date.now() + 1800_000 }],
      ['ep-fragrant-meadow-bddmeva5-pooler.c-8.us-east-2.aws.neon.tech', { ips: staticNeonIps, exp: Date.now() + 1800_000 }],
    ]);

    async function resolveHost(hostname: string): Promise<string[]> {
      const now = Date.now();
      const cached = dnsCache.get(hostname);
      if (cached && cached.exp > now) {
        return cached.ips;
      }
      try {
        const addrs = await resolver.resolve4(hostname);
        if (addrs && addrs.length > 0) {
          dnsCache.set(hostname, { ips: addrs, exp: now + 1800_000 });
          return addrs;
        }
      } catch (err) {
        if (cached?.ips.length) return cached.ips;
        // Fallback for any neon.tech subdomain
        if (hostname.includes('neon.tech')) return staticNeonIps;
        throw err;
      }
      return cached?.ips ?? staticNeonIps;
    }

    const agent = new https.Agent({
      keepAlive: true,
      keepAliveMsecs: 60000,
      maxSockets: 50,
      maxFreeSockets: 20,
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

    neonConfig.fetchFunction = async (url: any, init: any = {}) => {
      return new Promise<Response>((resolve, reject) => {
        const u = new URL(typeof url === 'string' ? url : url.toString());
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
            method: init.method || 'POST',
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
