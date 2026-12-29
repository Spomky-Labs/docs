# Configuration references

## Configuration

With Flex, you have a minimal configuration file installed through a Flex Recipe. You must set the repositories you have just created.

You may also need to adjust other parameters.

If you don't use Flex, hereafter an example of configuration file. The commented lines show the default values, or an example when there is none:

```yaml title="config/packages/webauthn.yaml" linenums="1"
webauthn:
    credential_repository: 'App\Repository\WebauthnCredentialRepository' # CREATE YOUR REPOSITORY AND CHANGE THIS!
    user_repository: 'App\Repository\WebauthnUserEntityRepository' # CREATE YOUR REPOSITORY AND CHANGE THIS!
#    logger: 'webauthn.logger.default' # PSR-3 compatible logging service
#    clock: 'webauthn.clock.default' # PSR-20 clock
#    event_dispatcher: 'Psr\EventDispatcher\EventDispatcherInterface' # PSR-14 event dispatcher
#    http_client: 'webauthn.http_client.default' # Symfony HTTP client
#    options_storage: 'Webauthn\Bundle\Security\Storage\SessionStorage' # Where the options wait for the response
#    fake_credential_generator: 'Webauthn\SimpleFakeCredentialGenerator' # Service used against username enumeration
#    counter_checker: 'Webauthn\Counter\ThrowExceptionIfInvalid' # Service that checks the signature counter
#    top_origin_validator: null # Service implementing Webauthn\CeremonyStep\TopOriginValidator
#    ceremony_origin_pinning: false # Also require the response to come from the origin the ceremony started on
#    related_origins: # Settings of the /.well-known/webauthn endpoint
#        origins: [] # Origins to publish. Without any, the endpoint is not served
#        public_suffix_resolver: null # Service implementing Webauthn\Util\PublicSuffixResolver, e.g. Webauthn\Util\PdpPublicSuffixResolver
#        label_limit_check: true # Warn when the published origins resolve to more than 5 distinct eTLD+1 labels
#    passkey_endpoints: # .well-known/passkey-endpoints discovery
#        enabled: false
#        enroll: 'https://example.com/passkeys/register'
#        manage: 'https://example.com/passkeys/manage'
#        prf_usage_details: 'https://example.com/passkeys/prf-info'
#    metadata:
#        enabled: false
#        mds_repository: 'App\Repository\MetadataStatementRepository'
#        status_report_repository: 'App\Repository\StatusReportRepository'
#        certificate_chain_checker: 'Webauthn\MetadataService\CertificateChain\PhpCertificateChainValidator'
#        require_statement: true # Refuse a full attestation whose AAGUID has no Metadata Statement
#        enterprise_attestation_trust_anchors: [] # PEM or Base64-encoded DER roots of the enterprise attestations
```

The configuration only holds the services and the settings shared by every ceremony. The Relying Party ID, the allowed origins and the requirements of a ceremony are set in your controllers, with the [Options Helpers](options-helpers.md) and the [Verification Helpers](verification-helpers.md).

### Settings of a registration

The examples below use the builder returned by `forCreation()`. `$this->options` is the autowired `Webauthn\Bundle\Service\WebauthnOptionsResponse`, and `$this->guesser` a `UserEntityGuesser`.

#### Relying party (rp)

The Relying Party corresponds to your application. Its ID is the first argument of `forCreation()` and `forRequest()`. Please refer [to this page](../prerequisites/the-relying-party.md) for more information.

```php
$builder = $this->options->forCreation('example.com', $this->guesser);
```

#### Challenge length

By default, the length of the challenge is 32 bytes. You may need to select a smaller or higher length:

```php
$builder = $builder->withChallengeLength(64);
```

#### Timeout

By default, no timeout is set and the browser decides. The value is in milliseconds:

```php
$builder = $builder->withTimeout(300_000);
```

!!! info

    The values recommended by the specification are as follows:

    * If the user verification is `discouraged`, timeout should be between 30 and 180 seconds
    * If the user verification is `preferred` or `required`, the range is 300 to 600 seconds (5 to 10 minutes)

    These behaviors are not necessarily followed by the web browsers.

#### Authenticator selection criteria

This set of options allows you to select authenticators depending on their capabilities. The values are described in [the advanced concepts](../pure-php/advanced-behaviours/authenticator-selection-criteria.md) of the protocol.

```php linenums="1"
use Webauthn\AuthenticatorSelectionCriteria;

$builder = $builder->withAuthenticatorSelectionCriteria(AuthenticatorSelectionCriteria::create(
    AuthenticatorSelectionCriteria::AUTHENTICATOR_ATTACHMENT_PLATFORM,
    AuthenticatorSelectionCriteria::USER_VERIFICATION_REQUIREMENT_REQUIRED,
    AuthenticatorSelectionCriteria::RESIDENT_KEY_REQUIREMENT_REQUIRED,
));
```

#### Public key credential parameters

This option indicates the algorithms allowed for your application. By default, a [large list of algorithms](options-helpers.md#defaults) is defined, but you can add custom algorithms or reduce the list.

!!! info

    The order is important. Preferred algorithms go first.

!!! warning

    It is not recommended to change the default list unless you exactly know what you are doing.

```php linenums="1"
use Cose\Algorithms;
use Webauthn\PublicKeyCredentialParameters;

$builder = $builder->withPubKeyCredParams([
    PublicKeyCredentialParameters::createPk(Algorithms::COSE_ALGORITHM_ES256),
    PublicKeyCredentialParameters::createPk(Algorithms::COSE_ALGORITHM_RS256),
]);
```

#### Signature verification algorithms

The parameters above list the algorithms offered to the authenticator during the registration. The signatures themselves are verified by `webauthn.cose.algorithm.manager`, which the bundle fills with one service per supported algorithm. Any service implementing `Cose\Algorithm\Algorithm` is collected automatically, so declaring one is enough to add an algorithm to that manager.

!!! danger

    The bundle does not register `RS1` (RSASSA-PKCS1-v1\_5 with SHA-1), because SHA-1 is no longer acceptable for digital signatures. The assertions signed by a credential registered with `RS1` are rejected: ask the users concerned to register a new authenticator.

#### Attestation conveyance

If you need the [attestation of the authenticator](../webauthn-in-a-nutshell/attestation-and-metadata-statement.md), you can specify the preference regarding attestation conveyance during credential generation.

!!! warning

    The use of Attestation Statements is generally not recommended unless you REALLY need this information.

```php linenums="1"
use Webauthn\PublicKeyCredentialCreationOptions;

$builder = $builder->withAttestation(
    PublicKeyCredentialCreationOptions::ATTESTATION_CONVEYANCE_PREFERENCE_DIRECT
);
```

The other formats than `none` need the `metadata` section. See [Attestation and metadata statement](advanced-behaviors/attestation-and-metadata-statement.md).

#### Hints

Hints provide guidance to the user agent about how the user might authenticate. This can help improve the user experience by suggesting the most appropriate authentication method.

```php linenums="1"
use Webauthn\PublicKeyCredentialOptions;

$builder = $builder->withHints([
    PublicKeyCredentialOptions::HINT_SECURITY_KEY,
    PublicKeyCredentialOptions::HINT_CLIENT_DEVICE,
    PublicKeyCredentialOptions::HINT_HYBRID,
]);
```

Available hint values:

- `security-key`: External security key (like YubiKey)
- `client-device`: Platform authenticator (like Touch ID, Windows Hello)
- `hybrid`: Hybrid transport (like phone as authenticator)

#### Hide existing credentials

By default, the credentials the user already has are listed in the `excludeCredentials` member of the options, which prevents the user from registering the same authenticator twice. Call `withHideExistingCredentials()` to leave the list empty:

```php
$builder = $builder->withHideExistingCredentials();
```

!!! danger

    Hide them when the endpoint is reachable by anonymous users: the list would reveal that the username exists and has credentials.

#### Conditional create

With the `conditional` mediation, user presence can be `false` during registration, allowing silent credential creation after the user has authenticated via another method (e.g., password).

```php linenums="1"
use Webauthn\PublicKeyCredentialCreationOptions;

$builder = $builder->withMediation(PublicKeyCredentialCreationOptions::MEDIATION_CONDITIONAL);
```

See [Conditional Create](../pure-php/advanced-behaviours/conditional-create.md) for detailed usage.

#### Client override policy

By default, nothing in the request of the client changes the options. Attach a policy with `withClientOverrides()` to let the client choose some of them. See [Client Override Policy](advanced-behaviors/client-override-policy.md).

#### Extensions

You can set as many extensions as you want. Please also [refer to this page](../webauthn-in-a-nutshell/extensions.md) for more information.

!!! info

    Some extensions are [defined in the specification](https://www.w3.org/TR/webauthn/#sctn-defined-extensions) but the support depends on the authenticators, on the browsers and on the relying parties (your applications).

```php linenums="1"
use Webauthn\AuthenticationExtensions\AuthenticationExtension;

$builder = $builder->withExtensions([
    AuthenticationExtension::create('credProps', true),
]);
```

### Settings of an authentication

The builder returned by `forRequest()` shares `withChallengeLength()`, `withTimeout()`, `withAttestation()`, `withHints()`, `withClientOverrides()` and `withExtensions()` with the one above. The user verification has its own setter:

```php linenums="1"
use Webauthn\PublicKeyCredentialRequestOptions;

return $this->options
    ->forRequest('example.com')
    ->withUserVerification(PublicKeyCredentialRequestOptions::USER_VERIFICATION_REQUIREMENT_REQUIRED)
    ->build($request);
```

See [Options Helpers](options-helpers.md#configuring-the-ceremony) for the complete list.

### Passkey endpoints

Enable the `.well-known/passkey-endpoints` discovery endpoint. See [Passkey Endpoints](advanced-behaviors/passkey-endpoints.md) for detailed configuration.

```yaml title="config/packages/webauthn.yaml" linenums="1"
webauthn:
    passkey_endpoints:
        enabled: true
        enroll: 'https://example.com/passkeys/register'
        manage: 'https://example.com/passkeys/manage'
```
