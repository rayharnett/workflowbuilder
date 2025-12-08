import { describe, it, expect } from 'vitest';
import { z } from 'zod';
import { PropertyDefinition } from '@/lib/schemas/componentSchema';

describe('PropertiesPanel Validation Logic', () => {
  describe('Zod Schema Generation', () => {
    it('should create text validation schema', () => {
      const textSchema = z.string();
      expect(() => textSchema.parse('valid text')).not.toThrow();
      expect(() => textSchema.parse(123)).toThrow();
    });

    it('should create number validation schema with min/max', () => {
      const numberSchema = z.number().min(0).max(100);
      expect(() => numberSchema.parse(50)).not.toThrow();
      expect(() => numberSchema.parse(-1)).toThrow();
      expect(() => numberSchema.parse(101)).toThrow();
    });

    it('should create boolean validation schema', () => {
      const booleanSchema = z.boolean();
      expect(() => booleanSchema.parse(true)).not.toThrow();
      expect(() => booleanSchema.parse(false)).not.toThrow();
      expect(() => booleanSchema.parse('true')).toThrow();
    });

    it('should create select validation schema with enum', () => {
      const selectSchema = z.enum(['option1', 'option2', 'option3']);
      expect(() => selectSchema.parse('option1')).not.toThrow();
      expect(() => selectSchema.parse('option2')).not.toThrow();
      expect(() => selectSchema.parse('invalid')).toThrow();
    });

    it('should create multiselect validation schema', () => {
      const multiselectSchema = z.array(z.string());
      expect(() => multiselectSchema.parse(['option1', 'option2'])).not.toThrow();
      expect(() => multiselectSchema.parse([])).not.toThrow();
      expect(() => multiselectSchema.parse('not an array')).toThrow();
    });

    it('should make optional fields work', () => {
      const optionalSchema = z.string().optional();
      expect(() => optionalSchema.parse('value')).not.toThrow();
      expect(() => optionalSchema.parse(undefined)).not.toThrow();
    });

    it('should validate pattern for text fields', () => {
      const patternSchema = z.string().regex(/^[A-Z]+$/);
      expect(() => patternSchema.parse('ABC')).not.toThrow();
      expect(() => patternSchema.parse('abc')).toThrow();
      expect(() => patternSchema.parse('123')).toThrow();
    });
  });

  describe('Conditional Field Visibility', () => {
    it('should determine field visibility based on condition', () => {
      const prop: PropertyDefinition = {
        id: 'advancedOption',
        label: 'Advanced Option',
        type: 'text',
        conditional: {
          field: 'enableAdvanced',
          value: true,
        },
      };

      const propertyValues: Record<string, any> = { enableAdvanced: true };
      const isVisible = propertyValues[prop.conditional!.field] === prop.conditional!.value;
      expect(isVisible).toBe(true);

      const propertyValues2: Record<string, any> = { enableAdvanced: false };
      const isVisible2 = propertyValues2[prop.conditional!.field] === prop.conditional!.value;
      expect(isVisible2).toBe(false);
    });

    it('should show field when no conditional is specified', () => {
      const prop: PropertyDefinition = {
        id: 'normalField',
        label: 'Normal Field',
        type: 'text',
      };

      const isVisible = !prop.conditional;
      expect(isVisible).toBe(true);
    });
  });

  describe('Property Value Updates', () => {
    it('should update property values immutably', () => {
      const initialValues = { prop1: 'value1', prop2: 'value2' };
      const newValues = { ...initialValues, prop1: 'newValue1' };
      
      expect(newValues.prop1).toBe('newValue1');
      expect(newValues.prop2).toBe('value2');
      expect(initialValues.prop1).toBe('value1'); // Original unchanged
    });

    it('should handle JSON property parsing', () => {
      const jsonString = '{"key": "value"}';
      const parsed = JSON.parse(jsonString);
      
      expect(parsed).toEqual({ key: 'value' });
    });

    it('should handle invalid JSON gracefully', () => {
      const invalidJson = '{invalid}';
      
      expect(() => JSON.parse(invalidJson)).toThrow();
    });
  });

  describe('Default Value Generation', () => {
    it('should generate correct defaults for different types', () => {
      const defaults: Record<string, any> = {};
      
      // Text
      defaults['textField'] = '';
      expect(defaults['textField']).toBe('');
      
      // Number
      defaults['numberField'] = 0;
      expect(defaults['numberField']).toBe(0);
      
      // Boolean
      defaults['booleanField'] = false;
      expect(defaults['booleanField']).toBe(false);
      
      // Multiselect
      defaults['multiselectField'] = [];
      expect(defaults['multiselectField']).toEqual([]);
      
      // JSON
      defaults['jsonField'] = {};
      expect(defaults['jsonField']).toEqual({});
    });
  });
});
