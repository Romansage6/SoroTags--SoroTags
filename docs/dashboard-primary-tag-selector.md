# Dashboard primary tag selector

`PrimaryTagSelector` (payment-dashboard/src/components) lets a user choose which
registered tag is primary. It expects `POST /aliases/:username/primary` with
`{ signature, signerAddress }` (added by upstream PR #349). The component is not
yet mounted in a page: the API currently has no endpoint that lists tags for a
wallet, so a page must pass `tags=[{ username, isPrimary }]` itself.
