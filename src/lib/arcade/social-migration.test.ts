import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";

const sql = readFileSync(new URL("../../../supabase/migrations/20261226140000_arcade_social.sql", import.meta.url), "utf8");
const code = sql.replace(/--.*$/gm, "");

describe("arcade social migration", () => {
  it("never lets browsers write scores directly (only the server, after a verified run)", () => {
    expect(code).not.toMatch(/GRANT[^;]*INSERT[^;]*arcade_game_scores/i);
    expect(code).not.toMatch(/CREATE POLICY[^;]*ON public\.arcade_game_scores[^;]*FOR INSERT/i);
    expect(code).toMatch(/DROP POLICY IF EXISTS "submit own score"/);
    expect(code).toMatch(/REVOKE INSERT, UPDATE, DELETE ON public\.arcade_game_scores FROM anon, authenticated/);
  });

  it("creates creation_likes before adding its trigger, with no browser access", () => {
    expect(code.indexOf("CREATE TABLE IF NOT EXISTS public.creation_likes")).toBeGreaterThan(-1);
    expect(code.indexOf("CREATE TABLE IF NOT EXISTS public.creation_likes")).toBeLessThan(code.indexOf("ON public.creation_likes\n  FOR EACH ROW"));
    expect(code).toMatch(/REVOKE ALL ON public\.creation_likes FROM anon, authenticated/);
    expect(code).not.toMatch(/CREATE POLICY[^;]*ON public\.creation_likes/i);
  });

  it("is safe to run twice", () => {
    expect(code).not.toMatch(/CREATE TABLE (?!IF NOT EXISTS)/i);
    expect(code).not.toMatch(/DROP TABLE|DROP COLUMN|TRUNCATE|DELETE FROM/i);
  });
});
