import { describe, it, expect, beforeEach } from 'vitest';
import { GET } from '@/app/api/components/route';
import { GET as GETById } from '@/app/api/components/[id]/route';
import { clearComponentCache } from '@/lib/services/componentLoader';

describe('Components API', () => {
  beforeEach(() => {
    clearComponentCache();
  });

  describe('GET /api/components', () => {
    it('should return all component definitions', async () => {
      const response = await GET();
      const data = await response.json();
      
      expect(response.status).toBe(200);
      expect(data.success).toBe(true);
      expect(data.data).toBeDefined();
      expect(Array.isArray(data.data)).toBe(true);
      expect(data.count).toBeDefined();
      expect(data.count).toBe(data.data.length);
    });

    it('should return components with valid structure', async () => {
      const response = await GET();
      const data = await response.json();
      
      if (data.data.length > 0) {
        const component = data.data[0];
        
        expect(component).toHaveProperty('id');
        expect(component).toHaveProperty('name');
        expect(component).toHaveProperty('category');
        expect(component).toHaveProperty('description');
        expect(component).toHaveProperty('inputs');
        expect(component).toHaveProperty('outputs');
        expect(component).toHaveProperty('properties');
      }
    });
  });

  describe('GET /api/components/:id', () => {
    it('should return a specific component by ID', async () => {
      // First get all components to find a valid ID
      const allResponse = await GET();
      const allData = await allResponse.json();
      
      if (allData.data.length > 0) {
        const componentId = allData.data[0].id;
        
        const response = await GETById(
          new Request('http://localhost:3000/api/components/' + componentId),
          { params: Promise.resolve({ id: componentId }) }
        );
        const data = await response.json();
        
        expect(response.status).toBe(200);
        expect(data.success).toBe(true);
        expect(data.data).toBeDefined();
        expect(data.data.id).toBe(componentId);
      }
    });

    it('should return 404 for non-existent component ID', async () => {
      const response = await GETById(
        new Request('http://localhost:3000/api/components/non-existent'),
        { params: Promise.resolve({ id: 'non-existent' }) }
      );
      const data = await response.json();
      
      expect(response.status).toBe(404);
      expect(data.success).toBe(false);
      expect(data.error).toBe('Component not found');
    });
  });
});
