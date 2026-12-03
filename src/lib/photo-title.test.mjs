import { test } from "node:test";
import assert from "node:assert/strict";
import { displayTitle } from "./photo-title.ts";
test("hides file names", () => {
  assert.equal(displayTitle("allegra_magdalena_tattoo_tal_agam-104"), "");
  assert.equal(displayTitle("IMG_2034.jpg"), "");
});
test("keeps real titles", () => assert.equal(displayTitle("Fougère"), "Fougère"));
