# User registration

The Symfony UX WebAuthn package provides Stimulus controllers to simplify the registration of new authenticators. This page explains how to register a new user with WebAuthn or add authenticators to an existing user account.

## New user registration

When registering a new user, you need to collect a username and then register their first authenticator. The user is then signed in by the [firewall](../symfony-bundle/firewall.md#user-registration), which describes the options endpoint and the authenticator that go with this form.

### Registration form

Your registration form needs:

1. A **username field** for the user's identifier
2. A **hidden field**, the `result` target, for the attestation response

```twig title="templates/registration/register.html.twig" linenums="1"
<form
    action="{{ path('app_register') }}"
    method="post"
    {{ stimulus_controller('@web-auth/webauthn-stimulus/registration', {
        optionsUrl: path('app_register_options'),
        submitViaForm: true
    }) }}
>
    <label for="username">Username</label>
    <input
        type="text"
        id="username"
        name="username"
        required
        {{ stimulus_target('@web-auth/webauthn-stimulus/registration', 'username') }}
    >
    <input
        type="hidden"
        name="_attestation"
        {{ stimulus_target('@web-auth/webauthn-stimulus/registration', 'result') }}
    >

    <button
        type="button"
        {{ stimulus_action('@web-auth/webauthn-stimulus/registration', 'register') }}
    >
        Register with Passkey
    </button>
</form>
```

The controller sends the username to the options endpoint as JSON. It has no target for a display name: `generateUserEntity()` receives `null`, and decides what to use.

### User entity guesser

The `Webauthn\Bundle\Security\Guesser\RequestBodyUserEntityGuesser` service of the bundle reads the username from the JSON body and asks your user entity repository for a new entity. If you need another logic, write your own guesser:

```php title="src/Guesser/NewUserEntityGuesser.php" linenums="1"
<?php

declare(strict_types=1);

namespace App\Guesser;

use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpKernel\Exception\BadRequestHttpException;
use Webauthn\Bundle\Security\Guesser\UserEntityGuesser;
use Webauthn\PublicKeyCredentialUserEntity;

final class NewUserEntityGuesser implements UserEntityGuesser
{
    public function findUserEntity(Request $request): PublicKeyCredentialUserEntity
    {
        $username = $request->getPayload()->getString('username');
        if ($username === '') {
            throw new BadRequestHttpException('The username is missing.');
        }

        return PublicKeyCredentialUserEntity::create(
            $username,
            random_bytes(64), // A new user handle, never derived from the username
            $username
        );
    }
}
```

!!! danger

    The request is not authenticated: the guesser must never return the user entity of an existing account.

## Adding authenticators to existing users

Existing users can register additional authenticators (backup keys, different devices). The user is already signed in, so the credential is sent to an endpoint of your application rather than to the firewall.

### Add authenticator form

```twig title="templates/security/add_authenticator.html.twig" linenums="1"
<div
    {{ stimulus_controller('@web-auth/webauthn-stimulus/registration', {
        optionsUrl: path('app_add_device_options'),
        resultUrl: path('app_add_device'),
        successRedirectUri: path('app_list_authenticators')
    }) }}
>
    <button
        type="button"
        {{ stimulus_action('@web-auth/webauthn-stimulus/registration', 'register') }}
    >
        Add New Authenticator
    </button>
</div>
```

### Configuration for existing users

The two endpoints are described in [Register authenticators](../symfony-bundle/advanced-behaviors/register-authenticators.md).

!!! success

    The `CurrentUserEntityGuesser` automatically retrieves the currently authenticated user from the Symfony security context. No custom guesser needed!

!!! warning

    Do not enable `submitViaForm` here: the [Verification Helpers](../symfony-bundle/verification-helpers.md) only read a JSON body.

## Registration controller

### Options

| Option | Type | Default | Description |
|--------|------|---------|-------------|
| `optionsUrl` | string | `/registration/options` | URL to fetch creation options |
| `resultUrl` | string | `/registration/verify` | URL to submit the attestation response |
| `submitViaForm` | boolean | `false` | Submit via form instead of fetch |
| `successRedirectUri` | string | - | URL to redirect after successful registration |
| `autoRegister` | boolean | `false` | Request a Conditional Create (`mediation: 'conditional'`) when the `register` action runs |

### Conditional Create

`autoRegister: true` does not start anything when the page loads: the controller only dispatches its `webauthn:registration:connect` event there, and the ceremony still starts when the `register` action runs. The option turns that ceremony into a Conditional Create (`mediation: 'conditional'`), so the browser may create the passkey without prompting a user who has just signed in with a saved password.

```twig linenums="1"
{{ stimulus_controller('@web-auth/webauthn-stimulus/registration', {
    optionsUrl: path('passkey_upgrade_options'),
    resultUrl: path('passkey_upgrade_result'),
    autoRegister: true
}) }}
```

The creation options must be built for conditional mediation on the server side too, otherwise the user presence check can reject the response. See [Conditional Create](../pure-php/advanced-behaviours/conditional-create.md).

### Targets

| Target | Description |
|--------|-------------|
| `username` | Input field for the username |
| `attestation` | Select field for attestation preference |
| `residentKey` | Select field for resident key preference |
| `userVerification` | Select field for user verification preference |
| `authenticatorAttachment` | Select field for authenticator attachment preference |
| `result` | Hidden input for the attestation response |

The values of the select fields are sent to the options endpoint, which ignores them unless a [Client Override Policy](../symfony-bundle/advanced-behaviors/client-override-policy.md) accepts them.

### Events

The controller dispatches the following events on its element. They bubble, so a listener on `document` receives them. When `submitViaForm` is enabled and the controller has a `result` target, the form is submitted instead of the `verify` request, so the three `verify` events are not dispatched.

| Event | Detail | Dispatched |
|-------|--------|------------|
| `webauthn:registration:connect` | `optionsUrl`, `resultUrl`, `supportsPlatformAuthenticator`, `capabilities` | When the controller connects |
| `webauthn:unsupported` | none | When the `register` action runs in a browser without WebAuthn support |
| `webauthn:registration:options:request` | `data` | Before the options are requested from `optionsUrl` |
| `webauthn:registration:options:success` | `options` | When the options are received |
| `webauthn:registration:options:error` | `response` or `error` | When the options request fails |
| `webauthn:registration:credential` | `credential` | When the authenticator answers, before anything is sent |
| `webauthn:registration:verify:request` | `credential` | Before the credential is sent to `resultUrl`, as it is sent: without `prf.results` |
| `webauthn:registration:verify:success` | `result` | When `resultUrl` accepts the credential |
| `webauthn:registration:verify:error` | `response` or `error` | When `resultUrl` refuses the credential or cannot be reached |
| `webauthn:registration:error` | `error`, plus `code` and `name` for a WebAuthn error | When the ceremony fails |

When the options carry the `prf` extension, the PRF results are on the credential of the `webauthn:registration:credential` event and are not sent to the server. See [PRF extension](../pure-php/advanced-behaviours/prf-extension.md#stimulus-integration).

## Error handling

Handle the registration outcome in your custom event listeners. A refusal of the server comes with the `verify:error` event, a failure of the ceremony itself with the `error` event:

```javascript linenums="1"
document.addEventListener('webauthn:registration:error', (event) => {
    console.error('Registration failed:', event.detail.error);
    alert('Could not register authenticator: ' + event.detail.error.message);
});

document.addEventListener('webauthn:registration:verify:error', (event) => {
    console.error('The server refused the authenticator:', event.detail.response ?? event.detail.error);
});

document.addEventListener('webauthn:registration:verify:success', (event) => {
    console.log('Registration successful!', event.detail.result);
});
```

## See also

* [User Authentication](user-authentication.md) - Authenticate users with registered authenticators
* [Additional Authenticators](additional-authenticators.md) - Manage multiple authenticators
* [Bundle Configuration](../symfony-bundle/configuration-references.md) - Complete configuration reference
