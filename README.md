# User Presence for Microsoft Teams

The MS teams webapp is fully functional, however one downside is that when you leave the window it will show your status as idle, even though you're logged in and working on the computer.

This was solved by a [chrome extension](https://chromewebstore.google.com/detail/user-presence-for-ms-team/hflmejmkbcfopbikokgighplfdmmkjha) ([source](https://github.com/affordablemobiles/chromeos-apps-for-office365/tree/master/teams-chromeos-presence)), but not published for Firefox.

Firefox does have a number of "mouse jiggler" extensions for MS Teams, however those feel less honest than updating teams to reflect your system's online/idle status. Also using arbitrary extensions is always something of a security risk.

Therefore I've adapted the chrome extension to firefox (and reviewed the code for safety in the process)

## Installing

Download the latest signed `.xpi` from [Releases](https://github.com/dfarnand/teams-presence/releases) and use _Install Add-on From File_ in `about:addons`.

Firefox then keeps it up to date automatically: the manifest's `update_url` points at [`updates.json`](updates.json) in this repo, which Firefox checks about once a day (or immediately via `about:addons` → gear → _Check for Updates_).

## Releasing a new version

Releases are built, signed and published by [GitHub Actions](.github/workflows/release.yml).

1. Bump `version` in `manifest.json` and commit to `main`.
2. Tag and push:

   ```sh
   git tag v2.4
   git push origin main v2.4
   ```

The workflow checks that the tag matches the manifest version, lints, signs the extension with AMO (unlisted channel), attaches the `.xpi` to a GitHub release, and then adds the new version to `updates.json` on `main`.

### One-time setup

- The repo must be **public** so Firefox can fetch `updates.json` and the release assets.
- Add repository secrets `AMO_JWT_ISSUER` and `AMO_JWT_SECRET` (Settings → Secrets and variables → Actions). API keys are here: https://addons.mozilla.org/developers/addon/api/key/
- Because `update_url` is read from the *installed* copy, the first version that contains it (2.3) has to be installed by hand once; later versions update automatically.

## Local development

Install [web-ext](https://extensionworkshop.com/documentation/develop/getting-started-with-web-ext/) (`brew install web-ext`), then load the folder via `about:debugging#/runtime/this-firefox` → _Load Temporary Add-on_ → `manifest.json`. Logs (prefixed `[teams-presence]`) appear under _Inspect_.

**Flatpak Firefox:** the sandbox only grants access to the file you pick, so `background.js` fails to load ("Loading failed for the <script>"). Grant read access to the project folder and restart Firefox:

```sh
flatpak override --user --filesystem=~/Projects/teams-presence:ro org.mozilla.firefox
```

To sign manually instead of via CI:

```sh
web-ext sign --channel=unlisted --ignore-files updates.json README.md \
  --api-key="$AMO_JWT_ISSUER" --api-secret="$AMO_JWT_SECRET"
```
