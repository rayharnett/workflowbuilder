# Component Definition Schema Documentation

This document provides comprehensive documentation for the Workflow Designer component definition schema.

## Overview

Components are the building blocks of workflows in the Workflow Designer. Each component is defined by a JSON file that specifies its behavior, appearance, inputs, outputs, and configurable properties.

## Schema Structure

### Top-Level Fields

```typescript
{
  id: string;              // Required: Unique identifier (kebab-case)
  name: string;            // Required: Display name
  category: string;        // Required: Category for grouping
  description: string;     // Required: Brief description
  icon?: string;           // Optional: Lucide icon name
  color?: string;          // Optional: Hex color code
  inputs: PortDefinition[];     // Required: Input ports
  outputs: PortDefinition[];    // Required: Output ports
  properties: PropertyDefinition[];  // Required: Configurable properties
  validation?: ComponentValidation;  // Optional: Validation rules
}
```

## Port Definitions

Ports define how data flows into and out of components.

### Port Schema

```typescript
{
  id: string;        // Unique identifier within component
  label: string;     // Display name in UI
  type: string;      // Data type
  required: boolean; // Whether connection is required
}
```

### Port Types

- `string` - Text data
- `number` - Numeric data
- `boolean` - True/false values
- `array` - List of items
- `object` - Structured data
- `any` - Any data type

### Example

```json
{
  "inputs": [
    {
      "id": "userMessage",
      "label": "User Message",
      "type": "string",
      "required": true
    },
    {
      "id": "context",
      "label": "Context",
      "type": "object",
      "required": false
    }
  ],
  "outputs": [
    {
      "id": "response",
      "label": "Response",
      "type": "string",
      "required": true
    }
  ]
}
```

## Property Definitions

Properties are configurable values that customize component behavior.

### Property Schema

```typescript
{
  id: string;                    // Unique identifier
  label: string;                 // Display label
  type: PropertyType;            // Input type
  defaultValue?: any;            // Default value
  required?: boolean;            // Whether required
  validation?: PropertyValidation;  // Validation rules
  conditional?: PropertyConditional; // Conditional visibility
}
```

### Property Types

#### text
Single-line text input

**Use cases:**
- URLs and endpoints
- Names and identifiers
- Short strings

**Example:**
```json
{
  "id": "apiEndpoint",
  "label": "API Endpoint",
  "type": "text",
  "required": true,
  "validation": {
    "pattern": "^https?://.*"
  }
}
```

#### number
Numeric input with optional constraints

**Use cases:**
- Counts and limits
- Thresholds and percentages
- Timeouts and durations

**Example:**
```json
{
  "id": "maxRetries",
  "label": "Max Retries",
  "type": "number",
  "defaultValue": 3,
  "validation": {
    "min": 0,
    "max": 10
  }
}
```

#### boolean
Checkbox for true/false values

**Use cases:**
- Feature flags
- Enable/disable options
- Binary choices

**Example:**
```json
{
  "id": "enableCaching",
  "label": "Enable Caching",
  "type": "boolean",
  "defaultValue": true
}
```

#### select
Single-choice dropdown

**Use cases:**
- Predefined options
- Modes and strategies
- Enum-like values

**Example:**
```json
{
  "id": "httpMethod",
  "label": "HTTP Method",
  "type": "select",
  "defaultValue": "GET",
  "validation": {
    "options": [
      { "value": "GET", "label": "GET" },
      { "value": "POST", "label": "POST" },
      { "value": "PUT", "label": "PUT" },
      { "value": "DELETE", "label": "DELETE" }
    ]
  }
}
```

#### multiselect
Multiple-choice dropdown

**Use cases:**
- Tags and categories
- Multiple features
- Flag combinations

**Example:**
```json
{
  "id": "outputFormats",
  "label": "Output Formats",
  "type": "multiselect",
  "validation": {
    "options": [
      { "value": "json", "label": "JSON" },
      { "value": "xml", "label": "XML" },
      { "value": "csv", "label": "CSV" }
    ]
  }
}
```

#### textarea
Multi-line text input

**Use cases:**
- Long text and descriptions
- Code and expressions
- Templates and prompts

**Example:**
```json
{
  "id": "promptTemplate",
  "label": "Prompt Template",
  "type": "textarea",
  "required": true,
  "defaultValue": "You are a helpful assistant."
}
```

#### json
JSON editor with syntax validation

**Use cases:**
- Complex configurations
- Structured data
- API payloads

**Example:**
```json
{
  "id": "requestHeaders",
  "label": "Request Headers",
  "type": "json",
  "defaultValue": {
    "Content-Type": "application/json"
  }
}
```

## Validation Rules

### Property Validation

```typescript
{
  min?: number;           // Minimum value (numbers)
  max?: number;           // Maximum value (numbers)
  pattern?: string;       // Regex pattern (text)
  options?: Array<{       // Options (select/multiselect)
    value: string;
    label: string;
  }>;
}
```

### Component Validation

```typescript
{
  requiredInputs?: string[];    // Input IDs that must be connected
  requiredOutputs?: string[];   // Output IDs that must be connected
  customRules?: Array<{         // Custom validation rules
    type: string;
    message: string;
    params?: Record<string, any>;
  }>;
}
```

### Example

```json
{
  "validation": {
    "requiredInputs": ["data", "key"],
    "requiredOutputs": ["result"],
    "customRules": [
      {
        "type": "minConnections",
        "message": "At least one output must be connected",
        "params": { "minOutputs": 1 }
      }
    ]
  }
}
```

## Conditional Properties

Properties can be shown/hidden based on other property values.

### Conditional Schema

```typescript
{
  field: string;  // Property ID to check
  value: any;     // Expected value
}
```

### Example

```json
{
  "properties": [
    {
      "id": "storageType",
      "label": "Storage Type",
      "type": "select",
      "validation": {
        "options": [
          { "value": "database", "label": "Database" },
          { "value": "file", "label": "File System" },
          { "value": "s3", "label": "S3 Bucket" }
        ]
      }
    },
    {
      "id": "filePath",
      "label": "File Path",
      "type": "text",
      "conditional": {
        "field": "storageType",
        "value": "file"
      }
    },
    {
      "id": "bucket",
      "label": "Bucket Name",
      "type": "text",
      "conditional": {
        "field": "storageType",
        "value": "s3"
      }
    }
  ]
}
```

In this example:
- `filePath` only appears when `storageType` is `"file"`
- `bucket` only appears when `storageType` is `"s3"`

## Visual Metadata

### Icons

Use icon names from [Lucide React](https://lucide.dev/):

**Common Icons:**
- `MessageSquare` - Chat/messaging
- `MessageCircle` - Conversation
- `Sparkles` - AI/generation
- `Database` - Data storage
- `Download` - Data fetching
- `Upload` - Data sending
- `Shuffle` - Transformation
- `GitBranch` - Conditional logic
- `Repeat` - Loops
- `Layers` - Parallel execution

### Colors

Use hex color codes for visual identification:

**Recommended Colors:**
- LLM components: `#8B5CF6` (purple)
- Data components: `#10B981` (green)
- Control components: `#F59E0B` (amber)
- Integration components: `#3B82F6` (blue)
- Utility components: `#6B7280` (gray)

## Complete Example

Here's a complete component definition:

```json
{
  "id": "llm-completion",
  "name": "LLM Completion",
  "category": "llm",
  "description": "Generate text completion using a language model",
  "icon": "Sparkles",
  "color": "#8B5CF6",
  "inputs": [
    {
      "id": "prompt",
      "label": "Prompt",
      "type": "string",
      "required": true
    },
    {
      "id": "context",
      "label": "Context",
      "type": "string",
      "required": false
    }
  ],
  "outputs": [
    {
      "id": "completion",
      "label": "Completion",
      "type": "string",
      "required": true
    },
    {
      "id": "metadata",
      "label": "Metadata",
      "type": "object",
      "required": false
    }
  ],
  "properties": [
    {
      "id": "model",
      "label": "Model",
      "type": "select",
      "defaultValue": "gpt-4",
      "required": true,
      "validation": {
        "options": [
          { "value": "gpt-4", "label": "GPT-4" },
          { "value": "gpt-3.5-turbo", "label": "GPT-3.5 Turbo" }
        ]
      }
    },
    {
      "id": "temperature",
      "label": "Temperature",
      "type": "number",
      "defaultValue": 0.7,
      "validation": {
        "min": 0,
        "max": 2
      }
    },
    {
      "id": "maxTokens",
      "label": "Max Tokens",
      "type": "number",
      "defaultValue": 1000,
      "validation": {
        "min": 1,
        "max": 8192
      }
    },
    {
      "id": "includeMetadata",
      "label": "Include Metadata",
      "type": "boolean",
      "defaultValue": false
    }
  ],
  "validation": {
    "requiredInputs": ["prompt"],
    "requiredOutputs": ["completion"]
  }
}
```

## Best Practices

### Naming Conventions

- **IDs**: Use kebab-case (e.g., `llm-completion`, `data-fetch`)
- **Labels**: Use Title Case (e.g., "LLM Completion", "Data Fetch")
- **Categories**: Use lowercase (e.g., `llm`, `data`, `control`)

### Property Design

1. **Set sensible defaults** - Users should be able to use components with minimal configuration
2. **Use validation** - Prevent invalid configurations with min/max, patterns, and options
3. **Group related properties** - Keep related settings together
4. **Use conditional properties** - Reduce UI clutter by showing only relevant options
5. **Choose appropriate types** - Use the most specific type for the data

### Documentation

1. **Write clear descriptions** - Explain what the component does and when to use it
2. **Use descriptive labels** - Make property purposes obvious
3. **Provide examples** - Include example values in descriptions or defaults

### Testing

1. **Validate JSON syntax** - Ensure files are valid JSON
2. **Test with schema validator** - Use the validation script to check compliance
3. **Test in UI** - Verify components render correctly in the designer
4. **Test all property types** - Ensure all input types work as expected
5. **Test conditional logic** - Verify conditional properties show/hide correctly

## Error Handling

The component loader handles errors gracefully:

- **Invalid JSON**: Logged and skipped, doesn't crash application
- **Missing required fields**: Component skipped with error message
- **Invalid schema**: Validation errors logged with details
- **File system errors**: Logged but don't prevent other components from loading

Check server logs for component loading errors during application startup.

## Adding New Components

1. **Choose a category** - Place in appropriate directory (llm, data, control, etc.)
2. **Create JSON file** - Use kebab-case naming (e.g., `my-component.json`)
3. **Follow schema** - Include all required fields
4. **Validate** - Run validation script: `npx tsx scripts/validate-components.ts`
5. **Test** - Restart application and verify component appears in palette
6. **Document** - Update README.md with component description

## Troubleshooting

### Component doesn't appear in palette

- Check server logs for loading errors
- Verify JSON syntax is valid
- Ensure all required fields are present
- Check file is in correct directory
- Restart application to reload components

### Properties don't render correctly

- Verify property type is valid
- Check validation rules are properly formatted
- Ensure options array has correct structure for select/multiselect
- Test conditional logic with different values

### Validation errors

- Run validation script to see specific errors
- Check Zod schema in `lib/schemas/componentSchema.ts`
- Ensure all nested objects follow schema structure
- Verify data types match schema expectations
