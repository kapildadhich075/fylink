# ADR 0003 — Issue relay grants from tenant entitlement state

Status: proposed.

Use organization entitlement state to decide whether to issue a capability. Have each relay validate a short-lived grant scoped to its audience and operation. Keep upstream-compatible client announcement methods pending validation of issuer and verifier contracts.

The relay must tolerate configuration rollouts and enforce local limits. Confirm rotation, expiry and interoperability before switching issuers or enabling customer-managed relay pools.
