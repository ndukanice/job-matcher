import { lookup } from "node:dns/promises";
import { htmlToText, isPrivateAddress } from "../../../lib/html";

const MAX_BYTES = 2 * 1024 * 1024; // 2 MB of HTML
const MAX_REDIRECTS = 3;

class UrlError extends Error {}

// Only public http(s) addresses are allowed
async function assertPublicUrl(url: URL) {
  if (url.protocol !== "http:" && url.protocol !== "https:") {
    throw new UrlError("Only http and https links are supported");
  }
  const host = url.hostname.replace(/^\[|\]$/g, "");
  const addresses = await lookup(host, { all: true }).catch(() => {
    throw new UrlError("Could not find that website");
  });
  if (addresses.some((a) => isPrivateAddress(a.address))) {
    throw new UrlError("That address is not allowed");
  }
}

// Fetch the page, following redirects ourselves so each hop is checked
async function fetchPage(start: URL): Promise<string> {
  let url = start;
  for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
    await assertPublicUrl(url);
    const response = await fetch(url, {
      redirect: "manual",
      signal: AbortSignal.timeout(10_000),
      headers: { "User-Agent": "Mozilla/5.0 (compatible; JobMatcher/1.0)" },
    });

    if (response.status >= 300 && response.status < 400) {
      const location = response.headers.get("location");
      if (!location) throw new UrlError("Bad redirect from that page");
      url = new URL(location, url);
      continue;
    }
    if (!response.ok) {
      throw new UrlError(`The page returned an error (${response.status})`);
    }
    const length = Number(response.headers.get("content-length") ?? 0);
    if (length > MAX_BYTES) throw new UrlError("That page is too large");
    return (await response.text()).slice(0, MAX_BYTES);
  }
  throw new UrlError("Too many redirects");
}

export async function POST(request: Request) {
  const { url } = await request.json().catch(() => ({}));

  let parsed: URL;
  try {
    parsed = new URL(String(url));
  } catch {
    return Response.json({ error: "Please enter a valid link" }, { status: 400 });
  }

  try {
    const text = htmlToText(await fetchPage(parsed));
    if (text.length < 200) {
      return Response.json(
        {
          error:
            "Couldn't read a job description from that page (it may need a login or load with JavaScript). Please paste it instead.",
        },
        { status: 422 },
      );
    }
    return Response.json({ text: text.slice(0, 20_000) });
  } catch (error) {
    if (error instanceof UrlError) {
      return Response.json({ error: error.message }, { status: 400 });
    }
    return Response.json(
      { error: "Could not load that page. Please paste the description instead." },
      { status: 422 },
    );
  }
}
