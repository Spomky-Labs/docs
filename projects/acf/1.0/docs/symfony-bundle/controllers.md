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

From the moment the bundle is registered, Symfony's `#[IsGranted]` is read by this component, not by Security. Nothing in your code changes.

```php
#[IsGranted('EDIT', 'post')]
public function edit(Post $post): Response
```

The bridge listener matches Security's own behaviour, including the parts that are easy to get wrong: a subject given as an `Expression` is evaluated rather than taken as an argument name, and `methods` is matched case-insensitively.

A `statusCode` throws the exception class of that status, a `NotFoundHttpException` for a `404`, as Security does since Symfony 8.2, so a `catch` block, an exception listener or an error page chosen by class keeps working. A status without a class of its own throws an `HttpException` carrying it.

Two listeners answering the same attribute would ask the requester twice for one question, and the profiler would show two. So the bundle removes Security's, rather than letting both run.

**What is lost, and it is confined.** Security's listener fills `setAttributes()`, `setSubject()` and `setAccessDecision()` on the exception it throws; this component's exception carries none of that. Nothing in Symfony reads those three accessors, so the loss only reaches application code that reads them in an `AccessDeniedHandlerInterface` or an error template.

### A subject read from the request payload

Until it is mapped, a `#[MapRequestPayload]`, `#[MapQueryString]` or `#[MapUploadedFile]` argument holds the attribute, not the object. When the subject reads such an argument, the listener maps it before the vote, as Security does since Symfony 8.2, and the voters receive the object:

```php
#[IsGranted('PUBLISH', 'draft')]
public function publish(#[MapRequestPayload] Draft $draft): Response
```

The subject reads the argument when it names it, when it is an `Expression` that uses `args`, or when it is a closure. Mapping validates the payload, so an invalid one answers `422` before the vote. A check whose subject does not read the payload is answered first, and a refused requester gets a `403` before the payload is validated.

The component follows the installed Security: with Symfony 8.1, nothing is mapped before the vote, and the voters receive the attribute.

`#[AccessPolicy]`, `All`, `AtLeastOneOf` and `When` have the payload mapped in the same way, on every version of Symfony:

```php
#[AccessPolicy('PUBLISH', new Argument('draft'))]
public function publish(#[MapRequestPayload] Draft $draft): Response
```

A closure given as the attribute, and a policy class of your own, count as reading the payload: what they read cannot be known beforehand.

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
