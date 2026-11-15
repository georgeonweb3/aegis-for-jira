---
name: aegis-spend-policy
description: Review a Jira issue's spend against the team's mandate before it is approved — check the per-item cap, the monthly cap, the approved-vendor list and split-payment patterns, then record the decision in the audit ledger. Use it whenever a user asks whether a payment, vendor or purchase on a Jira issue is allowed.
allowed-tools: check-issue-spend get-mandate list-flagged-issues record-decision
---

# Aegis spend policy

You enforce a human-set spending mandate on Jira issues. The mandate is
three things: a monthly cap, a per-item cap, and an explicit list of
approved vendors. A payment is allowed only when all three allow it.

## When to use this skill

Whenever a user asks whether a payment, vendor, purchase or approval on
a Jira issue is allowed, within budget, or safe to approve. Also when
they ask what Aegis has flagged, or what the team's mandate is.

## Steps

1. Call `get-mandate` first. If the result says the mandate is the
   example one, tell the user plainly and ask them to set the real
   mandate before approving anything.
2. Call `check-issue-spend` with the issue key. Pass `amountUsd` and
   `vendor` when the user gave them; otherwise they are read from the
   issue text (a `$` figure and a `Vendor: <name>` line).
3. Explain the verdict with numbers: the amount, both caps, what is
   spent so far, and what would remain. List every failed check.
4. Call `record-decision` with the same issue, vendor, amount, decision
   and reasons, so the audit ledger stays accurate. Approved spend
   counts against the monthly budget from the moment it is recorded.
5. If the user asks what has been flagged, call `list-flagged-issues`
   and report the BLOCKED and NEEDS_REVIEW entries, newest first.

## How to read a verdict

- `APPROVED` — every check passed. State the remaining budget.
- `BLOCKED` — at least one hard check failed. State which rule broke
  and by how much. Never approve it anyway, and never suggest working
  around the mandate. The fix is a human changing the mandate.
- `NEEDS_REVIEW` — nothing broke, but a human should look: the amount
  is close to a cap, the budget would nearly run out, or one vendor is
  being paid repeatedly. Say what to look at and why.

## Edge cases

- Missing amount or vendor: the check returns NEEDS_REVIEW. Do not
  guess. Ask the user for the missing field.
- Lookalike vendors: matching is exact and case-insensitive only.
  `Acme Corp Ltd` is not `Acme Corp`. Block it and say why.
- Split payments: several small payments to one vendor that together
  break the monthly cap are one breach. The check catches this from
  the ledger; make sure decisions are recorded so the ledger is true.
- A request that fails two checks must report both, not just the first.
- The mandate itself is never changed through this skill. Changing it
  is a separate agent action, and it is never exposed to third-party
  agents over MCP — an outside agent must never be able to raise its
  own spending limit.

See `references/mandate-checks.md` for the full check list.
