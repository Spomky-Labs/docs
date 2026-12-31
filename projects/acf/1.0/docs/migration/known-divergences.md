# Known divergences

What this component answers differently from Security, when it is the one asked. Installing the bundle changes no answer of Security, so none of this reaches an application until it moves something.

Everything here is deliberate and measured. Nothing on this page is a bug, and nothing is expected to change quietly.

## Refused out loud

These raise rather than degrading. A refusal a caller cannot tell from a real one is the same family of fault as a guard that lets somebody through, so the component would rather stop the build than answer something plausible.

**Field level ACL.** `is_granted('EDIT', $post, 'title')` goes through `symfony/acl`, whose `FieldVote` no voter here understands. With SecurityBundle, the function is Security's and keeps working. Without it, the function of this component raises.

**The same thing declared twice.** Two combining algorithms named at once, two sets of URL rules, two role hierarchies, two contradictory values of `allow_if_all_abstain`: all raise at compile time. Ignoring a key it cannot handle is how a bridge quietly loosens access, and four of the seven shapes of `security.access_decision_manager` did exactly that before this rule was applied.

**A workflow guard nobody can apply.** With neither Security nor this bundle able to answer it, the container refuses to build rather than compiling into a transition nobody guards.

## Named differently on purpose

**The combining algorithms** carry their XACML names, not Security's. The correspondence is exact and [documented](../access-control-in-a-nutshell/combining-algorithms.md#the-four-algorithms).

**`access_control_decision()`**, and not `access_decision()`. The shapes diverge: `decision` here is an enum where Security's is a boolean, `reason` is a property where Security's is `getMessage()`. A function whose return type depended on the installed bundles would be a trap, so both are published side by side.

**`access_control.rules`**, and not `access_control.access_control`, which is what the key would have read as under this component's root.

**`getAccessControlDecision()`** on `AccessControlTrait`, and not `getAccessDecision()`. `AbstractController` declares that one with Security's `AccessDecision` as its return type, and PHP refuses a trait method returning this component's. The distinct name also keeps the type of the answer independent of the installed bundles, as `access_control_decision()` does.

## Kept on purpose

**A URL rule with several `roles`, or with `roles` and `allow_if` together.** Symfony 8.2 deprecates both in `security.access_control` ([symfony/symfony#65056](https://github.com/symfony/symfony/pull/65056)), so that its decision manager can drop the hidden `$allowMultipleAttributes` flag of `decide()` ([symfony/symfony#54060](https://github.com/symfony/symfony/issues/54060)). This component has no such flag, so the reason for the deprecation does not apply and `access_control.rules` keeps both shapes: such a rule becomes an `AtLeastOneOf` composite, granted as soon as one of its attributes is, whatever the combining algorithm.

The same rule left in `security.access_control` is answered by Security, where the algorithm counts: `unanimous` refuses it when a single attribute is denied. It also raises Symfony's deprecations. [Moving a rule with several roles](../symfony-bundle/url-rules.md#moving-a-rule-with-several-roles) says how to keep the answer.

## Known and accepted

**Recent authentication.** `IS_AUTHENTICATED_RECENTLY` and `IS_AUTHENTICATED_VERY_RECENTLY`, new in Symfony 8.2, get the same answer on both sides. What follows a refusal differs: Security sends the user to authenticate again, this component answers `403`. Leave these requirements on `#[IsGranted]` or in `security.access_control` when the user must be able to authenticate again. With Symfony 8.1, nothing tells how old an authentication is and both states are refused.

**The re-authentication a voter asks for.** Since Symfony 8.2, a voter can ask for one with `Vote::requestReAuthentication()`. Security starts it when it is the one that asked the voter. When this component did, the refusal is a `403`.

**`current_user()` in an expression**, new in Symfony 8.2, raises a `SyntaxError` here.

**The expression functions of your application.** Those added with the `security.expression_language_provider` tag are known to Security alone. In an `Expression` given to this component, they raise a `SyntaxError`.

**A closure used as an attribute** is called with the `AccessRequest` and the checker, where Security gives it an `IsGrantedContext` and the subject.

**`PUBLIC_ACCESS` next to another requirement.** Security only reads it when it is alone. Here it is an attribute like any other, which everybody holds: an `AtLeastOneOf` that names it is granted to everybody, whatever else it names. [A rule of `access_control.rules`](../symfony-bundle/url-rules.md#moving-a-rule-with-several-roles) that puts it next to a role or to `allow_if` raises at compile time.

**An authentication state asked about somebody else, inside an expression.** `is_granted_for_user(user, 'IS_AUTHENTICATED')` raises on both sides, that state meaning nothing for a user who is not the current one. Inside an `Expression`, `is_authenticated()` raises with Security and answers `false` here.

**The console exit code is 113 and is not configurable.** It is `ConsoleCommandEvent::RETURN_CODE_DISABLED`, what the console already means by "this command was not allowed to run". An exit status is read by the scripts the application owns, and the [escape hatch](../symfony-bundle/console.md#choosing-your-own-exit-code) is a listener on `ConsoleEvents::ERROR`.

**A denial says nothing in the response.** The reason reaches the profiler, the log and the tests, and never the visitor. Use the `message` of an access policy for text a visitor should read.

**`AccessDeniedException` carries no attributes, subject or decision.** Security's exception has `setAttributes()`, `setSubject()` and `setAccessDecision()`; this one has none of them. An `AccessDeniedHandlerInterface` or an error template that reads them sees nothing after a refusal of this component.

**`role_prefix` has no equivalent in SecurityBundle**, where `'ROLE_'` comes from a constructor default and can only be changed by redefining the service. It only applies to what is asked to this component.

## Required but never used

`symfony/security-core` has to be **installed** for a workflow guard to compile, even in an application that has no Security. Symfony's `FrameworkExtension` refuses the guard before this bundle's compiler pass replaces the listener. The proper fix is a generic extension point upstream, not a mention of a package that lives outside Symfony. See [Workflow Guards](../symfony-bundle/workflow.md).

## Cosmetic

`debug:container` may report `access_control.voter`, `access_control.strategy` and `access_control.policy_handler` as unused tags. FrameworkBundle's list of known tags does not include them, this bundle living outside the Symfony repository.
