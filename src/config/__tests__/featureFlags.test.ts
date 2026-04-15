import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import fs from 'fs';
import { FeatureFlagService } from '../featureFlags';
import { FEATURE_FLAG_DEFAULTS } from '../featureFlag.defaults';

describe('FeatureFlagService', () => {
  beforeEach(() => {
    FeatureFlagService.resetInstance();
    vi.restoreAllMocks();
  });

  afterEach(() => {
    FeatureFlagService.resetInstance();
  });

  it('should return default values when no overrides exist', () => {
    vi.spyOn(fs, 'existsSync').mockReturnValue(false);
    const service = FeatureFlagService.getInstance();
    const flags = service.getAll();

    expect(flags.STREAMING_ENABLED).toBe(FEATURE_FLAG_DEFAULTS.STREAMING_ENABLED);
    expect(flags.PAGINATION_LIMIT).toBe(FEATURE_FLAG_DEFAULTS.PAGINATION_LIMIT);
    expect(flags.AI_TOOLS_ENABLED).toBe(FEATURE_FLAG_DEFAULTS.AI_TOOLS_ENABLED);
    expect(flags.CHAT_HISTORY_ENABLED).toBe(FEATURE_FLAG_DEFAULTS.CHAT_HISTORY_ENABLED);
    expect(flags.RATE_LIMIT_PER_MINUTE).toBe(FEATURE_FLAG_DEFAULTS.RATE_LIMIT_PER_MINUTE);
    expect(flags.HISTORY_FALLBACK_LIMIT).toBe(FEATURE_FLAG_DEFAULTS.HISTORY_FALLBACK_LIMIT);
  });

  it('should override defaults with environment variables', () => {
    process.env.STREAMING_ENABLED = 'false';
    process.env.PAGINATION_LIMIT = '50';
    vi.spyOn(fs, 'existsSync').mockReturnValue(false);

    const service = FeatureFlagService.getInstance();

    expect(service.get('STREAMING_ENABLED')).toBe(false);
    expect(service.get('PAGINATION_LIMIT')).toBe(50);

    delete process.env.STREAMING_ENABLED;
    delete process.env.PAGINATION_LIMIT;
  });

  it('should override env with JSON file (highest priority)', () => {
    process.env.PAGINATION_LIMIT = '30';
    vi.spyOn(fs, 'existsSync').mockReturnValue(true);
    vi.spyOn(fs, 'readFileSync').mockReturnValue(
      JSON.stringify({ PAGINATION_LIMIT: 75 }),
    );

    const service = FeatureFlagService.getInstance();
    expect(service.get('PAGINATION_LIMIT')).toBe(75);

    delete process.env.PAGINATION_LIMIT;
  });

  it('should clamp PAGINATION_LIMIT to valid range (10-100)', () => {
    vi.spyOn(fs, 'existsSync').mockReturnValue(true);
    vi.spyOn(fs, 'readFileSync').mockReturnValue(
      JSON.stringify({ PAGINATION_LIMIT: 500 }),
    );

    const service = FeatureFlagService.getInstance();
    expect(service.get('PAGINATION_LIMIT')).toBe(100);
  });

  it('should clamp PAGINATION_LIMIT minimum to 10', () => {
    vi.spyOn(fs, 'existsSync').mockReturnValue(true);
    vi.spyOn(fs, 'readFileSync').mockReturnValue(
      JSON.stringify({ PAGINATION_LIMIT: 3 }),
    );

    const service = FeatureFlagService.getInstance();
    expect(service.get('PAGINATION_LIMIT')).toBe(10);
  });

  it('should keep last known good config on malformed JSON', () => {
    vi.spyOn(fs, 'existsSync').mockReturnValue(true);
    vi.spyOn(fs, 'readFileSync').mockReturnValue('{ invalid json }}}');

    const service = FeatureFlagService.getInstance();
    // Should fall back to defaults
    expect(service.get('PAGINATION_LIMIT')).toBe(FEATURE_FLAG_DEFAULTS.PAGINATION_LIMIT);
  });

  it('should skip unknown flags in JSON file', () => {
    vi.spyOn(fs, 'existsSync').mockReturnValue(true);
    vi.spyOn(fs, 'readFileSync').mockReturnValue(
      JSON.stringify({ UNKNOWN_FLAG: true, PAGINATION_LIMIT: 30 }),
    );

    const service = FeatureFlagService.getInstance();
    expect(service.get('PAGINATION_LIMIT')).toBe(30);
  });

  it('should reload flags when reload() is called', () => {
    vi.spyOn(fs, 'existsSync').mockReturnValue(true);
    const readSpy = vi.spyOn(fs, 'readFileSync');

    readSpy.mockReturnValue(JSON.stringify({ STREAMING_ENABLED: false }));
    const service = FeatureFlagService.getInstance();
    expect(service.get('STREAMING_ENABLED')).toBe(false);

    readSpy.mockReturnValue(JSON.stringify({ STREAMING_ENABLED: true }));
    service.reload();
    expect(service.get('STREAMING_ENABLED')).toBe(true);
  });

  it('should return frozen snapshot from getAll()', () => {
    vi.spyOn(fs, 'existsSync').mockReturnValue(false);
    const service = FeatureFlagService.getInstance();
    const snapshot = service.getAll();

    expect(() => {
      (snapshot as Record<string, unknown>).STREAMING_ENABLED = false;
    }).toThrow();
  });

  it('should be a singleton', () => {
    vi.spyOn(fs, 'existsSync').mockReturnValue(false);
    const a = FeatureFlagService.getInstance();
    const b = FeatureFlagService.getInstance();
    expect(a).toBe(b);
  });

  it('should fallback invalid boolean env to default', () => {
    process.env.STREAMING_ENABLED = 'not-a-boolean';
    vi.spyOn(fs, 'existsSync').mockReturnValue(false);

    const service = FeatureFlagService.getInstance();
    expect(service.get('STREAMING_ENABLED')).toBe(FEATURE_FLAG_DEFAULTS.STREAMING_ENABLED);

    delete process.env.STREAMING_ENABLED;
  });
});
