import mongoose, { Schema, Document, Model } from 'mongoose';

// PortDefinition interface
export interface IPortDefinition {
  id: string;
  label: string;
  type: string;
  required: boolean;
}

// PropertyDefinition interface
export interface IPropertyDefinition {
  id: string;
  label: string;
  type: 'text' | 'number' | 'boolean' | 'select' | 'multiselect' | 'textarea' | 'json';
  defaultValue?: any;
  required?: boolean;
  validation?: {
    min?: number;
    max?: number;
    pattern?: string;
    options?: Array<{ value: string; label: string }>;
  };
  conditional?: {
    field: string;
    value: any;
  };
}

// ValidationRule interface
export interface IValidationRule {
  type: string;
  message: string;
  params?: Record<string, any>;
}

// Component interface
export interface IComponent extends Document {
  id: string;
  name: string;
  category: string;
  description: string;
  icon?: string;
  color?: string;
  
  // Port configuration
  inputs: IPortDefinition[];
  outputs: IPortDefinition[];
  
  // Property schema for Properties Panel
  properties: IPropertyDefinition[];
  
  // Validation rules
  validation?: {
    requiredInputs?: string[];
    requiredOutputs?: string[];
    customRules?: IValidationRule[];
  };
}

// PortDefinition schema
const PortDefinitionSchema = new Schema({
  id: { type: String, required: true },
  label: { type: String, required: true },
  type: { type: String, required: true },
  required: { type: Boolean, default: false },
}, { _id: false });

// PropertyDefinition schema
const PropertyDefinitionSchema = new Schema({
  id: { type: String, required: true },
  label: { type: String, required: true },
  type: {
    type: String,
    enum: ['text', 'number', 'boolean', 'select', 'multiselect', 'textarea', 'json'],
    required: true,
  },
  defaultValue: { type: Schema.Types.Mixed },
  required: { type: Boolean, default: false },
  validation: {
    min: { type: Number },
    max: { type: Number },
    pattern: { type: String },
    options: [{
      value: { type: String },
      label: { type: String },
    }],
  },
  conditional: {
    field: { type: String },
    value: { type: Schema.Types.Mixed },
  },
}, { _id: false });

// ValidationRule schema
const ValidationRuleSchema = new Schema({
  type: { type: String, required: true },
  message: { type: String, required: true },
  params: { type: Schema.Types.Mixed },
}, { _id: false });

// Component schema
const ComponentSchema = new Schema<IComponent>({
  id: { type: String, required: true, unique: true },
  name: { type: String, required: true },
  category: { type: String, required: true },
  description: { type: String, required: true },
  icon: { type: String },
  color: { type: String },
  
  // Port configuration
  inputs: { type: [PortDefinitionSchema], default: [] },
  outputs: { type: [PortDefinitionSchema], default: [] },
  
  // Property schema
  properties: { type: [PropertyDefinitionSchema], default: [] },
  
  // Validation rules
  validation: {
    requiredInputs: { type: [String] },
    requiredOutputs: { type: [String] },
    customRules: { type: [ValidationRuleSchema] },
  },
});

// Indexes for performance
ComponentSchema.index({ category: 1 });
ComponentSchema.index({ name: 'text', description: 'text' });

// Export model
const Component: Model<IComponent> = mongoose.models.Component || mongoose.model<IComponent>('Component', ComponentSchema);

export default Component;
