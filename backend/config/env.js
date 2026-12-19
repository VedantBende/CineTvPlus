import dotenv from 'dotenv';
import dns from 'dns';

// Force Node to prioritize IPv4 over IPv6 to avoid ENETUNREACH errors in cloud environments
if (dns.setDefaultResultOrder) {
  dns.setDefaultResultOrder('ipv4first');
}

// Load environment variables from .env before any other ES module evaluates
if (process.env.NODE_ENV !== 'production') {
  dotenv.config();
}
