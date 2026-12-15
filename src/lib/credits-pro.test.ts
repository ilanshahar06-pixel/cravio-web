import { test } from "node:test";
import { strict as assert } from "node:assert";
import { isProActive } from "./credits.server";
test("active pro without expiry gets unlimited fixes", () => assert.equal(isProActive("pro", null), true));
test("expired pro is not pro", () => assert.equal(isProActive("pro", "2000-01-01"), false));
test("free plan is not pro", () => assert.equal(isProActive("free", null), false));
test("any paid plan counts as pro", () => assert.equal(isProActive("creator", null), true));
