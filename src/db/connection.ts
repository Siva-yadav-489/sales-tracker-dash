import dns from "node:dns";

dns.setDefaultResultOrder("ipv4first");

const NEON_HOST_SUFFIX = ".neon.tech";
const PUBLIC_DNS_SERVERS = ["8.8.8.8", "1.1.1.1"];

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

    // If resolving a Neon host, resolve via fast public DNS (Google/Cloudflare) directly
    // rather than waiting 5-10 seconds for broken ISP/OS DNS timeouts.
    if (typeof hostname === "string" && hostname.endsWith(NEON_HOST_SUFFIX)) {
      resolver.resolve4(hostname, (resolveError, addresses) => {
        if (!resolveError && addresses && addresses.length > 0) {
          const wantsAll =
            typeof lookupOptions === "object" &&
            lookupOptions !== null &&
            "all" in lookupOptions &&
            lookupOptions.all;

          if (wantsAll) {
            cb(
              null,
              addresses.map((resolvedAddress) => ({ address: resolvedAddress, family: 4 })),
            );
            return;
          }

          cb(null, addresses[0], 4);
          return;
        }

        // If public DNS resolver fails, fallback to original OS lookup
        originalLookup(hostname, lookupOptions as dns.LookupOneOptions, (error, address, family) => {
          cb(error, address, family);
        });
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
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 10000,
  };
}
