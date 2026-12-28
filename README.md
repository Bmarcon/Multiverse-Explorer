# Multiverse Explorer

An offline, top-down pixel-art RPG for Android and Windows. Every number opens a world.

Somebody stepped into your garage, killed your dog, and vanished. You build a portal gun and go after him. Finding him depends as much on the people you meet as on the weapons you make.

| | |
| --- | --- |
| ![Seed 3, a snowbound village](docs/shots/snow.jpg) | ![Seed 1008, a town on a reef](docs/shots/reef.jpg) |
| ![Seed 1003, honey and flowers](docs/shots/bloom.jpg) | ![Seed 7, a circus in the autumn woods](docs/shots/lantern.jpg) |

## Playing it

| Where | How |
| --- | --- |
| Android 8 or newer | Copy `MultiverseExplorer-1.8.0.apk` to the phone, open it, and allow installing from that source when Android asks. |
| Windows 10 or 11 | Unzip `MultiverseExplorer-1.8.0-windows.zip` and open `Multiverse Explorer.exe`. The game is not signed, so Windows may warn you: choose "More info", then "Run anyway". |

Neither version uses the internet. The Android app does not even hold the permission for it.

## Controls

| | Keyboard and mouse | Controller | Touch |
| --- | --- | --- | --- |
| Move | WASD or arrows | Left stick | Left thumb, anywhere on that side |
| Light attack | J or left click | X | Hit |
| Heavy attack (hold to charge) | K or right click | Y | Heavy |
| Weapon special | L, Q or middle click | RB | Special |
| Roll, or hold to sprint | Space | B | Roll |
| Forcefield | Shift | LT | Field |
| Use item, or a field tool | F | RT | Item |
| Swap weapon (hold to put it away) | X | LB | Swap |
| Talk, open, use | E | A | Amber button |
| Portal gun: go home, or dial another world | R | L3 | Portal button |
| Portal gun in a fight, once fitted: tap to step, hold to fold | V | LT + X | Rift |
| Ask your companion for help | C | D-pad, any direction | Their picture |
| Notebook, map | Tab, M | Start, Back | Buttons at the top |
| Photo mode | P | On the map page | On the map page |

Raise the forcefield just before a blow lands and it costs almost nothing, and staggers whoever swung.

Away from home the portal gun fires a doorway onto the ground in front of you. Walk through it to go, or walk away and it closes.

Once a few towns have their lights back there’s something on the garage wall to join them up with. The Citadel has two more doors than it used to. The names on Ott’s board wait for as long as you like.

Linnet Rule’s surveys lead to one last drawing, the Door Wedge. With it, the dial can leave a door ajar on any world you’ve been to, and a ring of that world’s rules spills out where you’re standing. The dial says what each number’s good for before you open it. Everybody in the ring goes by its rules, and that includes you.

The rack on the garage wall has cards with two numbers on. Walk from one to the other, a digit at a time. Doing things in a world charges the gun for the next step. You can call it in from anywhere and go home, and you’ll leave half of what you found behind.

A few numbers won’t settle. They’ve all got a rule of their own, and the game won’t tell you what it is.

Something you can’t get into yet goes on your map, and in the journal under *To come back for*. Linnet Rule, at the desk in the Citadel, knows who draws up the tools. Pick one in the bag to put it on the item button. The garage’s front door goes out to the yard.

Any world will make a postcard of itself, from the map page. Whoever you send it to can dial the number and be standing in the same place.

The bag and the shelves have a Sort button. On the shelves, press something once to read about it and again to move it. A door back to a world opens where you left it, unless you lost a fight there. The case, the bench and the shops show a weapon beside the one in your hand. The creatures page in the notebook fills in as you fight them, or as Juno reads them.

Every menu can be used from a controller, including the ones you write in: it gets letters to choose from. Photo mode hides everything but the picture and holds the moment still. Take the picture with your device’s own screenshot.

## Building it

Needs Node 22 or newer.

```
npm install
npm run build        # dist/, the game as a web page
npm run dev          # the same, on a local server
npm run android      # release/*.apk (needs a JDK, Gradle and the Android SDK, platform 35)
node tools/page.mjs   # release/page, a copy to put on a website
npm run windows      # release/*.zip (works from any system; downloads Electron once)
```

Tests:

```
npm run check        # types
npm test             # world generation, saves, items, people, quests, fights, dungeons, written content, what places remember, and shutting the game in the middle of things
SOAK=40 node --test tests/soak.test.ts   # forty careless players at random, instead of six
npm run e2e          # plays it in a browser: all three endings, every strange place, phones, a folding phone
npm run e2e -- only=story            # just the jobs with this in their name
npm run e2e -- jobs=1                # one browser at a time, for a small or busy computer. MVX_JOBS=1 does the same for any one script
node tests/e2e/recovery.mjs          # an old browser engine, a full disk, a failed restore, a picture that will not load
node tests/e2e/touch.mjs             # presses everything with a finger on six screens, and looks for spills and loops
node tests/e2e/fit.mjs               # nothing on the playing screen lies on anything else, on nineteen screens, in either hand
node tests/e2e/lights.mjs             # lit towns, the Citadel’s halls, a named bounty and an evening in, on a forty-day save
node tests/e2e/depth.mjs             # the desk, the tools, what’s shut, the undergrounds and the yard. shots=DIR keeps pictures
node tests/e2e/strange.mjs           # the strange places with real keys, and what they do left ajar. Name one to play just that
node tests/e2e/real.mjs              # the garage fight, tasks and lights, using only real buttons
node tests/e2e/fights.mjs            # fights every boss fairly and reports how it went
node tests/e2e/apk.mjs               # plays the files inside the finished Android package
node tests/e2e/frame.mjs             # plays the web copy inside an ordinary frame and a strict one
xvfb-run -a node tests/e2e/desktop.mjs   # runs the desktop shell, saves, quits, and comes back
```

A browser test that fails says where the game had got to: the seed, the act, the objective, what was open and the last few errors. Nothing is run a second time to make it pass, so a failure is always in the report.

`tests/fixtures/worlds-1.1.0.json` is what every world looked like in 1.1.0. The tests stop if it is missing, and nothing here will make a new one.

The browser tests use the Playwright version pinned in `package.json`. After `npm install`, run `npx playwright install chromium` once to download its browser.

`android/sideload.jks` signs the Android build so that a new version can be installed over an old one. It is in this repository, so it proves nothing about who made a build. Use your own private key before publishing to a store.

## Where things are

| | |
| --- | --- |
| `src/engine` | Drawing, input, sound (all of it synthesised), saving, seeded random numbers |
| `src/world` | A number goes in; a map, its people, and their quarrels come out. The same number always gives the same world |
| `src/content` | What there is and what people say: items, weapons, enemies, relics, voices, events, companions' stories |
| `src/game` | Fighting, talking, quests, dungeons, events, relighting, what places remember (`deeds.ts`, `echoes.ts`), the garage (`home.ts`), companions (`aid.ts`, `company.ts`), the portal gun (`gun.ts`), worlds that break the rules (`rare/`), wires between towns (`lines.ts`), surveys, sealed places, the yard, versions of landmarks and what beats what (`surveys.ts`, `sealed.ts`, `yard.ts`, `variants.ts`, `match.ts`), doors left ajar (`wedge.ts`, `ground.ts`, `leaks.ts`), what comes out of them (`pocket.ts`, `lodgers.ts`), routes (`route.ts`) and what towns tell each other (`ideas.ts`) |
| `src/story` | The main story, from the garage to the three endings, the mysteries (`mysteries/`), what towns do once their lights are on (`lives/`), the two halls at the Citadel (`square/`), the named bounties (`hunts/`), and some numbers that aren’t like other numbers (`secret/`) |
| `src/ui` | Menus, conversation, touch controls |
| `art/raw`, `tools/pack.py` | The original pictures and the script that packs them |
| `android`, `desktop` | The two shells around the game |
| `docs/DESIGN.md` | The design, including the whole story. It gives everything away |
| `docs/updates` | What each update set out to do, and what it did. `SPOILERS-2.md` and `SPOILERS-3.md` are what they say they are |

Pictures were made with PixelLab. The font is Jersey 15, under the SIL Open Font License (`web/fonts`). The small lettering in the world itself, and the frames round the menus, are drawn by hand in `src/engine/glyphs.ts` and `tools/frames.py`.
