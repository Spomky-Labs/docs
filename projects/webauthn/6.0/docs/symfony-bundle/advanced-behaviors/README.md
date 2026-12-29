# Advanced behaviors

This section covers advanced WebAuthn features and customization options for Symfony Bundle implementations.

## Overview

The Symfony WebAuthn Bundle provides sensible defaults for most applications. However, you can customize various behaviors to meet specific security requirements or enhance user experience.

## Available topics

### Security features

* **[Fake Credentials](fake-credentials.md)** - Prevent user enumeration attacks with fake credentials
* **[Authenticator Counter](authenticator-counter.md)** - Detect cloned authenticators
* **[Attestation and Metadata Statement](attestation-and-metadata-statement.md)** - Verify authenticator trust
* **[Debugging](debugging.md)** - Enable debug logging for troubleshooting

### User experience

* **[User Verification](user-verification.md)** - Configure biometric or PIN requirements
* **[Authenticator Selection Criteria](authenticator-selection-criteria.md)** - Control authenticator types
* **[Authentication without Username](authentication-without-username.md)** - Passwordless authentication with resident keys
* **[Register Additional Authenticators](register-authenticators.md)** - Allow users to add backup authenticators

### Policy & discovery

* **[Client Override Policy](client-override-policy.md)** - Control which options clients can override
* **[Passkey Endpoints](passkey-endpoints.md)** - Expose .well-known/passkey-endpoints discovery

### Technical configuration

* **[Extensions](extensions.md)** - Use WebAuthn protocol extensions
* **[Cross Origin Authentication](cross-origin-authentication.md)** - Development environment configuration

## Configuration vs code

The Symfony Bundle allows configuration through:

1. **YAML Configuration** - The services shared by every ceremony are configured in `config/packages/webauthn.yaml`
2. **Helpers** - The settings of a ceremony are set in your controllers, with the [Options Helpers](../options-helpers.md) and the [Verification Helpers](../verification-helpers.md)
3. **Custom Services** - Advanced behaviors require creating custom service classes
4. **Event Listeners** - Hook into the authentication process with the events of the library

## Symfony-specific features

The bundle provides several Symfony-specific features not available in pure PHP:

* **Firewall Integration** - Seamless integration with Symfony Security
* **Dependency Injection** - All services available through the service container
* **Options and Verification Helpers** - Fluent builders to call from your own controllers
* **Event System** - React to WebAuthn events throughout your application

## Quick configuration example

Here's a common advanced configuration:

```yaml title="config/packages/webauthn.yaml" linenums="1"
webauthn:
    credential_repository: 'App\Repository\WebauthnCredentialRepository'
    user_repository: 'App\Repository\WebauthnUserEntityRepository'

    # Enable debugging in development
    logger: 'logger'

    # Custom counter checker to detect cloned authenticators
    counter_checker: 'App\Security\CustomCounterChecker'
```

The requirements of each ceremony are set in the controllers:

```php linenums="1"
use Webauthn\AuthenticatorSelectionCriteria;

// Require a discoverable credential, for the authentication without username
return $this->options
    ->forCreation('example.com', $this->guesser)
    ->withAuthenticatorSelectionCriteria(AuthenticatorSelectionCriteria::create(
        AuthenticatorSelectionCriteria::AUTHENTICATOR_ATTACHMENT_PLATFORM,
        AuthenticatorSelectionCriteria::USER_VERIFICATION_REQUIREMENT_REQUIRED,
        AuthenticatorSelectionCriteria::RESIDENT_KEY_REQUIREMENT_REQUIRED,
    ))
    ->build($request);
```

## See also

* [Firewall Configuration](../firewall.md) - Basic Symfony Security setup
* [Configuration References](../configuration-references.md) - Complete configuration options
* [Pure PHP Advanced Behaviours](../../pure-php/advanced-behaviours/README.md) - Framework-agnostic implementations

!!! info

    Start with the basic bundle setup in [Bundle Installation](../bundle-installation.md) before diving into advanced behaviors.
