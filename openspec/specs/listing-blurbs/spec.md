# listing-blurbs Specification

## Purpose

Keeps the one-sentence blurbs under listing titles being drafted by Gemini, even
when Google refuses requests that come directly from the server.

## Requirements

### Requirement: Blurb requests can go through a gateway
The server SHALL send blurb requests to the gateway at `GEMINI_BASE_URL`,
authenticated with `GEMINI_GATEWAY_TOKEN`, when both are set. When neither is
set, it SHALL send them directly to Google.

#### Scenario: Gateway configured
- **WHEN** both settings are set and a current listing has no blurb
- **THEN** the request goes to the gateway address with the gateway token
- **AND** the listing gets the drafted blurb

#### Scenario: No gateway configured
- **WHEN** neither setting is set and a current listing has no blurb
- **THEN** the request goes directly to Google without a gateway token

### Requirement: Incomplete gateway settings are rejected at startup
The server SHALL refuse to start when only one of `GEMINI_BASE_URL` and
`GEMINI_GATEWAY_TOKEN` is set, and SHALL name the missing setting. An empty
value SHALL count as not set.

#### Scenario: Token missing
- **WHEN** the server starts with `GEMINI_BASE_URL` set and `GEMINI_GATEWAY_TOKEN` empty
- **THEN** startup fails with an error naming `GEMINI_GATEWAY_TOKEN`

#### Scenario: Both empty
- **WHEN** the server starts with both settings empty
- **THEN** it starts normally

### Requirement: Failed blurb requests are retried later
When a blurb request fails, the server SHALL leave the listing without a blurb
and SHALL try again on a later scheduled run.

#### Scenario: Gateway unavailable
- **WHEN** the gateway returns an error
- **THEN** the listing keeps no blurb and stays eligible for the next run
