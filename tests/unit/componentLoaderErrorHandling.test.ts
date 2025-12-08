import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import fs from 'fs';
import path from 'path';
import { loadComponentDefinitions, clearComponentCache } from '@/lib/services/componentLoader';

describe('Component Loader Error Handling', () => {
  const testComponentsDir = path.join(process.cwd(), 'components', 'test-invalid');
  const invalidJsonPath = path.join(testComponentsDir, 'invalid.json');
  const malformedJsonPath = path.join(testComponentsDir, 'malformed.json');

  beforeEach(() => {
    clearComponentCache();
    
    // Create test directory
    if (!fs.existsSync(testComponentsDir)) {
      fs.mkdirSync(testComponentsDir, { recursive: true });
    }
  });

  afterEach(() => {
    // Clean up test files
    if (fs.existsSync(invalidJsonPath)) {
      fs.unlinkSync(invalidJsonPath);
    }
    if (fs.existsSync(malformedJsonPath)) {
      fs.unlinkSync(malformedJsonPath);
    }
    if (fs.existsSync(testComponentsDir)) {
      fs.rmdirSync(testComponentsDir);
    }
    clearComponentCache();
  });

  it('should handle invalid JSON structure gracefully', () => {
    // Create an invalid component JSON (missing required fields)
    const invalidComponent = {
      id: 'invalid-component',
      name: 'Invalid Component',
      // Missing required fields: category, description, inputs, outputs, properties
    };
    
    fs.writeFileSync(invalidJsonPath, JSON.stringify(invalidComponent, null, 2));
    
    // Should not throw an error
    expect(() => {
      const components = loadComponentDefinitions();
      // The invalid component should be skipped
      const invalidComp = components.find(c => c.id === 'invalid-component');
      expect(invalidComp).toBeUndefined();
    }).not.toThrow();
  });

  it('should handle malformed JSON gracefully', () => {
    // Create a malformed JSON file
    fs.writeFileSync(malformedJsonPath, '{ invalid json content }');
    
    // Should not throw an error
    expect(() => {
      const components = loadComponentDefinitions();
      // Should still load valid components
      expect(Array.isArray(components)).toBe(true);
    }).not.toThrow();
  });

  it('should continue loading other components after encountering invalid ones', () => {
    // Create an invalid component
    fs.writeFileSync(invalidJsonPath, '{ invalid }');
    
    const components = loadComponentDefinitions();
    
    // Should still have loaded the valid components from other directories
    expect(components.length).toBeGreaterThan(0);
    
    // Valid components should be present
    const validComponent = components.find(c => c.id === 'llm-prompt');
    expect(validComponent).toBeDefined();
  });
});
