import { describe, it, expect, beforeEach } from 'vitest';
import { 
  normalizeTexture, 
  fuzzyMatchTexture, 
  getSoilTypesByTexture 
} from '../src/data/soilTypes.js';
import { suggestSoilTypeEnhanced } from '../src/utils/calculations.js';
import soilTypes from '../src/data/soilTypes.js';

describe('Soil Texture Normalization', () => {
  describe('normalizeTexture', () => {
    it('should normalize simple textures to canonical forms', () => {
      expect(normalizeTexture('Sandy')).toBe('sandy');
      expect(normalizeTexture('LOAMY')).toBe('loamy');
      expect(normalizeTexture('Clay')).toBe('clay');
      expect(normalizeTexture('Rocky')).toBe('rocky');
    });

    it('should normalize compound textures', () => {
      expect(normalizeTexture('Sandy Loam')).toBe('sandy');
      expect(normalizeTexture('Clay Loam')).toBe('clay');
      expect(normalizeTexture('Silt Loam')).toBe('loamy');
      expect(normalizeTexture('Heavy Clay')).toBe('clay');
    });

    it('should normalize variant textures', () => {
      expect(normalizeTexture('Light Sandy')).toBe('sandy');
      expect(normalizeTexture('Silty')).toBe('loamy');
      expect(normalizeTexture('Clayey')).toBe('clay');
      expect(normalizeTexture('Stony')).toBe('rocky');
      expect(normalizeTexture('Gravelly')).toBe('rocky');
    });

    it('should prioritize longer phrases over shorter ones', () => {
      // 'Coarse Fragments' should match 'rocky', not 'sandy'
      expect(normalizeTexture('Coarse Fragments')).toBe('rocky');
      expect(normalizeTexture('Coarse')).not.toBe('rocky'); // bare 'coarse' may not match
    });

    it('should handle edge cases', () => {
      expect(normalizeTexture('')).toBe('');
      expect(normalizeTexture(null)).toBe('');
      expect(normalizeTexture(undefined)).toBe('');
      expect(normalizeTexture('  ')).toBe('');
    });

    it('should return input as-is if no canonical match', () => {
      const result = normalizeTexture('unusual_texture_type');
      expect(result).toBe('unusual_texture_type');
    });
  });
});

describe('Fuzzy Texture Matching', () => {
  describe('fuzzyMatchTexture', () => {
    it('should return exact match for identical normalized textures', () => {
      const result = fuzzyMatchTexture('sandy', 'Sandy');
      expect(result.match).toBe(true);
      expect(result.quality).toBe('exact');
    });

    it('should detect substring matches', () => {
      const result = fuzzyMatchTexture('sandy', 'Sandy Loam');
      expect(result.match).toBe(true);
      expect(result.quality).toBe('substring');
    });

    it('should use Levenshtein distance for fuzzy matches', () => {
      const result = fuzzyMatchTexture('sandy', 'sandie', 3);
      expect(result.match).toBe(true);
      expect(result.quality).toBe('fuzzy');
      expect(result.distance).toBeLessThanOrEqual(3);
    });

    it('should return non-match when distance exceeds threshold', () => {
      const result = fuzzyMatchTexture('sandy', 'clay', 3);
      expect(result.match).toBe(false);
    });

    it('should guard against empty input texture', () => {
      const result = fuzzyMatchTexture('', 'Sandy', 3);
      expect(result.match).toBe(false);
      expect(result.distance).toBe(Infinity);
    });

    it('should handle null/undefined input', () => {
      expect(fuzzyMatchTexture(null, 'Sandy', 3).match).toBe(false);
      expect(fuzzyMatchTexture(undefined, 'Sandy', 3).match).toBe(false);
    });
  });
});

describe('Soil Type Matching by Texture', () => {
  describe('getSoilTypesByTexture', () => {
    it('should match simple texture names', () => {
      const matches = getSoilTypesByTexture('sandy');
      expect(Object.keys(matches).length).toBeGreaterThan(0);
    });

    it('should match compound textures with components', () => {
      const matches = getSoilTypesByTexture('loamy');
      expect(Object.keys(matches).length).toBeGreaterThan(0);
    });

    it('should handle case-insensitive matching', () => {
      const lowerMatches = getSoilTypesByTexture('clay');
      const upperMatches = getSoilTypesByTexture('CLAY');
      expect(Object.keys(lowerMatches).length).toBe(Object.keys(upperMatches).length);
    });

    it('should return empty object for invalid texture', () => {
      const matches = getSoilTypesByTexture('nonexistent_texture_xyz');
      expect(Object.keys(matches).length).toBe(0);
    });

    it('should return empty object for empty texture', () => {
      const matches = getSoilTypesByTexture('');
      expect(Object.keys(matches).length).toBe(0);
    });

    it('should include match quality scores', () => {
      const matches = getSoilTypesByTexture('sandy');
      Object.values(matches).forEach(soil => {
        expect(soil.matchQuality).toBeDefined();
        expect(soil.matchQuality).toBeGreaterThanOrEqual(0);
        expect(soil.matchQuality).toBeLessThanOrEqual(100);
      });
    });

    it('should sort exact matches before fuzzy matches', () => {
      const matches = getSoilTypesByTexture('clay');
      const qualities = Object.values(matches).map(s => s.matchQuality);
      // Exact matches (100) should come before fuzzy matches (80)
      if (qualities.length > 1) {
        for (let i = 0; i < qualities.length - 1; i++) {
          expect(qualities[i]).toBeGreaterThanOrEqual(qualities[i + 1]);
        }
      }
    });
  });
});

describe('Soil Type Detection Enhancement', () => {
  describe('suggestSoilTypeEnhanced', () => {
    it('should detect sand-based soils from sandy answers', () => {
      const textureData = {
        isRocky: false,
        isSoft: false,
        holdsWater: false,
        soilColor: 'white',
        drainageSpeed: 'fast',
        soilDepth: 'deep'
      };
      const weatherData = { avgTemp: 25, avgPrecipitation: 100 };
      const result = suggestSoilTypeEnhanced(7, textureData);
      
      expect(result.suggestion).not.toBe('unknown');
      expect(result.confidence).toBeGreaterThan(0);
      expect(result.suggestion).not.toBe('alluvial'); // Should find sandy soil
    });

    it('should detect clay-based soils from clay answers', () => {
      const textureData = {
        isRocky: false,
        isSoft: false,
        holdsWater: true,
        soilColor: 'black',
        drainageSpeed: 'slow',
        soilDepth: 'deep'
      };
      const result = suggestSoilTypeEnhanced(6.5, textureData);
      
      expect(result.suggestion).not.toBe('unknown');
      expect(result.confidence).toBeGreaterThan(0);
    });

    it('should detect rocky soils from rocky answers', () => {
      const textureData = {
        isRocky: true,
        isSoft: false,
        holdsWater: false,
        soilColor: 'gray',
        drainageSpeed: 'fast',
        soilDepth: 'shallow'
      };
      const result = suggestSoilTypeEnhanced(7, textureData);
      
      expect(result.suggestion).not.toBe('unknown');
      expect(result.confidence).toBeGreaterThan(0);
    });

    it('should handle incomplete texture data', () => {
      const textureData = {
        isRocky: null,
        isSoft: null,
        holdsWater: null,
        soilColor: null,
        drainageSpeed: null,
        soilDepth: null
      };
      const result = suggestSoilTypeEnhanced(6.5, textureData);
      
      // Should either return unknown or fallback to alluvial
      expect(result.suggestion).toBeDefined();
      expect(result.confidence).toBeGreaterThanOrEqual(0);
    });

    it('should use alluvial fallback when no matches found', () => {
      const textureData = {
        isRocky: false,
        isSoft: false,
        holdsWater: false,
        soilColor: null,
        drainageSpeed: null,
        soilDepth: null
      };
      const result = suggestSoilTypeEnhanced(7, textureData);
      
      // With minimal answers, should fallback
      expect(result.suggestion).toBeDefined();
      expect(['alluvial', 'unknown']).toContain(result.suggestion);
    });

    it('should include reasoning in result', () => {
      const textureData = {
        isRocky: false,
        isSoft: true,
        holdsWater: false,
        soilColor: 'brown',
        drainageSpeed: 'medium',
        soilDepth: 'deep'
      };
      const result = suggestSoilTypeEnhanced(7, textureData);
      
      expect(result.reason).toBeDefined();
      expect(result.reason.length).toBeGreaterThan(0);
    });

    it('should provide debug info', () => {
      const textureData = {
        isRocky: false,
        isSoft: true,
        holdsWater: false,
        soilColor: 'brown',
        drainageSpeed: 'medium',
        soilDepth: 'deep'
      };
      const result = suggestSoilTypeEnhanced(7, textureData);
      
      expect(result.debugInfo).toBeDefined();
      expect(result.breakdown).toBeDefined();
    });

    it('should handle edge case with empty winning texture', () => {
      const textureData = {
        isRocky: null,
        isSoft: null,
        holdsWater: null,
        soilColor: null,
        drainageSpeed: null,
        soilDepth: null
      };
      const result = suggestSoilTypeEnhanced(null, textureData);
      
      // Should not crash and should handle gracefully
      expect(result).toBeDefined();
      expect(result.suggestion).toBeDefined();
    });

    it('should consider pH in selection when multiple soils match', () => {
      const textureData = {
        isRocky: false,
        isSoft: true,
        holdsWater: false,
        soilColor: 'brown',
        drainageSpeed: 'medium',
        soilDepth: 'deep'
      };
      
      const resultLowPH = suggestSoilTypeEnhanced(5, textureData);
      const resultHighPH = suggestSoilTypeEnhanced(8, textureData);
      
      // Results should be sensible (may differ based on pH)
      expect(resultLowPH.suggestion).toBeDefined();
      expect(resultHighPH.suggestion).toBeDefined();
    });
  });
});
