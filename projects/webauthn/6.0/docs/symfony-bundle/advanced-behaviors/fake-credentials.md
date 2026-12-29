# Fake credentials

In order to prevent username enumeration, random credentials are set when a username is passed but no credential can be listed: the user is unknown, or has no credential.

With the [options helpers](../options-helpers.md#username-enumeration-protection), the request builder uses the generator by default. Use `withFakeCredentialGenerator()` to replace it for one endpoint, or pass `null` to disable it there. The builder does not look the username up: resolve the user in your controller and attach it with `withUser()`.

A very simple service is provided: `Webauthn\SimpleFakeCredentialGenerator`. It derives the list from the username and from a secret, so that a given username always gets the same credentials while an outsider cannot compute them.

!!! danger

    The generator requires a non-empty secret, and throws an `InvalidArgumentException` without it. With an empty secret, the generated credentials would depend on the username alone: an unauthenticated requester could tell a fake response from a real one, which defeats the protection against username enumeration ([GHSA-gq4g-fpc9-vjfq](https://github.com/web-auth/webauthn-framework/security/advisories/GHSA-gq4g-fpc9-vjfq)).

    The bundle injects `%kernel.secret%`: make sure that it is set.

!!! danger

    Each decoy takes one of the shapes observed on real authenticators (length of the credential ID and sorted transports), and is seeded with the username as posted ([GHSA-8gvp-8vj9-p3q7](https://github.com/web-auth/webauthn-framework/security/advisories/GHSA-8gvp-8vj9-p3q7)). Without more information, two spellings of an unknown username therefore get two different lists.

    If your user entity repository finds an account whatever the spelling of its username (a case-insensitive collation, a lowercased lookup), declare a service implementing `Webauthn\UsernameNormalizer`, registered under that interface, that reproduces that lookup exactly. The bundle passes it to the generator, which seeds the decoys with the canonical form. Folding the case in front of a case-sensitive repository would reveal the opposite.

```php linenums="1"
<?php

use Webauthn\SimpleFakeCredentialGenerator;

$generator = new SimpleFakeCredentialGenerator(
    $cacheItemPool, // Optional PSR-6 cache pool
    $applicationSecret,
    $usernameNormalizer, // Optional Webauthn\UsernameNormalizer
    $shapes // Optional list of Webauthn\FakeCredentialShape replacing the built-in shapes
);
```

If you want to change the way the fake credentials are generated, you can create a custom service. The service shall implement the `Webauthn\FakeCredentialGenerator` interface.

```php title="src/CustomCredentialGenerator.php" linenums="1"
<?php

namespace App;

use Symfony\Component\HttpFoundation\Request;
use Webauthn\FakeCredentialGenerator;
use Webauthn\PublicKeyCredentialDescriptor;

final readonly class CustomCredentialGenerator implements FakeCredentialGenerator
{
    /**
     * @return PublicKeyCredentialDescriptor[]
     */
    public function generate(Request $request, string $username): array
    {
        // Generate your list of fake credentials.
        // For a given username you should always return the same credentials,
        // and an outsider should not be able to compute them: mix a secret
        // of your own into the generation.
    }
}
```

Then, declare this service in the container and use it in your bundle configuration.

```yaml title="config/packages/webauthn.yaml" linenums="1"
webauthn:
    fake_credential_generator: App\CustomCredentialGenerator
```
