/**
 * Aegis for Jira — Forge function handlers.
 *
 * Four actions back the Rovo agent and the MCP server:
 *   check-issue-spend   (GET)    read a Jira issue, check its spend vs the mandate
 *   get-mandate         (GET)    read the team's current mandate
 *   list-flagged-issues (GET)    read the audit ledger's BLOCKED / NEEDS_REVIEW entries
 *   record-decision     (UPDATE) write one audit entry (and count approved spend)
 *   set-mandate         (UPDATE) replace the mandate — agent-only, never exposed over MCP,
 *                                 so a third-party agent cannot raise its own limit.
 *
 * Nothing here writes to Jira. The check is read-only; the audit ledger
 * lives in Forge storage. Week 3 adds issue comments (write:jira-work)
 * and the issue panel.
 */
import api, { route } from '@forge/api';
import { kvs } from '@forge/kvs';
import { checkSpend, parseSpendFromText, EXAMPLE_MANDATE } from './mandate';
import type { Mandate, SpendRequest } from './mandate';

const MANDATE_KEY = 'mandate:default';
const DECISIONS_KEY = 'decisions';
const MAX_DECISIONS = 200;

interface StoredDecision {
  issueKey: string;
  vendor: string;
  amountUsd: number;
  decision: string;
  reasons: string[];
  recordedAt: string;
}

function currentMonthKey(): string {
  return new Date().toISOString().slice(0, 7);
}

async function loadMandate(): Promise<{ mandate: Mandate; isExample: boolean }> {
  const stored = (await kvs.get(MANDATE_KEY)) as Mandate | undefined;
  if (stored && typeof stored.monthlyCapUsd === 'number' && Array.isArray(stored.approvedVendors)) {
    return { mandate: stored, isExample: false };
  }
  return {
    mandate: { ...EXAMPLE_MANDATE, monthKey: currentMonthKey(), spentThisMonthUsd: 0 },
    isExample: true,
  };
}

async function loadDecisions(): Promise<StoredDecision[]> {
  const stored = (await kvs.get(DECISIONS_KEY)) as StoredDecision[] | undefined;
  return Array.isArray(stored) ? stored : [];
}

async function fetchIssue(issueKey: string): Promise<any | null> {
  const res = await api
    .asApp()
    .requestJira(route`/rest/api/3/issue/${issueKey}?fields=summary,description,status,assignee`);
  if (!res.ok) {
    return null;
  }
  return res.json();
}

/** Flatten a Jira issue's summary + description (plain text or ADF) to text. */
function issueText(issue: any): string {
  const parts: string[] = [];
  if (issue?.fields?.summary) {
    parts.push(String(issue.fields.summary));
  }
  const desc = issue?.fields?.description;
  if (typeof desc === 'string') {
    parts.push(desc);
  } else if (desc && Array.isArray(desc.content)) {
    const walk = (node: any): void => {
      if (!node) return;
      if (node.type === 'text' && typeof node.text === 'string') parts.push(node.text);
      if (Array.isArray(node.content)) node.content.forEach(walk);
    };
    walk(desc);
  }
  return parts.join('\n');
}

export async function checkIssueSpend(payload: {
  issueKey: string;
  amountUsd?: number;
  vendor?: string;
}) {
  const issueKey = String(payload.issueKey || '').trim().toUpperCase();
  if (!issueKey) {
    return { error: 'issueKey is required, e.g. PROJ-123.' };
  }

  const issue = await fetchIssue(issueKey);
  if (!issue) {
    return { error: `Issue ${issueKey} was not found, or the app cannot read it. Check the key and the app's Jira permissions.` };
  }

  const parsed = parseSpendFromText(issueText(issue));
  const amountUsd = payload.amountUsd ?? parsed.amountUsd;
  const vendor = (payload.vendor ?? parsed.vendor ?? '').trim();

  if (amountUsd === undefined || !vendor) {
    return {
      issueKey,
      summary: issue?.fields?.summary ?? '',
      decision: 'NEEDS_REVIEW',
      reasons: [
        amountUsd === undefined
          ? 'No dollar amount found in the issue. Add one (e.g. "$2,400") or pass amountUsd explicitly.'
          : 'No vendor found in the issue. Add a "Vendor: <name>" line or pass vendor explicitly.',
        'Aegis never guesses an amount or a vendor — a human must supply what is missing.',
      ],
      parsed,
    };
  }

  const { mandate, isExample } = await loadMandate();
  const decisions = await loadDecisions();
  const recentRequests: SpendRequest[] = decisions
    .filter((d) => d.recordedAt.slice(0, 7) === mandate.monthKey)
    .map((d) => ({ issueKey: d.issueKey, vendor: d.vendor, amountUsd: d.amountUsd, requestedAt: d.recordedAt }));

  const verdict = checkSpend(mandate, { issueKey, vendor, amountUsd }, recentRequests);

  return {
    issueKey,
    summary: issue?.fields?.summary ?? '',
    status: issue?.fields?.status?.name ?? '',
    vendor,
    amountUsd,
    mandate: {
      name: mandate.name,
      monthlyCapUsd: mandate.monthlyCapUsd,
      perItemCapUsd: mandate.perItemCapUsd,
      spentThisMonthUsd: mandate.spentThisMonthUsd,
      approvedVendors: mandate.approvedVendors,
    },
    isExampleMandate: isExample,
    verdict,
  };
}

export async function getMandate() {
  const { mandate, isExample } = await loadMandate();
  const decisions = await loadDecisions();
  return {
    mandate,
    isExampleMandate: isExample,
    decisionsRecorded: decisions.length,
    note: isExample
      ? 'This is the example mandate. Ask the agent to set the real one: "set our mandate to $5,000 a month, $1,000 per item, vendors Acme Corp and Globex".'
      : undefined,
  };
}

export async function listFlaggedIssues() {
  const decisions = await loadDecisions();
  const flagged = decisions
    .filter((d) => d.decision === 'BLOCKED' || d.decision === 'NEEDS_REVIEW')
    .sort((a, b) => (a.recordedAt < b.recordedAt ? 1 : -1));
  return {
    total: decisions.length,
    flaggedCount: flagged.length,
    flagged,
  };
}

export async function recordDecision(payload: {
  issueKey: string;
  vendor: string;
  amountUsd: number;
  decision: string;
  reasons?: string | string[];
}) {
  const issueKey = String(payload.issueKey || '').trim().toUpperCase();
  const vendor = String(payload.vendor || '').trim();
  const amountUsd = Number(payload.amountUsd);
  const decision = String(payload.decision || '').trim().toUpperCase();
  const reasons = Array.isArray(payload.reasons)
    ? payload.reasons
    : typeof payload.reasons === 'string' && payload.reasons
      ? [payload.reasons]
      : [];

  if (!issueKey || !vendor || !Number.isFinite(amountUsd)) {
    return { error: 'record-decision needs issueKey, vendor and a numeric amountUsd.' };
  }
  if (decision !== 'APPROVED' && decision !== 'BLOCKED' && decision !== 'NEEDS_REVIEW') {
    return { error: 'decision must be APPROVED, BLOCKED or NEEDS_REVIEW.' };
  }

  const entry: StoredDecision = {
    issueKey,
    vendor,
    amountUsd,
    decision,
    reasons,
    recordedAt: new Date().toISOString(),
  };

  const decisions = await loadDecisions();
  decisions.push(entry);
  await kvs.set(DECISIONS_KEY, decisions.slice(-MAX_DECISIONS));

  // Approved spend counts against the monthly budget.
  if (decision === 'APPROVED') {
    const { mandate } = await loadMandate();
    if (mandate.monthKey !== currentMonthKey()) {
      mandate.monthKey = currentMonthKey();
      mandate.spentThisMonthUsd = 0;
    }
    mandate.spentThisMonthUsd = Math.round((mandate.spentThisMonthUsd + amountUsd) * 100) / 100;
    await kvs.set(MANDATE_KEY, mandate);
  }

  return { recorded: entry };
}

export async function setMandate(payload: {
  monthlyCapUsd: number;
  perItemCapUsd: number;
  approvedVendors: string;
}) {
  const monthlyCapUsd = Number(payload.monthlyCapUsd);
  const perItemCapUsd = Number(payload.perItemCapUsd);
  const approvedVendors = String(payload.approvedVendors || '')
    .split(',')
    .map((v) => v.trim())
    .filter(Boolean);

  if (!Number.isFinite(monthlyCapUsd) || monthlyCapUsd <= 0) {
    return { error: 'monthlyCapUsd must be a positive number.' };
  }
  if (!Number.isFinite(perItemCapUsd) || perItemCapUsd <= 0) {
    return { error: 'perItemCapUsd must be a positive number.' };
  }
  if (approvedVendors.length === 0) {
    return { error: 'approvedVendors needs at least one vendor name, comma-separated.' };
  }

  const { mandate: existing } = await loadMandate();
  const mandate: Mandate = {
    id: 'default',
    name: 'Team mandate',
    monthlyCapUsd,
    perItemCapUsd,
    approvedVendors,
    monthKey: currentMonthKey(),
    // Keep this month's spend if the mandate is replaced mid-month.
    spentThisMonthUsd: existing.monthKey === currentMonthKey() ? existing.spentThisMonthUsd : 0,
  };
  await kvs.set(MANDATE_KEY, mandate);
  return { mandate, isExampleMandate: false };
}
