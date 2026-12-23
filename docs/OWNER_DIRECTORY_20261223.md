# Owner directory (Step 3A)

Upgrade the existing navigation and original shop review design; add a Users entry, disabled unless the verified /admin/me response explicitly enables it. Owner-only access is enforced by the accompanying API, not the navigation. No role claims from local browser state.

One account page at a time (25), search by exact email or UID, explicit Refresh/Next/Previous. A search is one lookup and does not download all accounts. On leaving the page, abort and discard account results. No persistent cache, export, polling or live-user fixture. All dates use Africa/Johannesburg; last sign-in is not live activity. Unknown plan displays Not recorded.

Fictional page at tests/user-directory-fixture.html in a local development server only; it is not an app production entry. Browser exercise checked 320/390/1440 widths: next/previous, search match/miss/reset, 403 handling, zero external requests, no JS errors or viewport overflow. Existing 3 Admin checks and 2 new static regressions pass; typecheck and build pass. No live user retrieved.

Required next gate: deploy paired API and Admin preview in an isolated staging setup with approved server-only owner configuration, verify non-owner/revoked access and data boundaries. Do not enable in production yet. The remaining owner control center modules are tracked in issue #8; do not show non-functional destructive buttons.
