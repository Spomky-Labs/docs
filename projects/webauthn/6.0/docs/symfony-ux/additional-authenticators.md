# Additional authenticators

Users can register multiple authenticators to their account for backup purposes or to use different devices. This page explains how to manage multiple authenticators per user.

## Why multiple authenticators?

Allowing users to register multiple authenticators provides several benefits:

* **Backup authenticators**: If a user loses their primary device, they can still access their account
* **Multiple devices**: Use work laptop, personal phone, and security key
* **Device upgrades**: Smoothly transition when replacing devices
* **Shared accounts**: Family members can each use their own authenticator (if your security policy allows)

## Listing user authenticators

Display all authenticators registered to the current user:

```php title="src/Controller/SecurityController.php" linenums="1"
<?php

declare(strict_types=1);

namespace App\Controller;

use App\Entity\User;
use App\Repository\WebauthnCredentialRepository;
use Symfony\Bundle\FrameworkBundle\Controller\AbstractController;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\Routing\Attribute\Route;
use Symfony\Component\Security\Http\Attribute\IsGranted;

#[IsGranted('ROLE_USER')]
class SecurityController extends AbstractController
{
    #[Route('/security/authenticators', name: 'app_list_authenticators')]
    public function listAuthenticators(
        WebauthnCredentialRepository $credentialRepository
    ): Response {
        $credentials = $credentialRepository->findBy([
            'userHandle' => $this->getUserHandle(),
        ]);

        return $this->render('security/authenticators.html.twig', [
            'credentials' => $credentials,
        ]);
    }

    /**
     * The ID of the user entity, i.e. the value your user entity repository uses
     */
    private function getUserHandle(): string
    {
        /** @var User $user */
        $user = $this->getUser();

        return (string) $user->getId();
    }
}
```

`WebauthnCredentialRepository` and its entity are those of the [Credential record repository](../symfony-bundle/credential-record-repository.md#doctrine) page. The template uses the entities, completed with [a name and dates](#naming-authenticators), rather than the credential records.

```twig title="templates/security/authenticators.html.twig" linenums="1"
{% extends 'base.html.twig' %}

{% block body %}
    <h1>My Authenticators</h1>

    {% if credentials is empty %}
        <p>No authenticators registered yet.</p>
    {% else %}
        <table>
            <thead>
                <tr>
                    <th>Name</th>
                    <th>Registered</th>
                    <th>Actions</th>
                </tr>
            </thead>
            <tbody>
            {% for credential in credentials %}
                <tr>
                    <td>{{ credential.name ?? 'Passkey' }}</td>
                    <td>{{ credential.createdAt|date('Y-m-d H:i') }}</td>
                    <td>
                        <form action="{{ path('app_remove_authenticator', {id: credential.id}) }}" method="post">
                            <input type="hidden" name="_token" value="{{ csrf_token('remove_authenticator') }}">
                            <button type="submit">Remove</button>
                        </form>
                    </td>
                </tr>
            {% endfor %}
            </tbody>
        </table>
    {% endif %}

    <p>
        <a href="{{ path('app_add_authenticator') }}" class="button">
            Add New Authenticator
        </a>
    </p>
{% endblock %}
```

## Adding additional authenticators

Allow authenticated users to register additional authenticators:

```twig title="templates/security/add_authenticator.html.twig" linenums="1"
{% extends 'base.html.twig' %}

{% block body %}
    <h1>Add New Authenticator</h1>

    <p>
        Register a new security key, passkey, or biometric authenticator
        to use as a backup or on another device.
    </p>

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
            Register New Authenticator
        </button>

        <a href="{{ path('app_list_authenticators') }}">Cancel</a>
    </div>
{% endblock %}
```

!!! info

    The two endpoints, `app_add_device_options` and `app_add_device`, are controllers of your application. They use the `CurrentUserEntityGuesser` to get the authenticated user. See [Register authenticators](../symfony-bundle/advanced-behaviors/register-authenticators.md).

## Removing authenticators

Allow users to remove authenticators they no longer use:

```php title="src/Controller/SecurityController.php" linenums="1"
#[Route('/security/authenticators/{id}/remove', name: 'app_remove_authenticator', methods: ['POST'])]
#[IsCsrfTokenValid('remove_authenticator')]
public function removeAuthenticator(
    string $id,
    WebauthnCredentialRepository $credentialRepository,
    EntityManagerInterface $entityManager
): Response {
    $userHandle = $this->getUserHandle();

    // Find the credential among those of the current user
    $credential = $credentialRepository->findOneBy([
        'id' => $id,
        'userHandle' => $userHandle,
    ]);
    if ($credential === null) {
        throw $this->createNotFoundException('Authenticator not found');
    }

    // Check if this is the last authenticator
    if ($credentialRepository->count(['userHandle' => $userHandle]) === 1) {
        $this->addFlash('error', 'Cannot remove your last authenticator');

        return $this->redirectToRoute('app_list_authenticators');
    }

    // Remove the authenticator
    $entityManager->remove($credential);
    $entityManager->flush();

    $this->addFlash('success', 'Authenticator removed successfully');

    return $this->redirectToRoute('app_list_authenticators');
}
```

`EntityManagerInterface` comes from `Doctrine\ORM`, and `IsCsrfTokenValid` from `Symfony\Component\Security\Http\Attribute`.

!!! warning

    **Important Security Considerations:**

    * Always verify the authenticator belongs to the current user before removal
    * Prevent users from removing their last authenticator (would lock them out)
    * Consider requiring re-authentication before removal for sensitive accounts
    * Log authenticator additions and removals for security auditing

## Naming authenticators

Allow users to give friendly names to their authenticators for easier management. Add the fields to the entity of the [Credential record repository](../symfony-bundle/credential-record-repository.md#the-entity) page:

```php title="src/Entity/WebauthnCredential.php" linenums="1"
class WebauthnCredential
{
    // ... the members of the credential record

    #[ORM\Column(nullable: true)]
    private ?string $name = null;

    #[ORM\Column(type: Types::DATETIME_IMMUTABLE)]
    private \DateTimeImmutable $createdAt;

    #[ORM\Column(type: Types::DATETIME_IMMUTABLE, nullable: true)]
    private ?\DateTimeImmutable $lastUsedAt = null;

    private function __construct()
    {
        $this->id = Ulid::generate();
        $this->createdAt = new \DateTimeImmutable();
    }

    public function setName(?string $name): void
    {
        $this->name = $name;
    }

    public function getName(): ?string
    {
        return $this->name;
    }

    public function getCreatedAt(): \DateTimeImmutable
    {
        return $this->createdAt;
    }

    public function getLastUsedAt(): ?\DateTimeImmutable
    {
        return $this->lastUsedAt;
    }

    public function updateLastUsedAt(): void
    {
        $this->lastUsedAt = new \DateTimeImmutable();
    }
}
```

Then let the users rename an authenticator from the list, with a form and a controller of your application. `saveCredentialRecord()` can call `updateLastUsedAt()` when it updates an existing entity.

## Best practices

### Encourage backup authenticators

Prompt users to register a backup authenticator after their first registration:

```twig linenums="1"
{% if credential_count == 1 %}
    <div class="alert alert-info">
        <strong>Add a backup authenticator!</strong>
        Register a second authenticator to ensure you can always access your account,
        even if you lose your primary device.
        <a href="{{ path('app_add_authenticator') }}">Add backup now</a>
    </div>
{% endif %}
```

### Authenticator metadata

Display useful information about each authenticator:

* **Transport types**: USB, NFC, Bluetooth, Internal
* **Last used date**: Help users identify unused authenticators
* **Registration date**: Track when each authenticator was added
* **AAGUID**: Identify the authenticator model (if available)

### Security recommendations

* **Minimum authenticators**: Consider requiring at least 2 authenticators for privileged accounts
* **Maximum authenticators**: Limit to prevent abuse (e.g., 10 per user)
* **Inactive authenticators**: Automatically remove authenticators not used for a long period
* **Notification**: Email users when authenticators are added or removed

## See also

* [User Registration](user-registration.md) - Register the first authenticator
* [User Authentication](user-authentication.md) - Authenticate with any registered authenticator
* [Advanced Behaviors](../symfony-bundle/advanced-behaviors/README.md) - Advanced configuration options
