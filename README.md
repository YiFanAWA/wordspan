# Wordspan — a bridge built of words

[![make.fun · u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/YiFanAWA/wordspan/rank.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/YiFanAWA/wordspan/reward.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

Spell words from your 7 letter tiles. Each letter lays one plank of a bridge
across the river. Cross 28 planks in 8 words, or the river wins.

## The twist

Every word must share a letter with the word before it. That shared letter is
the **joint** that bolts the new planks to the old ones. The first word can be
anything; after that, no joint, no planks.

## Rules

- Spell a word of 3 or more letters, from the tiles in your hand.
- Each letter lays 1 plank. Cross 28 planks in 8 words.
- Long words (+2), rare letters Q Z X J (+3), and a double joint (+2) earn
  bonus points.
- Stuck? NEW LETTERS swaps your whole hand — 2 per game.

## Controls

- Click tiles or type letters to build a word.
- Enter (or LAY THE WORD) lays the word as planks.
- Backspace takes a letter back. R draws fresh letters. Space starts / restarts.

## Play it

```
node serve.ts
```

Then open http://localhost:8080 in a desktop browser.
