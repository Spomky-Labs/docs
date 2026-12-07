---
description: How versions are numbered, what a minor version promises, and which versions are maintained
---

# The release process

Releases are versioned as `<major>.<minor>.<patch>`, following
[Semantic Versioning](https://semver.org/).

| What changed | What comes out |
|---|---|
| A backwards-compatible bug fix | A patch version |
| Functionality added, backwards-compatibly | A minor version |
| An incompatible API change | A major version |

## Backwards compatibility

You can upgrade from one minor version to the next with confidence. When a feature, an enhancement or a
fix cannot keep backwards compatibility, it waits for the next major version. The one exception is a
security issue that requires it.

## Maintained versions

The maintained versions, and until when each one receives bug and security fixes, are listed on the
[roadmap](https://docs.spomky-labs.com/roadmap/#calendar). The security policy is in
[SECURITY.md](https://github.com/Spomky-Labs/aes-key-wrap/blob/HEAD/SECURITY.md).

Older versions are not maintained. A pull request against one may be considered, without any guarantee.
