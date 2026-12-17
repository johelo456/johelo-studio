import type { APIRoute } from "astro";
import { isAdminAuthenticated, unauthorizedJson } from "@/lib/auth";
import {
  getPortfolioData,
  listBookings,
  listGoogleReviews,
  listStudioEvents,
} from "@/lib/db";

export const GET: APIRoute = async ({ request }) => {
  if (!(await isAdminAuthenticated(request))) return unauthorizedJson();
  const [portfolio, bookings, googleReviews, studioEvents] = await Promise.all([
    getPortfolioData(true),
    listBookings(),
    listGoogleReviews(true),
    listStudioEvents(),
  ]);
  return new Response(JSON.stringify({ ...portfolio, bookings, googleReviews, studioEvents }), {
    status: 200,
    headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
  });
};
