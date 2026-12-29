# User verification

Set the user verification requirement on the builders of the [Options Helpers](../options-helpers.md).

### Authenticator registration

```php linenums="1"
use Webauthn\AuthenticatorSelectionCriteria;

return $this->options
    ->forCreation('example.com', $this->guesser)
    ->withAuthenticatorSelectionCriteria(AuthenticatorSelectionCriteria::create(
        AuthenticatorSelectionCriteria::AUTHENTICATOR_ATTACHMENT_NO_PREFERENCE,
        AuthenticatorSelectionCriteria::USER_VERIFICATION_REQUIREMENT_REQUIRED,
    ))
    ->build($request);
```

### User authentication

```php linenums="1"
use Webauthn\PublicKeyCredentialRequestOptions;

return $this->options
    ->forRequest('example.com')
    ->withUserVerification(PublicKeyCredentialRequestOptions::USER_VERIFICATION_REQUIREMENT_REQUIRED)
    ->build($request);
```

The verifier enforces the requirement stored with the options. When two pairs of endpoints have different requirements, for instance a login and a step-up, give each pair its own [scope](../verification-helpers.md#scopes): a challenge obtained where the user verification is only preferred is then refused where it is required.
