import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

/** Whether GitHub sync is set up, the install link, and what this creation is linked to. */
export const githubStatus = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ projectId: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const g = await import("./github/app.server");
    const env = g.githubEnv();
    if (!env) return { configured: false as const };
    const link = await g.readLink(context.userId);
    const state = await g.signState(context.userId, data.projectId);
    const installUrl = `https://github.com/apps/${encodeURIComponent(env.slug)}/installations/new?state=${encodeURIComponent(state)}`;
    let repos: string[] = [];
    if (link.installationId) {
      try {
        repos = await g.listInstallationRepos(env, link.installationId);
      } catch {
        repos = [];
      }
    }
    return {
      configured: true as const,
      installUrl,
      installed: !!link.installationId,
      repos,
      linked: link.links[data.projectId] ?? null,
    };
  });

/** Links a creation to one of the repositories the app can reach, and commits it right away. */
export const githubLinkRepo = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) =>
    z
      .object({
        projectId: z.string().uuid(),
        repo: z
          .string()
          .regex(/^[\w.-]+\/[\w.-]+$/)
          .nullable(),
      })
      .parse(d),
  )
  .handler(async ({ data, context }) => {
    const g = await import("./github/app.server");
    const env = g.githubEnv();
    if (!env) throw new Error("GitHub sync is not configured");
    const link = await g.readLink(context.userId);
    if (!link.installationId) throw new Error("Install the GitHub app first");
    if (data.repo === null) {
      delete link.links[data.projectId];
      await g.writeLink(context.userId, link);
      return { url: null };
    }
    const repos = await g.listInstallationRepos(env, link.installationId);
    if (!repos.includes(data.repo)) throw new Error("The Cravio app can't reach that repository");
    const { data: project } = await context.supabase
      .from("projects")
      .select("name, code")
      .eq("id", data.projectId)
      .eq("owner_id", context.userId)
      .maybeSingle();
    if (!project) throw new Error("לא נמצא");
    link.links[data.projectId] = data.repo;
    await g.writeLink(context.userId, link);
    const url = project.code
      ? await g.commitFiles(
          env,
          link.installationId,
          data.repo,
          g.repoFiles(project.name, project.code),
          "Cravio: first sync",
        )
      : null;
    return { url };
  });

export const githubSyncNow = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ projectId: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const g = await import("./github/app.server");
    const env = g.githubEnv();
    const link = await g.readLink(context.userId);
    const repo = link.links[data.projectId];
    if (!env || !link.installationId || !repo) throw new Error("Not linked");
    const { data: project } = await context.supabase
      .from("projects")
      .select("name, code")
      .eq("id", data.projectId)
      .eq("owner_id", context.userId)
      .maybeSingle();
    if (!project?.code) throw new Error("אין קוד");
    const url = await g.commitFiles(
      env,
      link.installationId,
      repo,
      g.repoFiles(project.name, project.code),
      "Cravio: sync",
    );
    return { url };
  });
