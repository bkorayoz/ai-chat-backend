import fs from 'fs';
import path from 'path';
import { createLogger } from '@/core/logger';
import { clamp } from '@/core/utils';
import { FEATURE_FLAG_DEFAULTS } from './featureFlag.defaults';
import { FeatureFlagKey, FeatureFlagSchema, FeatureFlagSnapshot } from './featureFlag.types';

const logger = createLogger('FeatureFlagService');
const FEATURE_FLAGS_PATH = path.resolve(process.cwd(), 'feature-flags.json');

/**
 * Singleton service that manages runtime-configurable feature flags.
 * Priority: hardcoded defaults < environment variables < feature-flags.json
 */
export class FeatureFlagService {
  private static instance: FeatureFlagService | null = null;
  private flags: FeatureFlagSchema;

  private constructor() {
    this.flags = { ...FEATURE_FLAG_DEFAULTS };
    this.loadFlags();
  }

  static getInstance(): FeatureFlagService {
    if (!FeatureFlagService.instance) {
      FeatureFlagService.instance = new FeatureFlagService();
    }
    return FeatureFlagService.instance;
  }

  /** For testing: reset singleton */
  static resetInstance(): void {
    FeatureFlagService.instance = null;
  }

  get<K extends FeatureFlagKey>(key: K): FeatureFlagSchema[K] {
    return this.flags[key];
  }

  getAll(): FeatureFlagSnapshot {
    return Object.freeze({ ...this.flags });
  }

  reload(): void {
    logger.info('Reloading feature flags');
    this.loadFlags();
    logger.info({ flags: this.flags }, 'Feature flags reloaded successfully');
  }

  private loadFlags(): void {
    // Start from defaults
    const merged: FeatureFlagSchema = { ...FEATURE_FLAG_DEFAULTS };

    // Layer 2: Environment variable overrides
    this.applyEnvOverrides(merged);

    // Layer 3: JSON file overrides (highest priority)
    this.applyJsonOverrides(merged);

    // Validate all values
    this.validateAndClamp(merged);

    this.flags = merged;
  }

  private applyEnvOverrides(flags: FeatureFlagSchema): void {
    const envMappings: Record<FeatureFlagKey, string | undefined> = {
      STREAMING_ENABLED: process.env.STREAMING_ENABLED,
      PAGINATION_LIMIT: process.env.PAGINATION_LIMIT,
      AI_TOOLS_ENABLED: process.env.AI_TOOLS_ENABLED,
      CHAT_HISTORY_ENABLED: process.env.CHAT_HISTORY_ENABLED,
      RATE_LIMIT_PER_MINUTE: process.env.RATE_LIMIT_PER_MINUTE,
      HISTORY_FALLBACK_LIMIT: process.env.HISTORY_FALLBACK_LIMIT,
    };

    for (const [key, value] of Object.entries(envMappings)) {
      if (value === undefined) continue;

      const flagKey = key as FeatureFlagKey;
      const parsed = this.parseValue(flagKey, value);
      if (parsed !== null) {
        (flags as unknown as Record<string, unknown>)[flagKey] = parsed;
        logger.debug({ flag: flagKey, value: parsed, source: 'env' }, 'Flag overridden by env');
      } else {
        logger.warn({ flag: flagKey, rawValue: value, source: 'env' }, 'Invalid env value, keeping default');
      }
    }
  }

  private applyJsonOverrides(flags: FeatureFlagSchema): void {
    if (!fs.existsSync(FEATURE_FLAGS_PATH)) {
      logger.debug('No feature-flags.json found, skipping JSON overrides');
      return;
    }

    try {
      const raw = fs.readFileSync(FEATURE_FLAGS_PATH, 'utf-8');
      const json = JSON.parse(raw);

      if (typeof json !== 'object' || json === null || Array.isArray(json)) {
        logger.warn('feature-flags.json is not a valid object, keeping current config');
        return;
      }

      for (const [key, value] of Object.entries(json)) {
        if (!(key in FEATURE_FLAG_DEFAULTS)) {
          logger.warn({ flag: key }, 'Unknown feature flag in JSON, skipping');
          continue;
        }

        const flagKey = key as FeatureFlagKey;
        const parsed = this.parseValue(flagKey, value);
        if (parsed !== null) {
          (flags as unknown as Record<string, unknown>)[flagKey] = parsed;
          logger.debug({ flag: flagKey, value: parsed, source: 'json' }, 'Flag overridden by JSON');
        } else {
          logger.warn(
            { flag: flagKey, rawValue: value, source: 'json' },
            'Invalid JSON value, keeping current value',
          );
        }
      }
    } catch (err) {
      logger.error({ err }, 'Failed to parse feature-flags.json, keeping last known good config');
    }
  }

  private parseValue(key: FeatureFlagKey, value: unknown): FeatureFlagSchema[FeatureFlagKey] | null {
    const expectedType = typeof FEATURE_FLAG_DEFAULTS[key];

    if (expectedType === 'boolean') {
      if (typeof value === 'boolean') return value;
      if (typeof value === 'string') {
        if (value.toLowerCase() === 'true') return true;
        if (value.toLowerCase() === 'false') return false;
      }
      return null;
    }

    if (expectedType === 'number') {
      if (typeof value === 'number' && !isNaN(value)) return value;
      if (typeof value === 'string') {
        const num = Number(value);
        if (!isNaN(num)) return num;
      }
      return null;
    }

    return null;
  }

  private validateAndClamp(flags: FeatureFlagSchema): void {
    // PAGINATION_LIMIT must be between 10 and 100
    if (flags.PAGINATION_LIMIT < 10 || flags.PAGINATION_LIMIT > 100) {
      logger.warn(
        { value: flags.PAGINATION_LIMIT, clamped: clamp(flags.PAGINATION_LIMIT, 10, 100) },
        'PAGINATION_LIMIT out of range (10-100), clamping',
      );
      flags.PAGINATION_LIMIT = clamp(flags.PAGINATION_LIMIT, 10, 100);
    }

    // RATE_LIMIT_PER_MINUTE must be positive
    if (flags.RATE_LIMIT_PER_MINUTE < 1) {
      logger.warn({ value: flags.RATE_LIMIT_PER_MINUTE }, 'RATE_LIMIT_PER_MINUTE must be positive, using default');
      flags.RATE_LIMIT_PER_MINUTE = FEATURE_FLAG_DEFAULTS.RATE_LIMIT_PER_MINUTE;
    }

    // HISTORY_FALLBACK_LIMIT must be positive
    if (flags.HISTORY_FALLBACK_LIMIT < 1) {
      logger.warn({ value: flags.HISTORY_FALLBACK_LIMIT }, 'HISTORY_FALLBACK_LIMIT must be positive, using default');
      flags.HISTORY_FALLBACK_LIMIT = FEATURE_FLAG_DEFAULTS.HISTORY_FALLBACK_LIMIT;
    }
  }
}
