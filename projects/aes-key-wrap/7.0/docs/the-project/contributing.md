---
description: How to report, fix and document something in AES Key Wrap
---

# Contributing

First of all, **thank you** for contributing.

Bugs and feature requests go to the
[issues of the project](https://github.com/Spomky-Labs/aes-key-wrap/issues). A security report does not: it follows
[the private disclosure process](https://github.com/Spomky-Labs/aes-key-wrap/security/policy) instead.

## The code

A few rules make a review quick:

-   You MUST follow the [PSR-12](https://www.php-fig.org/psr/psr-12/) coding standards.
-   You MUST run the test suite.
-   You MUST write, or update, unit tests when a bug is fixed or a feature is added.
-   You SHOULD write documentation.

Open a pull request against the branch of the version concerned: a fix on the branch of the latest
release, anything else on the next one. Write commit messages that make sense, and rebase before
submitting. You may be asked to squash.

The QA tools are not dependencies of the project: they come with the
[`ghcr.io/spomky-labs/phpqa`](https://github.com/Spomky-Labs/phpqa) Docker image, and
[Castor](https://castor.jolicode.com/) runs them in it, as the CI does:

```bash
composer install
castor ecs        # coding standards
castor rector     # automated refactoring, dry run
castor phpstan    # static analysis
castor lint       # syntax check
castor phpunit    # tests, with coverage
```

The full version is in
[CONTRIBUTING.md](https://github.com/Spomky-Labs/aes-key-wrap/blob/HEAD/.github/CONTRIBUTING.md), and what is expected of
everyone taking part is in [the code of conduct](https://github.com/Spomky-Labs/aes-key-wrap/blob/HEAD/CODE_OF_CONDUCT.md).

## This documentation

Every documentation of Slabs lives in one repository,
[Spomky-Labs/docs](https://github.com/Spomky-Labs/docs), under `projects/<project>/<version>/`. These
pages are in `projects/aes-key-wrap/7.0/`. Every page carries an "Edit this page" link at the top: it opens the
source of that page.

A correction that applies to every version is made in each of them: the versions are directories, not
branches. `make check` builds the whole site strictly, and is what the pull request will be checked by.

## Supporting the project

-   [Become a GitHub sponsor](https://github.com/sponsors/Spomky)
-   [Support on Patreon](https://www.patreon.com/FlorentMorselli)
