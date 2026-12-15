import type { MetadataRoute } from "next";

function getBaseUrl(): string {
  const prodUrl = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  if (prodUrl) return `https://${prodUrl}`;

  const previewUrl = process.env.VERCEL_URL;
  if (previewUrl) return `https://${previewUrl}`;

  return "https://sijak-phkm-2027.vercel.app";
}

export default function robots(): MetadataRoute.Robots {
  const baseUrl = getBaseUrl();

  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/login"],
        disallow: [
          "/admin",
          "/beranda",
          "/data-harian",
          "/lapangan",
          "/laporan",
          "/pelanggaran",
          "/pemantauan",
          "/pemeriksaan",
        ],
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
