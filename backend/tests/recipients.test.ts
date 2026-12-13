import { test } from "node:test";
import assert from "node:assert/strict";
import { parseRecipients } from "../src/utils/recipients";

test("finds unique addresses in CSV, TXT and typed input", () => {
  const input = 'name,email\n"Alice",ALICE@x.com\nBob <bob@x.com>; alice@x.com\ninvalid-email';
  assert.deepEqual(parseRecipients(input), ["alice@x.com", "bob@x.com"]);
});
