import type { APIRoute } from "astro";
import { getPortfolioData } from "@/lib/db";

export const GET: APIRoute = async () => {
  const data = await getPortfolioData(false);
  return new Response(JSON.stringify(data), {
    status: 200,
    headers: {
      "Content-Type": "application/json",
      "Cache-Control": "public, max-age=30, s-maxage=60, stale-while-revalidate=300",
    },
  });
};
