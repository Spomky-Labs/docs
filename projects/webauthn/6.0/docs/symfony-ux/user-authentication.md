# User authentication

The login process is very similar to the username/password login: a form, and an authenticator that reads what the form submits. The `AuthenticationController` of the [Stimulus package](installation.md) takes care of the WebAuthn part.

Your login form needs:

* a username field. This field is not required ([usernameless authentication](../pure-php/advanced-behaviours/authentication-without-username.md)). Set its `autocomplete` attribute to `username webauthn`: this helps the browser understand the purpose of this field;
* a hidden field, the `result` target, where the response of the authenticator is written.

The options come from an endpoint of your application, and the form is handled by your Symfony authenticator. Both are described in [Firewall](../symfony-bundle/firewall.md), and the examples below use the same names.

## Login form

### Basic usage

```twig title="templates/security/login.html.twig" linenums="1"
<form
    action="{{ path('app_login') }}"
    method="post"
    {{ stimulus_controller('@web-auth/webauthn-stimulus/authentication', {
        optionsUrl: path('app_login_options'),
        submitViaForm: true
    }) }}
>
    <input
        type="text"
        name="username"
        autocomplete="username webauthn"
        {{ stimulus_target('@web-auth/webauthn-stimulus/authentication', 'username') }}
    >
    <input
        type="hidden"
        name="_assertion"
        {{ stimulus_target('@web-auth/webauthn-stimulus/authentication', 'result') }}
    >

    <button
        type="button"
        {{ stimulus_action('@web-auth/webauthn-stimulus/authentication', 'authenticate') }}
    >
        Sign in
    </button>
</form>
```

### Redirection after login

The behavior after the login is managed by your Symfony authenticator.

### Without a form submission

With `submitViaForm: false`, the default, the controller sends the credential as JSON to `resultUrl` instead of submitting the form. The endpoint verifies it with the [Verification Helpers](../symfony-bundle/verification-helpers.md), and `successRedirectUri` is loaded when it answers with a 2xx status:

```twig linenums="1"
{{ stimulus_controller('@web-auth/webauthn-stimulus/authentication', {
    optionsUrl: path('app_step_up_options'),
    resultUrl: path('app_step_up'),
    successRedirectUri: path('app_admin')
}) }}
```

### Conditional UI (autofill)

When passkeys are available on the device, the browser can list them when the user focuses the username field. Selecting an account in the list performs the authentication:

```twig linenums="1"
{{ stimulus_controller('@web-auth/webauthn-stimulus/authentication', {
    optionsUrl: path('app_login_options'),
    submitViaForm: true,
    conditionalUi: true
}) }}
```

!!! info

    On connect, the controller reads the client capabilities with `PublicKeyCredential.getClientCapabilities()` and starts the conditional UI only when `conditionalGet` is `true`. On the browsers that do not ship that method yet, the capability is derived from SimpleWebAuthn's `browserSupportsWebAuthnAutofill()`. When the capability is missing, `conditionalUi: true` starts nothing and the user signs in with the `authenticate` action.

The capability map is exposed as `capabilities` in the detail of the `webauthn:authentication:connect` event (and of `webauthn:registration:connect` for the registration controller), next to `optionsUrl`, `resultUrl` and `supportsPlatformAuthenticator`. The events bubble, so a listener on `document` receives them:

```javascript linenums="1"
document.addEventListener('webauthn:authentication:connect', (event) => {
    const { capabilities } = event.detail;
    if (capabilities.conditionalGet !== true) {
        // Show a "Sign in with a passkey" button instead of relying on autofill
    }
});
```

### Authentication controller options

| Option | Type | Default | Description |
|--------|------|---------|-------------|
| `optionsUrl` | string | `/authentication/options` | URL to fetch assertion options |
| `resultUrl` | string | `/authentication/verify` | URL to submit the assertion response |
| `submitViaForm` | boolean | `false` | Submit via form instead of fetch |
| `successRedirectUri` | string | - | URL to redirect after successful auth |
| `conditionalUi` | boolean | `false` | Enable conditional UI (autofill) on connect, when the browser reports the `conditionalGet` capability |
| `verifyAutofillInput` | boolean | `true` | Verify autofill input fields exist |

### Authentication controller targets

| Target | Description |
|--------|-------------|
| `username` | Input field for the username |
| `userVerification` | Input field for user verification preference |
| `result` | Hidden input for the assertion response |

### Authentication controller events

The controller dispatches the following events on its element. They bubble, so a listener on `document` receives them. When `submitViaForm` is enabled and the controller has a `result` target, the form is submitted instead of the `verify` request, so the three `verify` events are not dispatched.

| Event | Detail | Dispatched |
|-------|--------|------------|
| `webauthn:authentication:connect` | `optionsUrl`, `resultUrl`, `supportsPlatformAuthenticator`, `capabilities` | When the controller connects |
| `webauthn:unsupported` | none | When the `authenticate` action runs in a browser without WebAuthn support |
| `webauthn:authentication:options:request` | `data` | Before the options are requested from `optionsUrl` |
| `webauthn:authentication:options:success` | `options` | When the options are received |
| `webauthn:authentication:options:error` | `response` or `error` | When the options request fails |
| `webauthn:authentication:credential` | `credential` | When the authenticator answers, before anything is sent |
| `webauthn:authentication:verify:request` | `credential` | Before the credential is sent to `resultUrl`, as it is sent: without `prf.results` |
| `webauthn:authentication:verify:success` | `result` | When `resultUrl` accepts the credential |
| `webauthn:authentication:verify:error` | `response` or `error` | When `resultUrl` refuses the credential or cannot be reached |
| `webauthn:authentication:error` | `error`, plus `code` and `name` for a WebAuthn error | When the ceremony fails |

#### PRF results

When the options carry the `prf` extension, the controller encodes `clientExtensionResults.prf.results.first` (and `second`) as base64url strings on the credential of the `webauthn:authentication:credential` event, and leaves them out of what it sends to the server. Read them from that event, see [PRF extension](../pure-php/advanced-behaviours/prf-extension.md#stimulus-integration).
