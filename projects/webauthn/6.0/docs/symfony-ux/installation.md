# Installation

The [Symfony UX Initiative](https://symfony.com/ux) enables high-interaction applications directly from Twig templates without writing custom JavaScript. The WebAuthn Stimulus controllers make implementing passwordless authentication as simple as adding a few Twig functions to your forms.

## Prerequisites

Before installing the Stimulus controllers, you need:

1. **Symfony UX configured**: follow the [official Symfony UX documentation](https://symfony.com/doc/current/frontend/ux.html)
2. **WebAuthn Bundle installed**: see [Symfony Bundle Installation](../symfony-bundle/bundle-installation.md)

## Installation

The Stimulus controllers are published on npm as [`@web-auth/webauthn-stimulus`](https://www.npmjs.com/package/@web-auth/webauthn-stimulus). There is no Composer package.

!!! danger

    **Do not declare this package in `assets/controllers.json`.** That file is reserved for Symfony **PHP** UX packages. `Symfony\UX\StimulusBundle` resolves every entry against an installed Composer package, so adding `@web-auth/webauthn-stimulus` there throws `Could not find package "web-auth/webauthn-stimulus" referred to from controllers.json` . Register the controllers from your JavaScript code instead, see below.

### 1. Pin the package in your importmap

With Symfony AssetMapper:

```bash
php bin/console importmap:require @web-auth/webauthn-stimulus
```

With Webpack Encore, Vite, esbuild or any other bundler:

```bash
npm install @web-auth/webauthn-stimulus
```

The package depends on `@hotwired/stimulus` and `@simplewebauthn/browser`, which are pulled in automatically by AssetMapper or your bundler.

### 2. Register the controllers in your Stimulus app

Import the controllers from the package entry point and register them on your Stimulus `Application`. Use the same `--`-separated identifiers that `stimulus_controller('@web-auth/webauthn-stimulus/...')` produces, so the Twig helpers find them:

```javascript title="assets/bootstrap.js" linenums="1"
import { Application } from '@hotwired/stimulus';
import { AuthenticationController, RegistrationController } from '@web-auth/webauthn-stimulus';

const app = Application.start();

app.register('web-auth--webauthn-stimulus--authentication', AuthenticationController);
app.register('web-auth--webauthn-stimulus--registration', RegistrationController);
```

!!! warning

    Import the controllers by name from `@web-auth/webauthn-stimulus`, as above. The package has no JavaScript entry point per controller: an import from `@web-auth/webauthn-stimulus/authentication` or `@web-auth/webauthn-stimulus/registration` does not resolve. In Twig, on the other hand, `stimulus_controller('@web-auth/webauthn-stimulus/authentication')` is only a way to write the identifier.

!!! info

    **Why these identifiers?** `stimulus_controller('@vendor/pkg/ctrl')` simply transforms the name to a flat string by stripping the leading `@` and turning `/` into `--`. So `stimulus_controller('@web-auth/webauthn-stimulus/authentication')` renders `data-controller="web-auth--webauthn-stimulus--authentication"`, the same identifier you registered in JS.

    The exact location of your Stimulus bootstrap file depends on your project layout. With the default Symfony AssetMapper recipe it is `assets/bootstrap.js` or `assets/app.js`. Anywhere your `Application.start()` runs is fine.

## What's included

The package provides Stimulus controllers that handle:

* **Registration flows**: calls `navigator.credentials.create()` for you
* **Authentication flows**: calls `navigator.credentials.get()` for you
* **Base64 encoding/decoding**: automatically handles data conversion
* **Error handling**: gracefully handles common WebAuthn errors
* **Browser autofill**: supports conditional UI for passkey selection
* **Conditional create**: conditional mediation support for the registration
* **PRF extension**: built-in support for the Pseudo-Random Function extension
* **TypeScript declarations**: the package ships `.d.ts` files alongside the controllers and declares them through the `types` entry of its `package.json`, so editors and `tsc` know the values, targets, actions and events of each controller without any extra `@types` package
* **CTAP 2.1 extensions**: `credBlob` round-trips through the controllers transparently
* **WebAuthn L3 native helpers**: `PublicKeyCredential.parseCreationOptionsFromJSON()`, `parseRequestOptionsFromJSON()` and `toJSON()` are used when the user agent ships them, with a SimpleWebAuthn-based fallback otherwise
* **Client capabilities**: `PublicKeyCredential.getClientCapabilities()` is feature-detected; the resulting map is exposed on the `webauthn:authentication:connect` and `webauthn:registration:connect` events so apps can tailor their flow

!!! info

    **Three controllers ship in the package:**

    * `AuthenticationController`: authentication
    * `RegistrationController`: registration
    * `PaymentController`: [Secure Payment Confirmation](../pure-php/advanced-behaviours/secure-payment-confirmation.md#stimulus-controller)

## Basic usage

Once the controllers are registered, you can use them in your Twig templates with the standard Symfony UX helpers:

1. **`stimulus_controller()`**: attaches a controller to your form
2. **`stimulus_action()`**: triggers WebAuthn operations on button clicks
3. **`stimulus_target()`**: marks an input as a controller target

The first argument is the package-prefixed name. It resolves to the `--`-separated identifier you registered in step 2.

### Registration form example

```twig title="templates/registration/register.html.twig" linenums="1"
<form
    action="{{ path('app_register') }}"
    method="post"
    {{ stimulus_controller('@web-auth/webauthn-stimulus/registration', {
        optionsUrl: path('app_register_options'),
        submitViaForm: true
    }) }}
>
    <input
        type="text"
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
        Register
    </button>
</form>
```

### Authentication form example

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
        Sign In
    </button>
</form>
```

The routes and the controllers of these forms are described in [Firewall](../symfony-bundle/firewall.md).

## Controller options

The controllers accept the following options. See the [User Authentication](user-authentication.md) and [User Registration](user-registration.md) pages for the full list of values, targets, actions and events.

### Registration options

| Option | Type | Default | Description |
|--------|------|---------|-------------|
| `optionsUrl` | string | `/registration/options` | URL to fetch creation options |
| `resultUrl` | string | `/registration/verify` | URL to submit the attestation response |
| `submitViaForm` | boolean | `false` | Submit via form instead of fetch |
| `successRedirectUri` | string | – | URL to redirect after successful registration |
| `autoRegister` | boolean | `false` | Request a Conditional Create (`mediation: 'conditional'`) when the `register` action runs; nothing starts on page load |

### Authentication options

| Option | Type | Default | Description |
|--------|------|---------|-------------|
| `optionsUrl` | string | `/authentication/options` | URL to fetch assertion options |
| `resultUrl` | string | `/authentication/verify` | URL to submit the assertion response |
| `submitViaForm` | boolean | `false` | Submit via form instead of fetch |
| `successRedirectUri` | string | – | URL to redirect after successful auth |
| `conditionalUi` | boolean | `false` | Enable conditional UI (autofill) on connect, when the browser reports the `conditionalGet` capability |

## Troubleshooting

### `Could not find package "web-auth/webauthn-stimulus" referred to from controllers.json`

You added `@web-auth/webauthn-stimulus` to `assets/controllers.json`. **Remove that entry.** The npm package is not a Symfony UX PHP package. Register the controllers from your JS bootstrap file instead, as shown in [step 2 above](#2-register-the-controllers-in-your-stimulus-app).

### Controller not found

If you see *"application Error: Controller 'web-auth--webauthn-stimulus--authentication' is not registered"* (or similar):

1. Verify the identifier in `app.register('web-auth--webauthn-stimulus--authentication', ...)` matches the rendered `data-controller` attribute. Remember `stimulus_controller('@web-auth/webauthn-stimulus/authentication')` produces `data-controller="web-auth--webauthn-stimulus--authentication"`.
2. Make sure your bootstrap file is included by your importmap (`{{ importmap('app') }}` in your base template).
3. Clear Symfony cache: `php bin/console cache:clear`.

### JavaScript errors

If you see console errors:

1. Ensure you're using **HTTPS** (required for WebAuthn).
2. Check browser console for specific error messages.
3. Verify that `optionsUrl` and `resultUrl` match the routes of your controllers.
4. Ensure the controller is loaded by checking the browser's network tab.

## HTTPS requirement

WebAuthn **requires HTTPS** to function. For development, use the Symfony CLI for automatic HTTPS:

```bash
symfony server:ca:install
symfony serve
```

For production, ensure HTTPS is properly configured on your web server.

## Next steps

Now that the Stimulus controllers are installed, proceed to:

1. **[User Registration](user-registration.md)**: create registration forms
2. **[User Authentication](user-authentication.md)**: implement login flows
3. **[Additional Authenticators](additional-authenticators.md)**: allow users to register backup devices

## See also

* [Symfony UX Documentation](https://symfony.com/doc/current/frontend/ux.html): official UX guide
* [Stimulus Documentation](https://stimulus.hotwired.dev/): Stimulus framework reference
* [WebAuthn Bundle](../symfony-bundle/bundle-installation.md): backend configuration
* [JavaScript Integration](../prerequisites/javascript.md): manual JavaScript implementation
