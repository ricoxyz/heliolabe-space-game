import { cpSync, existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const repoRoot = dirname(fileURLToPath(import.meta.url));
const outputRoot = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

const SUBMISSION_CAPS: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function prepareOutputTree(sourceDir: string, targetDir: string): void {
  mkdirSync(targetDir, { recursive: true });
  const gameDest = join(targetDir, 'game');
  const shotsDest = join(targetDir, 'screenshots');
  rmSync(gameDest, { recursive: true, force: true });
  rmSync(shotsDest, { recursive: true, force: true });
  cpSync(join(sourceDir, 'game'), gameDest, { recursive: true });
  mkdirSync(shotsDest, { recursive: true });
  const localShots = join(sourceDir, 'screenshots');
  if (existsSync(localShots)) {
    cpSync(localShots, shotsDest, { recursive: true });
  }
}

function runSubmissionPackager(): void {
  prepareOutputTree(repoRoot, outputRoot);
  try {
    const dossierBytes = buildDossier(outputRoot, SUBMISSION_CAPS);
    const outPath = join(outputRoot, 'dossier.json');
    writeFileSync(outPath, dossierBytes);
    const parsed = JSON.parse(Buffer.from(dossierBytes).toString('utf8')) as {
      schema?: string;
      images?: unknown[];
      text?: string;
    };
    const textBytes = Buffer.byteLength(parsed.text ?? '', 'utf8');
    console.log(
      `Packaged ${parsed.schema ?? 'dossier'}: ${parsed.images?.length ?? 0} images, text ${textBytes}/${SUBMISSION_CAPS.text_max_bytes} bytes`,
    );
  } catch (err) {
    if (err instanceof DossierError) {
      console.error(`Packager rejected entry (${err.limit ?? 'dossier'}): ${err.message}`);
      process.exitCode = 1;
      return;
    }
    throw err;
  }
}

runSubmissionPackager();
