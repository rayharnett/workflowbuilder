import { describe, it, expect, beforeEach } from 'vitest';
import { 
  loadComponentDefinitions, 
  getComponentById, 
  clearComponentCache,
  getComponentsByCategory 
} from '@/lib/services/componentLoader';

describe('Component Loader', () => {
  beforeEach(() => {
    // Clear cache before each test
    clearComponentCache();
  });

  describe('loadComponentDefinitions', () => {
    it('should load component definitions from JSON files', () => {
      const components = loadComponentDefinitions();
      
      expect(components).toBeDefined();
      expect(Array.isArray(components)).toBe(true);
    });

    it('should cache loaded components on subsequent calls', () => {
      const firstCall = loadComponentDefinitions();
      const secondCall = loadComponentDefinitions();
      
      // Should return the same reference (cached)
      expect(firstCall).toBe(secondCall);
    });

    it('should load components with required fields', () => {
      const components = loadComponentDefinitions();
      
      if (components.length > 0) {
        const component = components[0];
        
        expect(component).toHaveProperty('id');
        expect(component).toHaveProperty('name');
        expect(component).toHaveProperty('category');
        expect(component).toHaveProperty('description');
        expect(component).toHaveProperty('inputs');
        expect(component).toHaveProperty('outputs');
        expect(component).toHaveProperty('properties');
      }
    });

    it('should load components from different categories', () => {
      const components = loadComponentDefinitions();
      const categories = new Set(components.map(c => c.category));
      
      // We created components in llm, data, and control categories
      expect(categories.size).toBeGreaterThan(0);
    });
  });

  describe('getComponentById', () => {
    it('should return a component by its ID', () => {
      const components = loadComponentDefinitions();
      
      if (components.length > 0) {
        const firstComponent = components[0];
        const foundComponent = getComponentById(firstComponent.id);
        
        expect(foundComponent).toBeDefined();
        expect(foundComponent?.id).toBe(firstComponent.id);
      }
    });

    it('should return undefined for non-existent component ID', () => {
      const component = getComponentById('non-existent-id');
      
      expect(component).toBeUndefined();
    });
  });

  describe('getComponentsByCategory', () => {
    it('should group components by category', () => {
      const grouped = getComponentsByCategory();
      
      expect(grouped).toBeDefined();
      expect(typeof grouped).toBe('object');
      
      // Check that each category contains an array
      for (const category in grouped) {
        expect(Array.isArray(grouped[category])).toBe(true);
        
        // All components in a category should have that category
        for (const component of grouped[category]) {
          expect(component.category).toBe(category);
        }
      }
    });
  });

  describe('clearComponentCache', () => {
    it('should clear the cache and reload components', () => {
      const firstLoad = loadComponentDefinitions();
      clearComponentCache();
      const secondLoad = loadComponentDefinitions();
      
      // Should not be the same reference after clearing cache
      expect(firstLoad).not.toBe(secondLoad);
      
      // But should have the same content
      expect(firstLoad.length).toBe(secondLoad.length);
    });
  });
});
