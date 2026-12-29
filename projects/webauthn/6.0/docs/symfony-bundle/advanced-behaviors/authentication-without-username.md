# Authentication without username

With WebAuthn, it is possible to authenticate a user without username. This behavior implies several constraints:

1. During the registration of the authenticator, a [Resident Key must have been asked](../../pure-php/advanced-behaviours/authenticator-selection-criteria.md#resident-key),
2. The user verification is required,
3. The list of allowed authenticators must be empty

!!! info

    In case of failure, you should continue with the standard authentication process i.e. by asking the username of the user.

The options of your endpoints should have the constraints listed above:

```php linenums="1"
use Webauthn\AuthenticatorSelectionCriteria;
use Webauthn\PublicKeyCredentialRequestOptions;

// Registration
return $this->options
    ->forCreation('example.com', $this->guesser)
    ->withAuthenticatorSelectionCriteria(AuthenticatorSelectionCriteria::create(
        AuthenticatorSelectionCriteria::AUTHENTICATOR_ATTACHMENT_NO_PREFERENCE,
        AuthenticatorSelectionCriteria::USER_VERIFICATION_REQUIREMENT_REQUIRED,
        AuthenticatorSelectionCriteria::RESIDENT_KEY_REQUIREMENT_REQUIRED,
    ))
    ->build($request);

// Authentication: no user, hence an empty list of allowed credentials
return $this->options
    ->forRequest('example.com')
    ->withUserVerification(PublicKeyCredentialRequestOptions::USER_VERIFICATION_REQUIREMENT_REQUIRED)
    ->build($request);
```

`$this->options` is the autowired `Webauthn\Bundle\Service\WebauthnOptionsResponse`. See [Options Helpers](../options-helpers.md).
