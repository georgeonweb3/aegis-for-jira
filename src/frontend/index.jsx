import React, { useEffect, useState } from 'react';
import ForgeReconciler, {
  Text,
  Heading,
  Lozenge,
  Stack,
  Spinner,
  SectionMessage,
} from '@forge/react';
import { invoke } from '@forge/bridge';

const verdictAppearance = {
  APPROVED: 'success',
  BLOCKED: 'removed',
  NEEDS_REVIEW: 'moved',
};

const App = () => {
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    invoke('getPanelData')
      .then(setData)
      .catch((e) => setError(String(e?.message ?? e)));
  }, []);

  if (error) {
    return (
      <SectionMessage appearance="error" title="Aegis could not load">
        <Text>{error}</Text>
      </SectionMessage>
    );
  }
  if (!data) {
    return <Spinner label="Checking this issue against the mandate" />;
  }

  const v = data.verdict ?? {};
  const verdict = v.verdict ?? v;
  const decision = verdict.decision ?? v.decision;
  const mandate = data.mandateInfo?.mandate ?? v.mandate ?? {};

  return (
    <Stack space="space.150">
      <Heading as="h3">Spend mandate check</Heading>
      {v.error ? (
        <SectionMessage appearance="warning" title="Nothing to check yet">
          <Text>{v.error}</Text>
        </SectionMessage>
      ) : (
        <Stack space="space.100">
          <Lozenge appearance={verdictAppearance[decision] ?? 'default'}>{decision}</Lozenge>
          {v.vendor && v.amountUsd !== undefined && (
            <Text>
              {v.vendor} — ${Number(v.amountUsd).toFixed(2)}
            </Text>
          )}
          {(verdict.reasons ?? []).map((r, i) => (
            <Text key={i}>• {r}</Text>
          ))}
          {verdict.remainingMonthlyUsd !== undefined && (
            <Text>
              Budget left this month: ${Number(verdict.remainingMonthlyUsd).toFixed(2)} of $
              {Number(mandate.monthlyCapUsd ?? 0).toFixed(2)} (per-item cap $
              {Number(mandate.perItemCapUsd ?? 0).toFixed(2)})
            </Text>
          )}
        </Stack>
      )}
      <Text>
        Mandate: {mandate.name ?? 'Team mandate'}
        {data.mandateInfo?.isExampleMandate ? ' (example — ask a site admin to set the real one)' : ''}
      </Text>
      <Text>
        Audit ledger: {data.totalDecisions ?? 0} decisions recorded, {data.flaggedCount ?? 0} flagged
        (blocked or sent to review).
      </Text>
      <Text>Ask the Aegis Spend Guard agent in Rovo Chat to check, record, or explain any spend.</Text>
    </Stack>
  );
};

ForgeReconciler.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
