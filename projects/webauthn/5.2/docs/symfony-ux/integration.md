# User authentication

With the version 5.2 of the bundle, the login process is very similar to the username/password login.

First, your login form needs a username field. This field is not required ([usernameless authentication](../pure-php/advanced-behaviours/authentication-without-username.md)). You can indicate the autocomplete method is `webauthn`; this helps browser understanding the purpose of this field.

Second, a hidden field `assertion` where the authenticator assertion will be placed is required. The name `assertion` can be changed, but shall be the same declared in the next step.

```twig
<form action={{ path('app_login') }} method="post">
    <label for="username">Username</label>
    <input name="username" type="text" id="username" placeholder="Type your username here" autocomplete="username webauthn">
    <input type="hidden" id="assertion" name="assertion">

    <button type="submit">
        Sign in
    </button>
</form>
```

You now have only two Twig functions to call: `stimulus_controller` and `stimulus_action`.&#x20;

* The first one is placed on the `form` level;
* The latter on the `button`.

The Stimulus Controller should be configured to fit your needs. The route names used below are automatically created by the bundle configuration.

The `requestResultField` parameter corresponds to the selector to the hidden field added above. Please use the corresponding field name.

```twig
<form action={{ path('app_login') }} method="post"
    {{ stimulus_controller('@web-auth/webauthn-stimulus',
        {
             requestOptionsUrl: path('webauthn.controller.request.request.login'),
             requestResultField: 'input[name="assertion"]'
        }
    ) }}
>
    <label for="username">Username</label>
    <input name="username" type="text" id="username" placeholder="Type your username here" autocomplete="username webauthn">
    <input type="hidden" id="assertion" name="assertion">

    <button
        type="submit"
        {{ stimulus_action('@web-auth/webauthn-stimulus', 'signin') }}
    >
        Sign in
    </button>
</form>

```

### Redirection after login

The behavior after the login is managed by your Symfony Security Authenticator.

### Browser autofill

When authenticators are available on the device and the browser is aware of them, you can simplify the way users will sign in. When this feature is enabled, the user will see the list of available authenticators when focusing on the username field. Selecting an account in the list will automatically perform the authentication actions. There is a simple option to enable this feature:

```twig
{{ stimulus_controller('@web-auth/webauthn-stimulus',
    {
        useBrowserAutofill: true,
        requestOptionsUrl: path('webauthn.controller.request.request.login'),
        requestResultField: 'input[name="assertion"]'
    }
) }}
```

## Events of the controller

The controller, `@web-auth/webauthn-stimulus`, dispatches the following events on its element.
They bubble, so a listener on `document` receives them. When `requestResultField` or `creationResultField`
is set on a form, the form is submitted with the credential instead of being sent to the result URL, so
the `success` events and the refusals of the result URL are not dispatched.

| Event | Detail | Dispatched |
|-------|--------|------------|
| `webauthn:connect` | `options`: the URLs and fields the controller was given | When the controller connects |
| `webauthn:unsupported` | none | When the `signin` or `signup` action runs in a browser without WebAuthn support |
| `webauthn:options:request` | `data`: what is sent to the options URL | Before the options are requested |
| `webauthn:options:success` | `data`: the options | When the options are received |
| `webauthn:options:failure` | `optionsResponse` | When the options URL answers with an error status |
| `webauthn:authenticator:response` | `response`: the credential | When the authenticator answers, before anything is sent |
| `webauthn:assertion:success` | `data`: the answer of `requestResultUrl` | When the result URL accepts the assertion |
| `webauthn:assertion:failure` | `exception`, or nothing when the result URL refuses the assertion | When the sign-in fails |
| `webauthn:attestation:success` | `data`: the answer of `creationResultUrl` | When the result URL accepts the new credential |
| `webauthn:attestation:failure` | `exception`, or nothing when the result URL refuses the credential | When the registration fails |
