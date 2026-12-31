# Guest production readiness: issues #12–#16

This is a release gate, not a claim that the production backend is deployed.

## Mandatory acceptance checks

- [ ] #12: Reconcile AWS legacy invitation links (`#invite=...`) with PWA (`#id=...&token=...`); transactional redemption and resident authorization.
- [ ] #13: Durable HttpOnly session resolution, bounded reconciliation of ambiguous external calls, idempotency and concurrency tests.
- [ ] #14: Validate DataX API contract using an authorized test account; configure AWS Face Liveness and compatible Cognito credentials. Never authorize physical access automatically.
- [ ] #15: Verify SES delivery and bounce/complaint handling; run CI, remove remaining build-time Lovable dependency, deploy Amplify. SMS excluded by #16.
- [ ] #16: Test all real endpoints (register, otp/send, otp/verify, identity/verify, liveness/start, liveness/finish) against the deployed AWS origin.

## AWS observations (2026-12-31)

API Gateway `ypvl8e3iuj` has integrations for `atrio-access-invite-dev` and `atrio-identity-dev` (Python 3.12). No deployed guest registration runtime was confirmed. DynamoDB table `atrio-guest-registration-dev` is ACTIVE. Cognito Identity Pool `us-east-1:6440260c-493c-4c7d-86a3-1eaadd725e31` has `AllowUnauthenticatedIdentities=false`. Amplify branch `dev` has auto-build disabled. SES has production sending and a verified sender.

Do not close #12–#16 until evidence of production deployment and end-to-end tests is attached.
