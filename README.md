# User Presence for Microsoft Teams

The MS teams webapp is fully functional, however one downside is that when you leave the window it will show your status as idle, even though you're logged in and working on the computer.

This was solved by a [chrome extension](https://chromewebstore.google.com/detail/user-presence-for-ms-team/hflmejmkbcfopbikokgighplfdmmkjha) ([source](https://github.com/affordablemobiles/chromeos-apps-for-office365/tree/master/teams-chromeos-presence)), but not published for Firefox.

Firefox does have a number of "mouse jiggler" extensions for MS Teams, however those feel less honest than updating teams to reflect your system's online/idle status. Also using arbitrary extensions is always something of a security risk.

Therefore I've adapted the chrome extension to firefox (and reviewed the code for safety in the process)

## Process for Installing

(I should only do this once)

### 1. Install web-ext

```sh
brew install web-ext
```

There are also [more installation methods](https://extensionworkshop.com/documentation/develop/getting-started-with-web-ext/)

### 2. Get Credentials

API keys are here: https://addons.mozilla.org/developers/addon/api/key/

```sh
export AMO_JWT_ISSUER='user:12345:67'
export AMO_JWT_SECRET='634f34bee4...'
```

Or keep it in a env file and source that.

### 3. Sign

```sh
web-ext sign \
  --channel=unlisted \
  --api-key="$AMO_JWT_ISSUER" \
  --api-secret="$AMO_JWT_SECRET"
```

### 4. Add to Firefox

_Install Add-on from File_ and add the `.xpi` file.
