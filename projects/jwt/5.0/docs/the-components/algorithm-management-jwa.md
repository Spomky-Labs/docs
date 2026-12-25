# Algorithm management (JWA)

For each cryptographic operation, you will need at least one algorithm and one key.

The algorithm list depends on the cryptographic operation to be performed (signature or encryption).

These algorithms are managed by an **Algorithm Manager**. In the following example, we will create an algorithm manager that will handle two algorithms: `PS256` and `ES512`. See [signature](signed-tokens-jws/signature-algorithms.md) or [encryption](encrypted-tokens-jwe/encryption-algorithms.md) algorithm pages for more information.

```php
<?php

use Jose\Component\Core\AlgorithmManager;
use Jose\Component\Signature\Algorithm\PS256;
use Jose\Component\Signature\Algorithm\ES512;

$algorithmManager = new AlgorithmManager([
    new PS256(),
    new ES512(),
]);
```

!!! warning

    An algorithm manager holds one algorithm per name: an algorithm given twice is kept once, the last one replacing the first.

## Deriving a manager

An algorithm manager expresses a policy (*these algorithms and no others*) so it is immutable: a consumer must not be able to widen the policy of a manager it was given, which is usually a shared service.

`with()` returns a new manager carrying the additional algorithms and leaves the current one untouched:

```php
<?php

use Jose\Component\Signature\Algorithm\ES256;

$extended = $algorithmManager->with(new ES256());

$algorithmManager->has('ES256'); // false: the original is unchanged
$extended->has('ES256');         // true
```

!!! info

    The manager has no method that changes it: `AlgorithmManager::add()`, which widened it in place, was removed in 5.0. The `add()` method of the algorithm manager **factory** below is a different one: it registers an algorithm under an alias before any manager is created. See the [migration guide](../migration/from-v4.4-to-v5.0.md#builders-and-managers).

## Algorithm manager factory

Your application may need several algorithm managers for several use cases. For example your application may use JWT for:

* signed events,
* authentication tokens.

To avoid mixing algorithms in one algorithm manager or instantiating the same algorithms several times, this framework provides an **Algorithm Manager Factory**.

This factory will create algorithm managers on demand. It allows the same algorithm to be instantiated multiple times but with different configuration options.

Each algorithm is identified using an alias.

```php
<?php

use Jose\Component\Core\AlgorithmManagerFactory;
use Jose\Component\Signature\Algorithm\PS256;
use Jose\Component\Encryption\Algorithm\KeyEncryption\PBES2HS512A256KW;
use Jose\Component\Encryption\Algorithm\ContentEncryption\A128CBCHS256;

$algorithmManagerFactory = new AlgorithmManagerFactory();
$algorithmManagerFactory->add('PS256', new PS256());
$algorithmManagerFactory->add('A128CBC-HS256', new A128CBCHS256());
$algorithmManagerFactory->add('PBES2-HS512+A256KW', new PBES2HS512A256KW());
$algorithmManagerFactory->add('PBES2-HS512+A256KW with custom configuration', new PBES2HS512A256KW(128, 8192));
```

The first argument of the method `add` is the alias for the algorithm. **It must be unique**. In general, this alias corresponds to the algorithm name.

As you can see in the example, we added the algorithm `PBES2-HS512+A256KW` twice:

* with the default configuration,
* with custom arguments.

Now our algorithm manager factory is ready. We can create several algorithm managers by passing a list of aliases to the method `create`:

```php
<?php

$signatureAlgorithmManager = $algorithmManagerFactory->create(['PS256']);
$keyEncryptionAlgorithmManager = $algorithmManagerFactory->create(['PBES2-HS512+A256KW']);
$keyEncryptionAlgorithmManagerForParanoid = $algorithmManagerFactory->create(['PBES2-HS512+A256KW with custom configuration']);
$contentEncryptionAlgorithmManager = $algorithmManagerFactory->create(['A128CBC-HS256']);
```

The JWE builder and decrypter take a key encryption algorithm manager and a content encryption algorithm manager, so the encryption algorithms are grouped by kind. See [JWE creation](encrypted-tokens-jwe/jwe-creation.md).

