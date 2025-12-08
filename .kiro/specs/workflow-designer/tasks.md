# Implementation Plan

- [x] 1. Set up project foundation and database





  - Initialize Next.js 14 project with TypeScript and App Router
  - Configure Tailwind CSS and install shadcn/ui
  - Set up MongoDB connection with Mongoose
  - Create database schemas for Workflow, AuditLog, Team, and Component models
  - Configure environment variables
  - _Requirements: All requirements depend on this foundation_

- [ ]* 1.1 Set up testing infrastructure
  - Configure Vitest for unit tests
  - Configure fast-check for property-based tests
  - Configure Playwright for functional tests
  - Create test database setup and teardown utilities
  - _Requirements: 21.1_

- [x] 2. Implement component definition loading system




  - Create component definition JSON schema with Zod
  - Implement file system scanner to load component JSONs from directory
  - Create component validation and error handling for invalid JSONs
  - Store loaded components in memory cache
  - Create API route GET /api/components to serve component definitions
  - _Requirements: 2.3, 9.1, 9.2, 9.5_

- [ ]* 2.1 Write property test for component loading
  - **Property 4: Component palette population**
  - **Validates: Requirements 2.3, 2.4**
  - _Requirements: 2.3, 2.4, 9.1, 9.2_

- [x] 3. Create workflow list page and basic CRUD operations





  - Create main page at app/page.tsx with "My Team's Agent Workflows" title
  - Implement WorkflowListPage component with data table
  - Create API routes: GET /api/workflows, POST /api/workflows, DELETE /api/workflows/:id
  - Implement table columns: name, last editor, last edit timestamp, production status
  - Add create workflow button with navigation to editor
  - _Requirements: 1.1, 1.2, 1.3, 1.4, 2.1_

- [x] 3.1 Write unit tests for workflow API routes





  - Test GET /api/workflows returns all workflows
  - Test POST /api/workflows creates new workflow
  - Test DELETE /api/workflows/:id removes workflow
  - _Requirements: 1.2_

- [ ]* 3.2 Write property test for workflow table display
  - **Property 13: Metadata tracking on save**
  - **Validates: Requirements 5.3, 6.4**
  - _Requirements: 1.3_

- [ ]* 3.3 Write functional test for workflow list page
  - **Example 1: Main page displays correct title**
  - **Example 2: Create button navigates to editor**
  - **Validates: Requirements 1.1, 2.1**
  - _Requirements: 1.1, 2.1, 21.2_

- [x] 4. Implement workflow canvas with React Flow





  - Create workflow editor page at app/workflows/[id]/page.tsx
  - Integrate React Flow library for canvas
  - Implement basic node rendering from workflow data
  - Implement edge rendering for connections
  - Add zoom and pan controls
  - Implement viewport state management
  - _Requirements: 2.2, 19.1, 19.2, 19.3, 19.4_

- [ ]* 4.1 Write property test for zoom and pan
  - **Property 19: Viewport persistence**
  - **Validates: Requirements 19.5**
  - _Requirements: 19.1, 19.2, 19.3, 19.5_

- [ ]* 4.2 Write functional test for canvas interactions
  - **Example 3: Editor displays required UI elements**
  - **Validates: Requirements 2.2**
  - _Requirements: 2.2, 21.2_

- [x] 5. Implement component palette





  - Create ComponentPalette component
  - Display components grouped by category
  - Implement search/filter functionality for components
  - Make components draggable
  - Add component preview on hover
  - _Requirements: 2.2, 2.4_

- [ ]* 5.1 Write property test for component palette population
  - **Property 4: Component palette population**
  - **Validates: Requirements 2.3, 2.4**
  - _Requirements: 2.4_

- [x] 6. Implement drag-and-drop for node creation





  - Handle component drag from palette to canvas
  - Create new node instance on drop with default properties
  - Display ghost image during drag
  - Highlight valid drop zones
  - Show invalid drop indicator
  - _Requirements: 2.5, 17.1, 17.2, 17.3_

- [ ]* 6.1 Write property test for node creation
  - **Property 6: Node creation from component**
  - **Validates: Requirements 2.5**
  - _Requirements: 2.5_

- [ ]* 6.2 Write functional test for drag-and-drop
  - Test dragging component from palette to canvas
  - Verify node created at correct position
  - Verify visual feedback during drag
  - **Validates: Requirements 2.5, 17.1, 17.2, 21.5**
  - _Requirements: 2.5, 17.1, 17.2, 17.3, 21.5_

- [x] 7. Implement properties panel with dynamic form generation





  - Create PropertiesPanel component
  - Implement dynamic form field rendering based on component schema
  - Support input types: text, number, boolean, select, multiselect, textarea, json
  - Implement property validation with Zod
  - Display validation errors inline
  - Handle conditional field visibility
  - Update node data on property change
  - _Requirements: 3.1, 3.2, 3.3, 3.4, 3.5, 9.3_

- [ ]* 7.1 Write property test for dynamic form generation
  - **Property 5: Dynamic properties panel generation**
  - **Validates: Requirements 3.2, 9.3**
  - _Requirements: 3.2, 9.3_

- [ ]* 7.2 Write property test for property modification
  - **Property 7: Property modification updates node**
  - **Validates: Requirements 3.3**
  - _Requirements: 3.3_

- [ ]* 7.3 Write property test for property validation
  - **Property 8: Property validation enforcement**
  - **Validates: Requirements 3.4**
  - _Requirements: 3.4_

- [x] 8. Implement node connections





  - Handle drag from output port to input port
  - Display temporary connection line during drag
  - Highlight valid target ports
  - Create edge on successful connection
  - Render arrows between connected nodes
  - Allow connection deletion
  - _Requirements: 4.1, 4.2, 4.3, 4.4, 17.4, 17.5_

- [ ]* 8.1 Write property test for connection creation
  - **Property 9: Connection creation between nodes**
  - **Validates: Requirements 4.2, 4.3**
  - _Requirements: 4.2, 4.3_

- [x] 9. Implement node movement and connection updates




  - Enable node dragging on canvas
  - Update node position in state
  - Update connected edges in real-time during drag
  - Support multi-select node movement
  - Mark workflow as modified on movement
  - _Requirements: 11.1, 11.2, 11.3, 11.4, 11.5_

- [ ]* 9.1 Write property test for connection updates on movement
  - **Property 10: Connection updates on node movement**
  - **Validates: Requirements 4.5, 11.2**
  - _Requirements: 4.5, 11.2_

- [ ]* 9.2 Write property test for multi-select movement
  - **Property 30: Multi-select node movement**
  - **Validates: Requirements 11.4**
  - _Requirements: 11.4_

- [x] 10. Implement node and connection deletion





  - Handle delete key press for selected nodes
  - Show confirmation dialog before deletion
  - Remove node and all connected edges
  - Handle connection deletion separately
  - Mark workflow as modified on deletion
  - _Requirements: 12.1, 12.2, 12.3, 12.4, 12.5_

- [ ]* 10.1 Write property test for cascade deletion
  - **Property 11: Cascade deletion of connections**
  - **Validates: Requirements 12.2**
  - _Requirements: 12.2_

- [ ]* 10.2 Write property test for modification tracking
  - **Property 12: Workflow modification tracking**
  - **Validates: Requirements 11.5, 12.4**
  - _Requirements: 11.5, 12.4_

- [x] 11. Implement workflow serialization and save





  - Create serialization function to convert canvas state to JSON
  - Include all nodes, edges, positions, properties, and viewport
  - Create API route PUT /api/workflows/:id for updates
  - Update metadata: lastModifiedBy, lastModifiedAt, version
  - Display save confirmation on success
  - Display error message on failure
  - _Requirements: 5.1, 5.2, 5.3, 5.4, 5.5_

- [ ]* 11.1 Write property test for serialization completeness
  - **Property 1: Workflow serialization round-trip**
  - **Validates: Requirements 5.1, 5.2, 6.3**
  - _Requirements: 5.1, 5.2, 6.3_

- [ ]* 11.2 Write property test for metadata tracking
  - **Property 13: Metadata tracking on save**
  - **Validates: Requirements 5.3, 6.4**
  - _Requirements: 5.3, 6.4_

- [x] 12. Implement workflow loading and deserialization





  - Create API route GET /api/workflows/:id
  - Implement deserialization function to restore canvas from JSON
  - Render all nodes, edges, and viewport on canvas
  - Handle navigation from workflow list to editor
  - _Requirements: 6.1, 6.2, 6.3_

- [ ]* 12.1 Write functional test for workflow editing flow
  - Test opening existing workflow
  - Verify all nodes and connections load
  - Test making modifications
  - Test saving changes
  - **Validates: Requirements 6.1, 6.2, 6.3, 21.3**
  - _Requirements: 6.1, 6.2, 6.3, 21.3_

- [x] 13. Implement audit logging system





  - Create audit log entry on every workflow save
  - Include action type, user, timestamp, and version snapshot
  - Create API route GET /api/audit-log with filtering
  - Store change details (field, oldValue, newValue)
  - _Requirements: 6.5, 10.1, 10.2_

- [ ]* 13.1 Write property test for audit log creation
  - **Property 14: Audit log creation on save**
  - **Validates: Requirements 6.5**
  - _Requirements: 6.5_

- [ ]* 13.2 Write property test for audit log ordering
  - **Property 26: Audit log chronological ordering**
  - **Validates: Requirements 10.4**
  - _Requirements: 10.4_

- [x] 14. Implement version history





  - Create VersionHistoryPanel component
  - Create API route GET /api/workflows/:id/versions
  - Display timeline of all versions with metadata
  - Implement version comparison view
  - Create API route POST /api/workflows/:id/restore
  - Create audit entry on version restoration
  - _Requirements: 7.1, 7.2, 7.3, 7.4, 7.5_

- [ ]* 14.1 Write property test for version restoration
  - **Property 27: Version restoration creates audit entry**
  - **Validates: Requirements 7.5**
  - _Requirements: 7.5_

- [x] 15. Implement audit log viewer





  - Create AuditLogViewer component
  - Display audit entries with all required fields
  - Implement filtering by date range, user, workflow, action type
  - Display detailed view for selected entry with before/after states
  - Add export to CSV functionality
  - _Requirements: 10.1, 10.2, 10.3, 10.4, 10.5_

- [ ]* 15.1 Write property test for audit log filtering
  - **Property 25: Audit log filtering correctness**
  - **Validates: Requirements 10.3**
  - _Requirements: 10.3_


- [x] 16. Implement approval workflow - submission



  - Add submit for approval button to editor
  - Create API route POST /api/workflows/:id/submit
  - Change workflow status to pending_approval
  - Record submission timestamp and user
  - Create audit log entry for submission
  - _Requirements: 8.1_

- [ ]* 16.1 Write property test for status transition on submission
  - **Property 15: Status transition on submission**
  - **Validates: Requirements 8.1**
  - _Requirements: 8.1_


- [x] 17. Implement approval workflow - approval queue




  - Create ApprovalQueue component
  - Create API route GET /api/workflows/pending
  - Display pending workflows for approvers
  - Show workflow in read-only mode for preview
  - Add approve and reject buttons with comment field
  - _Requirements: 8.2, 8.3_

- [ ]* 17.1 Write property test for permission enforcement
  - **Property 28: Permission enforcement for approvers**
  - **Property 29: Permission enforcement for non-approvers**
  - **Validates: Requirements 8.3, 20.2, 20.3, 20.4**
  - _Requirements: 8.3, 20.2, 20.3, 20.4_


- [x] 18. Implement approval workflow - approve and reject



  - Create API route POST /api/workflows/:id/approve
  - Update status to approved and mark production-ready
  - Record approver and timestamp
  - Create API route POST /api/workflows/:id/reject
  - Update status to draft on rejection
  - Record rejection comments
  - Create audit log entries for both actions
  - _Requirements: 8.4, 8.5_

- [ ]* 18.1 Write property test for approval status transition
  - **Property 16: Status transition on approval**
  - **Validates: Requirements 8.4**
  - _Requirements: 8.4_

- [ ]* 18.2 Write property test for rejection status transition
  - **Property 17: Status transition on rejection**
  - **Validates: Requirements 8.5**
  - _Requirements: 8.5_

- [ ]* 18.3 Write functional test for approval workflow
  - Test complete approval flow with different users
  - Test rejection flow
  - Verify status changes and audit entries
  - **Validates: Requirements 8.1, 8.2, 8.3, 8.4, 8.5, 21.4**
  - _Requirements: 8.1, 8.2, 8.3, 8.4, 8.5, 21.4_


- [x] 19. Implement workflow duplication



  - Add duplicate button to workflow list
  - Create API route POST /api/workflows/:id/duplicate
  - Create new workflow with unique ID
  - Append " (Copy)" suffix to name
  - Set creator to current user and status to draft
  - Preserve all nodes, connections, and properties
  - _Requirements: 13.1, 13.2, 13.3, 13.4, 13.5_

- [ ]* 19.1 Write property test for workflow duplication
  - **Property 18: Workflow duplication independence**
  - **Validates: Requirements 13.1, 13.2, 13.3, 13.4**
  - _Requirements: 13.1, 13.2, 13.3, 13.4_


- [x] 20. Implement search and filtering



  - Add search input to workflow list page
  - Implement search across name, creator, last editor fields
  - Add status filter dropdown
  - Add date range filter
  - Update API route to support query parameters
  - Add clear filters button
  - _Requirements: 14.1, 14.2, 14.3, 14.4, 14.5_

- [ ]* 20.1 Write property test for search filtering
  - **Property 19: Search filtering correctness**
  - **Validates: Requirements 14.1, 14.2**
  - _Requirements: 14.1, 14.2_

- [ ]* 20.2 Write property test for status filtering
  - **Property 20: Status filtering correctness**
  - **Validates: Requirements 14.3**
  - _Requirements: 14.3_

- [ ]* 20.3 Write property test for date range filtering
  - **Property 21: Date range filtering correctness**
  - **Validates: Requirements 14.4**
  - _Requirements: 14.4_

- [ ]* 20.4 Write functional test for search and filter
  - Test search functionality
  - Test status filter
  - Test date range filter
  - Test clearing filters
  - **Validates: Requirements 14.1, 14.2, 14.3, 14.4, 14.5, 21.2**
  - _Requirements: 14.1, 14.2, 14.3, 14.4, 14.5, 21.2_

- [x] 21. Implement pagination




  - Add pagination controls to workflow list
  - Implement page size configuration
  - Update API to support limit and offset parameters
  - Display pagination only when more than 20 workflows exist
  - _Requirements: 1.5_


- [x] 22. Implement workflow validation




  - Create validation function to check workflow structure
  - Check for required properties on all nodes
  - Detect disconnected nodes (excluding start/end types)
  - Detect circular dependencies using graph traversal
  - Display validation errors with node references
  - Add validate button to editor
  - Enable submit button only after validation passes
  - _Requirements: 15.1, 15.2, 15.3, 15.4, 15.5_

- [ ]* 22.1 Write property test for required property validation
  - **Property 22: Workflow validation detects required properties**
  - **Validates: Requirements 15.2**
  - _Requirements: 15.2_

- [ ]* 22.2 Write property test for disconnected node detection
  - **Property 23: Workflow validation detects disconnected nodes**
  - **Validates: Requirements 15.3**
  - _Requirements: 15.3_

- [ ]* 22.3 Write property test for circular dependency detection
  - **Property 24: Workflow validation detects circular dependencies**
  - **Validates: Requirements 15.3**
  - _Requirements: 15.3_


- [x] 23. Implement export and import




  - Add export button to workflow editor
  - Create API route POST /api/workflows/:id/export
  - Generate JSON file with complete workflow definition
  - Add import button to workflow list
  - Create API route POST /api/workflows/import
  - Validate imported JSON structure
  - Load imported workflow as new draft
  - _Requirements: 16.1, 16.2, 16.3, 16.4, 16.5_

- [ ]* 23.1 Write property test for export/import round-trip
  - **Property 2: Workflow export/import round-trip**
  - **Validates: Requirements 16.1, 16.2, 16.5**
  - _Requirements: 16.1, 16.2, 16.5_

- [x] 24. Implement undo/redo functionality




  - Create history stack using Immer
  - Track all workflow modifications
  - Implement undo action (Ctrl+Z)
  - Implement redo action (Ctrl+Y)
  - Update canvas state on undo/redo
  - Disable buttons when stacks are empty
  - Set maximum history size to prevent overflow
  - _Requirements: 18.1, 18.2, 18.3, 18.4, 18.5_

- [ ]* 24.1 Write property test for undo/redo round-trip
  - **Property 3: Undo/redo round-trip**
  - **Validates: Requirements 18.2, 18.3**
  - _Requirements: 18.2, 18.3_

- [ ]* 24.2 Write functional test for undo/redo
  - Test making multiple changes
  - Test undo functionality
  - Test redo functionality
  - Verify canvas state correctness
  - **Validates: Requirements 18.1, 18.2, 18.3, 21.2**
  - _Requirements: 18.1, 18.2, 18.3, 21.2_


- [x] 25. Implement team management




  - Create team settings page
  - Display list of team members
  - Create API route PUT /api/teams/:teamId/members/:userId/role
  - Allow assigning business_approver role
  - Allow assigning delegate role
  - Update permissions immediately without logout
  - _Requirements: 20.1, 20.2, 20.3, 20.5_

- [ ]* 25.1 Write functional test for team management
  - **Example 6: Team settings displays members**
  - Test role assignment
  - Verify permission updates
  - **Validates: Requirements 20.1, 20.2, 20.3, 20.5**
  - _Requirements: 20.1, 20.2, 20.3, 20.5_

- [x] 26. Implement auto-save functionality





  - Create auto-save timer (30 second interval)
  - Save workflow to localStorage on modification
  - Detect unsaved changes on page load
  - Offer recovery from auto-save
  - Clear auto-save data after successful save
  - _Requirements: Error Recovery section_


- [x] 27. Add fit-to-screen functionality




  - Add fit-to-screen button to canvas controls
  - Calculate bounding box of all nodes
  - Adjust zoom and pan to show all nodes
  - _Requirements: 19.3_


- [x] 28. Polish UI and add visual indicators




  - Add production status visual indicators to workflow list
  - Style component palette with categories
  - Add loading states for all async operations
  - Add empty states for lists
  - Implement responsive design for different screen sizes
  - Add tooltips for buttons and icons
  - _Requirements: 1.4, UI/UX improvements_


- [x] 29. Implement error handling and recovery




  - Add error boundaries for React components
  - Implement retry logic for failed API calls
  - Add user-friendly error messages
  - Implement rollback for failed optimistic updates
  - Add error logging
  - _Requirements: Error Handling section_


- [x] 30. Create sample component definitions



  - Create sample LLM components (prompt, chat, completion)
  - Create sample data components (fetch, transform, store)
  - Create sample control components (condition, loop, parallel)
  - Add icons and visual metadata
  - Document component schema format
  - _Requirements: 9.1, 9.2, 9.4_


- [x] 31. Set up database indexes



  - Create indexes for workflows collection
  - Create indexes for audit_log collection
  - Create indexes for teams collection
  - Verify query performance
  - _Requirements: Performance section_

- [x] 32. Checkpoint - Ensure all tests pass







  - Ensure all tests pass, ask the user if questions arise.

- [ ]* 33. Write comprehensive functional test suite
  - Complete workflow creation flow test
  - Complete workflow editing flow test
  - Complete approval workflow test
  - Complete drag-and-drop test
  - Complete search and filter test
  - Complete multi-user scenario test
  - **Validates: Requirements 21.1, 21.2, 21.3, 21.4, 21.5**
  - _Requirements: 21.1, 21.2, 21.3, 21.4, 21.5_
