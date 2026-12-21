export function getMetadataBaseUrl(): string {
  const configuredUrl = process.env.NEXT_PUBLIC_SITE_URL;
  if (configuredUrl && configuredUrl.trim().length > 0) {
    return configuredUrl.trim().replace(/\/+$/, "");
  }
  return "https://klaibaan.com";
}

export function getSiteUrl(): string {
  const configuredUrl = process.env.NEXT_PUBLIC_SITE_URL;
  if (configuredUrl && configuredUrl.trim().length > 0) {
    return configuredUrl.trim().replace(/\/+$/, "");
  }

  const vercelUrl = process.env.VERCEL_URL;
  if (vercelUrl && vercelUrl.trim().length > 0) {
    const cleanVercelUrl = vercelUrl.trim().replace(/\/+$/, "");
    if (
      cleanVercelUrl.startsWith("http://") ||
      cleanVercelUrl.startsWith("https://")
    ) {
      return cleanVercelUrl;
    }
    return `https://${cleanVercelUrl}`;
  }

  return "http://localhost:3000";
}
