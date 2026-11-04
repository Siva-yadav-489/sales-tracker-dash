import dns from "node:dns";

dns.setDefaultResultOrder("ipv4first");

const NEON_HOST_SUFFIX = ".neon.tech";
const PUBLIC_DNS_SERVERS = ["8.8.8.8", "1.1.1.1"];

const dnsCache = new Map<string, { address: string; expiresAt: number }>();

export function installNeonDnsFallback() {
  const globalForDns = globalThis as unknown as { neonDnsFallbackInstalled?: boolean };
  if (globalForDns.neonDnsFallbackInstalled) {
    return;
  }
  globalForDns.neonDnsFallbackInstalled = true;

  const originalLookup = dns.lookup.bind(dns);
  const resolver = new dns.Resolver();
  resolver.setServers(PUBLIC_DNS_SERVERS);

  dns.lookup = ((
    hostname: string,
    options?: unknown,
    callback?: unknown,
  ) => {
    const hasOptions = typeof options !== "function";
    const cb = (hasOptions ? callback : options) as (
      error: NodeJS.ErrnoException | null,
      address: string | dns.LookupAddress[],
      family?: number,
    ) => void;
    const lookupOptions = hasOptions ? options : undefined;

    // Check in-memory DNS cache first for instant resolution
    const now = Date.now();
    const cached = dnsCache.get(hostname);
    if (cached && cached.expiresAt > now) {
      cb(null, cached.address, 4);
      return;
    }

    // For Neon endpoints, query fast public DNS and OS lookup concurrently to avoid long ISP hangs
    if (typeof hostname === "string" && hostname.endsWith(NEON_HOST_SUFFIX)) {
      let resolved = false;

      const complete = (err: NodeJS.ErrnoException | null, address: string) => {
        if (resolved) return;
        resolved = true;
        if (!err && address) {
          dnsCache.set(hostname, { address, expiresAt: Date.now() + 60000 });
          cb(null, address, 4);
        } else {
          cb(err, address, 4);
        }
      };

      // 1. Query public DNS resolver (8.8.8.8 / 1.1.1.1)
      resolver.resolve4(hostname, (resErr, addresses) => {
        if (!resErr && addresses && addresses[0]) {
          complete(null, addresses[0]);
        }
      });

      // 2. Query original OS lookup in parallel
      originalLookup(hostname, lookupOptions as dns.LookupOneOptions, (osErr, address) => {
        if (!osErr && typeof address === "string") {
          complete(null, address);
        } else if (!resolved) {
          // If OS lookup fails first, wait slightly for public resolver before returning error
          setTimeout(() => {
            if (!resolved) complete(osErr, typeof address === "string" ? address : "");
          }, 350);
        }
      });
      return;
    }

    originalLookup(hostname, lookupOptions as dns.LookupOneOptions, (error, address, family) => {
      cb(error, address, family);
    });
  }) as unknown as typeof dns.lookup;
}

export function withVerifyFullSsl(connectionString: string) {
  if (/[?&]sslmode=verify-full(?:&|$)/i.test(connectionString)) {
    return connectionString;
  }

  if (/[?&]sslmode=(require|prefer|verify-ca)(?:&|$)/i.test(connectionString)) {
    return connectionString.replace(/sslmode=(require|prefer|verify-ca)/i, "sslmode=verify-full");
  }

  const separator = connectionString.includes("?") ? "&" : "?";
  return `${connectionString}${separator}sslmode=verify-full`;
}

export function getDatabaseUrl() {
  const connectionString = process.env.NEON_DATABASE_URL || process.env.DATABASE_URL;

  if (!connectionString) {
    throw new Error("NEON_DATABASE_URL must be set before using the database.");
  }

  return withVerifyFullSsl(connectionString);
}

export function getPoolConfig() {
  installNeonDnsFallback();

  return {
    connectionString: getDatabaseUrl(),
    max: 10,
    idleTimeoutMillis: 10000,
    connectionTimeoutMillis: 8000,
    keepAlive: true,
    keepAliveInitialDelayMillis: 10000,
  };
}
