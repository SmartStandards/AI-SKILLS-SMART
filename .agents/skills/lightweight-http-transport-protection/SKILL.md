---
name: lightweight-http-transport-protection
description: Technology-neutral rules for lightweight, settings-driven protection of HTTP services at transport/request level - client address allow lists (IP, wildcard, range, CIDR, DNS names, own host placeholder), per-client and overall call limits over sliding windows, a gentle delay stage before rejection, response semantics (403/429/503, body text, Retry-After), trusted forwarded headers, diagnosability and optional block-list / geo hooks. Applies to ASP.NET Core services (e.g. IpBasedClientGuard of SmartStandards.WebApiDependencies) as well as WordPress plugins or other web stacks. Load when designing, implementing, configuring or reviewing allow lists, rate limits, throttling, DoS self-protection or "out-of-the-box security" for small services and prototypes.
metadata:
	version: "2026-12-01"
---

# Lightweight HTTP Transport Protection

## Purpose and Positioning

Small services, internal APIs, prototypes and plugins often run without a dedicated gateway. This skill defines a **minimal, uniform protection layer** that such services can ship out of the box, configured by a few settings and activated by one explicit registration.

It is deliberately **not** a firewall, WAF, reverse proxy or DDoS protection and must never be documented or sold as such. Goals:

- zero-trust inside the own network: a service only answers the machines it is meant for,
- some protection for prototypes reachable from the internet ("better than nothing"),
- protection against accidental overload (runaway loops, misconfigured clients) rather than against determined attackers.

Out of scope: volumetric and distributed attacks, network-level spoofing, TLS-level abuse, authentication/authorization (separate concerns). For those, recommend a gateway, firewall or reverse proxy.

## Core Rules

1. **Explicit activation, safe defaults.** The protection is wired by one explicit call (no implicit discovery). Missing settings mean "open / unlimited" (backward compatible); templates and samples set the recommended values explicitly.
2. **Earliest possible position.** The check runs before routing, authentication, static files and any application logic, so rejected callers consume as few resources as possible.
3. **Fail fast on configuration.** Invalid setting syntax stops the startup with a clear message. Settings are read once at startup (no runtime reload) unless a technology makes reloading trivial and safe.
4. **Diagnosable rejections.** Every rejection carries a clear reason; rejections are logged, but log output is itself rate-limited.
5. **Bounded resources.** All per-client state (counters, waiting requests) is bounded and expires; the protection must never become an amplifier itself.

## Settings (canonical names and syntax)

Technologies map these settings to their configuration mechanism (e.g. top-level keys in `appsettings.json` next to `AllowedHosts`, a plugin option page, environment variables) but keep names, syntax and semantics.

| Setting | Syntax | Default when missing | Recommended template value |
| --- | --- | --- | --- |
| `AllowedClients` | `entry;entry;...` | `*` | `localhost;{HOSTNAME}` |
| `ClientPerIpCallLimit` | `perSec/perMin/perHour` | no limit | `20/600/20000` |
| `ClientAlloverCallLimit` | `perSec/perMin/perHour` | no limit | `200/6000/200000` |
| `ClientThrottleDelay` | `maxDelayMs/maxWaitingPerIp/maxWaitingOverall` | no delay stage | `1000/4/100` |
| `ClientForwardedHeaderTrustedProxies` | `entry;entry;...` (no `*`) | empty = forwarded headers ignored | not set |

A `0` in a limit segment means "no limit for this window".

### Allow-List Entries

| Entry | Example | Meaning |
| --- | --- | --- |
| `*` | `*` | Everybody allowed. |
| Single IP | `10.0.0.5`, `::1` | Exact match (IPv4 or IPv6). |
| Wildcard | `192.168.4.*` | IPv4 octet wildcard. |
| Range | `10.0.100.0-10.0.100.34` | Inclusive range. |
| CIDR | `192.168.4.0/24` | Network prefix (IPv4 or IPv6). |
| DNS name | `host.example.org` | Resolved periodically (every 60 s); all resulting addresses are allowed. |
| `localhost` | `localhost` | Loopback (`127.0.0.1`, `::1`). |
| `{HOSTNAME}` | `{HOSTNAME}` | The own machine; resolved like a DNS name, all addresses allowed. |

Matching rules:

- IPv4-mapped IPv6 addresses (`::ffff:a.b.c.d`) are normalized to IPv4 before matching.
- Loopback is always allowed implicitly and bypasses the per-IP limit, but counts towards the overall limit.
- On DNS resolution failure the last known good result is kept.

## Call Limits

- All limits use **sliding windows** (last second / minute / hour), never fixed calendar windows (no double bursts at window boundaries).
- `ClientPerIpCallLimit` applies per client address.
- `ClientAlloverCallLimit` applies to all calls together. When exceeded, throttle first the clients above their hour share, then minute, then second (the most persistent callers first).

### Delay Stage ("wait for a free slot")

A request that would exceed a limit waits until the sliding window frees a slot again, at most `maxDelayMs`; if a slot frees in time it is served, otherwise rejected. Well-meaning synchronous clients thereby settle at the allowed rate without seeing errors. In practice this only absorbs the second window; minute/hour violations are rejected directly.

- At most `maxWaitingPerIp` requests per client and `maxWaitingOverall` in total may wait; above that, reject immediately.
- Waiting must not block worker threads/processes where the technology allows it. Where it cannot (e.g. classic PHP workers), keep the delay stage off or very small.

### Calibration Rationale

| Value | Reason |
| --- | --- |
| `20` per second per IP | Covers the initial burst of a browser SPA and short parallel bursts of synchronous clients. |
| `600` per minute per IP | Average 10/s = half the burst rate: bursts are fine, permanent full speed is not. |
| `20000` per hour per IP | Average about 5.5/s: a busy client is fine, a runaway loop is not. |
| Overall `200/6000/200000` | About ten clients at full per-IP rate; a capacity guard, not a fairness rule. Raise for services with many legitimate clients. |
| Delay `1000` ms | Absorbs the second window, stays far below typical client timeouts. |
| Delay `4` per IP | Browsers use about 6 parallel connections per host (HTTP/1.1); normal clients slow down, floods are rejected. |
| Delay `100` overall | Bounds connections/memory consumed by waiting requests. |

Rule of thumb for own calibration: `perMin` about `perSec * 30`, `perHour` about `perMin * 33`.

## Responses

| Situation | Status | Reason (HTTP/1.1 reason phrase and plain-text body) | `Retry-After` |
| --- | --- | --- | --- |
| Address not allowed | `403 Forbidden` | `Client address <ip> is not allowed` | - |
| Per-IP limit reached | `429 Too Many Requests` | `Rate limit reached for client <ip> (<window>)` | seconds until the violated window frees a slot |
| Overall limit reached | `503 Service Unavailable` | `Service is busy - please retry later` | seconds until the violated window frees a slot |

- Always send the reason as body text too: HTTP/2 and HTTP/3 do not transmit reason phrases.
- Including the caller's own address keeps the behavior diagnosable (typical case: an unexpected NAT or proxy). Do not include any other internal information.
- Reject with a response, do not silently drop connections.

## Forwarded Headers (Reverse Proxies)

- By default only the direct peer address is used; `X-Forwarded-For` / `Forwarded` are ignored, otherwise any client could fake its address.
- Only if the direct peer matches `ClientForwardedHeaderTrustedProxies`, the right-most address in `X-Forwarded-For` that is not itself a trusted proxy is used as client address.
- Behind a reverse proxy without this setting, all calls appear to come from the proxy and share one per-IP budget - document this for operators.

## Diagnostics

- Log the effective settings (including resolved DNS names) once at startup.
- Log rejections at most once per client address and reason per minute.
- Use the logging facility of the technology (e.g. `DevLogger` in SmartStandards .NET code).

## Optional Reputation and Geo Hooks (Opt-In)

An opt-in extension point lets applications add checks (e.g. a synchronous predicate on the client address). Per-request online lookup services are not suitable (rate limits, non-commercial terms). Prefer periodically downloaded lists matched locally:

| Purpose | Source | Notes |
| --- | --- | --- |
| Block list | Spamhaus DROP / EDROP | CIDR text files, free, widely used. |
| Block list | FireHOL IP lists | Aggregated lists, e.g. `firehol_level1`. |
| Block list | Tor exit list (`check.torproject.org/torbulkexitlist`) | Plain address list. |
| Country | DB-IP "IP to Country Lite" | CC BY 4.0, monthly, no account. |
| Country | RIR delegated statistics (RIPE, ARIN, APNIC, LACNIC, AFRINIC) | Authoritative, daily, no license restrictions, coarser. |
| Country | MaxMind GeoLite2 / IP2Location LITE | Free with account/license key and own terms. |

Not recommended: DNSBL queries per request, free tiers of online lookup APIs.

## Technology Mapping

### ASP.NET Core

- Implemented as `IpBasedClientGuard` in `SmartStandards.WebApiDependencies` (repository `AspNetCoreTemplate`), registered via `IpBasedClientGuard.Register(services, configuration)`; `SmartStandardsCheapInitializer` calls it explicitly. See that repository's project skill and docs for the current state.
- Client address: `HttpContext.Connection.RemoteIpAddress`; middleware placed first in the pipeline; delays via non-blocking waits.
- Settings are top-level keys in `appsettings.json` next to `AllowedHosts`.

### WordPress (and other PHP stacks)

- Run the check as early as possible (ideally a must-use plugin or the earliest plugin hook), before any rendering or REST dispatch.
- Client address: `$_SERVER['REMOTE_ADDR']`; forwarded headers only under the trusted-proxy rule above.
- PHP has no shared process memory between requests: keep counters in APCu or a persistent object cache; fall back to transients only for low traffic. Keep the delay stage off by default (blocking workers).
- Respond with `status_header()` and a plain-text body and `exit`; follow `wordpress-plugin-development-guidelines` for options UI, prefixing and storage.

## Implementation Checklist

- [ ] One explicit registration; nothing active without it (except documented defaults).
- [ ] Earliest pipeline position.
- [ ] Settings parsed and validated at startup (fail fast); effective values logged.
- [ ] Address normalization (IPv4-mapped IPv6), loopback rule, DNS refresh with last-known-good.
- [ ] Sliding windows, bounded per-client state with expiry.
- [ ] Delay stage with per-IP and overall caps.
- [ ] Responses `403` / `429` / `503` with body text and `Retry-After`.
- [ ] Forwarded headers only from trusted proxies.
- [ ] Rate-limited rejection logging.
- [ ] Unit tests for parsing, matching, window arithmetic and throttling order.
