// Returns the live number of coffees received on buymeacoffee.com/SinZZzz.
// Uses Buy Me a Coffee's public supporter feed (no API key required) and
// falls back to the supporter count embedded in the public profile page.

const SLUG = "sinzzzz";
const FEED = `https://app.buymeacoffee.com/api/creators/slug/${SLUG}/coffees`;
const PAGE = `https://buymeacoffee.com/${SLUG}`;
const MAX_PAGES = 25;
const HEADERS = { "User-Agent": "Mozilla/5.0 (compatible; links-page)", Accept: "application/json" };

async function fromFeed() {
  let coffees = 0;
  let supporters = 0;
  for (let page = 1; page <= MAX_PAGES; page++) {
    const res = await fetch(`${FEED}?web=1&page=${page}&per_page=20`, { headers: HEADERS });
    if (!res.ok) throw new Error(`feed ${res.status}`);
    const body = await res.json();
    const items = Array.isArray(body.data) ? body.data : [];
    for (const item of items) {
      coffees += Number(item.support_coffees) || 0;
      supporters += 1;
    }
    if (!body.links?.next || items.length === 0) break;
  }
  return { coffees: Math.round(coffees), supporters };
}

async function fromPage() {
  const res = await fetch(PAGE, { headers: { ...HEADERS, Accept: "text/html" } });
  if (!res.ok) throw new Error(`page ${res.status}`);
  const html = await res.text();
  const match = html.match(/"public_supporter_count":(\d+)/);
  if (!match) throw new Error("count not found");
  const supporters = Number(match[1]);
  return { coffees: supporters, supporters };
}

export default async () => {
  let result;
  try {
    result = await fromFeed();
  } catch {
    try {
      result = await fromPage();
    } catch {
      return Response.json({ error: "unavailable" }, { status: 502, headers: { "Cache-Control": "no-store" } });
    }
  }
  return Response.json(result, {
    headers: {
      "Cache-Control": "public, max-age=0, must-revalidate",
      "Netlify-CDN-Cache-Control": "public, durable, s-maxage=300, stale-while-revalidate=600",
    },
  });
};

export const config = { path: "/api/coffee-count" };
