## Why

New listings no longer get their one-sentence blurb. Every hourly request from
the production server to Gemini fails with `400 User location is not supported
for the API use`, and the last blurb was drafted on 21 December 2026. The
server is in Los Angeles and the same API key works from another network, so
the refusal depends on where the request comes from, not on the request or
the key. Sixteen current listings have no blurb.

The same requests succeed from the server when sent through Cloudflare AI
Gateway.

## What Changes

- Two optional server settings, `GEMINI_BASE_URL` and `GEMINI_GATEWAY_TOKEN`,
  send blurb requests through an authenticated gateway.
- Without them, requests go straight to Google as they do now, so local
  development needs no gateway.
- Setting only one of the two stops the server at startup with a clear error.

Not included: a different AI provider or model, changes to the prompt, and a
fallback to calling Google directly when the gateway fails. Such a fallback
would fail in production, and the next hourly run already retries.

## Capabilities

### New Capabilities

- `listing-blurbs`: how the server reaches Gemini to draft listing blurbs, and
  what happens when it cannot.

### Modified Capabilities

None.

## Impact

- `server/src/app.module.ts`: validation of the two settings.
- `server/src/modules/ingestion/activity-blurbs.service.ts` and its tests: the
  Gemini client uses the gateway when it is configured.
- `server/.env.example`, `docs/deployment.md`: the new settings.
- Activity titles, venues and descriptions, which are already public, pass
  through Cloudflare as well as Google. Gateway logs keep them for up to seven
  days unless logging is turned off.
- Cost: the gateway's core features are free on every Cloudflare plan. Gemini
  usage is billed by Google as before.
- No database, API, web or dependency change.
