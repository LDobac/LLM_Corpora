import { describe, expect, it } from 'vitest';
import bootSceneSource from '../scenes/BootScene.ts?raw';
import officeSceneSource from '../scenes/OfficeScene.ts?raw';
import officeRuntimeSource from '../game/runtime/OfficeGameRuntime.ts?raw';
import gameSimulationSource from '../game/domain/GameSimulation.ts?raw';
import researchOverlaySource from '../ui/ResearchOverlayPresentation.ts?raw';
import researchNodeButtonSource from '../ui/ResearchNodeButton.ts?raw';
import windowLightSource from '../scenes/WindowMorningLightPresentation.ts?raw';
import buttonSource from '../ui/Button.ts?raw';
import customerFeedSource from '../ui/CustomerSocialFeed.ts?raw';
import dockButtonSource from '../ui/DockButton.ts?raw';
import workspaceActionButtonSource from '../ui/WorkspaceActionButton.ts?raw';
import bridgeBayVisualStateSource from '../game/assets/BridgeBayVisualState.ts?raw';
import customerOperationsSource from '../game/domain/CustomerOperations.ts?raw';
import economySource from '../game/domain/Economy.ts?raw';
import modelGraphSource from '../game/domain/ModelGraph.ts?raw';
import serverOperationsSource from '../game/domain/ServerOperations.ts?raw';
import modelBlockVisualSource from '../ui/ModelBlockVisualPresentation.ts?raw';
import modelGraphWorkspaceSource from '../ui/ModelGraphWorkspacePresentation.ts?raw';
import mainMenuSceneSource from '../scenes/MainMenuScene.ts?raw';
import uiSceneSource from '../scenes/UIScene.ts?raw';
import officeVisualProjectionSource from '../scenes/OfficeVisualProjection.ts?raw';
import facilitiesSource from '../game/domain/Facilities.ts?raw';
import workforceSource from '../game/domain/Workforce.ts?raw';
import researchSource from '../game/domain/Research.ts?raw';
import tutorialOverlaySource from '../ui/TutorialOverlayPresentation.ts?raw';
import customerDemandSource from '../game/domain/DemandEvents.ts?raw';
import gameTimeSource from '../game/domain/GameTime.ts?raw';
import promotionCampaignSource from '../game/domain/PromotionCampaign.ts?raw';
import researchRewardSource from '../game/runtime/ResearchRewardPresentation.ts?raw';

/**
 * Narrow source-level guards for known architectural regressions. Observable
 * behavior and reference integrity remain covered by adjacent unit tests.
 */
describe('hardcoding architecture boundaries', () => {
  it('keeps content-specific ids and visual keys out of scene and UI decisions', () => {
    expect(bootSceneSource).not.toContain('founder-kang-dohyeon');
    expect(officeSceneSource).not.toMatch(/visualKey\s*[!=]==?\s*['"]research-seat['"]/);
    expect(windowLightSource).not.toMatch(/facilityVisualKey\s*[!=]==?\s*['"]home['"]/);
    expect(researchOverlaySource).not.toContain('SINGULARITY_RESEARCH_ID');
    expect(researchOverlaySource).not.toMatch(/node\.id\s*[!=]==?\s*['"]singularity['"]/);
    expect(researchNodeButtonSource).not.toMatch(/node\.id\s*[!=]==?\s*['"]singularity['"]/);
    expect(gameSimulationSource).not.toContain('SINGULARITY_RESEARCH_ID');
    expect(bridgeBayVisualStateSource).not.toMatch(/visualKey\s*[!=]==?\s*['"]research-seat['"]/);
    expect(windowLightSource).not.toMatch(/['"]rear-window-y-(?:left|right)['"]/);
    expect(customerOperationsSource).not.toContain("'general-customers'");
    expect(modelGraphWorkspaceSource).not.toMatch(/['"](?:input-representation|core-architecture|output-generation)['"]/);
    expect(modelBlockVisualSource).not.toContain('mainFallback');
    expect(officeVisualProjectionSource).not.toContain('visualKey: server.definitionId');
    expect(officeRuntimeSource).not.toMatch(/productId:\s*['"]small['"]\s*\|\s*['"]medium['"]\s*\|\s*['"]large['"]/);
    expect(officeRuntimeSource).not.toMatch(/weekday\s*===\s*['"]friday['"][^;\n]*day\s*<=\s*7/);
    expect(tutorialOverlaySource).not.toContain("?? ''");
  });

  it('does not restore production presentation data with runtime fallback literals', () => {
    expect(officeRuntimeSource).not.toContain("selectorIcon ?? 'city-office'");
    expect(officeRuntimeSource).not.toMatch(/render:\s*itemDefinition\.render\s*\?\?/);
    expect(officeRuntimeSource).not.toMatch(/placementPolicy\s*\?\?\s*['"]player-managed['"]/);
    expect(officeSceneSource).not.toMatch(/footprint\s*\?\?\s*\{\s*width:\s*1,\s*height:\s*1\s*\}/);
    expect(officeSceneSource).not.toMatch(/render\??\.height\s*\?\?\s*20/);
    expect(serverOperationsSource).not.toMatch(/(?:capacityPerDay|monthlyElectricity|requiredU)\s*\?\?\s*0/);
    expect(economySource).not.toMatch(/monthlyRent\s*\?\?\s*0/);
    expect(modelGraphSource).not.toMatch(/enhancementStatsById[^;\n]*\?\?\s*zeroStats\(\)/);
    expect(facilitiesSource).not.toContain('readonly placementPolicy?: PlacementPolicy');
    expect(workforceSource).not.toContain('readonly displayName?: string');
    expect(workforceSource).not.toContain('readonly appearanceProfileId?: string');
    expect(workforceSource).not.toMatch(/footprint\s*===\s*undefined\)\s*return\s*\[origin\]/);
    expect(researchSource).not.toContain('readonly label?: string');
    expect(researchSource).not.toMatch(/label\s*\?\?\s*definition\.id/);
    expect(researchOverlaySource).not.toMatch(/prerequisite\?\.label\s*\?\?/);
    expect(gameSimulationSource).not.toMatch(/readonly\s+(?:customerCatalog|demandEventCatalog|modelBlockCatalog|modelOperationsCatalog|promotionCampaignCatalog|companyContractCatalog)\?:/);
    expect(economySource).not.toMatch(/(?:\*|\/|%)\s*12\b/);
    expect(customerDemandSource).not.toMatch(/demandMultiplier\s*\?\?\s*1/);
    expect(customerOperationsSource).not.toMatch(/demandMultiplier\s*\?\?\s*1/);
    expect(gameTimeSource).not.toMatch(/createInitialGameTime\(speed:\s*GameSpeed\s*=\s*1\)/);
    expect(promotionCampaignSource).not.toMatch(/activeCampaign\s*===\s*null\s*\?\s*0\s*:/);
    expect(workforceSource).not.toMatch(/command\.researcherId\s*===\s*['"]founder['"]/);
    expect(workforceSource).not.toMatch(/seat\?\.definition[^\n]+return total/);
    expect(researchRewardSource).not.toMatch(/changes\s*===\s*undefined\s*\?\s*\[\]/);
    expect(officeSceneSource).not.toContain('alpha: 0.82');
    expect(uiSceneSource).not.toContain('.setScale(0.76)');
    expect(officeSceneSource).not.toMatch(/target\.x\s*\+\s*26/);
    expect(officeSceneSource).not.toMatch(/target\.y\s*-\s*12/);
    expect(officeSceneSource).not.toMatch(/scaleX\s*\*\s*0\.14/);
    expect(officeSceneSource).not.toMatch(/scaleY\s*\*\s*1\.18/);
  });

  it('does not duplicate the shared font-family literal in its consumers', () => {
    for (const source of [
      bootSceneSource,
      officeSceneSource,
      researchNodeButtonSource,
      buttonSource,
      customerFeedSource,
      dockButtonSource,
      workspaceActionButtonSource,
    ]) {
      expect(source).not.toContain("fontFamily: 'system-ui, sans-serif'");
    }
  });

  it('keeps player-facing Korean copy out of coordinating scenes and runtimes', () => {
    for (const source of [bootSceneSource, mainMenuSceneSource, officeSceneSource, uiSceneSource, officeRuntimeSource]) {
      expect(source).not.toMatch(/[가-힣]/);
    }
  });
});
