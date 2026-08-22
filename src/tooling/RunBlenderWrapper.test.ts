import { describe, expect, it } from 'vitest';

interface DirectoryEntry {
  readonly name: string;
  isDirectory(): boolean;
}

interface FileSystemModule {
  existsSync(path: string): boolean;
  mkdtempSync(prefix: string): string;
  readdirSync(path: string, options: { readonly withFileTypes: true }): DirectoryEntry[];
  rmSync(path: string, options: { readonly recursive: true; readonly force: true }): void;
  writeFileSync(path: string, contents: string, encoding: 'utf8'): void;
}

interface SpawnResult {
  readonly error?: { readonly message: string };
  readonly status: number | null;
  readonly stderr: string;
  readonly stdout: string;
}

interface ChildProcessModule {
  spawnSync(
    command: string,
    arguments_: readonly string[],
    options: {
      readonly cwd: string;
      readonly encoding: 'utf8';
      readonly env: Readonly<Record<string, string | undefined>>;
    },
  ): SpawnResult;
}

interface PathModule {
  join(...parts: readonly string[]): string;
}

const runtimeProcess = (globalThis as typeof globalThis & {
  readonly process?: {
    readonly cwd: () => string;
    readonly env: Readonly<Record<string, string | undefined>>;
    readonly getBuiltinModule?: (name: string) => unknown;
    readonly platform: string;
  };
}).process;
if (runtimeProcess?.getBuiltinModule === undefined) {
  throw new Error('Blender wrapper tests require a Node.js Vitest environment.');
}

const fileSystem = runtimeProcess.getBuiltinModule('node:fs') as FileSystemModule;
const childProcess = runtimeProcess.getBuiltinModule('node:child_process') as ChildProcessModule;
const { tmpdir } = runtimeProcess.getBuiltinModule('node:os') as { readonly tmpdir: () => string };
const path = runtimeProcess.getBuiltinModule('node:path') as PathModule;

function topLevelDirectories(root: string): string[] {
  return fileSystem.readdirSync(root, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .sort();
}

describe('Windows Blender execution wrapper', () => {
  it('keeps Blender thumbnail cache roots out of the repository', () => {
    const repositoryRoot = runtimeProcess.cwd();
    const thumbnailCacheRoots = topLevelDirectories(repositoryRoot).filter((directory) =>
      fileSystem.existsSync(path.join(repositoryRoot, directory, '.thumbnails')),
    );

    expect(thumbnailCacheRoots).toEqual([]);
  });

  it.runIf(runtimeProcess.platform === 'win32')(
    'runs Blender from its isolated cache instead of the repository root',
    () => {
      const repositoryRoot = runtimeProcess.cwd();
      const wrapperPath = path.join(repositoryRoot, 'tools', 'run-blender.ps1');
      const fixtureRoot = fileSystem.mkdtempSync(path.join(tmpdir(), 'run-blender-wrapper-test-'));
      const fakeBlenderPath = path.join(fixtureRoot, 'fake-blender.ps1');
      const dummyScriptPath = path.join(fixtureRoot, 'dummy.py');
      const markerName = `simulated-corrupt-home-${fixtureRoot.split(/[\\/]/).at(-1) ?? 'fixture'}`;
      const directoriesBefore = topLevelDirectories(repositoryRoot);

      fileSystem.writeFileSync(dummyScriptPath, '# Blender test fixture\n', 'utf8');
      fileSystem.writeFileSync(
        fakeBlenderPath,
        [
          `$pollutionRoot = Join-Path (Get-Location).Path '${markerName}'`,
          "$pollution = Join-Path $pollutionRoot '.thumbnails\\fail\\blender'",
          'New-Item -ItemType Directory -Force -Path $pollution | Out-Null',
          '$observation = [ordered]@{',
          "  marker = 'BLENDER_WRAPPER_OBSERVATION'",
          '  currentDirectory = (Get-Location).Path',
          '  home = $env:HOME',
          '  xdgCacheHome = $env:XDG_CACHE_HOME',
          '}',
          'Remove-Item -LiteralPath $pollutionRoot -Recurse -Force',
          '$observation | ConvertTo-Json -Compress',
          'exit 0',
        ].join('\n'),
        'utf8',
      );

      try {
        const result = childProcess.spawnSync(
          'pwsh.exe',
          [
            '-NoLogo',
            '-NoProfile',
            '-File',
            wrapperPath,
            '-ScriptPath',
            dummyScriptPath,
            '-BlenderExecutable',
            fakeBlenderPath,
          ],
          {
            cwd: repositoryRoot,
            encoding: 'utf8',
            env: runtimeProcess.env,
          },
        );

        expect(result.error?.message).toBeUndefined();
        expect(result.status, result.stderr).toBe(0);
        const observationLine = result.stdout
          .split(/\r?\n/)
          .find((line) => line.includes('BLENDER_WRAPPER_OBSERVATION'));
        expect(observationLine).toBeDefined();
        const observation = JSON.parse(observationLine ?? '{}') as {
          readonly currentDirectory?: string;
          readonly home?: string;
          readonly xdgCacheHome?: string;
        };

        expect(observation.currentDirectory).not.toBe(repositoryRoot);
        expect(observation.currentDirectory).toBe(observation.home);
        expect(observation.currentDirectory).toBe(observation.xdgCacheHome);
        expect(topLevelDirectories(repositoryRoot)).toEqual(directoriesBefore);
      } finally {
        fileSystem.rmSync(fixtureRoot, { recursive: true, force: true });
      }
    },
  );
});
