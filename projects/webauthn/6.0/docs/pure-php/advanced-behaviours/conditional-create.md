# Conditional create

Conditional Create allows you to register a WebAuthn credential without explicit user interaction, typically after a user has already authenticated via another method (e.g., password login). This enables a seamless upgrade path from traditional authentication to passkeys.

## How it works

In a standard WebAuthn registration ceremony, user presence is always required (the user must interact with the authenticator). With Conditional Create (`mediation: 'conditional'`), the browser can silently create a credential after the user has already proven their identity through another means.

Because the credential is created without any interaction, the User Present (UP) and User Verified (UV) flags of the authenticator data may both be `false`. The validation relaxes the two checks accordingly.

This is particularly useful for:

* **Passkey upgrade prompts**: After a password login, silently offer to register a passkey
* **Progressive enrollment**: Gradually migrate users from passwords to passkeys
* **Background registration**: Register credentials without interrupting the user flow

## Pure PHP usage

There are two equivalent ways to relax the User Presence (UP) and User Verification (UV) checks during validation: a per-request hint on the options, or a dedicated ceremony manager. The first option is the recommended one because the hint travels with the options across the storage round-trip and applies automatically.

### Option 1: set `mediation` on the options (recommended)

`PublicKeyCredentialCreationOptions` exposes two constants, `MEDIATION_DEFAULT` and `MEDIATION_CONDITIONAL`, and a nullable `$mediation` property. When the property is set to `MEDIATION_CONDITIONAL`, `CheckUserWasPresent` skips the UP check and `CheckUserVerification` skips the UV check at runtime, regardless of which ceremony manager you use.

```php linenums="1"
<?php

declare(strict_types=1);

use Webauthn\PublicKeyCredentialCreationOptions;

$options = PublicKeyCredentialCreationOptions::create(
    $rpEntity,
    $userEntity,
    $challenge,
    mediation: PublicKeyCredentialCreationOptions::MEDIATION_CONDITIONAL,
);
```

!!! info

    The `mediation` property is intentionally **not** serialized to the JSON sent to the browser: the browser receives `mediation: 'conditional'` via the JS API. The property is only used server-side and survives PHP `serialize`/`unserialize` so it can be stored in the session between the options request and the response validation.

### Option 2: use a dedicated ceremony manager

The `CeremonyStepManagerFactory` provides a dedicated method that returns a manager where neither the User Presence nor the User Verification check is enforced:

```php linenums="1"
<?php

declare(strict_types=1);

use Webauthn\CeremonyStep\CeremonyStepManagerFactory;

$csmFactory = new CeremonyStepManagerFactory();

// Standard registration ceremony (user presence required)
$standardCeremony = $csmFactory->creationCeremony();

// Conditional create ceremony (user presence can be false)
$conditionalCeremony = $csmFactory->conditionalCreateCeremony();
```

Use the conditional ceremony manager when validating attestation responses from conditional create flows:

```php linenums="1"
<?php

declare(strict_types=1);

use Webauthn\AuthenticatorAttestationResponseValidator;

// Create a validator with the conditional ceremony manager
$validator = AuthenticatorAttestationResponseValidator::create(
    $conditionalCeremony
);

$credentialRecord = $validator->check(
    $authenticatorAttestationResponse,
    $publicKeyCredentialCreationOptions,
    'example.com'
);
```

## Symfony bundle usage

Set the mediation on the builder returned by the [Options Helpers](../../symfony-bundle/options-helpers.md):

```php title="src/Controller/PasskeyUpgradeOptionsController.php" linenums="1"
<?php

declare(strict_types=1);

namespace App\Controller;

use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpKernel\Attribute\AsController;
use Symfony\Component\Routing\Attribute\Route;
use Symfony\Component\Security\Http\Attribute\IsGranted;
use Webauthn\AuthenticatorSelectionCriteria;
use Webauthn\Bundle\Security\Guesser\CurrentUserEntityGuesser;
use Webauthn\Bundle\Service\WebauthnOptionsResponse;
use Webauthn\PublicKeyCredentialCreationOptions;

#[AsController]
#[IsGranted('IS_AUTHENTICATED')]
#[Route('/passkey-upgrade/options', name: 'passkey_upgrade_options', methods: ['POST'])]
final readonly class PasskeyUpgradeOptionsController
{
    public function __construct(
        private WebauthnOptionsResponse $options,
        private CurrentUserEntityGuesser $guesser,
    ) {
    }

    public function __invoke(Request $request): JsonResponse
    {
        return $this->options
            ->forCreation('example.com', $this->guesser)
            ->withAuthenticatorSelectionCriteria(AuthenticatorSelectionCriteria::create(
                AuthenticatorSelectionCriteria::AUTHENTICATOR_ATTACHMENT_NO_PREFERENCE,
                AuthenticatorSelectionCriteria::USER_VERIFICATION_REQUIREMENT_PREFERRED,
                AuthenticatorSelectionCriteria::RESIDENT_KEY_REQUIREMENT_REQUIRED,
            ))
            ->withMediation(PublicKeyCredentialCreationOptions::MEDIATION_CONDITIONAL)
            ->withScope('passkey_upgrade')
            ->build($request);
    }
}
```

The mediation is stored with the options. The verifier of the [Verification Helpers](../../symfony-bundle/verification-helpers.md) reads it and relaxes the two checks by itself:

```php title="src/Controller/PasskeyUpgradeResultController.php" linenums="1"
<?php

declare(strict_types=1);

namespace App\Controller;

use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpKernel\Attribute\AsController;
use Symfony\Component\Routing\Attribute\Route;
use Symfony\Component\Security\Http\Attribute\IsGranted;
use Webauthn\Bundle\Service\WebauthnResponseVerifier;

#[AsController]
#[IsGranted('IS_AUTHENTICATED')]
#[Route('/passkey-upgrade/result', name: 'passkey_upgrade_result', methods: ['POST'])]
final readonly class PasskeyUpgradeResultController
{
    public function __construct(
        private WebauthnResponseVerifier $verifier,
    ) {
    }

    public function __invoke(Request $request): JsonResponse
    {
        $this->verifier
            ->forAttestation('example.com')
            ->withScope('passkey_upgrade')
            ->verify($request);

        return new JsonResponse(['status' => 'ok']);
    }
}
```

If you would rather decide per request, for example to enable conditional create only when the JavaScript client explicitly asks for it, attach a [Client Override Policy](../../symfony-bundle/advanced-behaviors/client-override-policy.md) that allows the `mediation` field instead of calling `withMediation()`:

```php linenums="1"
use Webauthn\Bundle\Policy\ClientOverridePolicy;
use Webauthn\Bundle\Policy\ClientOverrideRule;

$policy = ClientOverridePolicy::fromRules(
    mediation: ClientOverrideRule::restrictTo([
        PublicKeyCredentialCreationOptions::MEDIATION_DEFAULT,
        PublicKeyCredentialCreationOptions::MEDIATION_CONDITIONAL,
    ]),
);
```

## Frontend integration

On the frontend, use `mediation: 'conditional'` when calling `navigator.credentials.create()`:

```javascript linenums="1"
const credential = await navigator.credentials.create({
    publicKey: creationOptions,
    mediation: 'conditional'
});
```

With the Stimulus controllers, use the `autoRegister` value of the registration controller.

```twig
{{ stimulus_controller('@web-auth/webauthn-stimulus/registration', {
    optionsUrl: path('passkey_upgrade_options'),
    resultUrl: path('passkey_upgrade_result'),
    autoRegister: true
}) }}
```

The ceremony starts when the `register` action runs, not when the page loads. See [User registration](../../symfony-ux/user-registration.md#conditional-create).

!!! warning

    Conditional Create requires browser support. Not all browsers support this feature yet. Always provide a fallback registration flow.

## See also

* [Register Authenticators](../../pure-php/authenticator-registration.md) - Standard registration ceremony
* [Stimulus Controllers](../../symfony-ux/installation.md) - Frontend integration
* [W3C Conditional Create Explainer](https://github.com/nicovil/webauthn/wiki/Explainer:-Conditional-Create) - Specification details
