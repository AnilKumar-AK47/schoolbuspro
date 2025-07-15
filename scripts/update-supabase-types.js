// Script to update Supabase types with organization_id fields
// This script adds organization_id to all relevant table types

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const typesFilePath = path.join(__dirname, '../src/integrations/supabase/types.ts');

// Read the current types file
let content = fs.readFileSync(typesFilePath, 'utf8');

// Tables that need organization_id field
const tablesToUpdate = [
  'profiles',
  'routes', 
  'buses',
  'students',
  'payments',
  'fee_slabs',
  'route_changes'
];

// Function to add organization_id to a table's Row, Insert, and Update types
function addOrganizationIdToTable(content, tableName) {
  // Add to Row type
  const rowPattern = new RegExp(`(${tableName}:\\s*{\\s*Row:\\s*{[^}]*?)\\s*}`, 's');
  content = content.replace(rowPattern, (match, p1) => {
    if (!p1.includes('organization_id')) {
      return p1 + '\n          organization_id: string\n        }';
    }
    return match;
  });

  // Add to Insert type
  const insertPattern = new RegExp(`(${tableName}:[^}]*Insert:\\s*{[^}]*?)\\s*}`, 's');
  content = content.replace(insertPattern, (match, p1) => {
    if (!p1.includes('organization_id')) {
      return p1 + '\n          organization_id: string\n        }';
    }
    return match;
  });

  // Add to Update type
  const updatePattern = new RegExp(`(${tableName}:[^}]*Update:\\s*{[^}]*?)\\s*}`, 's');
  content = content.replace(updatePattern, (match, p1) => {
    if (!p1.includes('organization_id')) {
      return p1 + '\n          organization_id?: string\n        }';
    }
    return match;
  });

  return content;
}

// Update all tables
tablesToUpdate.forEach(tableName => {
  content = addOrganizationIdToTable(content, tableName);
});

// Write the updated content back to the file
fs.writeFileSync(typesFilePath, content);

console.log('Supabase types updated successfully!');
console.log('Updated tables:', tablesToUpdate.join(', '));
