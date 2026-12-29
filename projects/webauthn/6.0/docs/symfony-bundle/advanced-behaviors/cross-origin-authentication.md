# Cross origin authentication

Please [refer to this page](../../pure-php/advanced-behaviours/cross-origin-authentication.md) to know more about the Cross Origin Authentication.

## Default behavior

Without any setting, a ceremony only accepts an HTTPS origin on the host of the request, and this host must be the Relying Party ID or one of its subdomains. The port is not compared. An application whose pages and endpoints share the same host, covered by its Relying Party ID, has no origin to list.

!!! warning

    The host of the request comes from the client. When you give no allowed origins, configure [`framework.trusted_hosts`](https://symfony.com/doc/current/reference/configuration/framework.html#trusted-hosts) so that Symfony refuses the requests sent to another host than yours.

## Allowed origins

Set the origins on the [verification helper](../verification-helpers.md#configuring-the-ceremony) of each result endpoint:

```php linenums="1"
$result = $this->verifier
    ->forAssertion('acme.com')
    ->withAllowedOrigins([
        'https://acme.com',
        'https://acme.fr',
        'android:apk-key-hash://your-app-hash',
        'ios:bundle-id://your.bundle.id',
    ])
    ->verify($request);
```

The list replaces the default check, so it must contain the origin of the application itself. Add `->withAllowSubdomains()` to also accept the subdomains of the listed origins. It has no effect without `withAllowedOrigins()`.

!!! info

    Entries that are not URLs, such as `android:apk-key-hash:<base64>`, are compared verbatim with the origin sent by the client. Entries made of a host only are normalized to `https://`.

If several controllers share the same list, keep it in a parameter of your application:

```yaml title="config/services.yaml" linenums="1"
parameters:
    app.webauthn.origins:
        - 'https://acme.com'
        - 'https://acme.fr'
```

### Origins of the firewall

The custom authenticator of the [firewall](../firewall.md) does not use the verification helpers, and the bundle has no option for its origins. Set them on the `CeremonyStepManagerFactory` service, which builds the ceremonies of the whole application:

```yaml title="config/services.yaml" linenums="1"
services:
    Webauthn\CeremonyStep\CeremonyStepManagerFactory:
        autowire: true
        autoconfigure: true
        calls:
            - setAllowedOrigins: ['%app.webauthn.origins%']
```

This definition replaces the one of the bundle, which completes it with the rest of the configuration. The list then also applies to the verification helpers that do not call `withAllowedOrigins()`.

## Ceremony origin pinning

The list of allowed origins is checked as a whole: any origin it contains is accepted for any ceremony. Origins sharing a Relying Party ID rarely share a trust level though, and an assertion obtained on the lowest-trust one (an XSS on a marketing site, a customer-provisioned subdomain) is replayable against the highest-trust one.

Ceremony origin pinning closes that window. The options request records the origin it was served on next to the challenge, and the response is then required to come from that very origin:

```yaml title="config/packages/webauthn.yaml" linenums="1"
webauthn:
    ceremony_origin_pinning: true
```

The option is the application-wide default of `WebauthnAttestationVerifier::withCeremonyOriginPinning()` and `WebauthnAssertionVerifier::withCeremonyOriginPinning()`, so a single endpoint can opt in or out. See the [Verification Helpers](../verification-helpers.md#configuring-the-ceremony) page.

The check is additive: the allowed origins are still checked, so pinning only narrows what is accepted. It applies to the verification helpers only, not to the authenticator of the firewall.

!!! warning

    Pinning fails closed, which is why it is opt-in and defaults to `false`. A ceremony stored without an origin is rejected. Keep it disabled for native application facets (`android:apk-key-hash:...`) and for any flow whose options request and ceremony do not share an origin.

    An `OptionsStorage` of your own must keep the origin of each `Item` (`getCeremonyOrigin()`) and its scope (`getScope()`), and rebuild the item with `Item::create($options, $userEntity, $ceremonyOrigin)->withScope($scope)`. Otherwise every pinned ceremony is rejected, and the options lose the binding to the endpoint that issued them.

### Choosing the allowed origins

* List only the origins that share the trust level of the endpoint, and prefer several narrow lists, one per verifier, over a single broad one.
* Do not call `withAllowSubdomains()` when a subdomain can be controlled by a third party (customer-provisioned hostnames, user content, staging hosts). An assertion obtained on such a subdomain would otherwise be accepted on the high-trust origin.

## Top origin validation (cross-origin iframes)

When the ceremony runs in a cross-origin iframe, the client data contains the origin of the embedding page in a `topOrigin` field.

!!! danger

    Such a response is rejected unless a top origin validator is configured. Applications that do not use iframes are not affected, as a same-origin ceremony carries no `topOrigin`.

Write a service implementing `Webauthn\CeremonyStep\TopOriginValidator`:

```php title="src/Security/MyTopOriginValidator.php" linenums="1"
<?php

declare(strict_types=1);

namespace App\Security;

use Webauthn\CeremonyStep\TopOriginValidator;
use Webauthn\Exception\AuthenticatorResponseVerificationException;

final readonly class MyTopOriginValidator implements TopOriginValidator
{
    public function validate(string $topOrigin): void
    {
        $allowed = [
            'https://app.example.com',
            'https://dashboard.example.com',
        ];
        if (!in_array($topOrigin, $allowed, true)) {
            throw AuthenticatorResponseVerificationException::create(
                'The top origin is not allowed.'
            );
        }
    }
}
```

Then declare it with the `top_origin_validator` option:

```yaml title="config/packages/webauthn.yaml" linenums="1"
webauthn:
    top_origin_validator: 'App\Security\MyTopOriginValidator'
```

!!! info

    The option is an alias to your service. A service registered under the `Webauthn\CeremonyStep\TopOriginValidator` identifier, which autowiring does by default when a single implementation exists, is picked up without any configuration. The validator applies to both the creation and the request ceremonies.

A verification helper can use another validator for one endpoint with `withTopOriginValidator($validator)`, or disable the validation there with `withTopOriginValidator(null)`. See [Verification Helpers](../verification-helpers.md#configuring-the-ceremony).

See [the pure PHP documentation](../../pure-php/advanced-behaviours/cross-origin-authentication.md#top-origin-validation-cross-origin-iframes) for the built-in `HostTopOriginValidator` and more details.

## Related Origin Requests

The clients read the path `/.well-known/webauthn` to let the origins of other registrable domains use your Relying Party ID. List these origins to serve it:

```yaml title="config/packages/webauthn.yaml" linenums="1"
webauthn:
    related_origins:
        origins:
            - 'https://acme.com'
            - 'https://acme.fr'
```

The endpoint returns the list as a JSON object, `{"origins": [...]}`. It is not served when the list is empty. The list is only published: it does not change the origins your endpoints accept, so give them to `withAllowedOrigins()` as well.

The clients only process the first five distinct eTLD+1 labels (registrable domains) of that list, and silently ignore the origins beyond.

The bundle checks the published list when the cache is warmed up, and logs a warning naming the origins the clients will ignore. Nothing is refused: the endpoint still publishes the whole list. The check needs a service that resolves the public suffix of a host. The library provides `Webauthn\Util\PdpPublicSuffixResolver`, which adapts [`jeremykendall/php-domain-parser`](https://github.com/jeremykendall/php-domain-parser) (a suggested dependency, install it yourself):

```yaml title="config/packages/webauthn.yaml" linenums="1"
webauthn:
    related_origins:
        origins:
            - 'https://acme.com'
            - 'https://acme.fr'
        public_suffix_resolver: 'Webauthn\Util\PdpPublicSuffixResolver'
        label_limit_check: true # default
```

`PdpPublicSuffixResolver` takes a `Pdp\PublicSuffixList`: declare the service with the list your application loads, or implement `Webauthn\Util\PublicSuffixResolver` yourself. Without a resolver, no check runs. Set `label_limit_check` to `false` to disable it.
