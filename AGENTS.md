<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

- Keep prompt keyboard action resolution in a browser-safe helper with focused tests so submission and cancellation remain mutually exclusive.
- Keep optional sound preferences browser-local and initialize them after hydration; audio must never run during SSR.
- Export current generated creations as intact standalone HTML inside ZIP, preserving script/style order rather than pretending they are multi-file source projects.
- Creator identities are public projections without emails; follow rows and publication notifications stay owner-scoped through RLS, with publication alerts generated atomically by a database trigger.
- Creator profile public reads use a request-local publishable client; catalog previews never contribute fictional achievements or view counts to public profiles.
- Keep application globals browser/Node-compatible and isolate Bun tests in tsconfig.test.json; Bun's fetch extensions do not exist in the deployed runtime.
- Give the public database client an explicit schema-bound return type so server-function responses retain concrete serializable types.
- Resolve owner authority from protected app_owner_accounts membership, never email hashes; self-asserted addresses must not grant administrative access.
- Private creation, collaboration, cloud-save and account functions use the shared active-device middleware, so a revoked browser cannot bypass the gate through another action.
