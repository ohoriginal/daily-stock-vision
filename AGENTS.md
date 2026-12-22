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

## Voice assistant
- Keep AI inference in authenticated server functions with the Lovable AI Gateway SDK; the assistant prepares proposals and confirmation uses the database transaction for account-scoped atomic, idempotent writes.

## Phone app
- The Expo app in `expo/` reads and writes only through zod-declared operations in `src/routes/api/public/` and the generated `expo/lib/api.gen.ts`; installed builds depend on those schemas, so change them additively.
- Phone sales and restock requests go through `confirmStockAction` (`src/lib/mobile-actions.server.ts`), which reuses the assistant's checked, idempotent database confirmation, so web and phone share one set of stock rules.
