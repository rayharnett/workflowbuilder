'use client';

import { useState, useEffect, useMemo } from 'react';
import { Node } from 'reactflow';
import { ComponentDefinition, PropertyDefinition } from '@/lib/schemas/componentSchema';
import { z } from 'zod';
import { X, AlertCircle } from 'lucide-react';
import * as Label from '@radix-ui/react-label';
import * as Select from '@radix-ui/react-select';
import * as Checkbox from '@radix-ui/react-checkbox';

interface PropertiesPanelProps {
  selectedNode: Node | null;
  onNodeUpdate: (nodeId: string, data: any) => void;
  onClose?: () => void;
}

export function PropertiesPanel({ selectedNode, onNodeUpdate, onClose }: PropertiesPanelProps) {
  const [propertyValues, setPropertyValues] = useState<Record<string, any>>({});
  const [validationErrors, setValidationErrors] = useState<Record<string, string>>({});

  // Initialize property values when node changes
  useEffect(() => {
    if (selectedNode?.data?.properties) {
      setPropertyValues(selectedNode.data.properties);
      setValidationErrors({});
    } else {
      setPropertyValues({});
      setValidationErrors({});
    }
  }, [selectedNode?.id]);

  // Get component definition from node data
  const componentDefinition = selectedNode?.data?.componentDefinition as ComponentDefinition | undefined;

  // Build Zod schema for validation
  const validationSchema = useMemo(() => {
    if (!componentDefinition) return null;

    const schemaFields: Record<string, z.ZodTypeAny> = {};

    componentDefinition.properties.forEach((prop) => {
      let fieldSchema: z.ZodTypeAny;

      switch (prop.type) {
        case 'text':
        case 'textarea':
          fieldSchema = z.string();
          if (prop.validation?.pattern) {
            fieldSchema = (fieldSchema as z.ZodString).regex(
              new RegExp(prop.validation.pattern),
              `Invalid format for ${prop.label}`
            );
          }
          break;

        case 'number':
          fieldSchema = z.number();
          if (prop.validation?.min !== undefined) {
            fieldSchema = (fieldSchema as z.ZodNumber).min(
              prop.validation.min,
              `Must be at least ${prop.validation.min}`
            );
          }
          if (prop.validation?.max !== undefined) {
            fieldSchema = (fieldSchema as z.ZodNumber).max(
              prop.validation.max,
              `Must be at most ${prop.validation.max}`
            );
          }
          break;

        case 'boolean':
          fieldSchema = z.boolean();
          break;

        case 'select':
          if (prop.validation?.options) {
            const validValues = prop.validation.options.map(opt => opt.value);
            fieldSchema = z.enum(validValues as [string, ...string[]]);
          } else {
            fieldSchema = z.string();
          }
          break;

        case 'multiselect':
          fieldSchema = z.array(z.string());
          break;

        case 'json':
          fieldSchema = z.any();
          break;

        default:
          fieldSchema = z.any();
      }

      // Make field optional if not required
      if (!prop.required) {
        fieldSchema = fieldSchema.optional();
      }

      schemaFields[prop.id] = fieldSchema;
    });

    return z.object(schemaFields);
  }, [componentDefinition]);

  // Check if a field should be visible based on conditional rules
  const isFieldVisible = (prop: PropertyDefinition): boolean => {
    if (!prop.conditional) return true;

    const conditionValue = propertyValues[prop.conditional.field];
    return conditionValue === prop.conditional.value;
  };

  // Validate a single property
  const validateProperty = (propId: string, value: any): string | null => {
    if (!validationSchema) return null;

    try {
      const partialSchema = validationSchema.pick({ [propId]: true });
      partialSchema.parse({ [propId]: value });
      return null;
    } catch (error) {
      if (error instanceof z.ZodError) {
        return error.issues[0]?.message || 'Invalid value';
      }
      return 'Validation error';
    }
  };

  // Handle property value change
  const handlePropertyChange = (propId: string, value: any) => {
    // Update local state
    const newValues = { ...propertyValues, [propId]: value };
    setPropertyValues(newValues);

    // Validate the property
    const error = validateProperty(propId, value);
    setValidationErrors(prev => {
      const next = { ...prev };
      if (error) {
        next[propId] = error;
      } else {
        delete next[propId];
      }
      return next;
    });

    // Update node data immediately
    if (selectedNode) {
      onNodeUpdate(selectedNode.id, {
        ...selectedNode.data,
        properties: newValues,
      });
    }
  };

  // Render input field based on property type
  const renderField = (prop: PropertyDefinition) => {
    const value = propertyValues[prop.id];
    const error = validationErrors[prop.id];
    const fieldId = `prop-${prop.id}`;

    switch (prop.type) {
      case 'text':
        return (
          <input
            id={fieldId}
            type="text"
            value={value || ''}
            onChange={(e) => handlePropertyChange(prop.id, e.target.value)}
            className={`w-full px-3 py-2 text-sm border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${
              error ? 'border-red-500' : 'border-gray-300'
            }`}
            placeholder={prop.label}
          />
        );

      case 'textarea':
        return (
          <textarea
            id={fieldId}
            value={value || ''}
            onChange={(e) => handlePropertyChange(prop.id, e.target.value)}
            rows={4}
            className={`w-full px-3 py-2 text-sm border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 resize-y ${
              error ? 'border-red-500' : 'border-gray-300'
            }`}
            placeholder={prop.label}
          />
        );

      case 'number':
        return (
          <input
            id={fieldId}
            type="number"
            value={value ?? ''}
            onChange={(e) => {
              const numValue = e.target.value === '' ? undefined : Number(e.target.value);
              handlePropertyChange(prop.id, numValue);
            }}
            min={prop.validation?.min}
            max={prop.validation?.max}
            className={`w-full px-3 py-2 text-sm border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${
              error ? 'border-red-500' : 'border-gray-300'
            }`}
            placeholder={prop.label}
          />
        );

      case 'boolean':
        return (
          <div className="flex items-center gap-2">
            <Checkbox.Root
              id={fieldId}
              checked={value || false}
              onCheckedChange={(checked) => handlePropertyChange(prop.id, checked === true)}
              className="w-5 h-5 border border-gray-300 rounded flex items-center justify-center bg-white data-[state=checked]:bg-blue-600 data-[state=checked]:border-blue-600"
            >
              <Checkbox.Indicator>
                <svg
                  width="12"
                  height="12"
                  viewBox="0 0 15 15"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <path
                    d="M11.4669 3.72684C11.7558 3.91574 11.8369 4.30308 11.648 4.59198L7.39799 11.092C7.29783 11.2452 7.13556 11.3467 6.95402 11.3699C6.77247 11.3931 6.58989 11.3355 6.45446 11.2124L3.70446 8.71241C3.44905 8.48022 3.43023 8.08494 3.66242 7.82953C3.89461 7.57412 4.28989 7.55529 4.5453 7.78749L6.75292 9.79441L10.6018 3.90792C10.7907 3.61902 11.178 3.53795 11.4669 3.72684Z"
                    fill="currentColor"
                    fillRule="evenodd"
                    clipRule="evenodd"
                  />
                </svg>
              </Checkbox.Indicator>
            </Checkbox.Root>
            <Label.Root htmlFor={fieldId} className="text-sm text-gray-700 cursor-pointer">
              {prop.label}
            </Label.Root>
          </div>
        );

      case 'select':
        return (
          <Select.Root
            value={value || ''}
            onValueChange={(newValue) => handlePropertyChange(prop.id, newValue)}
          >
            <Select.Trigger
              id={fieldId}
              className={`w-full px-3 py-2 text-sm border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white flex items-center justify-between ${
                error ? 'border-red-500' : 'border-gray-300'
              }`}
            >
              <Select.Value placeholder={`Select ${prop.label}`} />
              <Select.Icon>
                <svg
                  width="12"
                  height="12"
                  viewBox="0 0 15 15"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <path
                    d="M4.18179 6.18181C4.35753 6.00608 4.64245 6.00608 4.81819 6.18181L7.49999 8.86362L10.1818 6.18181C10.3575 6.00608 10.6424 6.00608 10.8182 6.18181C10.9939 6.35755 10.9939 6.64247 10.8182 6.81821L7.81819 9.81821C7.73379 9.9026 7.61934 9.95001 7.49999 9.95001C7.38064 9.95001 7.26618 9.9026 7.18179 9.81821L4.18179 6.81821C4.00605 6.64247 4.00605 6.35755 4.18179 6.18181Z"
                    fill="currentColor"
                    fillRule="evenodd"
                    clipRule="evenodd"
                  />
                </svg>
              </Select.Icon>
            </Select.Trigger>
            <Select.Portal>
              <Select.Content className="bg-white border border-gray-300 rounded-md shadow-lg overflow-hidden z-50">
                <Select.Viewport className="p-1">
                  {prop.validation?.options?.map((option) => (
                    <Select.Item
                      key={option.value}
                      value={option.value}
                      className="px-3 py-2 text-sm cursor-pointer hover:bg-blue-50 focus:bg-blue-50 outline-none rounded"
                    >
                      <Select.ItemText>{option.label}</Select.ItemText>
                    </Select.Item>
                  ))}
                </Select.Viewport>
              </Select.Content>
            </Select.Portal>
          </Select.Root>
        );

      case 'multiselect':
        const selectedValues = (value || []) as string[];
        return (
          <div className="space-y-2">
            {prop.validation?.options?.map((option) => {
              const isSelected = selectedValues.includes(option.value);
              const checkboxId = `${fieldId}-${option.value}`;
              
              return (
                <div key={option.value} className="flex items-center gap-2">
                  <Checkbox.Root
                    id={checkboxId}
                    checked={isSelected}
                    onCheckedChange={(checked) => {
                      const newValues = checked
                        ? [...selectedValues, option.value]
                        : selectedValues.filter(v => v !== option.value);
                      handlePropertyChange(prop.id, newValues);
                    }}
                    className="w-4 h-4 border border-gray-300 rounded flex items-center justify-center bg-white data-[state=checked]:bg-blue-600 data-[state=checked]:border-blue-600"
                  >
                    <Checkbox.Indicator>
                      <svg
                        width="10"
                        height="10"
                        viewBox="0 0 15 15"
                        fill="none"
                        xmlns="http://www.w3.org/2000/svg"
                      >
                        <path
                          d="M11.4669 3.72684C11.7558 3.91574 11.8369 4.30308 11.648 4.59198L7.39799 11.092C7.29783 11.2452 7.13556 11.3467 6.95402 11.3699C6.77247 11.3931 6.58989 11.3355 6.45446 11.2124L3.70446 8.71241C3.44905 8.48022 3.43023 8.08494 3.66242 7.82953C3.89461 7.57412 4.28989 7.55529 4.5453 7.78749L6.75292 9.79441L10.6018 3.90792C10.7907 3.61902 11.178 3.53795 11.4669 3.72684Z"
                          fill="currentColor"
                          fillRule="evenodd"
                          clipRule="evenodd"
                        />
                      </svg>
                    </Checkbox.Indicator>
                  </Checkbox.Root>
                  <Label.Root htmlFor={checkboxId} className="text-sm text-gray-700 cursor-pointer">
                    {option.label}
                  </Label.Root>
                </div>
              );
            })}
          </div>
        );

      case 'json':
        return (
          <textarea
            id={fieldId}
            value={typeof value === 'string' ? value : JSON.stringify(value, null, 2)}
            onChange={(e) => {
              try {
                const parsed = JSON.parse(e.target.value);
                handlePropertyChange(prop.id, parsed);
              } catch {
                // Keep the string value if it's not valid JSON yet
                handlePropertyChange(prop.id, e.target.value);
              }
            }}
            rows={6}
            className={`w-full px-3 py-2 text-sm border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 font-mono resize-y ${
              error ? 'border-red-500' : 'border-gray-300'
            }`}
            placeholder='{"key": "value"}'
          />
        );

      default:
        return null;
    }
  };

  if (!selectedNode) {
    return (
      <div className="w-80 bg-white border-l border-gray-200 p-6 flex items-center justify-center">
        <p className="text-sm text-gray-500 text-center">
          Select a node to view and edit its properties
        </p>
      </div>
    );
  }

  if (!componentDefinition) {
    return (
      <div className="w-80 bg-white border-l border-gray-200 p-6">
        <p className="text-sm text-gray-500">No component definition available</p>
      </div>
    );
  }

  const visibleProperties = componentDefinition.properties.filter(isFieldVisible);

  return (
    <div className="w-80 bg-white border-l border-gray-200 flex flex-col h-full">
      {/* Header */}
      <div className="p-4 border-b border-gray-200 flex items-center justify-between">
        <div>
          <h2 className="text-sm font-semibold text-gray-900">Properties</h2>
          <p className="text-xs text-gray-500 mt-0.5">{selectedNode.data.label}</p>
        </div>
        {onClose && (
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 transition-colors"
            aria-label="Close properties panel"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Properties Form */}
      <div className="flex-1 overflow-y-auto p-4">
        {visibleProperties.length === 0 ? (
          <p className="text-sm text-gray-500 text-center py-8">
            No configurable properties
          </p>
        ) : (
          <div className="space-y-4">
            {visibleProperties.map((prop) => {
              const error = validationErrors[prop.id];
              const fieldId = `prop-${prop.id}`;

              return (
                <div key={prop.id} className="space-y-1.5">
                  {/* Label (skip for boolean as it's inline) */}
                  {prop.type !== 'boolean' && (
                    <Label.Root htmlFor={fieldId} className="text-sm font-medium text-gray-700 block">
                      {prop.label}
                      {prop.required && <span className="text-red-500 ml-1">*</span>}
                    </Label.Root>
                  )}

                  {/* Field */}
                  {renderField(prop)}

                  {/* Error Message */}
                  {error && (
                    <div className="flex items-start gap-1.5 text-red-600">
                      <AlertCircle className="w-3.5 h-3.5 mt-0.5 flex-shrink-0" />
                      <span className="text-xs">{error}</span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Footer with validation summary */}
      {Object.keys(validationErrors).length > 0 && (
        <div className="p-4 border-t border-gray-200 bg-red-50">
          <div className="flex items-start gap-2">
            <AlertCircle className="w-4 h-4 text-red-600 mt-0.5 flex-shrink-0" />
            <div className="text-xs text-red-600">
              <p className="font-medium">Validation errors</p>
              <p className="mt-0.5">
                {Object.keys(validationErrors).length} field{Object.keys(validationErrors).length !== 1 ? 's' : ''} need{Object.keys(validationErrors).length === 1 ? 's' : ''} attention
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
