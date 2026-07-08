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
  {
    id: "deep-sea-diva",
    name: "Deep Sea Diva",
    category: "Adventure",
    priceCents: 2199,
    tagline: "Certified for one full bathtub.",
    longDescription: "Descends where lesser ducks dare not float.",
    personalityTraits: ["Fearless", "Theatrical"],
    stock: 2,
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

  it("serves the friendly HTML not-found page for unknown paths", async () => {
    const baseUrl = await startServer(fixtureDucks);
    const res = await fetch(`${baseUrl}/nope`);
    expect(res.status).toBe(404);
    expect(res.headers.get("content-type")).toBe("text/html; charset=utf-8");
    expect(await res.text()).toContain("Duck not found");
  });

  it("serves a duck's detail page on GET /ducks/<id>", async () => {
    const baseUrl = await startServer(fixtureDucks);
    const res = await fetch(`${baseUrl}/ducks/classic-yellow`);
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toBe("text/html; charset=utf-8");
    const body = await res.text();
    expect(body).toContain("Classic Yellow");
    expect(body).toContain("Classic");
    expect(body).toContain("€9,99");
    expect(body).toContain("The duck that started it all.");
    expect(body).toContain("Dependable");
  });

  it("shows the derived stock label on detail pages", async () => {
    const baseUrl = await startServer(fixtureDucks);
    const soldOut = await (await fetch(`${baseUrl}/ducks/pirate-pete`)).text();
    expect(soldOut).toContain("Sold out");
    const lowStock = await (await fetch(`${baseUrl}/ducks/deep-sea-diva`)).text();
    expect(lowStock).toContain("Only 2 left");
  });

  it("returns the HTML not-found page for an unknown id", async () => {
    const baseUrl = await startServer(fixtureDucks);
    const res = await fetch(`${baseUrl}/ducks/does-not-exist`);
    expect(res.status).toBe(404);
    expect(res.headers.get("content-type")).toBe("text/html; charset=utf-8");
    expect(await res.text()).toContain("Duck not found");
  });

  it("returns the HTML not-found page for an empty id (GET /ducks/)", async () => {
    const baseUrl = await startServer(fixtureDucks);
    const res = await fetch(`${baseUrl}/ducks/`);
    expect(res.status).toBe(404);
    expect(await res.text()).toContain("Duck not found");
  });

  it("links catalog entries to their detail pages", async () => {
    const baseUrl = await startServer(fixtureDucks);
    const body = await (await fetch(`${baseUrl}/`)).text();
    expect(body).toContain(`href="/ducks/classic-yellow"`);
  });

  it("returns 405 for non-GET methods", async () => {
    const baseUrl = await startServer(fixtureDucks);
    const res = await fetch(`${baseUrl}/`, { method: "POST" });
    expect(res.status).toBe(405);
    expect(res.headers.get("allow")).toBe("GET");
  });

  it("returns 405 for non-GET methods on a detail route", async () => {
    const baseUrl = await startServer(fixtureDucks);
    const res = await fetch(`${baseUrl}/ducks/classic-yellow`, { method: "POST" });
    expect(res.status).toBe(405);
    expect(res.headers.get("allow")).toBe("GET");
  });

  it("still serves GET / when a query string is present", async () => {
    const baseUrl = await startServer(fixtureDucks);
    const res = await fetch(`${baseUrl}/?utm_source=pond`);
    expect(res.status).toBe(200);
  });
});
