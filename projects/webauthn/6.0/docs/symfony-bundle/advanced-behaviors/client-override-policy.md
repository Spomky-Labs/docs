# Client override policy

By default, the options are decided by the server alone, and what the client sends in the request is ignored. The Client Override Policy lets the client choose some of the options, within the values you accept.

## Overview

A policy is a `Webauthn\Bundle\Policy\ClientOverridePolicy` object, attached to a builder of the [Options Helpers](../options-helpers.md) with `withClientOverrides()`. It holds one rule per field the client can override:

```php linenums="1"
use Webauthn\Bundle\Policy\ClientOverridePolicy;
use Webauthn\Bundle\Policy\ClientOverrideRule;

$policy = ClientOverridePolicy::fromRules(
    userVerification:        ClientOverrideRule::restrictTo(['preferred', 'required']),
    authenticatorAttachment: ClientOverrideRule::restrictTo(['platform', 'cross-platform']),
    residentKey:             ClientOverrideRule::any(),
    extensions:              ClientOverrideRule::any(),
);

return $this->options
    ->forCreation('example.com', $this->guesser)
    ->withClientOverrides($policy)
    ->build($request);
```

* A field without a rule cannot be overridden. A policy has no defaults.
* `ClientOverrideRule::restrictTo($allowedValues)` accepts the values of the list.
* `ClientOverrideRule::any()` accepts any value the client submits.

A policy can also be built from an array, for instance when it is stored in a parameter or in a database. See [Nested-array form](../options-helpers.md#nested-array-form).

The request of the client must be sent as JSON, with `Content-Type: application/json`.

## Configurable fields

| Argument of `fromRules()` | Key of the array | Member sent by the client | Applies to |
|-------|---------|------------------------|-------------|
| `userVerification` | `user_verification` | `userVerification` | Creation and request |
| `authenticatorAttachment` | `authenticator_attachment` | `authenticatorAttachment` | Creation |
| `residentKey` | `resident_key` | `residentKey` | Creation |
| `attestationConveyance` | `attestation_conveyance` | `attestation` | Creation |
| `extensions` | `extensions` | `extensions` | Creation and request |
| `mediation` | `mediation` | `mediation` | Creation |

!!! info

    The extensions sent by the client are **added** to those set with `withExtensions()`. The client can neither remove nor replace an extension of the server.

!!! warning

    **Be careful with the user verification.** Accepting `discouraged` lets a client weaken an endpoint that asks for `required`. Keep `discouraged` out of the accepted values and **always re-check the `UV` flag at the application layer**, see [User Verification](../../webauthn-in-a-nutshell/user-verification.md#checking-the-uv-flag).

!!! danger

    **Do not accept `none` for the attestation conveyance** if you rely on the attestation ([GHSA-473f-pfcw-p4h2](https://github.com/web-auth/webauthn-framework/security/advisories/GHSA-473f-pfcw-p4h2)). With `none`, the stored options say that no attestation was requested: the metadata checks (status reports, certificate chain, attestation type) are skipped, and the credential record still stores the attestation type, the trust path and the AAGUID sent by the authenticator. `ClientOverrideRule::any()` accepts `none` too. To let the client ask for more attestation only, list the other values:

    ```php
    ClientOverrideRule::restrictTo(['indirect', 'direct', 'enterprise'])
    ```

!!! danger

    **The `enterprise` conveyance of the server is never replaced.** When the builder asks for `enterprise`, the options keep it whatever the client sends and whatever the rule accepts, `none` included. The [trust anchors pinned for enterprise attestations](attestation-and-metadata-statement.md#enterprise-attestation) apply when the stored options say `enterprise`, so this choice cannot be left to the client. To offer another conveyance, use another endpoint that does not ask for `enterprise`, selected on the server.

    If you call `ClientOverridePolicy::getEffectiveValue()` yourself, pass the conveyance of the server as the third argument to get this guarantee.

!!! danger

    The members of `authenticatorSelection` are resolved one by one. A client that overrides the attachment or the resident key leaves the user verification requirement of the server as it is ([GHSA-2989-5cjp-qc2p](https://github.com/web-auth/webauthn-framework/security/advisories/GHSA-2989-5cjp-qc2p), [GHSA-h4fw-6r7f-w494](https://github.com/web-auth/webauthn-framework/security/advisories/GHSA-h4fw-6r7f-w494)). If you build the options from the request yourself, instead of using the helpers, keep the same rule.

## Examples

### Restrict to platform authenticators only

Force platform authenticators (like Touch ID, Windows Hello). Without a policy, the client cannot change this:

```php linenums="1"
use Webauthn\AuthenticatorSelectionCriteria;

return $this->options
    ->forCreation('example.com', $this->guesser)
    ->withAuthenticatorSelectionCriteria(AuthenticatorSelectionCriteria::create(
        AuthenticatorSelectionCriteria::AUTHENTICATOR_ATTACHMENT_PLATFORM
    ))
    ->build($request);
```

### Allow only specific verification levels

Allow the client to choose between `required` and `preferred`, but not `discouraged`:

```php linenums="1"
return $this->options
    ->forRequest('example.com')
    ->withClientOverrides(ClientOverridePolicy::fromRules(
        ClientOverrideRule::restrictTo(['required', 'preferred'])
    ))
    ->build($request);
```

### Opt-in conditional create from the client

Let the JavaScript client request the [Conditional Create](../../pure-php/advanced-behaviours/conditional-create.md) flow:

```php linenums="1"
return $this->options
    ->forCreation('example.com', $this->guesser)
    ->withClientOverrides(ClientOverridePolicy::fromRules(
        mediation: ClientOverrideRule::restrictTo(['default', 'conditional'])
    ))
    ->build($request);
```

## How it works

The `ClientOverridePolicy` class determines the effective value for each field:

1. If no request value is provided, the value of the server is used
2. If the field has no rule, the value of the server is used
3. If the request value is not accepted by the rule, the value of the server is used
4. Otherwise, the request value is used

This ensures that the server always maintains control over the final options, while allowing controlled flexibility for client-side customization.

## See also

* [Options Helpers](../options-helpers.md#client-overrides) - The builders the policy is attached to
* [Authenticator Selection Criteria](authenticator-selection-criteria.md) - Selection criteria details
* [User Verification](user-verification.md) - User verification options
