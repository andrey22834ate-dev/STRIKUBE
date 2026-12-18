# STRIKUBE: Render and Android data migration

## Render WebSocket 404

After the latest branch is deployed, verify both endpoints:

1. `https://strikube-online-raiberx.onrender.com/health` must return JSON with `"status":"ok"` and `"deployCommit"`.
2. Opening `https://strikube-online-raiberx.onrender.com/ws/room/4574` in an ordinary browser must return HTTP **426**. This is expected: the route exists but requires a WebSocket upgrade.

If either URL returns **404**, the hostname is not serving this branch's Node WebSocket server. In Render, open the service settings and check:
- service type: **Web Service**;
- repository: `andrey22834ate-dev/STRIKUBE`;
- branch: `online/render-websocket`;
- root directory: `server`;
- build command: `npm install --omit=dev`;
- start command: `npm start`;
- public `onrender.com` subdomain: enabled.

Then deploy the latest commit from this branch. The current `render.yaml` explicitly enables the public subdomain.

## Why Android updates conflicted

Earlier CI APKs used an automatically generated debug key. Separate GitHub runners generated different signing certificates. Android only accepts an in-place update when the signing certificate matches; this branch uses one stable private signing key instead.

## Add the signing key to GitHub Actions once

The signing key is intentionally not stored in the public repository.

1. Download the private `STRIKUBE-signing.jks` and `STRIKUBE-signing-GitHub-secrets.txt` files supplied with this change. Keep them private.
2. Open the GitHub repository → **Settings → Secrets and variables → Actions**.
3. Create the repository secret `STRIKUBE_KEYSTORE_BASE64` by copying the Base64 value from the text file.
4. Create the repository secret `STRIKUBE_KEYSTORE_PASSWORD` by copying the password from the text file.
5. Keep a second private copy of the keystore. Do not commit it or post it publicly.

The key alias is `raiberx`. The workflow builds a signed release APK using this key. Future APK builds from this repository branch will use the same certificate.

### One-time install migration

The previous APKs were signed with temporary certificates, so the first APK signed with the permanent key cannot update them in place. Android requires matching signing certificates. Uninstall the old app once, then install the first APK built after adding the two GitHub secrets. After that, subsequent APK builds with the permanent key should install as updates without removing the app.

The former APK disabled Android backup, so any rating data already removed during an uninstall cannot be restored by this change.

## Rating backup after migration

The Android build now copies the player's rating, coins, owned skins, and equipped skins into the app-private file `strikube_profile.json`. Android Auto Backup includes this file for cloud backup and device-to-device transfer.

For restore, enable Google/Android backup on the phone and use the same Google account when reinstalling. Backup is controlled by Android and may not run immediately; it is not a live cloud sync.
