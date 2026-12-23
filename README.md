# Tourist Season · Newport ’83

Open [Tourist-Season.html](Tourist-Season.html) in a modern browser. This file includes the art, fonts, sound generator and game. You can also play [index.html](index.html) from the complete project folder. Neither version requires a server or a network connection.

## A summer run

Choose a ride, collect food rings on the way to the beach, and finish with a surf bonus. The street course moves forward automatically through a fictionalized Thames Street, Bowen’s Wharf and Memorial Boulevard. Pick **Surf** on the title screen for a quick session, or use **Pause → Go Surfing** during a ride.

The skateboard has a wider ring pickup area, the Puch Maxi is fastest, and the Yamaha Chappy turns quickest. Your best score and sound preference are saved locally when the browser permits it.

| Action | Controls |
| --- | --- |
| Steer or carve | A / D or left / right arrows |
| Speed up or brake | W / S or up / down arrows |
| Aim | Mouse or I / J / K / L |
| Throw | Click or Space |
| Pick ammo | 1 paper, 2 clam cake, 3 lobster, 4 Awful Awful |
| Cycle stocked items | Q, right click or wheel |
| Swipe a nearby tourist’s tray | E or tap the swipe prompt |
| Pause or resume | P or Escape |
| Toggle sound | M |
| Menu selection | Arrow keys and Enter, or click |

On a touchscreen, tap to throw, tap the ammo row to choose an item, and hold the direction buttons to steer. During a surf run you can also hold either half of the water to turn. Landscape gives the widest view.

## Scoring

* Hit a tourist for **100**. Think polo shirts, cameras and a sweater tied around the neck. Every five consecutive tourist hits adds **250**. A local hit costs **200** and ends the streak.
* Swipe a tray once to get three clam cakes, a lobster or both. Watch for the prompt. Papers refill during the run and when all four slots are empty.
* Each gold ring gives **250**. Match the white line with the ring on the top gauge. Dunkin’ Donuts coffee gives a speed boost, chouriço doubles the next ring, and every third Awful Awful pickup gives a free fourth throw.
* At Easton’s Beach, navigate ten gates. At Sachuest, try fifteen with stronger drift. Keep the marker in the green when the flags pass the board. Clean turns, streaks and the harder course pay more. Going off the edge causes a wipeout.

## Project files

The [six mockups](mockups/index.html) capture the design process. The [reference notes](mockups/notes.md) cover 1983 Newport and the [art prompts](mockups/prompts.md) document the image generation. The game uses a 640 × 360 canvas, a projected street with layered sprites, and synthesized Web Audio. The images in [assets/game](assets/game) include the sprite sheets and scenery. Menu artwork is in [mockups/pixel](mockups/pixel). Fonts and licenses are in [mockups/type](mockups/type).

## Optional development tools

Use Node.js 22.12 or newer and run `npm ci`. Run `npm run build` to regenerate the single-file edition after changing the source. The builder uses Sharp to compress the embedded artwork. To run the browser checks, install Chromium with `npx playwright install chromium` or set `CHROMIUM_PATH` to a compatible local executable, then run `npm test`. The checks cover both editions, all three rides, scoring, restocking, both surf courses and emulated touch controls.
