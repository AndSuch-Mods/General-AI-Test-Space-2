# Duel · Jarvis Edition

[Play in the browser](https://andsuch-mods.github.io/General-AI-Test-Space-2/)

A portrait-first adaptation of the supplied Jarvis Duel Illustrated script. This unofficial project uses new illustrations. The tabletop game was designed by Antoine Bauza and Bruno Cathala and published by Repos Production. This project has no affiliation with the publisher.

## Playing

Choose a solo duel, guided game, pass and play, or online duel. Turn on Pantheon or Agora separately or together. Tap a wonder before drafting it. Tap a gold-edged building to compare your build price, sale value and available wonders. Tap or swipe the top city down and the bottom city up to inspect them. The shield moves toward the top when you advance. Tap it to inspect the military zones.

On iPhone, open the site in Safari, then choose Share, Add to Home Screen and Open as Web App. Use the same browser or installed app for each saved game. A full first load caches the game and art for offline play. The device keeps one active game per mode and up to 100 finished results. Private browsing and clearing site data can erase those saves.

To discard an unfinished game, tap the trash can beside **Resume** or beside its entry in **Saved games**. During a match, open the game menu and use the trash can beside **Save and exit**. Only the host can delete an online save. Deleting a game ends it without recording a loss.

To remove one completed result, open **Match history** with the trophy, tap the trash can beside that result and confirm. This updates the totals on your device. It leaves other saves and the other player’s history alone.

Tap a finished match in **Match history** to reopen its scorecard. Points games show the breakdown and winning margin or tiebreak. Military victories show the Age. Science and Senate victories show how the game ended. Older entries can only show details that the device still has.

Tap **Share** on the final screen or a saved result to send the image through the device’s share sheet. If the browser cannot share files, use **Save PNG**. The image contains the result and both player names. It leaves out room codes, private choices and the match log.

The game checks for updates on launch, when you return to it or reconnect, and every five minutes while the menu is visible. **Update** appears only when a newer version is ready. Tap it to reload from the menu. A match in progress stays open. Settings shows the current version. If you have version 6, use its existing Update button once. Keep your Home Screen icon and saved games.

On phones the app requests upright portrait orientation. If the browser declines, the game keeps the table and controls upright as the viewport changes. The system can still animate a turn. On iPhone, turn on Portrait Orientation Lock in Control Center to prevent that.

In Age III only the bottom two cards start available. The two face-down cards in the middle each cover a pair of buildings. Both buildings below a middle card have to be removed to reveal it. See the base rules on pp. 10 and 20. Agora uses a row of five in the middle, as shown on p. 8 of its rules. Version 6 corrects the positions in existing matches when you resume. It keeps moves already played and cards already seen.

## Artwork and audio

Each face-down card has its Age at the top. Look for a ship in Age I, an aqueduct in Age II and a hilltop temple in Age III. The draft, card details and city views show the whole square illustration. Tap a card to see it at a larger size. The red shield marks the military position. Its center lines up with two pointers on the track.

Music starts with the first tap or key press when enabled. Switch **Sound effects** and **Music** independently under Settings or in the game menu. Changes apply immediately and stay on that device. When you switch apps, the game fades out, cancels short sounds and pauses the current track. The track fades back in when you return. If your phone keeps playback paused, tap once. Returning to the menu stops turn effects and fades in the menu music.

The result screens use the temple illustration, badges and typography from the [family scorecard](https://github.com/AndSuch-Mods/General-AI-Test-Space-3). The local DM Sans and Lora fonts include their SIL Open Font Licenses in the assets folder.

The menu and each Age rotate through five pieces from a nine-track instrumental score. Each playlist remembers which piece comes next. Choose a track or skip ahead under **Now playing** in Settings or the game menu. Separate cues play between Ages and at the end of the match. Fourteen generated effects cover the interface, cards, coins, construction, raids, science and both expansions. The game caches these files for offline play. Switching cities and rejoining a saved game does not repeat the previous turn's effects.

## Online rooms

The host chooses Online duel, Create room and shares the code or link. The other player joins from a second browser and the host approves the name. The host validates each turn and stores the match. The guest gets a filtered view with the identities of unseen cards and private choices removed. The host device holds the full state. Play with someone you trust.

Both players should keep the game open. If either phone suspends the tab, the host should reconnect first or reopen the online save. The guest rejoins from the original browser with the current code. The guest seat is tied to that browser's local data. No central account or cloud save exists. An offline room cannot accept turns.

Direct rooms load PeerJS 1.5.5 from jsDelivr. PeerJS Cloud brokers the WebRTC connection. Availability and network traversal depend on those services and the players' networks. The app supplies no dedicated TURN service. If direct play times out, the host can use **Try the relay instead** and send a new link. Only share a room with the intended opponent.

The optional relay is experimental. It uses MQTT.js 5.10.4 from jsDelivr and the [public shiftr.io test broker](https://shiftr.io/try/). A random 26-character invitation in the link fragment supplies the shared secret. Web Crypto encrypts messages with AES-GCM before sending. The service sees connection metadata, packet sizes and timing. The broker can drop messages and anyone with the invitation can read the relayed game. Use nicknames. There is no availability guarantee. The host still validates moves and keeps the only full save.

## Development

The app uses native ES modules and CSS. No bundler, paid hosting, custom Actions workflow, or database is needed. Serve this directory with an HTTP server on localhost. Opening the HTML as a file does not load browser modules. Run `npm test` with Node 22 or later. Use `node tests/sim.mjs 1000` for longer simulations. The room test simulates transport and disconnection. It cannot test NAT traversal.

- `engine.js` implements moves, effects, scoring, computer decisions and guest views.
- `cards.js` stores the card data adapted from the supplied game.
- `app.js` and `draw.js` render the table and panels.
- `result.js` prepares the finished match for the screen and the PNG. `picture.js` draws the image locally and shares the file.
- `sound.js` plays local playlists and sound effects from committed turns.
- `portrait.js` requests portrait orientation and keeps the table and touch controls aligned if the browser declines.
- `room.js` handles connection setup and move validation through the engine.
- `sw.js` caches the static release. Increment `release` in both `sw.js` and `update.js` for each deployment. Add new files to the offline list and run `npm test` before publishing.

## Rule references

The supplied game is the source for card effects, costs, optional packs and the computer opponent. The following publisher references informed the implementation.

- [Base rules](https://cdn.svc.asmodee.net/production-rprod/storage/downloads/games/7wonders-duel/en/7du-rules-us-15990558193s5I6.pdf), pp. 6–13 for setup, trade, turns and victories, pp. 14–17 for effects, pp. 18–20 for cards, chains and layouts.
- [Pantheon](https://cdn.svc.asmodee.net/production-rprod/storage/downloads/games/7wonders-duel-pantheon/en/7dpa-rules-en-1624535175WPszB.pdf), pp. 6–10 for setup and activation, pp. 11–16 for divinities, wonders, tokens and exceptions.
- [Agora](https://cdn.svc.asmodee.net/production-rprod/storage/downloads/games/7wonders-duel-agora/en/7dag-rules-en-1624535505VDrdL.pdf), pp. 6–13 for setup, structures and Senate actions, pp. 14–19 for effects.

The digital edition automates trade and effect order, uses the supplied expansion token layouts, and offers a protected-coins-first spending option. It has not been certified for every interaction between expansions. The three difficulty levels change action scoring and randomness. They do not perform a full game-tree search.
