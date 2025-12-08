import { z } from 'zod';

// Port definition schema
export const PortDefinitionSchema = z.object({
  id: z.string(),
  label: z.string(),
  type: z.string(),
  required: z.boolean(),
});

// Property validation schema
export const PropertyValidationSchema = z.object({
  min: z.number().optional(),
  max: z.number().optional(),
  pattern: z.string().optional(),
  options: z.array(z.object({
    value: z.string(),
    label: z.string(),
  })).optional(),
}).optional();

// Property conditional schema
export const PropertyConditionalSchema = z.object({
  field: z.string(),
  value: z.any(),
}).optional();

// Property definition schema
export const PropertyDefinitionSchema = z.object({
  id: z.string(),
  label: z.string(),
  type: z.enum(['text', 'number', 'boolean', 'select', 'multiselect', 'textarea', 'json']),
  defaultValue: z.any().optional(),
  required: z.boolean().optional(),
  validation: PropertyValidationSchema,
  conditional: PropertyConditionalSchema,
});

// Validation rule schema
export const ValidationRuleSchema = z.object({
  type: z.string(),
  message: z.string(),
  params: z.record(z.string(), z.any()).optional(),
});

// Component validation schema
export const ComponentValidationSchema = z.object({
  requiredInputs: z.array(z.string()).optional(),
  requiredOutputs: z.array(z.string()).optional(),
  customRules: z.array(ValidationRuleSchema).optional(),
}).optional();

// Main component definition schema
export const ComponentDefinitionSchema = z.object({
  id: z.string(),
  name: z.string(),
  category: z.string(),
  description: z.string(),
  icon: z.string().optional(),
  color: z.string().optional(),
  inputs: z.array(PortDefinitionSchema),
  outputs: z.array(PortDefinitionSchema),
  properties: z.array(PropertyDefinitionSchema),
  validation: ComponentValidationSchema,
});

export type ComponentDefinition = z.infer<typeof ComponentDefinitionSchema>;
export type PortDefinition = z.infer<typeof PortDefinitionSchema>;
export type PropertyDefinition = z.infer<typeof PropertyDefinitionSchema>;
export type ValidationRule = z.infer<typeof ValidationRuleSchema>;
