import { neon } from '@neondatabase/serverless';
import { drizzle } from 'drizzle-orm/neon-http';
import * as schema from './schema';

// DNS lookup override to bypass DNS restrictions/failures (e.g. "TypeError: fetch failed" / ENOTFOUND)
// in local environments by forcing the use of Google/Cloudflare public DNS servers for neon.tech domains.
if (typeof window === 'undefined') {
  try {
    const dns = require('dns');
    if (dns && dns.setServers && dns.lookup) {
      dns.setServers(['8.8.8.8', '1.1.1.1']);
      const originalLookup = dns.lookup;
      dns.lookup = function (hostname: any, options: any, callback: any) {
        let cb = callback;
        let opts = options;
        if (typeof options === 'function') {
          cb = options;
          opts = {};
        }

        if (hostname && typeof hostname === 'string' && hostname.endsWith('neon.tech')) {
          dns.resolve4(hostname, (err: any, addresses: any) => {
            if (err || !addresses || addresses.length === 0) {
              originalLookup(hostname, opts, cb);
            } else {
              if (opts && opts.all) {
                cb(
                  null,
                  addresses.map((addr: string) => ({ address: addr, family: 4 }))
                );
              } else {
                cb(null, addresses[0], 4);
              }
            }
          });
        } else {
          originalLookup(hostname, opts, cb);
        }
      };
    }
  } catch (e) {
    // Ignore error if 'dns' is not available (e.g. Edge runtime)
  }
}

const globalForDb = globalThis as unknown as {
  conn: ReturnType<typeof neon> | undefined;
};

const conn = globalForDb.conn ?? neon(process.env.DATABASE_URL!);
if (process.env.NODE_ENV !== 'production') globalForDb.conn = conn;

export const db = drizzle(conn, { schema });
export type DB = typeof db;
