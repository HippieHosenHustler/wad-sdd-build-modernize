import { join } from "node:path";
import { CatalogError, loadCatalog, type Duck } from "./catalog.js";
import { createServer } from "./server.js";

const seedPath =
  process.argv[2] ?? join(import.meta.dirname, "..", "data", "ducks.json");

let ducks: Duck[];
try {
  ducks = loadCatalog(seedPath);
} catch (error) {
  if (error instanceof CatalogError) {
    console.error(error.message);
    process.exit(1);
  }
  throw error;
}

const port = Number(process.env.PORT) || 3000;
createServer(ducks).listen(port, () => {
  console.log(
    `The Rubber Duck Emporium is open at http://localhost:${port}/ (${ducks.length} ducks in stock)`,
  );
});
