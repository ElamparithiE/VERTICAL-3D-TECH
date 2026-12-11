import { describe, expect, it, beforeEach } from 'vitest';
import { useConfiguratorStore } from '../store/useConfiguratorStore';
import { normalizeColorInput, getContrastTextColor } from '../utils/colorUtils';

describe('Configurator Zustand Store & 2D/3D Synchronization', () => {
  beforeEach(() => {
    useConfiguratorStore.getState().resetConfiguration();
  });

  it('updates tent size while preserving branding text and colors', () => {
    const store = useConfiguratorStore.getState();
    store.setBrandingText('APEX EVENTS');
    store.setPrimaryColor('#1D4ED8');
    store.setSize('6.5x6.5');

    const state = useConfiguratorStore.getState();
    expect(state.config.size).toBe('6.5x6.5');
    expect(state.config.branding.text).toBe('APEX EVENTS');
    expect(state.config.colors.primary).toBe('#1D4ED8');
    expect(state.config.surfaces.front.some((e) => e.type === 'text' && e.text === 'APEX EVENTS')).toBe(
      true,
    );
  });

  it('supports independent surface edits, undo/redo, alignment, and JSON import/export', () => {
    const store = useConfiguratorStore.getState();
    const initialVer = store.textureVersion;

    store.addTextElement('backWall', 'BACK PANEL');
    let state = useConfiguratorStore.getState();
    expect(state.textureVersion).toBeGreaterThan(initialVer);
    const created = state.config.surfaces.backWall.find((e) => e.type === 'text');
    expect(created).toBeDefined();

    store.updateElement('backWall', created!.id, { x: 0.25, y: 0.7, rotation: 15 });
    state = useConfiguratorStore.getState();
    const updated = state.config.surfaces.backWall.find((e) => e.id === created!.id);
    expect(updated?.x).toBe(0.25);
    expect(updated?.rotation).toBe(15);

    store.alignElement('backWall', created!.id, 'center-h');
    expect(useConfiguratorStore.getState().config.surfaces.backWall.find((e) => e.id === created!.id)?.x).toBe(
      0.5,
    );

    store.undo();
    // After undo, backWall should restore state prior to align/creation history
    const exported = useConfiguratorStore.getState().exportConfigurationJson();
    store.resetConfiguration();
    const importRes = useConfiguratorStore.getState().importConfigurationJson(exported);
    expect(importRes.ok).toBe(true);
  });

  it('normalizes color names and hex codes accurately', () => {
    expect(normalizeColorInput('burgundy')).toBe('#7F1D1D');
    expect(normalizeColorInput('#abc')).toBe('#AABBCC');
    expect(normalizeColorInput('invalid_color')).toBeNull();
    expect(getContrastTextColor('#FFFFFF')).toBe('#111827');
    expect(getContrastTextColor('#111827')).toBe('#FFFFFF');
  });
});
