# Contribute an editor check

Reproduce the problem in the [example HTML](examples/) first. Write down the warning, its location and the edit that should clear it. Add a test for both the broken and repaired HTML. If you change a message, check the English and Vietnamese strings and ensure the diagnostic still makes sense without color.

Use a clean checkout with Node 24.18.0. Follow [the local build steps](README.md#local-build). Run `npm test` and `npm run build`. Keep editor host tests in a disposable profile.

[Report an issue](https://github.com/autominhlinh/web-growth-guard-vscode/issues/new) with the extension version, editor version and a fictional snippet. Never share a whole workspace, a real client page, local paths or screenshots containing account details.
