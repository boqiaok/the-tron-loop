## Context

`ActivityBlurbsService` is the only code that calls Gemini. It creates a
`GoogleGenAI` client from `GEMINI_API_KEY` and calls the Interactions API.

Checked from the production server on 31 December 2026:

| Request | Result |
| --- | --- |
| Interactions API, direct to Google | 400, location not supported |
| Interactions API, through the gateway | 200 |
| `@google/genai` in the running container, structured output, through the gateway | Valid JSON |
| Gateway with no token, or a wrong one | 401 |

## Goals / Non-Goals

**Goals:** blurbs are drafted again in production; local development is
unchanged.

**Non-Goals:** switching provider, caching, or sharing a Gemini client between
modules, since only one service uses it.

## Decisions

**Configure the SDK instead of writing a client.** `GoogleGenAI` accepts
`httpOptions.baseUrl` and `httpOptions.headers`. The service passes the base
URL and a `cf-aig-authorization: Bearer <token>` header when they are set, and
no `httpOptions` otherwise.

**Require both settings or neither.** A URL without a token always gets a 401,
and a token without a URL does nothing. Joi's `.and()` reports either mistake
at startup rather than in an hourly warning. Empty values count as unset, as
they do for `GEMINI_API_KEY`.

**Keep the Google key on the server.** It is sent with each request, so the
gateway stores no credentials and Cloudflare does not bill for AI usage.

**Alternatives considered:** paid Gemini billing may lift the restriction, but
Google does not document that and it costs money to find out. Asking Google to
correct the server's location has no known timescale. A new server address
could have the same problem.

## Risks / Trade-offs

- The gateway is one more service that can fail → the run logs a warning and
  the next hourly run retries; listings still publish without a blurb.
- Google could refuse requests from the gateway too → the same warning
  appears, and the settings can be removed without a code change.

## Migration Plan

Both settings are already in the production `server/.env`; the running release
ignores them. Merging the implementation deploys it, and the import run at
startup drafts the missing blurbs. To roll back, revert the change.
