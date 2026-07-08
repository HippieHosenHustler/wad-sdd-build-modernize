import type http from "node:http";
import type { AddressInfo } from "node:net";
import { afterEach, describe, expect, it } from "vitest";
import type { Duck } from "./catalog.js";
import { EMPTY_STATE_MESSAGE } from "./render.js";
import { createServer } from "./server.js";

const fixtureDucks: Duck[] = [
  {
    id: "classic-yellow",
    name: "Classic Yellow",
    category: "Classic",
    priceCents: 999,
    tagline: "The timeless original.",
    longDescription: "The duck that started it all.",
    personalityTraits: ["Dependable", "Unbothered"],
    stock: 42,
  },
  {
    id: "pirate-pete",
    name: "Pirate Pete",
    category: "Adventure",
    priceCents: 1899,
    tagline: "Sails the seven bathtubs.",
    longDescription: "Lost his leg to a loofah.",
    personalityTraits: ["Swashbuckling"],
    stock: 0,
  },
];

let server: http.Server | undefined;

async function startServer(ducks: Duck[]): Promise<string> {
  server = createServer(ducks);
  await new Promise<void>((resolve) => server!.listen(0, resolve));
  const { port } = server!.address() as AddressInfo;
  return `http://127.0.0.1:${port}`;
}

afterEach(async () => {
  if (server) {
    await new Promise<void>((resolve, reject) =>
      server!.close((err) => (err ? reject(err) : resolve())),
    );
    server = undefined;
  }
});

describe("createServer", () => {
  it("serves the catalog page on GET /", async () => {
    const baseUrl = await startServer(fixtureDucks);
    const res = await fetch(`${baseUrl}/`);
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toBe("text/html; charset=utf-8");
    const body = await res.text();
    expect(body).toContain("Classic Yellow");
    expect(body).toContain("Pirate Pete");
    expect(body).toContain("€9,99");
  });

  it("serves the empty-state page for an empty catalog", async () => {
    const baseUrl = await startServer([]);
    const res = await fetch(`${baseUrl}/`);
    expect(res.status).toBe(200);
    const body = await res.text();
    expect(body).toContain(EMPTY_STATE_MESSAGE);
    expect(body).not.toContain("<li>");
  });

  it("returns 404 for unknown paths", async () => {
    const baseUrl = await startServer(fixtureDucks);
    const res = await fetch(`${baseUrl}/nope`);
    expect(res.status).toBe(404);
  });

  it("returns 405 for non-GET methods", async () => {
    const baseUrl = await startServer(fixtureDucks);
    const res = await fetch(`${baseUrl}/`, { method: "POST" });
    expect(res.status).toBe(405);
    expect(res.headers.get("allow")).toBe("GET");
  });

  it("still serves GET / when a query string is present", async () => {
    const baseUrl = await startServer(fixtureDucks);
    const res = await fetch(`${baseUrl}/?utm_source=pond`);
    expect(res.status).toBe(200);
  });
});
