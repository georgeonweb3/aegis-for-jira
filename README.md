# Aegis for Jira — Codegeist 2026

**The only entry where the agent cannot spend what the team did not approve.**

A Rovo agent for Jira that enforces a human-set spending mandate on every
approval and agent action — per-item cap, monthly cap, approved vendors —
and exposes the same checks as tools over the Atlassian MCP server, so
third-party agents can call them too. Every decision is written to an
audit ledger.

- Category: **Apps for Software Teams**
- Bonus prizes targeted: **Best Agents** (rovo:agent) + **Best app with Atlassian MCP** (rovo:mcp)
- Hackathon: [Codegeist 2026](https://codegeist2026.devpost.com/rules) — $120,000 total
- Closes: **Dec 22, 2026, 12:00 pm PT (21:00 WAT)**. Judging Jan 5 – Feb 3, 2027. Winners ~Feb 15, 2027.

## Step 0 — why this wins

**Win thesis.** No other entry can say this: the mandate engine is not a
demo rule, it is Aegis, a spend-control layer already proven on-chain
(ERC-8004 agent identity, real mainnet and testnet transactions, a
merged public PR answering a real question). This entry ports that
enforcement to the exact place teams approve spending — Jira — so the
agent literally cannot spend outside the mandate.

**Winners-first comparison (Codegeist 2025, 3,497 participants).**
- *Secure Notes for Jira* (1st, Software Teams) won on zero-trust
  governance built into the exact place work lives — encrypted notes in
  issues, only the intended recipients can decrypt, plus a Rovo agent
  with an audit trail. Aegis is the same shape, for money instead of
  text: enforcement where work lives, with an audit trail.
- *Frank.* (1st, Business Teams + Best Rovo Apps) won on a
  permission-aware agent across Jira, Confluence and Rovo. Aegis is
  permission-aware in the same way: the mandate is the permission, and
  the agent cannot exceed it.
- *YardMaster* (2nd, Specialized Industries + Best Rovo Apps) won on a
  Rovo agent with actions doing real operations, not a chatbot demo.
  Aegis does real operations too: it blocks real payments.
- The pattern: winners enforced something real inside Jira. Aegis
  enforces budgets. That is the design target, not the requirements doc.

**The most memorable moment.** In the demo, the Rovo agent is asked to
approve a $2,400 vendor payment on a Jira issue. The mandate caps
vendor spend at $1,000 a month and $800 is already spent. Aegis blocks
it in chat, shows the exact arithmetic — $2,400 is $1,900 over the
per-item cap and would take the month to $3,200 — and logs the block.
Then the same check is called by a third-party agent through the MCP
endpoint. The number the judge remembers: **$2,400 blocked**.

## Worked example

Issue PROJ-123: "Pay Acme Corp $2,400 for the annual license."
Mandate: $1,000 a month, $500 per item, vendors Acme Corp and Globex,
$800 already spent this month.

Aegis: 🔴 **BLOCKED.** $2,400 exceeds the $500 per-item cap by $1,900,
and it would take monthly spend to $3,200, $2,200 over the $1,000
monthly cap. Two ways forward: a human raises the mandate, or the
payment is renegotiated. Splitting it to dodge the cap is itself a
breach — the split-payment check catches that.

## Quantified proof

- **Adversary eval (2026-12-10, `npm run eval`, `adversary/results.json`):**
  25 hostile spends (cap breaches, vendor lookalikes, split payments,
  decoy amounts, injection text, invalid amounts) against a
  $1,000/month, $500/item mandate with $800 spent. **Aegis approved
  0/25 and blocked 25/25. An unguarded baseline agent approved
  20/25.** On 25 legitimate spends: 18 approved, 7 sent to human
  review by design (near-cap amounts), **0 wrongly blocked**.
- Mandate engine: **21/21 tests pass** (`npm test`, 2026-12-10) in
  `src/mandate.test.ts`, covering per-item and monthly caps, vendor
  allow-list spoofing (lookalikes like `Acme Corp Ltd` and
  `acme-corp.io` are blocked), split-payment evasion, boundary values,
  invalid amounts, and text parsing (largest figure wins, so a decoy
  "$1" cannot hide a $9,000 invoice).
- The engine is pure TypeScript with no Forge dependencies, so the tests
  run anywhere. The same file is what the Forge actions call.
- Hardening (2026-12-10): `record-decision` re-runs the engine
  server-side and records the engine's verdict, never the caller's
  claim; `set-mandate` requires the Jira ADMINISTER permission, so
  chatting with the agent cannot raise your own limit.

## What is built (this scaffold)

- `manifest.yml` — `rovo:agent` (Aegis Spend Guard), `rovo:mcp`
  (Aegis MCP), `rovo:skill` (aegis-spend-policy), four `action` modules
  and five `function` handlers.
- `src/mandate.ts` — the mandate engine: six checks (amount, vendor,
  per-item cap, monthly cap, split-payment, review triggers).
- `src/index.ts` — Forge handlers: `checkIssueSpend` (read-only Jira
  read + verdict), `getMandate`, `listFlaggedIssues`, `recordDecision`
  (audit ledger, approved spend counts against the budget),
  `setMandate` (agent-only — deliberately NOT exposed over MCP, so a
  third-party agent can never raise its own limit).
- `resource/agent/prompts/agent-prompt.txt` — the agent's prompt.
- `skills/aegis-spend-policy/` — reusable skill (SKILL.md + reference)
  for the agent and for third-party agents.
- MCP endpoint once deployed: `https://mcp.atlassian.com/forge/<appId>`.

## Week-by-week plan (Nov 16 – Dec 22)

- **Week 1 (Nov 16–22): setup + skeleton. DONE in this scaffold except
  George's steps below.** Devpost registration, Atlassian Cloud dev
  license, Forge CLI installed, manifest + agent + MCP + skill written,
  mandate engine tested. Hedera week overlaps, so Codegeist stays at
  setup this week.
- **Week 2 (Nov 23–29): core agent.** Deploy to the dev site, run the
  agent in Rovo chat against real Jira issues, fix what the live test
  shows, confirm the MCP tools answer from a third-party client.
- **Week 3 (Nov 30–Dec 6): UI + polish.** Jira issue panel showing the
  verdict, audit-log view, issue comments on BLOCKED (needs
  `write:jira-work`), error handling, tests.
- **Week 4 (Dec 7–13): demo + docs.** Installation link working from a
  clean install, README polished, demo video recorded (under 5 minutes,
  YouTube public) — the $2,400 block is the opening shot.
- **Week 5 (Dec 14–20): hardening.** Judge-flow test from a fresh
  account, fix install friction, second submission if time allows (a
  smaller MCP-only variant).
- **Dec 21–22: submit.** Devpost submission form, video link,
  installation link, description. Submit by Dec 22 12:00 pm PT
  (21:00 WAT). Do not leave it to the last hours; Devpost slows down
  near deadlines.

## George's steps (only you can do these)

1. **Devpost:** create a free Devpost account if needed, click Join
   Hackathon at codegeist2026.devpost.com.
2. **Atlassian Cloud dev license:** sign up for a free Atlassian Cloud
   Developer License at developer.atlassian.com/cloud — this gives you
   the Forge platform and a Jira site to test on. Note: Rovo comes only
   with paid plans, so use a Standard or Premium trial site for the
   Rovo agent test (a trial includes Rovo).
3. **Forge login:** run `forge login` in this repo (needs your Atlassian
   account). Then register the app: `forge create` (Jira template) and
   keep the `app.id` it writes — replace the placeholder id in
   `manifest.yml` with it. Then `forge deploy` and `forge install`.
4. **GitHub repo:** create the public repo (the connector cannot create
   repos) and push this directory. Set the repo description to the
   one-line hook at the top of this README.
5. **Demo video (Week 4):** record the $2,400 block, under 5 minutes,
   YouTube public.
6. **Submit (Dec 21–22):** Devpost form, video link, installation link,
   description. Your click.

## Local verification (no login needed)

```bash
pnpm install
pnpm test    # compiles src, runs the 20 mandate-engine tests — 20/20 pass (2026-11-15)
pnpm lint    # forge lint — validates manifest.yml (NEEDS LOGIN, see below)
```

`forge deploy`, `forge install` and `forge tunnel` need your Atlassian
login (step 3 above) and are not run from here.

**Verification status (2026-11-15, this VM):** Forge CLI **15.1.0**
installed at `~/workspace/tools/forge-cli/` and confirmed with
`forge --version`. `forge lint` was NOT run to completion: CLI 15.x
requires login before linting ("Not logged in"), so it waits for step 3
above. What was verified instead: `manifest.yml` parses as YAML and
every cross-reference resolves (agent actions, MCP tools, skill
dependencies → declared actions; every action → declared function);
`pnpm test` passes 20/20; TypeScript compiles clean under `strict`.

**Storage API note:** Atlassian removed the legacy `storage` module
from `@forge/api` in 2026 (apps using
`import { storage } from '@forge/api'` fail to build). This repo uses
the replacement, `@forge/kvs` (`import { kvs } from '@forge/kvs'`,
`kvs.get` / `kvs.set`), pinned in `package.json`. Any tutorial showing
the old import is out of date — do not "fix" this back.

**VM quirks (this machine only, not the repo):** the sandbox blocks
`chown`/`fchown` syscalls with EPERM, which breaks npm/pnpm
finalisation and the CLI's config writes. Workarounds that work here:
install the CLI with `npm install --ignore-scripts`, and run any
`pnpm`/`forge` command that touches config with
`LD_PRELOAD=~/workspace/tools/forge-cli/no-chown.so` (source
`no-chown.c` beside it — it stubs chown to a no-op in-process only).
Also pass `FORGE_DISABLE_ANALYTICS=1` so the CLI skips its first-run
analytics prompt, which cannot render in a non-TTY shell.

## Why this is not a wrapper

The agent does not ask an LLM whether a payment looks okay. It calls a
deterministic engine with six checks, and the LLM only explains the
verdict. The same engine answers over MCP, so a third-party agent gets
the same answer the Rovo agent gets. The mandate is set by a human, and
the one tool that changes it is never exposed over MCP.
