# Feature status

Included in this package: Admin/dealer login, dealer creation and enable/disable, password change/reset, saved drafts, entry save, history filtering, prize-rate setup, result upload, hourly summary, dealer report and browser-print PDF.

Fresh database: `setupSystemFresh()` creates a new spreadsheet and updates this Apps Script project's `SPREADSHEET_ID` property. It does not delete the previous spreadsheet.

Not included / needs further specification and implementation: dealer approval requests, per-device approval and login audit, edit/delete entry controls, independent First Price and Second Price fields, plus-position matching, 3/4-number multi-result matching, full-day ledger and combined PDFs, robust offline sync queue.

Do not treat this starter as a completed production wagering/settlement system. Verify all prize rules and permissions before using real transactions.
