'use client';

import { memo } from 'react';
import { Handle, Position, NodeProps } from 'reactflow';
import { ComponentDefinition } from '@/lib/schemas/componentSchema';
import * as LucideIcons from 'lucide-react';

interface WorkflowNodeData {
  label: string;
  componentType?: string;
  properties: Record<string, any>;
  componentDefinition?: ComponentDefinition;
}

function WorkflowNode({ data, selected }: NodeProps<WorkflowNodeData>) {
  const componentDef = data.componentDefinition;
  const componentColor = componentDef?.color ?? '#6B7280';
  const componentCategory = componentDef?.category ?? 'Component';
  const inputs = componentDef?.inputs ?? [];
  const outputs = componentDef?.outputs ?? [];
  const iconName = componentDef?.icon;

  // Get icon component
  const getIcon = () => {
    if (!iconName) return null;
    
    const Icon = (LucideIcons as any)[iconName];
    if (!Icon) return null;
    
    return <Icon className="w-5 h-5" />;
  };

  // Convert hex color to RGB for gradient
  const hexToRgb = (hex: string) => {
    const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
    return result
      ? {
          r: parseInt(result[1], 16),
          g: parseInt(result[2], 16),
          b: parseInt(result[3], 16),
        }
      : { r: 107, g: 112, b: 128 };
  };

  const rgb = hexToRgb(componentColor);
  const lightColor = `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, 0.1)`;

  return (
    <div
      className={`rounded-xl border-2 bg-white shadow-lg min-w-[200px] transition-all hover:shadow-xl ${
        selected ? 'ring-2 ring-blue-500 ring-offset-2 shadow-2xl' : ''
      }`}
      style={{
        borderColor: componentColor,
      }}
    >
      {/* Input Handles */}
      {inputs.map((input, index) => {
        const totalInputs = inputs.length || 1;
        const topPosition = ((index + 1) / (totalInputs + 1)) * 100;

        return (
          <Handle
            key={input.id}
            type="target"
            position={Position.Left}
            id={input.id}
            style={{
              top: `${topPosition}%`,
              background: input.required ? '#EF4444' : componentColor,
              width: '14px',
              height: '14px',
              border: '3px solid white',
              boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
            }}
            className="transition-all hover:scale-125"
            title={`${input.label}${input.required ? ' (required)' : ''}`}
          />
        );
      })}

      {/* Header with Icon and Color */}
      <div
        className="px-4 py-2.5 rounded-t-xl flex items-center gap-3"
        style={{
          background: `linear-gradient(135deg, ${lightColor} 0%, ${componentColor}15 100%)`,
          borderBottom: `1px solid ${componentColor}30`,
        }}
      >
        {iconName && (
          <div
            className="flex-shrink-0 w-8 h-8 rounded-lg flex items-center justify-center shadow-sm"
            style={{
              backgroundColor: componentColor,
              color: 'white',
            }}
          >
            {getIcon()}
          </div>
        )}
        <div className="flex-1 min-w-0">
          <div className="font-semibold text-sm text-gray-900 truncate">{data.label}</div>
          <div className="text-xs text-gray-500 capitalize">{componentCategory}</div>
        </div>
      </div>

      {/* Body - Show property count or status */}
      <div className="px-4 py-2.5">
        <div className="flex items-center gap-2 text-xs text-gray-500">
          <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
          </svg>
          <span>
            {Object.keys(data.properties || {}).length} {Object.keys(data.properties || {}).length === 1 ? 'property' : 'properties'}
          </span>
        </div>
      </div>

      {/* Output Handles */}
      {outputs.map((output, index) => {
        const totalOutputs = outputs.length || 1;
        const topPosition = ((index + 1) / (totalOutputs + 1)) * 100;

        return (
          <Handle
            key={output.id}
            type="source"
            position={Position.Right}
            id={output.id}
            style={{
              top: `${topPosition}%`,
              background: output.required ? '#EF4444' : componentColor,
              width: '14px',
              height: '14px',
              border: '3px solid white',
              boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
            }}
            className="transition-all hover:scale-125"
            title={`${output.label}${output.required ? ' (required)' : ''}`}
          />
        );
      })}
    </div>
  );
}

export default memo(WorkflowNode);
