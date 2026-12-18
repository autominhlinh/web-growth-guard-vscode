# Release checks

1. Confirm that the publisher owns the namespace matching package.json. Use the same extension ID across stores.
2. Verify the exact commit in CI on Linux, Windows and macOS. Run the packaged extension in an isolated profile.
3. Review the manifest, privacy pages, MIT license, bundled library notices and SHA-256 of the candidate VSIX. Keep all credentials outside the repository.
4. After publication, verify each public listing, version, install and sample diagnostics independently. Record any store signature or archive differences before comparing payloads.
