# Signal API

The [WebAuthn Signal API (W3C §5.1.10)](https://www.w3.org/TR/webauthn-3/#sctn-signal-methods) lets relying parties notify the browser's passkey manager about credential state changes. The flow is purely outbound from the page: the relying party composes the payload server-side, the page calls `navigator.credentials.signalXxx()`, and the user agent forwards the action to attached authenticators. **Nothing comes back**: the call returns `Promise<undefined>`, fire-and-forget.

## What is the Signal API?

When users manage their passkeys on the server side (removing credentials, updating profile information), the client platform may still display outdated information. The Signal API provides a standardized way to inform the client about:

* Which credentials are still valid for a user
* Updated user details (name, display name)
* Credentials that are no longer recognized by the server

!!! danger

    **Privacy gates per W3C §14.6.3.** Two of the three signals leak PII to whoever receives them, so they must only be exposed to authenticated callers:

    | Signal | Authentication required? |
    | --- | --- |
    | `signalUnknownCredential` | **No**. The credential id is one the caller already presented (e.g. failed login attempt). No leak. |
    | `signalAllAcceptedCredentials` | **Yes**. The full credential id list correlates a user across relying parties. |
    | `signalCurrentUserDetails` | **Yes**. User handle plus name/displayName are PII. |

!!! warning

    **Caveat on `AllAcceptedCredentials` (W3C §5.1.10.3).** Credentials missing from `allAcceptedCredentialIds` may be **removed or hidden, potentially irreversibly** by the authenticator. Always derive the list exhaustively from your truth source, never from a partial view.

## Signal types

### AllAcceptedCredentials

Informs the client about all credentials that the server currently recognizes for a given user. This allows the client to remove any credentials that are no longer valid.

```php linenums="1"
<?php

declare(strict_types=1);

use Webauthn\PublicKeyCredentialDescriptor;
use Webauthn\PublicKeyCredentialRpEntity;
use Webauthn\PublicKeyCredentialUserEntity;
use Webauthn\Signal\AllAcceptedCredentials;

$rpEntity = PublicKeyCredentialRpEntity::create('example.com');

$userEntity = PublicKeyCredentialUserEntity::create(
    'john.doe',
    $userHandle,
    'John Doe'
);

// List of credential descriptors still valid for this user
$acceptedCredentials = [
    PublicKeyCredentialDescriptor::create('public-key', $credentialId1),
    PublicKeyCredentialDescriptor::create('public-key', $credentialId2),
];

$signal = new AllAcceptedCredentials($rpEntity, $userEntity, $acceptedCredentials);
```

### CurrentUserDetails

Informs the client about updated user details. Use this when a user changes their username or display name to keep the client's passkey list accurate.

```php linenums="1"
<?php

declare(strict_types=1);

use Webauthn\PublicKeyCredentialRpEntity;
use Webauthn\PublicKeyCredentialUserEntity;
use Webauthn\Signal\CurrentUserDetails;

$rpEntity = PublicKeyCredentialRpEntity::create('example.com');

$userEntity = PublicKeyCredentialUserEntity::create(
    'new.username',        // Updated username
    $userHandle,
    'New Display Name'     // Updated display name
);

$signal = new CurrentUserDetails($rpEntity, $userEntity);
```

### UnknownCredential

Informs the client that a specific credential is not recognized by the server. This can occur when a credential has been deleted server-side or was never registered.

```php linenums="1"
<?php

declare(strict_types=1);

use Webauthn\PublicKeyCredentialDescriptor;
use Webauthn\PublicKeyCredentialRpEntity;
use Webauthn\Signal\UnknownCredential;

$rpEntity = PublicKeyCredentialRpEntity::create('example.com');

$unknownCredential = PublicKeyCredentialDescriptor::create('public-key', $credentialId);

$signal = new UnknownCredential($rpEntity, $unknownCredential);
```

## Serialization

Signals can be serialized to JSON using the Symfony Serializer. The framework provides dedicated denormalizers for each signal type.

```php linenums="1"
<?php

declare(strict_types=1);

use Symfony\Component\Serializer\Normalizer\AbstractObjectNormalizer;

// Serialize the signal to JSON
$json = $serializer->serialize(
    $signal,
    'json',
    [AbstractObjectNormalizer::SKIP_NULL_VALUES => true]
);

// The JSON output follows the W3C Signal API format
// For AllAcceptedCredentials:
// {
//     "rpId": "example.com",
//     "userId": "...",
//     "allAcceptedCredentialIds": ["...", "..."]
// }
```

## Use cases

### After credential deletion

When a user removes a passkey from your application, send an `AllAcceptedCredentials` signal with the remaining credentials so the client can update its list.

### After profile update

When a user changes their username or display name, send a `CurrentUserDetails` signal so the client displays the correct information in its passkey picker.

### During authentication

If an authentication attempt references a credential that doesn't exist in your database, send an `UnknownCredential` signal to help the client clean up orphaned passkeys.

!!! info

    The W3C spec recommends running `signalAllAcceptedCredentials` and `signalCurrentUserDetails` **on every sign-in**: authenticators may have been detached when the underlying event (delete, profile update) fired, so the next login is the natural moment to push the up-to-date state.

## Symfony bundle helpers

The Symfony bundle ships two helpers that build the right payload from your repository and wrap them in a JSON envelope the client picks up. Call them from the controllers that verify the responses, or from your authenticator: there is no bundle configuration, and you keep full control over *when* signals are emitted.

### Building signals with `WebauthnSignalFactory`

`Webauthn\Bundle\Service\WebauthnSignalFactory` is autowired and exposes three builders:

| Method | Purpose |
| --- | --- |
| `forUnknownCredential(string $rpId, PublicKeyCredentialDescriptor $credential)` | Build an `UnknownCredential` signal from a credential descriptor (e.g. the one a user just failed to authenticate with). |
| `forAllAccepted(string $rpId, PublicKeyCredentialUserEntity $user)` | Build an `AllAcceptedCredentials` signal. The descriptor list is derived **exhaustively** from `CredentialRecordRepositoryInterface::findAllForUserEntity()` to defuse the *"potentially irreversible"* deletion warning of W3C §5.1.10.3. |
| `forCurrentUser(string $rpId, PublicKeyCredentialUserEntity $user)` | Build a `CurrentUserDetails` signal carrying the user's current `name` and `displayName`. |

### Wrapping the response with `WebauthnSignalResponse::withSignals()`

`Webauthn\Bundle\Service\WebauthnSignalResponse` produces a `JsonResponse` that combines your application payload with a top-level `signals: [{type, options}]` envelope:

```json linenums="1"
{
    "your": "payload",
    "signals": [
        {
            "type": "allAcceptedCredentials",
            "options": {
                "rpId": "example.com",
                "userId": "dXNlci1oYW5kbGUtYnl0ZXM",
                "allAcceptedCredentialIds": ["Y3JlZC1B", "Y3JlZC1C"]
            }
        },
        {
            "type": "currentUserDetails",
            "options": {
                "rpId": "example.com",
                "userId": "dXNlci1oYW5kbGUtYnl0ZXM",
                "name": "alice@example.com",
                "displayName": "Alice Liddell"
            }
        }
    ]
}
```

The Stimulus base controller picks the envelope up automatically (see [Stimulus Integration](#stimulus-integration) below).

### Emit on every sign-in

The W3C spec recommends emitting `allAcceptedCredentials` and `currentUserDetails` on every sign-in so authenticators that were detached when the change happened catch up later. When an assertion fails because the relying party no longer recognises the credential ID presented, emit `signalUnknownCredential` so the user agent can drop the stale passkey from its picker.

A controller built on the [Verification Helpers](../../symfony-bundle/verification-helpers.md) does both:

```php title="src/Controller/StepUpResultController.php" linenums="1"
<?php

declare(strict_types=1);

namespace App\Controller;

use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpKernel\Attribute\AsController;
use Symfony\Component\Routing\Attribute\Route;
use Webauthn\Bundle\Repository\CredentialRecordRepositoryInterface;
use Webauthn\Bundle\Repository\PublicKeyCredentialUserEntityRepositoryInterface;
use Webauthn\Bundle\Security\Authentication\Exception\WebauthnAuthenticationFailureException;
use Webauthn\Bundle\Service\WebauthnResponseVerifier;
use Webauthn\Bundle\Service\WebauthnSignalFactory;
use Webauthn\Bundle\Service\WebauthnSignalResponse;

#[AsController]
#[Route('/step-up/result', name: 'step_up_result', methods: ['POST'])]
final readonly class StepUpResultController
{
    private const RP_ID = 'example.com';

    public function __construct(
        private WebauthnResponseVerifier $verifier,
        private WebauthnSignalFactory $signals,
        private WebauthnSignalResponse $response,
        private CredentialRecordRepositoryInterface $credentialRecords,
        private PublicKeyCredentialUserEntityRepositoryInterface $users,
    ) {
    }

    public function __invoke(Request $request): JsonResponse
    {
        try {
            $result = $this->verifier
                ->forAssertion(self::RP_ID)
                ->verify($request);
        } catch (WebauthnAuthenticationFailureException $exception) {
            return $this->onFailure($exception);
        }

        $user = $result->userEntity
            ?? $this->users->findOneByUserHandle($result->credentialRecord->userHandle);
        if ($user === null) {
            return $this->response->withSignals(['status' => 'ok'], []);
        }

        return $this->response->withSignals(
            ['status' => 'ok'],
            [
                $this->signals->forAllAccepted(self::RP_ID, $user),
                $this->signals->forCurrentUser(self::RP_ID, $user),
            ],
        );
    }

    private function onFailure(WebauthnAuthenticationFailureException $exception): JsonResponse
    {
        $signals = [];
        $credential = $exception->publicKeyCredential;
        if ($credential !== null && $this->credentialRecords->findOneByCredentialId($credential->rawId) === null) {
            $signals[] = $this->signals->forUnknownCredential(
                self::RP_ID,
                $credential->getPublicKeyCredentialDescriptor(),
            );
        }

        $response = $this->response->withSignals(
            ['status' => 'error', 'errorMessage' => 'The authentication failed.'],
            $signals,
        );
        $response->setStatusCode(JsonResponse::HTTP_UNAUTHORIZED);

        return $response;
    }
}
```

!!! warning

    Check the repository before emitting the `unknownCredential` signal. The verifier raises the same exception for an unknown credential ID and for any other verification failure (signature, counter, user verification, origin, and so on). Signalling `unknownCredential` for a credential your repository still holds may lead the authenticator to hide or delete a valid passkey.

## Authenticator + passport flow

To sign users in on a firewall, use a standard Symfony custom authenticator with the `WebauthnPassport` / `WebauthnBadge` pair (see [Firewall](../../symfony-bundle/firewall.md)). The signal helpers are called from the authenticator itself.

### Custom authenticator

Extend `Webauthn\Bundle\Security\Authentication\WebauthnAuthenticator` and inject the two signal helpers. `onAuthenticationSuccess()` receives a `WebauthnToken` (built by the bundle) that already exposes `getPublicKeyCredentialUserEntity()`, `getPublicKeyCredentialOptions()` and `getPublicKeyCredentialDescriptor()`. `onAuthenticationFailure()` receives a `WebauthnAuthenticationFailureException` that carries the deserialized credential when the failure happened after the bundle recognised the request as a WebAuthn ceremony.

```php title="src/Security/WebauthnAuthenticator.php" linenums="1"
<?php

declare(strict_types=1);

namespace App\Security;

use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\Routing\Generator\UrlGeneratorInterface;
use Symfony\Component\Security\Core\Authentication\Token\TokenInterface;
use Symfony\Component\Security\Core\Exception\AuthenticationException;
use Symfony\Component\Security\Http\Authenticator\Passport\Passport;
use Webauthn\Bundle\Repository\CredentialRecordRepositoryInterface;
use Webauthn\Bundle\Security\Authentication\Exception\WebauthnAuthenticationFailureException;
use Webauthn\Bundle\Security\Authentication\Token\WebauthnToken;
use Webauthn\Bundle\Security\Authentication\WebauthnAuthenticator as BaseWebauthnAuthenticator;
use Webauthn\Bundle\Security\Authentication\WebauthnBadge;
use Webauthn\Bundle\Security\Authentication\WebauthnPassport;
use Webauthn\Bundle\Service\WebauthnSignalFactory;
use Webauthn\Bundle\Service\WebauthnSignalResponse;

final class WebauthnAuthenticator extends BaseWebauthnAuthenticator
{
    private const RP_ID = 'example.com';

    public function __construct(
        private readonly UrlGeneratorInterface $urlGenerator,
        private readonly WebauthnSignalFactory $signals,
        private readonly WebauthnSignalResponse $response,
        private readonly CredentialRecordRepositoryInterface $credentialRecords,
    ) {
    }

    public function authenticate(Request $request): Passport
    {
        return new WebauthnPassport(
            new WebauthnBadge($request->getHost(), $request->request->get('_assertion', '')),
            [],
        );
    }

    public function onAuthenticationSuccess(
        Request $request,
        TokenInterface $token,
        string $firewallName,
    ): ?Response {
        \assert($token instanceof WebauthnToken);

        $user = $token->getPublicKeyCredentialUserEntity();

        return $this->response->withSignals(
            ['success' => true],
            [
                $this->signals->forAllAccepted(self::RP_ID, $user),
                $this->signals->forCurrentUser(self::RP_ID, $user),
            ],
        );
    }

    public function onAuthenticationFailure(Request $request, AuthenticationException $exception): ?Response
    {
        $signals = [];
        if (
            $exception instanceof WebauthnAuthenticationFailureException
            && $exception->publicKeyCredential !== null
            && $this->credentialRecords->findOneByCredentialId($exception->publicKeyCredential->rawId) === null
        ) {
            $signal = $this->signals->forUnknownCredentialFromException(self::RP_ID, $exception);
            if ($signal !== null) {
                $signals[] = $signal;
            }
        }

        return $this->response->withSignals(
            ['success' => false, 'errorMessage' => $exception->getMessage()],
            $signals,
        );
    }

    protected function getLoginUrl(Request $request): string
    {
        return $this->urlGenerator->generate('app_login');
    }
}
```

### Wiring

The authenticator is registered as any other Symfony custom authenticator:

```yaml title="config/packages/security.yaml"
security:
    firewalls:
        main:
            custom_authenticator: 'App\Security\WebauthnAuthenticator'
```

### About `WebauthnAuthenticationFailureException`

Failures raised inside `WebauthnBadgeListener` after it has recognised the request as a WebAuthn ceremony are wrapped in `Webauthn\Bundle\Security\Authentication\Exception\WebauthnAuthenticationFailureException`. The exception extends `Symfony\Component\Security\Core\Exception\AuthenticationException`, so any existing catch on that parent keeps matching, and exposes:

| Property | Description |
| --- | --- |
| `publicKeyCredential` | The deserialized `PublicKeyCredential` (carries `rawId` / descriptor). `null` if the failure happened pre-deserialization. |
| `authenticatorResponse` | The matching `AuthenticatorResponse` (assertion or attestation). |
| `publicKeyCredentialOptions` | The stored `PublicKeyCredentialOptions` of the ceremony. |
| `userEntity` | The resolved `PublicKeyCredentialUserEntity` if the badge got that far. |

`WebauthnSignalFactory::forUnknownCredentialFromException()` extracts the descriptor from the carried credential and produces the signal in one call. It does not check why the ceremony failed: every failure raised after deserialization is wrapped in this exception, an invalid signature as much as an unknown credential ID. Call it only once your credential record repository confirmed that the credential is unknown, as in the example above. Pre-deserialization failures (malformed body, missing stored options) are not reported by the listener, so other authenticators on the same firewall stay free to handle the request.

## Stimulus integration

The `@web-auth/webauthn-stimulus` controllers built on `BaseController` (`AuthenticationController`, `RegistrationController` and the controllers extending them) pick up the `signals: [...]` envelope automatically when the verification request sent by the controller returns a successful (2xx) response. A flow using `submitViaForm` does not, where the browser submits the form instead of the controller calling the result URL. Each entry is dispatched to the matching `PublicKeyCredential.signalXxx()` JS API. Each call is feature-detected, silently no-ops on browsers that do not expose the method, and swallows the spec-defined `TypeError` / `SecurityError` so the rest of your application flow proceeds unchanged.

If you want to fire signals outside of a controller flow (e.g. from a custom JS handler after a profile update), the package also exports four helpers from its entry point:

```javascript linenums="1"
import {
    dispatchUnknownCredential,
    dispatchAllAcceptedCredentials,
    dispatchCurrentUserDetails,
    dispatchSignals,
} from '@web-auth/webauthn-stimulus';

// One-shot single signal:
await dispatchUnknownCredential({ rpId: 'example.com', credentialId: 'aabbcc' });

// Or replay a server-issued envelope:
await dispatchSignals({
    signals: [
        { type: 'allAcceptedCredentials', options: { rpId, userId, allAcceptedCredentialIds } },
        { type: 'currentUserDetails',     options: { rpId, userId, name, displayName } },
    ],
});
```

!!! info

    **Browser support.** The Signal API requires Chrome/Edge ≥ 128, Safari ≥ 18.4 (or 18.5 for the `allAcceptedCredentials` and `currentUserDetails` variants). Firefox does not implement it yet. The Stimulus dispatch is intentionally fire-and-forget so the rest of your application flow proceeds unchanged on unsupported user agents.

## See also

* [WebAuthn L3 §5.1.10, Signal Methods](https://www.w3.org/TR/webauthn-3/#sctn-signal-methods): the W3C specification.
* [WebAuthn L3 §14.6.3, Privacy leak via credential IDs](https://www.w3.org/TR/webauthn-3/#sctn-credential-id-privacy-leak): the rationale behind the privacy gates above.
* [Credential Record](../../prerequisites/credential-record.md): credential storage.
