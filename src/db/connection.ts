import dns from "node:dns";

// Optimize DNS resolution to prefer IPv4 first, avoiding dual-stack IPv6 lookup delays on Windows/local networks
if (typeof dns.setDefaultResultOrder === "function") {
  dns.setDefaultResultOrder("ipv4first");
}

const NEON_HOST_SUFFIX = ".neon.tech";
const PUBLIC_DNS_SERVERS = ["8.8.8.8", "1.1.1.1", "8.8.4.4"];
const DNS_CACHE_TTL_MS = 5 * 60 * 1000; // 5 minutes

interface CachedDnsEntry {
  addresses: string[];
  expiresAt: number;
}

const dnsCache = new Map<string, CachedDnsEntry>();
const inFlightLookups = new Map<string, Promise<string[]>>();

type LookupCallback = (
  err: NodeJS.ErrnoException | null,
  address?: string | dns.LookupAddress[],
  family?: number,
) => void;

type DnsLookupFunction = typeof dns.lookup;
type DnsPromisesLookupFunction = typeof dns.promises.lookup;

export function installNeonDnsFallback() {
  // In Vercel serverless environments, AWS Route 53 handles Neon domain resolution natively.
  if (process.env.VERCEL) {
    return;
  }

  const globalForDns = globalThis as unknown as {
    neonDnsFallbackInstalled?: boolean;
  };
  if (globalForDns.neonDnsFallbackInstalled) {
    return;
  }
  globalForDns.neonDnsFallbackInstalled = true;

  const resolver = new dns.Resolver();
  resolver.setServers(PUBLIC_DNS_SERVERS);

  function resolveNeonHost(hostname: string): Promise<string[]> {
    const cached = dnsCache.get(hostname);
    if (cached && cached.expiresAt > Date.now()) {
      return Promise.resolve(cached.addresses);
    }

    const existingInFlight = inFlightLookups.get(hostname);
    if (existingInFlight) {
      return existingInFlight;
    }

    const lookupPromise = new Promise<string[]>((resolve, reject) => {
      resolver.resolve4(hostname, (err, addresses) => {
        if (!err && addresses && addresses.length > 0) {
          dnsCache.set(hostname, {
            addresses,
            expiresAt: Date.now() + DNS_CACHE_TTL_MS,
          });
          resolve(addresses);
        } else {
          reject(err || new Error(`Failed to resolve ${hostname}`));
        }
      });
    }).finally(() => {
      inFlightLookups.delete(hostname);
    });

    inFlightLookups.set(hostname, lookupPromise);
    return lookupPromise;
  }

  const originalLookup: DnsLookupFunction = dns.lookup.bind(dns);

  function delegateOriginalLookup(
    hostname: string,
    options?: unknown,
    callback?: unknown,
  ) {
    if (typeof options === "function") {
      (originalLookup as (h: string, c: unknown) => void)(hostname, options);
    } else {
      (originalLookup as (h: string, o: unknown, c: unknown) => void)(
        hostname,
        options,
        callback,
      );
    }
  }

  dns.lookup = ((hostname: string, options?: unknown, callback?: unknown) => {
    if (typeof hostname !== "string" || !hostname.endsWith(NEON_HOST_SUFFIX)) {
      delegateOriginalLookup(hostname, options, callback);
      return;
    }

    let cb: LookupCallback;
    let isAll = false;

    if (typeof options === "function") {
      cb = options as LookupCallback;
    } else {
      cb = callback as LookupCallback;
      if (typeof options === "object" && options !== null) {
        isAll = Boolean((options as { all?: boolean }).all);
      }
    }

    resolveNeonHost(hostname)
      .then((addresses) => {
        if (isAll) {
          cb(
            null,
            addresses.map((address) => ({ address, family: 4 })),
          );
        } else {
          cb(null, addresses[0], 4);
        }
      })
      .catch(() => {
        delegateOriginalLookup(hostname, options, callback);
      });
  }) as unknown as DnsLookupFunction;

  if (dns.promises && typeof dns.promises.lookup === "function") {
    const originalPromisesLookup: DnsPromisesLookupFunction =
      dns.promises.lookup.bind(dns.promises);
    dns.promises.lookup = (async (
      hostname: string,
      options?: dns.LookupOptions | number,
    ) => {
      if (
        typeof hostname !== "string" ||
        !hostname.endsWith(NEON_HOST_SUFFIX)
      ) {
        return originalPromisesLookup(hostname, options as dns.LookupOptions);
      }
      const isAll =
        typeof options === "object" && options !== null && Boolean(options.all);
      try {
        const addresses = await resolveNeonHost(hostname);
        if (isAll) {
          return addresses.map((address) => ({
            address,
            family: 4,
          })) as dns.LookupAddress[];
        }
        return { address: addresses[0], family: 4 } as dns.LookupAddress;
      } catch {
        return originalPromisesLookup(hostname, options as dns.LookupOptions);
      }
    }) as DnsPromisesLookupFunction;
  }
}

// Ensure DNS fallback is initialized whenever this module is imported
installNeonDnsFallback();

export function withVerifyFullSsl(connectionString: string) {
  if (/[?&]sslmode=verify-full(?:&|$)/i.test(connectionString)) {
    return connectionString;
  }

  if (/[?&]sslmode=(require|prefer|verify-ca)(?:&|$)/i.test(connectionString)) {
    return connectionString.replace(
      /sslmode=(require|prefer|verify-ca)/i,
      "sslmode=verify-full",
    );
  }

  const separator = connectionString.includes("?") ? "&" : "?";
  return `${connectionString}${separator}sslmode=verify-full`;
}

export function getDatabaseUrl() {
  const connectionString = process.env.NEON_DATABASE_URL;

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
