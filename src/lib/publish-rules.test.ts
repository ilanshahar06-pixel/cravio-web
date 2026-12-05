import { test } from "bun:test";
import assert from "node:assert/strict";
import { effectiveRemixLock, slugify } from "./publish-rules";

test("free users cannot lock remix", () => assert.equal(effectiveRemixLock(true, false), false));
test("pro users can lock remix", () => assert.equal(effectiveRemixLock(true, true), true));
test("pro users can keep remix open", () => assert.equal(effectiveRemixLock(false, true), false));
test("slug is url safe", () => assert.equal(slugify("  Neon Cyber Strike!! "), "neon-cyber-strike"));
test("hebrew-only name gives empty slug", () => assert.equal(slugify("משחק"), ""));
