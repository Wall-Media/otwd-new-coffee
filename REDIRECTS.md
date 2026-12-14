# Redirects to wallmedia.co.uk (offthewalldigital.com)

Source of truth: `vercel.json`, `redirects`. Test: `node --test tests/redirects.test.js`.

**Do not merge or promote this branch.** The redirects go live last, after wallmedia.co.uk production and the
workflows are confirmed, and Colin has said go.

Rules (build brief v1 section 4): 301, one hop straight to https://www.wallmedia.co.uk, both hosts
(`offthewalldigital.com`, `www.offthewalldigital.com`), matched by host so previews and `*.vercel.app` are
untouched. Query strings are not copied (the destination has none). `/sitemap.xml`, `/robots.txt` and
`/assets/*` are not redirected. Everything else goes to `/digital`. Keep for 12 months.

## The last switch: /privacy

The `/privacy` rules (the two rules whose destination is `https://www.wallmedia.co.uk/privacy`) must only go live
once the new wallmedia.co.uk privacy page is live. They are the group directly before the catch-all. The catch-all
already excludes `/privacy`, so if the new privacy page is not live at the time, delete just those two rules and
the old OTWD privacy page keeps serving. Do not let `/privacy` fall through to `/digital`.

## Known limits (cannot be proved by the unit test)

- http to https: Vercel (or Cloudflare "Always use HTTPS") may answer plain http with its own redirect first.
  That would make two hops for http requests. Check with `curl -sI` on both hosts at staging (checklist item 32).
- Whether Vercel keeps the query string on a redirect whose destination has none must be confirmed on a real
  deployment of the two hosts. The unit test models the rules, not Vercel.
