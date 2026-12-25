---
description: Step-by-step guide for migrating from 5.4 to 6.0
---

# From 5.4 to 6.0

!!! info

    This page is subject to changes as the version 6.0.0 is not available at the time of writing.

This project follows the [Semantic Versioning principles](https://semver.org) and, contrary to upgrading a minor version (where the middle number changes) where no difficulty should be encountered, upgrading a major version (where the first number changes) is subject to significant modifications.

Version 6.0 removes everything that has been deprecated during the 5.x line. The safe path is to upgrade to the latest 5.4 release first, enable the deprecation notices, and fix them one by one following the per-version pages of this section.

A few changes come without a deprecation notice in 5.4: code that runs on 5.4 without a single WebAuthn deprecation can still break on them. They are listed under [Changes without a deprecation notice in 5.4](#changes-without-a-deprecation-notice-in-54). Once they are handled too, the upgrade to 6.0 is a `composer update`.

## Requirements

* PHP 8.4 or later.
* Symfony 7.4 or 8.x.

## What does an application look like in 6.0?

The biggest shift in 5.4 is the move from a **profile-driven** YAML configuration to **autowired helpers** invoked from controllers you write yourself. Once 6.0 lands, a typical Symfony application looks like this:

```yaml title="config/packages/webauthn.yaml"
webauthn:
    credential_repository: 'App\Repo\CredentialRepository'
    user_repository:       'App\Repo\UserRepository'
    options_storage:       'App\Storage\SessionStorage'

    metadata:
        enabled: true
        mds_repository:           'App\Webauthn\MetadataStatementRepository'
        status_report_repository: 'App\Webauthn\StatusReportRepository'
```

```yaml title="config/services.yaml (optional)"
parameters:
    app.webauthn.origins:
        - 'https://app.example.com'
        - 'https://admin.example.com'
```

Four user-written controllers cover the request and response sides of registration and authentication, calling the autowired `WebauthnOptionsResponse` and `WebauthnResponseVerifier` helpers. See the [Options Helpers](../symfony-bundle/options-helpers.md) and [Verification Helpers](../symfony-bundle/verification-helpers.md) pages for the concrete patterns.

| Concern | 5.x (config-driven) | 6.0 (helper-driven) |
|---|---|---|
| Routes | `controllers.creation[].options_path`, `result_path` | `#[Route]` attributes on user controllers |
| Profile (challenge length, RP, UV, attestation, etc.) | `creation_profiles` / `request_profiles` | `with*()` setters on the builder returned by `forCreation()` / `forRequest()` |
| Allowed origins | `allowed_origins` (root + per-controller) | `withAllowedOrigins(...)` on the verifier, or nothing on single-domain apps, see [Origin check without allowed origins](#origin-check-without-allowed-origins) |
| Client overrides | `client_override_policy` (array-in-array YAML) | `ClientOverridePolicy` built inline + `withClientOverrides()` |
| Anti-enumeration | implicit, via `fake_credential_generator` service ID | active by default on `forRequest()`; `withFakeCredentialGenerator(null)` opts out |
| User entity guesser | `controllers.creation[].user_entity_guesser` | second positional argument of `forCreation($rpId, $guesser)` |
| Conditional Create | `creation_profiles[].conditional_create: true` | `withMediation('conditional')` on the creation builder; the verifier auto-detects from the stored options |
| Firewall | `security.firewalls.main.webauthn`, options built from a profile | the same firewall with [built-in options](#the-webauthn-firewall), or `custom_authenticator` with `WebauthnPassport` and `WebauthnBadge` |

## What is removed in 6.0.0

Everything below is removed. Each entry points to the page explaining the replacement.

### Configuration (Symfony bundle)

A removed node is refused with an `Unrecognized option` error.

| Removed | Deprecated in | Migration |
|---|---|---|
| `webauthn.creation_profiles`, `webauthn.request_profiles`, `webauthn.controllers` | 5.4.0 | [From 5.3 to 5.4](from-v5.3-to-v5.4.md#profile-driven-configuration-superseded-by-helpers) |
| `webauthn.allowed_origins`, `webauthn.allow_subdomains` | 5.4.0 | [From 5.3 to 5.4](from-v5.3-to-v5.4.md#webauthnallowed_origins-webauthnallow_subdomains) |
| `webauthn.client_override_policy` | 5.4.0 | [From 5.3 to 5.4](from-v5.3-to-v5.4.md#webauthnclient_override_policy) |
| `user_provider` of the `webauthn` firewall | 5.4.0 | `provider`, see [From 5.3 to 5.4](from-v5.3-to-v5.4.md#user_provider-option-of-the-webauthn-firewall) |
| `webauthn.metadata.tpm_acknowledge_insecure_algorithm` | 5.4.0 | Nothing, see [TPM attestations signed with RS1 are refused](#tpm-attestations-signed-with-rs1-are-refused) |
| `secured_rp_ids` (root, controllers and firewall) | 5.2.0 | [From 5.1 to 5.2](from-v5.1-to-v5.2.md) |
| `options_storage` at the controller and firewall levels | 5.2.0 | [From 5.1 to 5.2](from-v5.1-to-v5.2.md) |

### Classes, interfaces and methods

| Removed | Deprecated in | Replacement |
|---|---|---|
| `Webauthn\PublicKeyCredentialSource` | 5.3.0 | `Webauthn\CredentialRecord` |
| `Webauthn\Bundle\Repository\PublicKeyCredentialSourceRepositoryInterface` | 5.3.0 | `CredentialRecordRepositoryInterface` |
| `Webauthn\Bundle\Repository\CanSaveCredentialSource` and `saveCredentialSource()` | 5.3.0 | `CanSaveCredentialRecord` and `saveCredentialRecord()` |
| `Webauthn\Bundle\Repository\DoctrineCredentialSourceRepository` | 5.2.0 | Your own Doctrine repository |
| The Doctrine mapping of `CredentialRecord`, `PublicKeyCredentialUserEntity` and `PublicKeyCredentialEntity` | 5.4.0 | An entity of your application, see [From 5.3 to 5.4](from-v5.3-to-v5.4.md#doctrine-mapping-of-the-bundle) |
| The `credentialSource` property and `getPublicKeyCredentialSource()` of the events | 5.3.0 | The `credentialRecord` property |
| `CredentialRecordConverter::toPublicKeyCredentialSource()` and `toPublicKeyCredentialSources()` | 5.3.0 | Nothing, the conversion is pointless once `PublicKeyCredentialSource` is gone |
| `PublicKeyCredentialEntity::$icon` and the `$icon` arguments | 5.1.0 | Nothing, the member left the specification |
| `PublicKeyCredentialRpEntity::$name` | 5.3.0 | Nothing, the serialized `rp.name` is the Relying Party ID. The constructor changes too, see [The Relying Party entity takes the RP ID only](#the-relying-party-entity-takes-the-rp-id-only) |
| `CollectedClientData::createFormJson()` | 5.3.0 | The Symfony Serializer |
| `PublicKeyCredentialDescriptor::AUTHENTICATOR_TRANSPORT_CABLE` | 5.3.0 | `AUTHENTICATOR_TRANSPORT_HYBRID` |
| `CeremonyStepManagerFactory::setSecuredRelyingPartyId()` and `Webauthn\CeremonyStep\CheckOrigin` | 5.2.0 | `setAllowedOrigins()` and `CheckAllowedOrigins`, or nothing, see [Origin check without allowed origins](#origin-check-without-allowed-origins) |
| `WebauthnFirewallConfig::getSecuredRpIds()` and the `$securedRpIds` argument of `WebauthnServicesFactory::createAuthenticatorAssertionResponseValidator()` and `createAuthenticatorAttestationResponseValidator()` | 5.2.0 | Nothing |
| `AuthenticatorData::getReservedForFutureUse1()` / `2()`, and the same on `WebauthnToken` with its `$reservedForFutureUse1` and `$reservedForFutureUse2` constructor arguments | 5.4.0 | Nothing, the bits are always zero |
| `PseudoRandomFunctionInputExtensionBuilder::requiresHmacSecretMc()` | 5.4.0 | `requiresMultipleCredentialEvaluation()` |
| The `$acknowledgeInsecureAlgorithm` argument of `TPMAttestationStatementSupport::__construct()` and `create()` | 5.4.0 | Nothing, see [TPM attestations signed with RS1 are refused](#tpm-attestations-signed-with-rs1-are-refused) |

`PublicKeyCredentialEntity` no longer declares any property nor a constructor. A class of your own that extends it directly and calls `parent::__construct()` sets its own properties.

### Stimulus controllers

The legacy combined Stimulus controller, deprecated in 5.3.0, is removed. See [From 5.2 to 5.3](from-v5.2-to-v5.3.md).

| Removed | Replacement |
|---|---|
| `import { WebauthnController } from '@web-auth/webauthn-stimulus'` | `RegistrationController` and `AuthenticationController` |
| `@web-auth/webauthn-stimulus/webauthn` | `@web-auth/webauthn-stimulus/registration` and `@web-auth/webauthn-stimulus/authentication` |
| `webauthn#signup` | `submit->webauthn--registration#register` |
| `webauthn#signin` | `submit->webauthn--authentication#authenticate` |

The events change their prefix too: `webauthn:attestation:*` and `webauthn:assertion:*` become `webauthn:registration:*` and `webauthn:authentication:*`.

The `web-auth/webauthn-stimulus` Composer package is still published with 6.0. The npm package [`@web-auth/webauthn-stimulus`](https://www.npmjs.com/package/@web-auth/webauthn-stimulus) remains the recommended way to install the controllers, see [From 5.2 to 5.3](from-v5.2-to-v5.3.md).

## Changes without a deprecation notice in 5.4

The changes below break code that raises no deprecation on 5.4.

### The Relying Party entity takes the RP ID only

The constructor and `create()` of `PublicKeyCredentialRpEntity` take the RP ID as their only argument:

```php
// 5.4
PublicKeyCredentialRpEntity::create('', 'example.com');

// 6.0
PublicKeyCredentialRpEntity::create('example.com');
```

The 5.4 call raised no deprecation since its name is empty. In 6.0, a second argument is refused with an `InvalidDataException`, so that the former name is never taken as the RP ID:

```
Since 6.0.0, PublicKeyCredentialRpEntity takes the RP ID as its only argument: remove the former "name" argument, as in create("example.com") instead of create("", "example.com").
```

An empty RP ID is refused as well. A `null` RP ID is still accepted and leaves the client to use the effective domain of the page.

The serialized options keep the `rp.name` member, which the WebAuthn IDL still requires: it is written as the RP ID. A name that differs from the RP ID in a JSON payload, such as options stored by a 5.x application, is not kept: it is written back as the RP ID.

### `WebauthnCreationOptionsBuilder::withRpName()` is removed

The method set the deprecated name of the Relying Party. Remove the call: the serialized name is the RP ID.

### The `profile` node of the firewall is removed

The `authentication.profile` and `registration.profile` nodes of the `webauthn` firewall named one of the removed profiles. A firewall that still sets them, even to `default`, is refused. `WebauthnFirewallConfig::getAuthenticationProfile()` and `getRegistrationProfile()` go with them. See [The webauthn firewall](#the-webauthn-firewall) for the values the firewall now uses.

### The controller factories are removed

`Webauthn\Bundle\Controller\AssertionControllerFactory` and `AttestationControllerFactory` built the controllers of the removed `controllers` section. Write your own controllers with the `WebauthnOptionsResponse` and `WebauthnResponseVerifier` helpers. The controller classes themselves stay.

### `FailureHandler::onFailure()` declares its arguments

The three arguments that the 5.x docblock announced are declared:

```php
public function onFailure(
    Request $request,
    ?Throwable $exception = null,
    ?PublicKeyCredential $publicKeyCredential = null,
    ?PublicKeyCredentialOptions $publicKeyCredentialOptions = null,
    ?PublicKeyCredentialUserEntity $userEntity = null,
): Response;
```

An implementation of `Webauthn\Bundle\Security\Handler\FailureHandler` declares them too.

## The `webauthn` firewall

The `webauthn` firewall stays in 6.0. Its `profile`, `user_provider`, `secured_rp_ids` and `options_storage` nodes are removed.

Without the profiles, its options endpoints use the values of the former `default` profile:

| Creation options | Request options |
|---|---|
| RP ID: the host of the request | No RP ID: the client uses the effective domain of the page |
| 32-byte challenge, no timeout | 32-byte challenge, no timeout |
| No authenticator attachment preference | |
| User verification `preferred`, resident key `preferred` | User verification `preferred` |
| Attestation conveyance `none`, no extension | No extension |

The client may change the authenticator attachment, the resident key requirement, the extensions and the attestation conveyance among `indirect`, `direct` and `enterprise`, as with the default client override policy of 5.4. It may change neither the user verification requirement nor the mediation.

A firewall that needs other values gives its own builder with `options_builder`:

```yaml title="config/packages/security.yaml"
security:
    firewalls:
        main:
            webauthn:
                registration:
                    enabled: true
                    options_builder: 'App\Webauthn\CreationOptionsBuilder'
                authentication:
                    options_builder: 'App\Webauthn\RequestOptionsBuilder'
```

The builders implement `Webauthn\Bundle\CredentialOptionsBuilder\PublicKeyCredentialCreationOptionsBuilder` and `PublicKeyCredentialRequestOptionsBuilder`.

## Breaking changes to plan for

### Sessions are invalidated

The `$reservedForFutureUse1` and `$reservedForFutureUse2` arguments are dropped from the `WebauthnToken` constructor, as well as from its `__serialize()` and `__unserialize()` methods. The serialized payload of the token therefore loses two entries and a session created by a 5.x application cannot be unserialized by a 6.0 one.

!!! danger

    Plan to invalidate the existing sessions when you deploy 6.0.

### Origin check without allowed origins

Without allowed origins, a ceremony only accepts an HTTPS origin whose host is the host of the request. The port is not compared. 5.x accepted any HTTPS origin whose host was the Relying Party ID or one of its subdomains, and an HTTP origin for the secured Relying Party IDs.

An application whose pages and API are served on different hosts lists its origins with `withAllowedOrigins()` on the verifiers. See [From 5.3 to 5.4](from-v5.3-to-v5.4.md#webauthnallowed_origins-webauthnallow_subdomains).

The ceremonies of the `webauthn` firewall follow the same rule. For an application served on a subdomain of its Relying Party ID, for example a page on `login.example.com` with the RP ID `example.com`, the firewall now accepts the origin of the page, which 5.x refused.

### `/.well-known/webauthn` publishes the dedicated list only

The endpoint of [Related Origin Requests](../symfony-bundle/advanced-behaviors/cross-origin-authentication.md) publishes `webauthn.related_origins.origins` and is served only when that list is not empty. It no longer falls back to `webauthn.allowed_origins`, which is removed:

```yaml title="config/packages/webauthn.yaml"
webauthn:
    related_origins:
        origins:
            - 'https://example.com'
            - 'https://example.co.uk'
```

### TPM attestations signed with RS1 are refused

A TPM attestation statement signed with RS1 (RSASSA-PKCS1-v1_5 with SHA-1) is refused, whatever the configuration. Windows Hello devices whose TPM still signs with SHA-1 can no longer register. There is no option to restore the previous behaviour.

### A secret is required for the fake credentials

`Webauthn\SimpleFakeCredentialGenerator` requires a non-empty secret. See [From 5.2 to 5.3](from-v5.2-to-v5.3.md) and [Fake Credentials](../symfony-bundle/advanced-behaviors/fake-credentials.md).

### Entities extending the credential record are refused

Without the Doctrine mapping of the bundle, an entity still extending `Webauthn\CredentialRecord` would only have the properties it declares itself, and `doctrine:migrations:diff` would propose to drop every column of your credential records. 6.0 refuses such an entity when Doctrine loads its metadata:

```
The entity "App\Entity\WebauthnCredential" extends "Webauthn\CredentialRecord" without mapping its properties. The bundle no longer provides this mapping since 6.0.0: map an entity of your application and convert it from and to "Webauthn\CredentialRecord" in your repository instead.
```

The same applies to the entities extending `PublicKeyCredentialUserEntity` or `PublicKeyCredentialEntity`.

!!! danger

    Move to an entity of your application on 5.4, where the switch requires no schema change, before upgrading. See [From 5.3 to 5.4](from-v5.3-to-v5.4.md#doctrine-mapping-of-the-bundle).

### Malformed serial number extensions are refused

A packed attestation whose certificate carries the serial number extension (`1.3.6.1.4.1.45724.1.1.2`) marked critical or with a value that is not an OCTET STRING is refused. 5.4 accepts it, ignores the extension and triggers a deprecation. See [From 5.3 to 5.4](from-v5.3-to-v5.4.md#malformed-serial-number-extension-of-the-packed-attestations).

### PublicKeyCredentialUserEntity.name stays

`PublicKeyCredentialUserEntity::$name` is **not** removed: the property moves from the abstract parent class down to the user entity and keeps working exactly as before. Only the Relying Party name goes away.
