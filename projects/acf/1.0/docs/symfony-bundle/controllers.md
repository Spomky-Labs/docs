# Controllers

## Declaring the policy on the action

```php
use AccessControl\Attribute\AccessPolicy;
use AccessControl\Attribute\Argument;

final class PostController extends AbstractController
{
    #[AccessPolicy('EDIT', new Argument('post'), message: 'Only the author may edit this post.')]
    public function edit(Post $post): Response
    {
        // ...
    }
}
```

The listener reads the attribute, resolves `new Argument('post')` against the controller arguments, asks the question, and throws before your code runs. A denial comes out as a `403`, the exception carrying `#[WithHttpStatus(403)]`.

On the class rather than the method, the policy applies to every action. The attribute is repeatable, and composes with `All`, `AtLeastOneOf` and `When`. See [Access Policies](../pure-php/access-policies.md).

## `#[IsGranted]` keeps working

With SecurityBundle, Symfony's `#[IsGranted]` is read by Security, exactly as before the bundle was installed. It consults [the voters you wrote for this component](../migration/from-security.md#a-voter-you-move-keeps-its-say-in-security) as well.

```php
#[IsGranted('EDIT', 'post')]
public function edit(Post $post): Response
```

You can carry both attributes on two actions of the same controller, and even on the same action: each is a question of its own, and both have to be granted.

### Without SecurityBundle

The attribute comes from `symfony/security-http`. When that package is installed and SecurityBundle is not registered, this component reads the attribute, so an application that dropped its firewall keeps its controllers as they are.

It answers as Security does, including the parts that are easy to get wrong: a subject given as an `Expression` is evaluated rather than taken as an argument name, and `methods` is matched case-insensitively. A `statusCode` throws the exception class of that status, a `NotFoundHttpException` for a `404`, as Security does since Symfony 8.2. A status without a class of its own throws an `HttpException` carrying it.

The exception carries no attributes, subject or decision, unlike Security's. An error template that reads `setAttributes()`, `setSubject()` or `setAccessDecision()` has to do without.

## A subject read from the request payload

Until it is mapped, a `#[MapRequestPayload]`, `#[MapQueryString]` or `#[MapUploadedFile]` argument holds the attribute, not the object. When a policy reads such an argument, the listener maps it before the vote, and the voters receive the object:

```php
#[AccessPolicy('PUBLISH', new Argument('draft'))]
public function publish(#[MapRequestPayload] Draft $draft): Response
```

`All`, `AtLeastOneOf` and `When` have the payload mapped in the same way, on every version of Symfony. Mapping validates the payload, so an invalid one answers `422` before the vote. A policy that does not read the payload is answered first, and a refused requester gets a `403` before the payload is validated.

A closure given as the attribute, and a policy class of your own, count as reading the payload: what they read cannot be known beforehand.

`#[IsGranted]` does the same since Symfony 8.2, whoever reads it. With Symfony 8.1, nothing is mapped before its vote, and the voters receive the attribute.

## `isGranted()` and `denyAccessUnlessGranted()` without Security

`AbstractController::isGranted()` and `denyAccessUnlessGranted()` raise a `LogicException` telling you to install SecurityBundle when Security is absent, whichever other stack the application registered. That check lives in FrameworkBundle, which this project does not patch.

Add the trait, and nothing else changes:

```php
use AccessControl\Bundle\Controller\AccessControlTrait;

final class PostController extends AbstractController
{
    use AccessControlTrait;

    public function edit(Post $post): Response
    {
        $this->denyAccessUnlessGranted('EDIT', $post);
        // ...
    }
}
```

A trait method wins over the one inherited from the parent class, so the call sites stay as they are. With Security present, the trait defers to it.

`getAccessDecision()` is the one helper the trait cannot give back under its own name: `AbstractController` declares it with Security's `AccessDecision` as its return type, and PHP refuses a trait method returning this component's. The trait adds `getAccessControlDecision()` instead, which returns this component's `AccessDecision`, its votes and their reasons included, with or without Security, as [`access_control_decision()`](templates.md) does in templates:

```php
$decision = $this->getAccessControlDecision('EDIT', $post);

if (! $decision->isGranted()) {
    $this->logger->info($decision->reason ?? 'Denied.');
}
```

## Injecting the checker

For a controller that is not an `AbstractController`, or anywhere else in the application:

```php
use AccessControl\RequesterBoundChecker;

public function __construct(
    private readonly RequesterBoundChecker $accessChecker,
) {
}

public function edit(Post $post): Response
{
    if (! $this->accessChecker->isGranted('EDIT', $post)) {
        throw new AccessDeniedException();
    }
}
```

`decide()` on the same service hands back the full `AccessDecision`, with the reason and the votes, when a boolean is not enough.

## Asking about somebody else

The checker binds the *current* requester. To ask about another one, build the request yourself:

```php
$decision = $this->accessControlManager->decide(new AccessRequest($otherUser, 'EDIT', $post));
```
