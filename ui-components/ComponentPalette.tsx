'use client';

import { useState, useEffect, useMemo } from 'react';
import { Search, ChevronDown, ChevronRight } from 'lucide-react';
import { ComponentDefinition } from '@/lib/schemas/componentSchema';
import * as LucideIcons from 'lucide-react';

interface ComponentPaletteProps {
  onDragStart?: (component: ComponentDefinition, event: React.DragEvent) => void;
}

export function ComponentPalette({ onDragStart }: ComponentPaletteProps) {
  const [components, setComponents] = useState<ComponentDefinition[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedCategories, setExpandedCategories] = useState<Set<string>>(new Set());
  const [hoveredComponent, setHoveredComponent] = useState<string | null>(null);

  // Fetch components on mount
  useEffect(() => {
    const fetchComponents = async () => {
      try {
        setLoading(true);
        const response = await fetch('/api/components');
        
        if (!response.ok) {
          throw new Error('Failed to fetch components');
        }
        
        const result = await response.json();
        setComponents(result.data || []);
        
        // Expand all categories by default
        const categories = new Set<string>(result.data.map((c: ComponentDefinition) => c.category));
        setExpandedCategories(categories);
        
        setError(null);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load components');
        console.error('Error fetching components:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchComponents();
  }, []);

  // Filter and group components
  const groupedComponents = useMemo(() => {
    const filtered = components.filter(component => {
      if (!searchQuery) return true;
      
      const query = searchQuery.toLowerCase();
      return (
        component.name.toLowerCase().includes(query) ||
        component.description.toLowerCase().includes(query) ||
        component.category.toLowerCase().includes(query)
      );
    });

    const grouped: Record<string, ComponentDefinition[]> = {};
    
    for (const component of filtered) {
      if (!grouped[component.category]) {
        grouped[component.category] = [];
      }
      grouped[component.category].push(component);
    }

    return grouped;
  }, [components, searchQuery]);

  // Toggle category expansion
  const toggleCategory = (category: string) => {
    setExpandedCategories(prev => {
      const next = new Set(prev);
      if (next.has(category)) {
        next.delete(category);
      } else {
        next.add(category);
      }
      return next;
    });
  };

  // Handle drag start
  const handleDragStart = (component: ComponentDefinition, event: React.DragEvent) => {
    // Set drag data
    event.dataTransfer.setData('application/reactflow', JSON.stringify({
      type: component.id,
      componentData: component,
    }));
    event.dataTransfer.effectAllowed = 'move';

    // Create ghost image for drag
    const dragElement = event.currentTarget as HTMLElement;
    const clone = dragElement.cloneNode(true) as HTMLElement;
    clone.style.position = 'absolute';
    clone.style.top = '-1000px';
    clone.style.opacity = '0.8';
    clone.style.pointerEvents = 'none';
    document.body.appendChild(clone);
    
    // Set the drag image
    event.dataTransfer.setDragImage(clone, 0, 0);
    
    // Clean up the clone after drag starts
    setTimeout(() => {
      document.body.removeChild(clone);
    }, 0);

    // Call parent handler if provided
    if (onDragStart) {
      onDragStart(component, event);
    }
  };

  // Get icon component
  const getIcon = (iconName?: string) => {
    if (!iconName) return null;
    
    const Icon = (LucideIcons as any)[iconName];
    if (!Icon) return null;
    
    return <Icon className="w-4 h-4" />;
  };

  // Format category name for display
  const formatCategoryName = (category: string) => {
    return category.charAt(0).toUpperCase() + category.slice(1);
  };

  if (loading) {
    return (
      <div className="w-64 bg-white border-r border-gray-200 p-4 flex flex-col items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mb-3"></div>
        <div className="text-sm text-gray-500">Loading components...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="w-64 bg-white border-r border-gray-200 p-4">
        <div className="bg-red-50 border border-red-200 rounded-md p-3">
          <div className="flex items-start gap-2">
            <svg className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
            </svg>
            <div className="text-sm text-red-800">{error}</div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="w-64 bg-white border-r border-gray-200 flex flex-col h-full">
      {/* Header */}
      <div className="p-4 border-b border-gray-200 bg-gradient-to-b from-gray-50 to-white">
        <h2 className="text-sm font-semibold text-gray-900 mb-3 flex items-center gap-2">
          <svg className="w-4 h-4 text-blue-600" fill="currentColor" viewBox="0 0 20 20">
            <path d="M3 4a1 1 0 011-1h12a1 1 0 011 1v2a1 1 0 01-1 1H4a1 1 0 01-1-1V4zM3 10a1 1 0 011-1h6a1 1 0 011 1v6a1 1 0 01-1 1H4a1 1 0 01-1-1v-6zM14 9a1 1 0 00-1 1v6a1 1 0 001 1h2a1 1 0 001-1v-6a1 1 0 00-1-1h-2z" />
          </svg>
          Components
        </h2>
        
        {/* Search */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input
            type="text"
            placeholder="Search components..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-3 py-2 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-shadow"
            title="Search for components by name, description, or category"
          />
        </div>
      </div>

      {/* Component List */}
      <div className="flex-1 overflow-y-auto p-2">
        {Object.keys(groupedComponents).length === 0 ? (
          <div className="text-sm text-gray-500 text-center py-8">
            {searchQuery ? 'No components found' : 'No components available'}
          </div>
        ) : (
          <div className="space-y-1">
            {Object.entries(groupedComponents).map(([category, categoryComponents]) => (
              <div key={category}>
                {/* Category Header */}
                <button
                  onClick={() => toggleCategory(category)}
                  className="w-full flex items-center gap-1 px-2 py-1.5 text-sm font-medium text-gray-700 hover:bg-gray-50 rounded transition-colors"
                  title={`${expandedCategories.has(category) ? 'Collapse' : 'Expand'} ${formatCategoryName(category)} category`}
                >
                  {expandedCategories.has(category) ? (
                    <ChevronDown className="w-4 h-4 text-gray-500" />
                  ) : (
                    <ChevronRight className="w-4 h-4 text-gray-500" />
                  )}
                  <span className="flex-1 text-left">{formatCategoryName(category)}</span>
                  <span className="px-1.5 py-0.5 text-xs bg-gray-100 text-gray-600 rounded-full font-medium">
                    {categoryComponents.length}
                  </span>
                </button>

                {/* Category Components */}
                {expandedCategories.has(category) && (
                  <div className="ml-2 mt-1 space-y-1">
                    {categoryComponents.map((component) => (
                      <div
                        key={component.id}
                        draggable
                        onDragStart={(e) => handleDragStart(component, e)}
                        onMouseEnter={() => setHoveredComponent(component.id)}
                        onMouseLeave={() => setHoveredComponent(null)}
                        className="relative group cursor-move"
                      >
                        <div
                          className="flex items-center gap-2 px-2 py-2 text-sm rounded border border-gray-200 bg-white hover:border-blue-400 hover:shadow-md hover:scale-[1.02] transition-all cursor-grab active:cursor-grabbing"
                          style={{
                            borderLeftWidth: '3px',
                            borderLeftColor: component.color || '#6B7280',
                          }}
                          title={`Drag to add ${component.name} to canvas`}
                        >
                          {/* Icon */}
                          <div
                            className="flex-shrink-0"
                            style={{ color: component.color || '#6B7280' }}
                          >
                            {getIcon(component.icon)}
                          </div>

                          {/* Name */}
                          <span className="flex-1 text-gray-900 truncate font-medium">
                            {component.name}
                          </span>
                        </div>

                        {/* Hover Preview */}
                        {hoveredComponent === component.id && (
                          <div className="absolute left-full ml-2 top-0 z-50 w-72 p-4 bg-gray-900 text-white text-xs rounded-lg shadow-xl pointer-events-none border border-gray-700">
                            <div className="flex items-center gap-2 mb-2">
                              <div style={{ color: component.color || '#6B7280' }}>
                                {getIcon(component.icon)}
                              </div>
                              <div className="font-semibold text-sm">{component.name}</div>
                            </div>
                            <div className="text-gray-300 mb-3 leading-relaxed">{component.description}</div>
                            
                            {component.inputs.length > 0 && (
                              <div className="mb-2 pb-2 border-b border-gray-700">
                                <div className="text-gray-400 font-medium mb-1">Inputs:</div>
                                <div className="text-gray-300 pl-2">
                                  {component.inputs.map(i => i.label).join(', ')}
                                </div>
                              </div>
                            )}
                            
                            {component.outputs.length > 0 && (
                              <div>
                                <div className="text-gray-400 font-medium mb-1">Outputs:</div>
                                <div className="text-gray-300 pl-2">
                                  {component.outputs.map(o => o.label).join(', ')}
                                </div>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Footer */}
      <div className="p-3 border-t border-gray-200 text-xs text-gray-500">
        {components.length} component{components.length !== 1 ? 's' : ''} available
      </div>
    </div>
  );
}
