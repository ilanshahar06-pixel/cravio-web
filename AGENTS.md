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
