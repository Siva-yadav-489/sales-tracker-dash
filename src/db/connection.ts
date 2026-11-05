import dns from "node:dns";

// Optimize DNS resolution to prefer IPv4 first, avoiding dual-stack IPv6 lookup delays on Windows/local networks
if (typeof dns.setDefaultResultOrder === "function") {
  dns.setDefaultResultOrder("ipv4first");
}

export function installNeonDnsFallback() {
  // Kept for backwards compatibility. Native DNS resolution via OS/Vercel platform resolver
  // is preserved without overriding dns.lookup, ensuring full compatibility with Node.js net/tls,
  // pg connection pooling, and serverless environments.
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
