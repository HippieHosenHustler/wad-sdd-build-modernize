import http from "node:http";
import type { Duck } from "./catalog.js";
import { renderCatalogPage } from "./render.js";

export function createServer(ducks: Duck[]): http.Server {
  return http.createServer((req, res) => {
    if (req.method !== "GET") {
      res.writeHead(405, { "Content-Type": "text/plain; charset=utf-8", Allow: "GET" });
      res.end("Method Not Allowed\n");
      return;
    }

    const { pathname } = new URL(req.url ?? "/", "http://localhost");
    if (pathname !== "/") {
      res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
      res.end("Not Found\n");
      return;
    }

    res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
    res.end(renderCatalogPage(ducks));
  });
}
