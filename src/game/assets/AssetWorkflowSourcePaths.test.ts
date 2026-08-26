import { describe, expect, it } from 'vitest';
import atlasR04Source from '../../../tools/facility-tile-atlas/build_facility_tile_atlas_r04.py?raw';
import atlasR05Source from '../../../tools/facility-tile-atlas/build_facility_tile_atlas_r05.py?raw';
import atlasR06Source from '../../../tools/facility-tile-atlas/build_facility_tile_atlas_r06.py?raw';
import atlasR07Source from '../../../tools/facility-tile-atlas/build_facility_tile_atlas_r07.py?raw';
import atlasR08Source from '../../../tools/facility-tile-atlas/build_facility_tile_atlas_r08.py?raw';
import atlasR09Source from '../../../tools/facility-tile-atlas/build_facility_tile_atlas_r09.py?raw';
import atlasR10Source from '../../../tools/facility-tile-atlas/build_facility_tile_atlas_r10.py?raw';
import monitorMetaSource from '../../../tools/monitor-meta/build_monitor_meta_r01.py?raw';

const atlasSources = [
  atlasR04Source,
  atlasR05Source,
  atlasR06Source,
  atlasR07Source,
  atlasR08Source,
  atlasR09Source,
  atlasR10Source,
];

describe('repository asset workflow paths', () => {
  it('resolves Docs from inside the consolidated repository', () => {
    for (const source of [...atlasSources, monitorMetaSource]) {
      expect(source).toContain('DOCS_ROOT = REPO_ROOT / "LLM_Corpora_Docs"');
      expect(source).not.toContain('DOCS_ROOT = REPO_ROOT.parent / "LLM_Corpora_Docs"');
    }
  });

  it('reads facility atlas design authorities from the Docs source package', () => {
    for (let revision = 4; revision <= 10; revision += 1) {
      const suffix = revision.toString().padStart(2, '0');
      const source = atlasSources[revision - 4];

      expect(source).toContain(
        `DESIGN_ANCHOR_PATH = SOURCE_ROOT / "facility-tile-atlas-r${suffix}.design-anchor.md"`,
      );
      expect(source).toContain('DESIGN_ANCHOR_SOURCE_PATH = DESIGN_ANCHOR_PATH');
      expect(source).not.toContain('DESIGN_ANCHOR_SOURCE_PATH = SCRIPT_DIR');
      expect(source).not.toContain(
        'shutil.copyfile(DESIGN_ANCHOR_SOURCE_PATH, DESIGN_ANCHOR_PATH)',
      );
    }
  });

  it('writes the monitor review preview to the Docs review package', () => {
    expect(monitorMetaSource).toContain(
      'PREVIEW_PATH = DOCS_ROOT / "assets" / "work" / "review" / "runtime" / "monitor-meta-r01"',
    );
    expect(monitorMetaSource).not.toContain('PREVIEW_PATH = REPO_ROOT / "artifacts"');
  });
});
