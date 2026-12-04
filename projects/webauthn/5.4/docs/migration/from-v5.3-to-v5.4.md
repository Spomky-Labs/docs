---
description: Upgrade guide from 5.3 to 5.4
---

# From 5.3 to 5.4

!!! success

    No backward compatibility break. The YAML sections deprecated below keep working until 6.0.0. The exceptions concern the applications overriding the type of the counter column of the Doctrine mapping, see [the counter column](#database-schema-the-counter-column), those declaring origins in a `webauthn.controllers` block, see [per-controller origins](#per-controller-origins-are-enforced), and those building a PRF extension without input, see [the PRF extension](#an-empty-prf-extension-is-refused).

Version 5.4 is the preparation step for 6.0: the profile-driven YAML configuration of the Symfony bundle is superseded by autowired helpers called from controllers you write yourself. The whole configuration surface that goes away in 6.0 is deprecated here, so you can migrate progressively while staying on the 5.x line.

## Database schema: the new `rpId` column

!!! warning

    **Action required if you persist your credentials with Doctrine**

Version 5.4 adds the OPTIONAL `rpId` member of the credential record structure (see [w3c/webauthn#2258](https://github.com/w3c/webauthn/pull/2258)). It stores the Relying Party ID the credential was scoped to during the registration ceremony, which is useful to the Relying Parties adopting Related Origin Requests.

The column is nullable, so the existing rows are left untouched:

```sql
ALTER TABLE my_credential ADD rp_id VARCHAR(255) DEFAULT NULL;
```

Or, with the Doctrine Migrations bundle:

```bash
bin/console doctrine:migrations:diff
bin/console doctrine:migrations:migrate
```

The records created before 5.4, and those created from creation options without an explicit `rp.id`, keep `rpId` set to `null`. The serialized payloads without the `rpId` key are still accepted, and the member is omitted from the serialized output when it is `null`.

## Database schema: the counter column

!!! warning

    **Action required if your entity extends `Webauthn\CredentialRecord`**

The signature counter is an unsigned 32-bit integer, but the Doctrine mapping of the bundle declared a signed `INT` column: the counters above 2147483647 could not be stored. The mapping now declares a `BIGINT` column, so the migration generated for the `rpId` column also contains:

```sql
-- MySQL
ALTER TABLE my_credential CHANGE counter counter BIGINT NOT NULL;
-- PostgreSQL
ALTER TABLE my_credential ALTER counter TYPE BIGINT;
```

Doctrine refuses an attribute override changing the type of an inherited field. If your entity overrides the counter column with an explicit type, for instance to add the `unsigned` option, drop the `type` from the override or the override itself:

```php
// Refused since 5.4.0: the mapping declares a bigint
#[ORM\AttributeOverrides([
    new ORM\AttributeOverride(name: 'counter', column: new ORM\Column(type: 'integer', options: ['unsigned' => true])),
])]

// Accepted
#[ORM\AttributeOverrides([
    new ORM\AttributeOverride(name: 'counter', column: new ORM\Column(options: ['unsigned' => true])),
])]
```

The mapping itself is deprecated, see [below](#doctrine-mapping-of-the-bundle).

## Deprecations

### Profile-driven configuration superseded by helpers

!!! warning

    **Deprecated in v5.4.0**

The profile- and controller-driven YAML sections are superseded by the autowired helpers introduced in 5.4. Every section keeps working until 6.0; this section lists the migration path for each. See [Options Helpers](../symfony-bundle/options-helpers.md) and [Verification Helpers](../symfony-bundle/verification-helpers.md) for the complete reference.

#### `webauthn.creation_profiles` / `webauthn.request_profiles`

Move to the `WebauthnOptionsResponse` helper from a controller of your own.

```yaml
# Before (deprecated)
webauthn:
    creation_profiles:
        default:
            rp:
                id: 'example.com'
            challenge_length: 32
            authenticator_selection_criteria:
                user_verification: 'preferred'
                resident_key: 'preferred'
            attestation_conveyance: 'none'
    request_profiles:
        default:
            rp_id: 'example.com'
            user_verification: 'preferred'
```

```php
// After
use Webauthn\AuthenticatorSelectionCriteria;
use Webauthn\Bundle\Service\WebauthnOptionsResponse;

#[Route('/webauthn/register/options', methods: ['POST'])]
public function __invoke(Request $request): JsonResponse
{
    return $this->options
        ->forCreation('example.com', $this->newUserGuesser)
        ->withChallengeLength(32)
        ->withAuthenticatorSelectionCriteria(
            AuthenticatorSelectionCriteria::create(
                AuthenticatorSelectionCriteria::AUTHENTICATOR_ATTACHMENT_NO_PREFERENCE,
                AuthenticatorSelectionCriteria::USER_VERIFICATION_REQUIREMENT_PREFERRED,
                AuthenticatorSelectionCriteria::RESIDENT_KEY_REQUIREMENT_PREFERRED,
            )
        )
        ->build($request);
}
```

#### `webauthn.controllers`

Replace each `controllers.creation[name]` and `controllers.request[name]` block by a pair of user controllers, one for the options endpoint and one for the response endpoint. The paths, the methods and the `host` move to `#[Route]` attributes. `user_entity_guesser` becomes the second argument of `forCreation()`, `allowed_origins` and `allow_subdomains` become `withAllowedOrigins()` and `withAllowSubdomains()` on the verifier, `hide_existing_credentials` becomes `withHideExistingCredentials()`, and the success, failure and options handlers move into the body of your controllers.

The full refactored example is on the [Verification Helpers](../symfony-bundle/verification-helpers.md) page.

#### `webauthn.client_override_policy`

Build a `ClientOverridePolicy` inline in the controller and attach it to the helper. 5.4 ships a typed `ClientOverrideRule` value object that makes the call site much clearer than the legacy nested-array form (both shapes stay supported as first-class APIs):

```yaml
# Before (deprecated)
webauthn:
    client_override_policy:
        user_verification:
            enabled: true
            allowed_values: [preferred, required]
```

```php
// After (5.4), typed factory recommended
use Webauthn\Bundle\Policy\ClientOverridePolicy;
use Webauthn\Bundle\Policy\ClientOverrideRule;

return $this->options
    ->forRequest('example.com')
    ->withClientOverrides(ClientOverridePolicy::fromRules(
        userVerification: ClientOverrideRule::restrictTo(['preferred', 'required']),
    ))
    ->build($request);
```

```php
// Or the legacy nested-array form, also first-class
return $this->options
    ->forRequest('example.com')
    ->withClientOverrides(new ClientOverridePolicy([
        'user_verification' => [
            'enabled' => true,
            'allowed_values' => ['preferred', 'required'],
        ],
    ]))
    ->build($request);
```

See [Client Override Policy](../symfony-bundle/advanced-behaviors/client-override-policy.md).

#### `webauthn.allowed_origins` / `webauthn.allow_subdomains`

Two migration paths, depending on your topology.

**Single-origin app (most common)**: drop the YAML node entirely. The verifier then accepts an HTTPS origin whose host is the Relying Party ID or one of its subdomains. Nothing else to do.

**Multi-origin app**: inject a Symfony parameter into the helper.

```yaml
# Before (deprecated)
webauthn:
    allowed_origins:
        - 'https://app.example.com'
        - 'https://admin.example.com'
    allow_subdomains: true
```

```yaml
# After, in config/services.yaml
parameters:
    app.webauthn.origins:
        - 'https://app.example.com'
        - 'https://admin.example.com'
```

```php
// After, in every verification controller
use Symfony\Component\DependencyInjection\Attribute\Autowire;

public function __construct(
    private readonly WebauthnResponseVerifier $verifier,
    #[Autowire('%app.webauthn.origins%')]
    private readonly array $origins,
) {}

#[Route('/webauthn/register', methods: ['POST'])]
public function __invoke(Request $request): Response
{
    $result = $this->verifier
        ->forAttestation('example.com')
        ->withAllowedOrigins($this->origins)
        ->withAllowSubdomains(true)
        ->verify($request);
    // ...
}
```

The list lives in a single Symfony parameter, the security-critical decision is visible right where it applies, and the per-route overrides become trivial.

!!! warning

    The `/.well-known/webauthn` endpoint of [Related Origin Requests](../symfony-bundle/advanced-behaviors/cross-origin-authentication.md) is only served when `webauthn.allowed_origins` is set, and the helpers have no equivalent for it in 5.4. If your application publishes that endpoint, keep the node for now.

### Doctrine mapping of the bundle

!!! warning

    **Deprecated in v5.4.0**

The bundle maps `Webauthn\CredentialRecord`, `Webauthn\PublicKeyCredentialUserEntity` and `Webauthn\PublicKeyCredentialEntity` as Doctrine mapped superclasses. That mapping only served `DoctrineCredentialSourceRepository`, deprecated since 5.2.0, and is removed in 6.0.0. A deprecation is triggered for each entity extending one of these classes, when Doctrine loads its metadata:

```
Since web-auth/webauthn-symfony-bundle 5.4.0: The entity "App\Entity\WebauthnCredential" extends "Webauthn\CredentialRecord" and relies on the Doctrine mapping provided by the bundle. This mapping is deprecated and will be removed in 6.0.0. Map an entity of your application and convert it from and to "Webauthn\CredentialRecord" in your repository instead.
```

Map an entity of your application and convert it from and to `CredentialRecord` in your repository, as shown in [Credential Record Repository](../symfony-bundle/credential-record-repository.md). That entity declares the same properties as `CredentialRecord`, so it keeps your table: once the migration above has run, the switch requires no schema change. An entity that does not extend these classes is not concerned, even though the mapping is still registered.

The user entity is already documented this way: see [User Entity Repository](../symfony-bundle/user-entity-repository.md).

### Reserved-for-future-use accessors

!!! warning

    **Deprecated in v5.4.0**

The RFU1 and RFU2 bits of the authenticator data flags are reserved by the specification and are set to zero by the authenticators, so reading them back brings nothing to a Relying Party. The accessors exposing them are removed in 6.0.0:

* `Webauthn\AuthenticatorData::getReservedForFutureUse1()` and `getReservedForFutureUse2()`
* `Webauthn\Bundle\Security\Authentication\Token\WebauthnToken::getReservedForFutureUse1()` and `getReservedForFutureUse2()`
* the `$reservedForFutureUse1` and `$reservedForFutureUse2` arguments of the `WebauthnToken` constructor

Nothing changes at runtime in 5.4: the constructor signature, the stored values and the serialized payload are untouched, and a deprecation notice is emitted only when a getter is called. Drop the calls, there is no replacement. The raw flags byte stays available:

```php
$flags = ord($authenticatorData->flags);
```

Use `isBackupEligible()` and `isBackedUp()` to read the backup flags.

!!! danger

    In 6.0.0 the serialized payload of `WebauthnToken` loses two entries, so a session created by a 5.x application cannot be unserialized by a 6.0 one. Plan to invalidate the existing sessions when you upgrade.

### `user_provider` option of the `webauthn` firewall

!!! warning

    **Deprecated in v5.4.0**

The `webauthn` node of a firewall declared a `user_provider` option that nothing read: the authenticator always received the user provider of its firewall. The node now accepts `provider`, the key Symfony reads for every authenticator, and `user_provider` is deprecated:

```
Since web-auth/webauthn-symfony-bundle 5.4.0: The child node "user_provider" at path "security.firewalls.main.webauthn" is deprecated. Please use "provider" instead.
```

Rename the key to `provider` if you want the credentials of the firewall to sign in with that user provider, or remove it to keep the user provider of the firewall.

!!! danger

    Until you do, the value of `user_provider` is copied to `provider`, so it is taken into account for the first time. An application that had set it, without effect until now, signs its passkeys in with the user provider it names instead of the one of the firewall, and a name that matches no user provider is refused when the container is built. When both keys are set, `provider` wins.

### Malformed serial number extension of the packed attestations

!!! warning

    **Deprecated in v5.4.0**

The specification requires the `id-fido-gen-ce-sernum` extension (`1.3.6.1.4.1.45724.1.1.2`) of a packed attestation certificate not to be marked critical, and its value to be an OCTET STRING. A packed attestation whose certificate carries a malformed extension is still accepted: the extension is ignored and a deprecation is triggered.

```
Since web-auth/webauthn-lib 5.4.0: Verifying a packed attestation whose certificate carries the serial number extension (1.3.6.1.4.1.45724.1.1.2) marked critical or with a value that is not an OCTET STRING is deprecated and "Webauthn\AttestationStatement\PackedAttestationStatementSupport" will refuse it in 6.0.0. Until then, the extension is ignored.
```

Nothing to change in your code: such attestations are refused in 6.0.0. See [Enterprise attestation](../pure-php/advanced-behaviours/attestation-and-metadata-statement.md#serial-number-of-the-authenticator).

### PseudoRandomFunctionInputExtensionBuilder::requiresHmacSecretMc

!!! warning

    **Deprecated in v5.4.0**

The method named the CTAP `hmac-secret-mc` extension in an API that is abstract over the authenticator implementation. Use `requiresMultipleCredentialEvaluation()`, which describes the input shape the method actually detects. The old name delegates to the new one until 6.0.0. See the [PRF Extension](../pure-php/advanced-behaviours/prf-extension.md) page.

## Per-controller origins are enforced

!!! warning

    **Changed in v5.4.0**

The `allowed_origins` and `allow_subdomains` options of the `webauthn.controllers.creation.<name>` and `webauthn.controllers.request.<name>` blocks, and their deprecated `secured_rp_ids` alias, were ignored by the previous 5.x releases: only the root `webauthn.allowed_origins` applied. They are applied from 5.4.0. If one of your controllers declares its own list, check that it contains every origin the controller receives responses from, otherwise these responses are now refused.

## An empty PRF extension is refused

!!! warning

    **Changed in v5.4.0**

`PseudoRandomFunctionInputExtensionBuilder::build()` throws an `AuthenticationExtensionException` when no input was given: `Cannot build a PRF extension without any input. Call withInputs() or withCredentialInputs() first.` It used to return a `prf` extension without input, which the clients cannot evaluate. Call `withInputs()` or `withCredentialInputs()` before `build()`, or leave the extension out.

## The client can no longer remove the server extensions

!!! info

    **Changed in v5.4.0**

When the `extensions` client override is enabled, which is the default of the deprecated `client_override_policy` node, the extensions sent by the client used to replace those of the profile. They are now added to them: an extension the profile sets keeps its value, and the client can neither remove nor replace it. The options helpers apply the same rule to the extensions set with `withExtensions()`. A client that relied on removing an extension of the profile gets it from now on: leave the extension out of the profile instead.

## The client can no longer replace the `enterprise` attestation conveyance

!!! info

    **Changed in v5.4.0**

When a creation profile, a creation controller or the options helper asks for the `enterprise` attestation conveyance, the options keep it whatever the client sends. Until v5.3.x, the default [client override policy](../symfony-bundle/advanced-behaviors/client-override-policy.md) let the client obtain `indirect` or `direct` instead, and `none` when the application allowed it. The trust anchors pinned for enterprise attestations, new in 5.4.0, apply when the stored options say `enterprise`, so that choice is now the one of the server alone.

Only applications that ask for `enterprise` on the server and send another `attestation` member from their front end are affected. To offer another conveyance, select on the server a profile, a creation controller or a helper call that does not ask for `enterprise`. A custom `PublicKeyCredentialCreationOptionsBuilder` has to pass the conveyance of the server as the third argument of `ClientOverridePolicy::getEffectiveValue()`.

## Other changes

Opt-in features, nothing to do on your side unless you want them:

* **Scopes of the helper options**: the options stored by the helpers are bound to a scope (`helpers` by default), and only a verifier of the same scope redeems them. Give each pair of endpoints with different requirements its own scope with `withScope()`. See [Verification Helpers](../symfony-bundle/verification-helpers.md#scopes).
* **Authenticators without a metadata statement**: `enableMetadataStatementSupport()` takes a fourth argument, `$requireStatement`, and the bundle a `webauthn.metadata.require_statement` node. With `false`, a full attestation whose AAGUID has no Metadata Statement is accepted unverified, and the `AttestationCheckedAgainstMetadata` event says so. See [Attestation and Metadata Statement](../pure-php/advanced-behaviours/attestation-and-metadata-statement.md#authenticators-without-a-metadata-statement).
* **Admitting a compromised authenticator**: a listener of `CompromisedAuthenticatorDetected` can admit a model flagged by its status reports, instead of filtering the `StatusReportRepository`. See [Attestation and Metadata Statement](../pure-php/advanced-behaviours/attestation-and-metadata-statement.md#admitting-a-compromised-authenticator).
* **Enterprise attestation**: the trust anchors of the organization can be pinned (`setEnterpriseAttestationTrustAnchors()`, `webauthn.metadata.enterprise_attestation_trust_anchors`, `withEnterpriseAttestationTrustAnchors()`), the packed format accepts the `Enterprise Attestation` unit on a certificate carrying the serial number extension, and `CertificateTrustPath::authenticatorSerialNumber()` reads that serial number. See [Enterprise attestation](../pure-php/advanced-behaviours/attestation-and-metadata-statement.md#enterprise-attestation).
* **Ceremony origin pinning**: the options request records its own origin next to the challenge, and the verifier can require the response to be produced on that very origin, on top of the allow list. Enable it with `withCeremonyOriginPinning()` or the `webauthn.ceremony_origin_pinning` node. It fails closed on a ceremony stored without an origin, which is why it defaults to `false`. See [Verification Helpers](../symfony-bundle/verification-helpers.md).
* **Related Origin Requests**: when a public suffix resolver is configured under `webauthn.related_origins`, the bundle logs a warning at cache warmup if the origins published on `/.well-known/webauthn` resolve to more than five distinct eTLD+1 labels, because the clients silently ignore the extra ones. See [Cross origin authentication](../symfony-bundle/advanced-behaviors/cross-origin-authentication.md#related-origin-requests).
* **Signal API helpers**: a factory and a JSON envelope for the WebAuthn Level 3 signal methods. See [Signal API](../pure-php/advanced-behaviours/signal-api.md).
* **CTAP 2.1 authenticator extensions**: `credProtect`, `credBlob`, `getCredBlob` and `minPinLength`. See [Authenticator Extensions](../pure-php/advanced-behaviours/authenticator-extensions.md).
* **Fully-specified COSE algorithm identifiers** from RFC 9864 are accepted.
* **Immediate UI mode**: `uiMode: immediate` (`PublicKeyCredentialRequestOptions::UI_MODE_IMMEDIATE`, `withUiMode()` on the request helper) is supported on `navigator.credentials.get()`, and the Stimulus controllers use the native `parseCreationOptionsFromJSON`, `parseRequestOptionsFromJSON` and `toJSON` helpers along with `PublicKeyCredential.getClientCapabilities()`.
* **Attestation on the request options**: `PublicKeyCredentialRequestOptions` accepts `attestation` and `attestationFormats`, and `attestationFormats` is also available on the creation options. See [Attestation and Metadata Statement](../pure-php/advanced-behaviours/attestation-and-metadata-statement.md#attestation-on-requestoptions-v540).
* **Secure Payment Confirmation**: see [Secure Payment Confirmation](../pure-php/advanced-behaviours/secure-payment-confirmation.md).
* **PRF extension**: the builder refuses an empty input, and `requiresMultipleCredentialEvaluation()` tells whether `evalByCredential` carries inputs for several credentials, which needs an authenticator able to answer several evaluations in one assertion. See [PRF Extension](../pure-php/advanced-behaviours/prf-extension.md).
* **`credProps.authenticatorDisplayName`** is parsed. See [Authenticator Extensions](../pure-php/advanced-behaviours/authenticator-extensions.md).
* **Client extension results** are deserialized with the credential: `$publicKeyCredential->response->clientExtensionResults` gives the outputs of the extensions processed by the browser, such as `credProps`, the PRF results or the Secure Payment Confirmation browser-bound signature. See [Authenticator Extensions](../pure-php/advanced-behaviours/authenticator-extensions.md#credprops-and-authenticatordisplayname-webauthn-l3-1013).
* **`UvInitializedChangedEvent`** is dispatched when the `uvInitialized` indicator of a credential record changes during an assertion. See [Backup Events](../pure-php/advanced-behaviours/backup-events.md#uvinitializedchangedevent).
* **Relying Party name**: the creation helper defaults `rp.name` to the Relying Party ID, and `withRpName()` sets another one.
