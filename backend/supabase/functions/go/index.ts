// "Visit store" click-out: GET /functions/v1/go?t=<tracking_id>
// Logs the click, then redirects (302) to the store's link for that offer. This is what earns commission and feeds the admin's
// traffic reports. Deployed 2026-10-14. Deploy with verify_jwt = false (it is a public link). Set SITE_URL to the site address (full https:// address).
//
// Privacy: the visitor is stored only as a salted daily hash of IP + browser, never the raw IP, and no account id is saved.
// Secrets (set in the project, never in the repo): CLICK_SALT. SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are provided by Supabase.
import { createClient } from "jsr:@supabase/supabase-js@2";

const TRACKING = /^doabno-[a-z]{2}-[a-z0-9-]+-[a-z0-9-]+$/;
const SITE = Deno.env.get("SITE_URL") ?? "";
// Affiliate tags added to every click-out for these store hosts (public values, not secrets). Any tag already on the link is replaced.
// Amazon.sa Associate ID doabno-21 (signed up 2026-11-29). Add amazon.ae / .com / .co.uk tags here once those accounts exist.
const AFFILIATE_TAGS: Record<string, { param: string; value: string }> = {
  "amazon.sa": { param: "tag", value: Deno.env.get("AMAZON_TAG_SA") || "doabno-21" },
};
export function withAffiliateTag(link: string): string {
  try {
    const u = new URL(link);
    const host = u.hostname.toLowerCase().replace(/^(www|m|smile)\./, "");
    const tag = AFFILIATE_TAGS[host];
    if (!tag) return link;
    u.searchParams.set(tag.param, tag.value);
    return u.toString();
  } catch { return link; }
}
// Response.redirect needs a full address; until SITE_URL is set, unknown links get a plain 404 instead of crashing.
const home = () => /^https?:\/\//i.test(SITE) ? Response.redirect(SITE, 302) : new Response("Link not available", { status: 404 });

async function sha256Hex(text: string): Promise<string> {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

const visitorHash = (req: Request) => {
  const ip = (req.headers.get("x-forwarded-for") ?? "").split(",")[0].trim();
  const day = new Date().toISOString().slice(0, 10);
  return sha256Hex(`${Deno.env.get("CLICK_SALT") ?? ""}|${day}|${ip}|${req.headers.get("user-agent") ?? ""}`);
};

// "Check price on Amazon.sa": GET /functions/v1/go?amz=<product_id>. Until the Amazon Creators API is open we may not show Amazon
// prices, so the product page offers a search link instead. Logs the click (store amazon-sa), then redirects to an Amazon.sa search
// for the product, carrying our Associate tag. Any purchase in the next 24 hours earns commission.
const PRODUCT_ID = /^[a-z0-9][a-z0-9-]{0,99}$/;
export function amazonSearchUrl(brand: string, name: string): string {
  const q = (name.toLowerCase().startsWith(brand.toLowerCase()) ? name : `${brand} ${name}`).replace(/\s+/g, " ").trim();
  return withAffiliateTag(`https://www.amazon.sa/s?k=${encodeURIComponent(q)}`);
}

Deno.serve(async (req) => {
  if (req.method !== "GET" && req.method !== "HEAD") return new Response("Method not allowed", { status: 405 });
  const params = new URL(req.url).searchParams;
  const db = () => createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });

  const amz = params.get("amz");
  if (amz !== null) {
    if (!PRODUCT_ID.test(amz)) return new Response("Bad link", { status: 400 });
    const client = db();
    const { data: p } = await client.from("products").select("id, brand, name_en, status").eq("id", amz).maybeSingle();
    if (!p || p.status !== "active") return home();
    if (req.method === "GET") {
      await client.from("clicks").insert({ tracking_id: `doabno-sa-amazon-sa-search-${p.id}`.slice(0, 120), product_id: p.id, store_id: "amazon-sa", market: "sa", visitor_hash: await visitorHash(req) })
        .then(() => {}, () => {});
    }
    return new Response(null, { status: 302, headers: { Location: amazonSearchUrl(p.brand, p.name_en), "Cache-Control": "no-store", "Referrer-Policy": "no-referrer" } });
  }

  const t = params.get("t") ?? "";
  if (!TRACKING.test(t) || t.length > 120) return new Response("Bad link", { status: 400 });

  const client = db();
  const { data: offer } = await client.from("offers")
    .select("product_id, store_id, market, url, stores!inner(active), products!inner(status)")
    .eq("tracking_id", t).maybeSingle();

  // Unknown, paused, hidden or link-less offers go to the site instead of a dead end; nothing is logged for them.
  const target = offer?.url && /^https?:\/\//i.test(offer.url) ? withAffiliateTag(offer.url) : null;
  const live = offer && (offer as any).stores?.active && (offer as any).products?.status === "active";
  if (!offer || !live || !target) return home();

  if (req.method === "GET") {
    // A failed log must never block the shopper.
    await client.from("clicks").insert({ tracking_id: t, product_id: offer.product_id, store_id: offer.store_id, market: offer.market, visitor_hash: await visitorHash(req) })
      .then(() => {}, () => {});
  }
  return new Response(null, { status: 302, headers: { Location: target, "Cache-Control": "no-store", "Referrer-Policy": "no-referrer" } });
});
