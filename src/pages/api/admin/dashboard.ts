import type { APIRoute } from "astro";
import { isAdminAuthenticated, unauthorizedJson } from "@/lib/auth";
import { getPortfolioData, listBookings } from "@/lib/db";

export const GET: APIRoute = async ({ request }) => {
  if (!(await isAdminAuthenticated(request))) return unauthorizedJson();
  const [portfolio, bookings] = await Promise.all([getPortfolioData(true), listBookings()]);
  return new Response(JSON.stringify({ ...portfolio, bookings }), {
    status: 200,
    headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
  });
};
