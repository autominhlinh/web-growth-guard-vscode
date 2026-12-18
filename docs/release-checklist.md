# Release checklist

## Current status

- Version `0.2.0`, manifest pricing `Free`
- Public source repo: https://github.com/autominhlinh/web-growth-guard-vscode
- CI: Windows, Linux and macOS passed on commit `0dc56a30d43124d47f8a5776a2062f5189fceb44`
- VSIX is a local unsigned preview. No Marketplace or Open VSX upload has happened.
- No tokens, credentials or private data belong in this repository.

## Before Visual Studio Marketplace submission

1. Owner signs in at the Visual Studio Marketplace publisher management page.
2. Owner confirms the publisher identifier `autominhlinh` and the public listing text.
3. Review the Microsoft publishing terms and any required account flow. Stop if a paid service, agreement or additional personal data is requested.
4. Upload the VSIX from a fresh build and record the public item URL and checksum.

## Before Open VSX submission

1. Owner signs in to Open VSX with the same GitHub identity.
2. Owner reviews and accepts the Eclipse Foundation Open VSX Publisher Agreement.
3. Owner creates a namespace matching `autominhlinh` and generates a token in the Open VSX UI.
4. Use the token only through the publishing UI or a protected local secret. Never commit it or put it in an issue or receipt.
5. Record the public item URL and checksum after upload.

No submission is implied by this checklist. Marketplace availability and publisher ownership cannot be inferred from HTTP 404 responses.
