# Mandate checks

The engine runs six checks on every spend request, in order. The first
four are hard blocks. The fifth is a hard block that only the ledger can
see. The sixth sends the request to a human.

1. `amount-valid` — the amount is a real, positive number. Zero,
   negative and non-numeric amounts are blocked.
2. `vendor-approved` — the vendor matches the allow-list exactly
   (case-insensitive). Substrings and lookalikes do not match:
   `Acme Corp Ltd` and `acme-corp.io` are not `Acme Corp`.
3. `per-item-cap` — the single payment fits the per-item cap.
4. `monthly-cap` — recorded spend plus this payment fits the monthly cap.
   The overage is stated in dollars.
5. `split-payment` — the recorded ledger is summed per vendor. Several
   small payments to one vendor that together break the monthly cap are
   one breach, even when each payment alone looks fine.
6. Review triggers (no block, human looks): the amount is over 80% of
   the per-item cap; approval would leave under 10% of the monthly
   budget; or two or more payments to the same vendor are already
   recorded this month.

A request that fails two checks reports both. The verdict is
`APPROVED` only when every check passes and no review trigger fires.
