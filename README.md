# Send Token V1

Run tests:

```sh
bun run test
```

## Publishing / GitHub Packages mirror

`@0xsend/send-token-upgrade` publishes to **npmjs** manually (`npm publish` from a
maintainer's machine — npmjs is the default registry; there is no publish CI).

It is also mirrored to **GitHub Packages** (`npm.pkg.github.com`) so consumers
that point the whole `@0xsend` scope at GitHub Packages (e.g. `0xsend/sendapp`)
can install it. After each manual npmjs publish, dispatch the
[**Mirror to GitHub Packages**](.github/workflows/mirror-to-github-packages.yml)
workflow (Actions → run `workflow_dispatch`). It copies the **exact published
npmjs tarball** to GitHub Packages (`npm pack <name>@<version>` →
`npm publish --registry https://npm.pkg.github.com --access restricted`) rather
than rebuilding locally, so the two registries can never diverge. The step is
idempotent — re-running when the version is already mirrored is a no-op.
