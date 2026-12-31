## 1. Settings

- [ ] 1.1 Validate optional `GEMINI_BASE_URL` (an https URL) and `GEMINI_GATEWAY_TOKEN` in `server/src/app.module.ts`, treating empty values as unset and requiring both or neither
- [ ] 1.2 Add both, empty, to `server/.env.example`, and describe them in `docs/deployment.md`, including how to create the gateway and a token with only the AI Gateway "Run" permission

## 2. Blurb requests

- [ ] 2.1 Pass the gateway address and `cf-aig-authorization` header to `GoogleGenAI` in `ActivityBlurbsService` when they are set
- [ ] 2.2 Tests: the client uses the gateway when configured and goes direct when not; a failed request leaves the listing eligible for the next run

## 3. Verify

- [ ] 3.1 `pnpm lint`, `pnpm build` and `pnpm test` pass
- [ ] 3.2 The server refuses to start with only one of the two settings, and starts with both empty
