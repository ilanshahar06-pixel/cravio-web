import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { ARCADE_GAMES } from "@/lib/arcade-catalog";
import { arcadeGameHtml } from "@/lib/arcade/games";
import { LangSchema } from "@/lib/langs";

/** Remix of an Arcade game: a new creation in the signed-in account with the game's full code. */
export const remixArcadeGame = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) =>
    z.object({ id: z.string().min(1).max(60), lang: LangSchema.default("en") }).parse(d),
  )
  .handler(async ({ data, context }) => {
    const game = ARCADE_GAMES.find((g) => g.id === data.id);
    if (!game) throw new Error("Unknown game");
    const { data: row, error } = await context.supabase
      .from("projects")
      .insert({ owner_id: context.userId, name: `${game.name} (Remix)`, code: arcadeGameHtml(game, data.lang) })
      .select("id")
      .single();
    if (error || !row) throw new Error(error?.message ?? "remix failed");
    return row;
  });
