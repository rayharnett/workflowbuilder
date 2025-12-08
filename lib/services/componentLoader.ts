import fs from 'fs';
import path from 'path';
import { ComponentDefinitionSchema, ComponentDefinition } from '../schemas/componentSchema';

// In-memory cache for component definitions
let componentCache: ComponentDefinition[] | null = null;

/**
 * Get the component definitions directory path from environment or use default
 */
function getComponentsDirectory(): string {
  const componentsPath = process.env.COMPONENT_DEFINITIONS_PATH || './components';
  return path.resolve(process.cwd(), componentsPath);
}

/**
 * Recursively scan directory for JSON files
 */
function scanDirectory(dirPath: string): string[] {
  const files: string[] = [];
  
  try {
    const entries = fs.readdirSync(dirPath, { withFileTypes: true });
    
    for (const entry of entries) {
      const fullPath = path.join(dirPath, entry.name);
      
      if (entry.isDirectory()) {
        // Recursively scan subdirectories
        files.push(...scanDirectory(fullPath));
      } else if (entry.isFile() && entry.name.endsWith('.json')) {
        files.push(fullPath);
      }
    }
  } catch (error) {
    console.error(`Error scanning directory ${dirPath}:`, error);
  }
  
  return files;
}

/**
 * Load and validate a single component definition from a JSON file
 */
function loadComponentFromFile(filePath: string): ComponentDefinition | null {
  try {
    const fileContent = fs.readFileSync(filePath, 'utf-8');
    const jsonData = JSON.parse(fileContent);
    
    // Validate against Zod schema
    const validatedComponent = ComponentDefinitionSchema.parse(jsonData);
    
    return validatedComponent;
  } catch (error) {
    // Log error but don't crash - requirement 9.5
    console.error(`Error loading component from ${filePath}:`, error);
    if (error instanceof Error) {
      console.error(`  Message: ${error.message}`);
    }
    return null;
  }
}

/**
 * Load all component definitions from the components directory
 * Returns cached components if already loaded
 */
export function loadComponentDefinitions(): ComponentDefinition[] {
  // Return cached components if available
  if (componentCache !== null) {
    return componentCache;
  }
  
  const componentsDir = getComponentsDirectory();
  const components: ComponentDefinition[] = [];
  
  // Check if directory exists
  if (!fs.existsSync(componentsDir)) {
    console.warn(`Component definitions directory not found: ${componentsDir}`);
    console.warn('Creating empty components directory...');
    try {
      fs.mkdirSync(componentsDir, { recursive: true });
    } catch (error) {
      console.error('Failed to create components directory:', error);
    }
    componentCache = [];
    return componentCache;
  }
  
  // Scan directory for JSON files
  const jsonFiles = scanDirectory(componentsDir);
  
  console.log(`Found ${jsonFiles.length} component definition files`);
  
  // Load and validate each component
  for (const filePath of jsonFiles) {
    const component = loadComponentFromFile(filePath);
    if (component) {
      components.push(component);
      console.log(`  Loaded component: ${component.name} (${component.id})`);
    }
  }
  
  console.log(`Successfully loaded ${components.length} component definitions`);
  
  // Cache the loaded components
  componentCache = components;
  
  return components;
}

/**
 * Get a specific component by ID
 */
export function getComponentById(id: string): ComponentDefinition | undefined {
  const components = loadComponentDefinitions();
  return components.find(component => component.id === id);
}

/**
 * Clear the component cache (useful for testing or hot-reloading)
 */
export function clearComponentCache(): void {
  componentCache = null;
}

/**
 * Get all components grouped by category
 */
export function getComponentsByCategory(): Record<string, ComponentDefinition[]> {
  const components = loadComponentDefinitions();
  const grouped: Record<string, ComponentDefinition[]> = {};
  
  for (const component of components) {
    if (!grouped[component.category]) {
      grouped[component.category] = [];
    }
    grouped[component.category].push(component);
  }
  
  return grouped;
}
