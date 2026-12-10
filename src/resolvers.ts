/**
 * Issue-panel resolver: one call returns everything the panel shows —
 * the verdict for the issue on screen, the mandate summary, and the
 * flagged count from the audit ledger.
 */
import Resolver from '@forge/resolver';
import { checkIssueSpend, getMandate, listFlaggedIssues } from './index';

const resolver = new Resolver();

resolver.define('getPanelData', async (req: any) => {
  const issueKey: string =
    req?.context?.extension?.issue?.key ?? req?.payload?.issueKey ?? '';
  const [verdict, mandateInfo, flagged] = await Promise.all([
    issueKey ? checkIssueSpend({ issueKey }) : Promise.resolve({ error: 'No issue in context.' }),
    getMandate(),
    listFlaggedIssues(),
  ]);
  return { issueKey, verdict, mandateInfo, flaggedCount: flagged.flaggedCount, totalDecisions: flagged.total };
});

export const handler = resolver.getDefinitions();
