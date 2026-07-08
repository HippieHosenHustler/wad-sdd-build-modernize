import http from "node:http";
import type { Duck } from "./catalog.js";
import { renderCatalogPage, renderDuckPage, renderNotFoundPage } from "./render.js";

/** Resolve the `<id>` segment of `/ducks/<id>` to a duck, or undefined on any miss. */
function lookupDuck(byId: Map<string, Duck>, rawId: string): Duck | undefined {
  let id: string;
  try {
    id = decodeURIComponent(rawId);
  } catch {
    return undefined; // malformed percent-encoding
  }
  if (id === "") {
    return undefined; // e.g. "/ducks/"
  }
  return byId.get(id);
}

export function createServer(ducks: Duck[]): http.Server {
  const byId = new Map<string, Duck>(ducks.map((duck): [string, Duck] => [duck.id, duck]));

  return http.createServer((req, res) => {
    if (req.method !== "GET") {
      res.writeHead(405, { "Content-Type": "text/plain; charset=utf-8", Allow: "GET" });
      res.end("Method Not Allowed\n");
      return;
    }

    const { pathname } = new URL(req.url ?? "/", "http://localhost");

    if (pathname === "/") {
      res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
      res.end(renderCatalogPage(ducks));
      return;
    }

    // "/ducks/<id>" → exactly three segments: ["", "ducks", "<id>"].
    const segments = pathname.split("/");
    if (segments.length === 3 && segments[1] === "ducks") {
      const duck = lookupDuck(byId, segments[2] ?? "");
      if (duck) {
        res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
        res.end(renderDuckPage(duck));
        return;
      }
    }

    res.writeHead(404, { "Content-Type": "text/html; charset=utf-8" });
    res.end(renderNotFoundPage());
  });
}
