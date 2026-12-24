# App release versions

Version `0.1.0` is the first recorded pre-1.0 release entry; the existing package used the scaffold version `0.0.0`.
This is not a recreation of historical deployments or a claim of public readiness.

- Patch (`x.y.Z`): fixes and small compatibility-safe improvements.
- Minor (`x.Y.0`): new backwards-compatible functionality.
- Major (`X.0.0`): incompatible changes requiring a release plan.

When preparing a release, update `package.json` and prepend a matching entry in `release-history.json`. Include only changes present in that release. Run `node --test tests/release-version.test.mjs` along with the standard checks; do not claim a release is live until its production deployment has been verified.

The authorized Control Center footer displays the bundle's package version. No network request, polling, user information or database read is required. The label cannot unlock any module and is not an authorization value. The current app remains subject to its server-authenticated access and pickup-only safeguards. No rider, payment, user-management or API features are enabled by this change.
