# Component Definitions

This directory contains JSON files that define workflow components available in the Workflow Designer.

## Directory Structure

Components are organized by category:

```
components/
  ├── llm/          # Language model components
  ├── data/         # Data fetching and transformation
  ├── control/      # Control flow components
  └── README.md     # This file
```

## Component Definition Schema

Each component is defined by a JSON file with the following structure:

```json
{
  "id": "unique-component-id",
  "name": "Display Name",
  "category": "category-name",
  "description": "Component description",
  "icon": "IconName",
  "color": "#HEX_COLOR",
  "inputs": [
    {
      "id": "input-id",
      "label": "Input Label",
      "type": "string|number|boolean|array|object|any",
      "required": true
    }
  ],
  "outputs": [
    {
      "id": "output-id",
      "label": "Output Label",
      "type": "string|number|boolean|array|object|any",
      "required": true
    }
  ],
  "properties": [
    {
      "id": "property-id",
      "label": "Property Label",
      "type": "text|number|boolean|select|multiselect|textarea|json",
      "defaultValue": "default-value",
      "required": false,
      "validation": {
        "min": 0,
        "max": 100,
        "pattern": "regex-pattern",
        "options": [
          { "value": "option1", "label": "Option 1" },
          { "value": "option2", "label": "Option 2" }
        ]
      },
      "conditional": {
        "field": "other-property-id",
        "value": "expected-value"
      }
    }
  ],
  "validation": {
    "requiredInputs": ["input-id"],
    "requiredOutputs": ["output-id"],
    "customRules": [
      {
        "type": "rule-type",
        "message": "Error message",
        "params": {}
      }
    ]
  }
}
```

## Field Descriptions

### Required Fields

- **id**: Unique identifier for the component (kebab-case recommended)
- **name**: Human-readable name displayed in the UI
- **category**: Category for grouping components in the palette
- **description**: Brief description of what the component does
- **inputs**: Array of input port definitions
- **outputs**: Array of output port definitions
- **properties**: Array of configurable properties

### Optional Fields

- **icon**: Icon name (from Lucide React icon set)
- **color**: Hex color code for visual identification
- **validation**: Validation rules for the component

### Property Types

- **text**: Single-line text input
- **number**: Numeric input with optional min/max
- **boolean**: Checkbox
- **select**: Dropdown with predefined options
- **multiselect**: Multi-select dropdown
- **textarea**: Multi-line text input
- **json**: JSON editor

### Validation Options

- **min/max**: For number inputs
- **pattern**: Regex pattern for text validation
- **options**: Array of {value, label} for select/multiselect
- **required**: Whether the property must be set

### Conditional Properties

Properties can be conditionally shown based on other property values:

```json
{
  "conditional": {
    "field": "transformType",
    "value": "javascript"
  }
}
```

This property will only be shown when `transformType` equals `"javascript"`.

## Component Schema Format Details

### Input and Output Ports

Ports define how data flows into and out of components:

- **id**: Unique identifier for the port within the component
- **label**: Display name shown in the UI
- **type**: Data type (string, number, boolean, array, object, any)
- **required**: Whether the port must be connected

Example:
```json
{
  "id": "userInput",
  "label": "User Input",
  "type": "string",
  "required": true
}
```

### Property Types and Use Cases

**text**: Single-line text input
- Use for: URLs, names, short strings
- Example: API endpoint, user name

**number**: Numeric input with validation
- Use for: Counts, limits, thresholds, percentages
- Supports: min, max validation
- Example: max tokens, temperature, timeout

**boolean**: Checkbox for true/false values
- Use for: Feature flags, enable/disable options
- Example: parallel execution, include metadata

**select**: Single-choice dropdown
- Use for: Predefined options, modes, strategies
- Requires: options array with value/label pairs
- Example: HTTP method, model selection

**multiselect**: Multiple-choice dropdown
- Use for: Tags, categories, multiple options
- Requires: options array with value/label pairs
- Example: output formats, feature flags

**textarea**: Multi-line text input
- Use for: Long text, code, templates, prompts
- Example: prompt templates, JavaScript expressions

**json**: JSON editor with syntax validation
- Use for: Complex structured data, configurations
- Example: HTTP headers, request body, metadata

### Validation Rules

**For Numbers:**
```json
{
  "validation": {
    "min": 0,
    "max": 100
  }
}
```

**For Text:**
```json
{
  "validation": {
    "pattern": "^https?://.*"
  }
}
```

**For Select/Multiselect:**
```json
{
  "validation": {
    "options": [
      { "value": "option1", "label": "Display Label 1" },
      { "value": "option2", "label": "Display Label 2" }
    ]
  }
}
```

### Conditional Properties

Show/hide properties based on other property values:

```json
{
  "id": "bucket",
  "label": "Bucket Name",
  "type": "text",
  "conditional": {
    "field": "storageType",
    "value": "s3"
  }
}
```

This property only appears when `storageType` equals `"s3"`.

### Icons and Colors

**Icons**: Use icon names from the [Lucide React](https://lucide.dev/) icon set
- Common icons: MessageSquare, Database, Download, Shuffle, GitBranch, Repeat, Layers, Sparkles

**Colors**: Use hex color codes for visual identification
- LLM components: `#8B5CF6` (purple)
- Data components: `#10B981` (green)
- Control components: `#F59E0B` (amber)

### Component Validation

Define validation rules for the entire component:

```json
{
  "validation": {
    "requiredInputs": ["input1", "input2"],
    "requiredOutputs": ["output1"],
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

## Adding New Components

1. Create a new JSON file in the appropriate category directory
2. Follow the schema structure above
3. Ensure all required fields are present
4. Validate your JSON syntax
5. Test the component definition loads without errors
6. Restart the application to load the new component

### Best Practices

- Use clear, descriptive names and labels
- Provide helpful descriptions that explain what the component does
- Set sensible default values for properties
- Use validation to prevent invalid configurations
- Group related properties together
- Use conditional properties to reduce UI clutter
- Choose appropriate property types for the data being configured
- Include all necessary inputs and outputs for the component's functionality

## Error Handling

- Invalid JSON files will be logged but won't crash the application
- Missing required fields will cause the component to be skipped
- Check server logs for validation errors

## Examples

See the existing component files in this directory for complete examples:

### LLM Components
- `llm/prompt.json` - Simple LLM prompt component with basic configuration
- `llm/chat.json` - Chat component with conversation history management
- `llm/completion.json` - Advanced text completion with fine-grained control over model parameters

### Data Components
- `data/fetch.json` - HTTP data fetching from external APIs
- `data/transform.json` - Data transformation using JavaScript, templates, or JSON Path
- `data/store.json` - Store data to databases, caches, or external storage systems

### Control Flow Components
- `control/condition.json` - Conditional branching based on expressions
- `control/loop.json` - Iteration over collections with parallel execution support
- `control/parallel.json` - Execute multiple workflow branches concurrently
