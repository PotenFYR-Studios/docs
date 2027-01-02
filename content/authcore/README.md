# AuthCore

AuthCore handles sign-in on Fabric, Forge and NeoForge servers. Players can use a standard Minecraft client. Server owners can require passwords, enable TOTP or accept verified Java accounts. Velocity and BungeeCord networks can share sessions through Redis.

## Choose a build

Match the loader, Minecraft version and Java runtime in the [server guide](/repo/authcore/guide.html). Fabric 1.21.4 needs the 1.20.2–1.21 Fabric jar, Fabric API and Java 21. Forge 1.20.4 uses the 1.20.2–1.20.4 Forge jar and Java 17.

The [1.0.3 release](https://github.com/PotenFYR-Studios/AuthCore/releases/tag/v1.0.3) includes experimental builds for Forge 1.16.5 and Minecraft 26.4–26.4.1. Check the checksum from your download source because several builds share a version number.

## Install on a server

1. Stop the server and back up the world and accounts together.
2. Replace the previous AuthCore jar in `mods/`. On Fabric, install the matching Fabric API.
3. Start once to create `config/authcore/`. SQLite is the default local database.
4. Check `online-mode` in `server.properties` and review `session.authentication` in `config/authcore/session.conf`. Direct online-mode servers default to verified Java accounts. Restart after changing the policy.
5. Join with a test account. If the policy requires a password, follow the prompts for `/register` and `/login`. Check `logs/latest.log` for the active AuthCore settings if the prompts differ from what you expect.

For a proxy network, follow the [proxy guide](/repo/authcore/proxy.html) before accepting players. See the [project README](https://github.com/PotenFYR-Studios/AuthCore#readme) for account migration and loader-specific instructions.
