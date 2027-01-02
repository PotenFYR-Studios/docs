# discord-botlists
The universal multi-botlist SDK for Discord bots: post server and shard stats to every verified botlist, receive realtime vote webhooks, and parse every botlist's API shape into one normalized model - all from one zero-dependency package.
## What it does
- **Stats posting** to verified, live botlists, each with its correct wire format, auth header and endpoint learned from the list's own API docs plus the BotBlock directory. Dead lists get pruned automatically by the hourly status sync.
- **Realtime vote, comment and review events** through a built-in webhook server with typed events - no polling, no delay, and no express dependency.
- **Universal parser** that normalizes any list's bot payload into one `UniversalBot` shape so you never juggle `server_count`, `guildCount`, `guilds` and `count` again.
- **Status tracking** - automated hourly probes detect deprecated or shut-down lists, tracking latency and HTTP state per list.
- **Fully typed** - strict TypeScript, generic event emitter, and autocomplete for every option.
## The idea
Posting stats and handling every list's webhook format yourself means weeks of glue code. This SDK does it with no runtime dependencies and no framework lock-in.
## Post a server count

Install `@potenfyrstudios/discord-botlists` with npm, pnpm or Bun. Set `TOPGG_TOKEN` in the bot process environment.

```js
import { Botlists } from '@potenfyrstudios/discord-botlists'

const lists = new Botlists({
  tokens: { 'top.gg': process.env.TOPGG_TOKEN }
})
const report = await lists.postStats({ serverCount: 42 })
console.log(report)
```

Replace 42 with the guild count across all shards. To collect counts automatically, pass a supported bot client or a `statsProvider` to the constructor. Call `startAutoPost()` for periodic updates after the bot is ready.

## Receive votes

Use the built-in server or mount an adapter. An Express route at `/votes/:list` receives Top.gg events at `/votes/top.gg`. Configure a separate secret per list and preserve the raw request body for verification. See the [SDK examples](https://github.com/PotenFYR-Studios/discord-botlists#readme) for Express and Fetch handlers.

## Works everywhere
discord.js, Eris, Oceanic, or anything with a `guilds` cache - or no framework at all. Node 18+ or Bun 1.1+.
## Links
- npm: [npmjs.com/package/@potenfyrstudios/discord-botlists](https://www.npmjs.com/package/@potenfyrstudios/discord-botlists)
- Source: [github.com/PotenFYR-Studios/discord-botlists](https://github.com/PotenFYR-Studios/discord-botlists)
