# Templates

## `is_granted()`

Nothing changes in your templates.

```twig
{% if is_granted('EDIT', post) %}
    <a href="{{ path('post_edit', {id: post.id}) }}">Edit</a>
{% endif %}
```

```twig
{% if is_granted_for_user(otherUser, 'EDIT', post) %}
```

**With SecurityBundle, both functions are Security's**, as before the bundle was installed. **Without it, this component publishes them.**

It never does both: Twig silently keeps whichever extension was initialised last, so the answer would depend on the order of `config/bundles.php`.

## Saying *why*, not only *whether*

```twig
{% set decision = access_control_decision('EDIT', post) %}

{% if not decision.isGranted %}
    <p class="notice">{{ decision.reason }}</p>
{% endif %}
```

`access_control_decision_for_user(user, 'EDIT', post)` asks the same question about somebody else.

**They carry names of their own, and not Security's `access_decision()`.** The two shapes diverge: `decision` here is a `DecisionVote` enum where Security's is an `isGranted` boolean, and `reason` is a property where Security's is `getMessage()`. A function whose return type depended on which bundles are installed would be a trap, so both live side by side during a migration and you move at your own pace.

Both functions are published whether SecurityBundle is there or not. Security's own functions, `access_decision()` and the impersonation ones among them, stay with it.

## Field level access control is refused, loudly

Security's `is_granted()` accepts a third `$field` argument, which goes through `symfony/acl`. With SecurityBundle, it keeps working: the function is Security's.

No voter of this component understands a `FieldVote`. So in an application without SecurityBundle, rather than answering `false`, which a template cannot tell from a real refusal, the function raises:

```
Passing a $field to the "is_granted()" function is field level access control,
which goes through symfony/acl and is not carried over by the AccessControl component.
```

## Without Twig

The functions come from `twig/twig`, which is optional. Without it, nothing is published and nothing fails; the [checker](controllers.md#injecting-the-checker) answers the same questions from PHP.
