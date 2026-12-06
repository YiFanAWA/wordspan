// WORDSPAN — hand-in script.
//
// This file carries the finished game to the hand-in folder. It works in
// three moves, and knows nothing about the game itself:
//
//   1. It finds the repository (the folder this file sits in) and the
//      hand-in folder: MAKEFUN_OUTPUT_DIR when the caller sets it, and
//      /output otherwise, which is where the grader looks.
//   2. It mirrors game/ and screenshots/ from the repository into that
//      folder, starting from an empty folder so no stale file from an
//      earlier run can sneak into the hand-in.
//   3. It asks the kit's dossier library to describe the hand-in folder
//      and writes that description as dossier.json.
//
// Run it with plain `node main.ts` (Node 22+, no flags, no install). The
// dossier it writes has to be byte-identical to the one the bounty's
// scorer rebuilds from the same folder with the same library, so the
// limits below are the bounty's own: the text cap, the screenshot caps
// and the game caps from the competition's gate.

import { copyFileSync, existsSync, mkdirSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath as urlToPath } from 'node:url';
import { buildDossier, GAME_PATH_MAX_BYTES } from './vendor/makefun-game.ts';

// The dossier limits the gate hands to buildDossier.
const DOSSIER_LIMITS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: GAME_PATH_MAX_BYTES,
};

// The folders this entry hands in, mirrored in this order.
const HANDED_IN = ['game', 'screenshots'];

// The repository is the folder this file lives in; the hand-in folder is
// the caller's override when set, /output otherwise.
const repoFolder = urlToPath(new URL('.', import.meta.url));
const handinFolder = resolve(process.env.MAKEFUN_OUTPUT_DIR ?? '/output');

// Copy one folder tree into another, file by file. Directories are
// recreated, regular files are copied byte for byte, and anything else —
// a link, a socket, anything the gate would refuse — stops the hand-in
// with a plain error instead of being silently carried over. Returns how
// many files were copied and how many bytes they hold.
function mirrorTree(fromFolder: string, toFolder: string): { copied: number; copiedBytes: number } {
  mkdirSync(toFolder, { recursive: true });
  let copied = 0;
  let copiedBytes = 0;
  for (const item of readdirSync(fromFolder, { withFileTypes: true })) {
    const from = join(fromFolder, item.name);
    const to = join(toFolder, item.name);
    if (item.isDirectory()) {
      const inner = mirrorTree(from, to);
      copied += inner.copied;
      copiedBytes += inner.copiedBytes;
    } else if (item.isFile()) {
      copyFileSync(from, to);
      copied += 1;
      copiedBytes += statSync(from).size;
    } else {
      throw new Error(`hand-in refused: ${from} is neither a file nor a directory`);
    }
  }
  return { copied, copiedBytes };
}

function handIn(): void {
  // Start from an empty hand-in folder: a leftover from an earlier run
  // would be described by the dossier as if it belonged to this entry.
  // Clear only the entries inside the folder, never the folder itself:
  // on the grader the folder is a mount point the program may not remove.
  mkdirSync(handinFolder, { recursive: true });
  for (const entry of readdirSync(handinFolder)) {
    rmSync(join(handinFolder, entry), { recursive: true, force: true });
  }

  let totalFiles = 0;
  let totalBytes = 0;
  for (const folder of HANDED_IN) {
    const source = join(repoFolder, folder);
    if (!existsSync(source)) {
      throw new Error(`hand-in refused: ${source} is missing, so there is nothing to hand in`);
    }
    const mirrored = mirrorTree(source, join(handinFolder, folder));
    totalFiles += mirrored.copied;
    totalBytes += mirrored.copiedBytes;
  }

  // The dossier is built from the hand-in folder, not the repository:
  // it must describe exactly what is handed in, nothing more.
  const dossier = buildDossier(handinFolder, DOSSIER_LIMITS);
  writeFileSync(join(handinFolder, 'dossier.json'), dossier);

  console.log(
    `handed in ${totalFiles} files (${totalBytes} bytes) to ${handinFolder}; ` +
      `dossier.json is ${dossier.length} bytes`,
  );
}

handIn();
