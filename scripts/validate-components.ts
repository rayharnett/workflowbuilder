/**
 * Script to validate all component definition JSON files
 */

import fs from 'fs';
import path from 'path';
import { ComponentDefinitionSchema } from '../lib/schemas/componentSchema';

const componentsDir = path.resolve(process.cwd(), 'components');

function scanDirectory(dirPath: string): string[] {
  const files: string[] = [];
  
  try {
    const entries = fs.readdirSync(dirPath, { withFileTypes: true });
    
    for (const entry of entries) {
      const fullPath = path.join(dirPath, entry.name);
      
      if (entry.isDirectory()) {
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

function validateComponent(filePath: string): boolean {
  try {
    const fileContent = fs.readFileSync(filePath, 'utf-8');
    const jsonData = JSON.parse(fileContent);
    
    // Validate against Zod schema
    ComponentDefinitionSchema.parse(jsonData);
    
    console.log(`✓ ${path.relative(componentsDir, filePath)} - Valid`);
    return true;
  } catch (error) {
    console.error(`✗ ${path.relative(componentsDir, filePath)} - Invalid`);
    if (error instanceof Error) {
      console.error(`  Error: ${error.message}`);
    }
    return false;
  }
}

// Main execution
console.log('Validating component definitions...\n');

const jsonFiles = scanDirectory(componentsDir);
console.log(`Found ${jsonFiles.length} component files\n`);

let validCount = 0;
let invalidCount = 0;

for (const filePath of jsonFiles) {
  if (validateComponent(filePath)) {
    validCount++;
  } else {
    invalidCount++;
  }
}

console.log(`\nValidation complete:`);
console.log(`  Valid: ${validCount}`);
console.log(`  Invalid: ${invalidCount}`);

if (invalidCount > 0) {
  process.exit(1);
}
