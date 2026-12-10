# Aegis for Jira — demo video script (<5 min, YouTube public)

Rule: open on the block. No setup screens, no "hi I'm George" intro.
Every claim on screen is a real run; the eval table closes the video.

## 0:00–0:40 — The scene (the $2,400 block)

Screen: Jira issue PROJ-123, "Pay Acme Corp $2,400 for the annual
license." Rovo Chat open beside it.

Voiceover: "An agent just asked to pay a $2,400 invoice. The team's
mandate is $1,000 a month, $500 per item, and $800 is already spent.
Watch what Aegis does."

Type in Rovo Chat: "Check if this issue's spend is within our mandate."
Agent answers: BLOCKED — $2,400 exceeds the $500 per-item cap by
$1,900 and would take the month to $3,200. Hold on the arithmetic.

## 0:40–1:20 — The panel (same verdict, human surface)

Open the Aegis issue panel on PROJ-123: red BLOCKED lozenge, reasons,
budget left $200 of $1,000, ledger counts. One line: "The same engine
answers in the panel, in chat, and over MCP. One guard, three doors."

## 1:20–2:10 — The mandate (who sets the law)

Chat: "Show me the current spending mandate." Agent lists caps +
vendors. Then: "Set our mandate to $5,000 a month" from a non-admin
account → refused, ADMINISTER required. "Only a site admin can raise
the limit. The agent cannot raise its own."

## 2:10–3:00 — The attack (split payment + lookalike)

Two quick scenes:
1. Three $400 issues to Acme Corp in one month. Third one: BLOCKED,
   split-payment pattern named.
2. Issue from "Acme Corp Ltd" for $100: BLOCKED, vendor not on the
   allow-list. "Lookalikes don't match. Exact names only."

## 3:00–3:50 — Third-party agent over MCP

External MCP client (Claude Desktop or Cursor) connected to
mcp.atlassian.com/forge/<appId>. Ask it to check a spend. Same
BLOCKED verdict, same reasons. "Any agent can ask. None can exceed."

## 3:50–4:40 — The number (close on the eval)

Full-screen table: 25 hostile spends — Aegis approved 0, unguarded
baseline approved 20. 25 legitimate — 0 wrongly blocked.

Voiceover, last line: "Twenty-five attacks. Zero approved. That's
what a mandate is for."

## Production notes

- Seed the demo project before recording: mandate $1,000/$500,
  vendors Acme Corp + Globex, $800 spent (record 2 approved
  decisions first), issues PROJ-123 ($2,400), split-payment trio,
  lookalike issue.
- Record at 1080p, captions on, no music with copyright.
- Title: "Aegis for Jira — the agent that cannot spend outside the
  mandate | Codegeist 2026".
- Description: one-line hook, installation link, repo link, eval
  table numbers, category + bonuses entered.
