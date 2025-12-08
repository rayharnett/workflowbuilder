# Requirements Document

## Introduction

This document specifies the requirements for a Next.js-based workflow designer application that enables users to create, manage, and publish agent workflows. The application serves as a micro front-end within the HR Assist platform, providing visual workflow composition capabilities with version control, approval workflows, and audit logging. Workflows are stored in MongoDB as JSON and executed by a separate Google ADK implementation.

## Glossary

- **Workflow Designer**: The visual interface component that allows users to create and edit workflows through drag-and-drop interactions
- **Workflow**: A JSON-based configuration defining a sequence of agent operations, stored in MongoDB
- **Component**: A reusable workflow node type defined by a JSON configuration file, representing a single operation or action
- **Node**: An instance of a Component placed within a Workflow
- **Properties Panel**: The interface displaying editable properties for a selected Component or Node
- **Production Workflow**: A Workflow that has been approved and is marked as ready for execution in production environments
- **Business Approver**: A team member with authority to approve Workflows for production deployment
- **Delegate**: A team member authorized to approve Workflows on behalf of the Business Approver
- **Audit Log**: A chronological record of all changes made to Workflows, including version history
- **HR Assist**: The parent application that hosts the Workflow Designer as a micro front-end
- **MongoDB**: The database system used to persist Workflow data and metadata
- **Google ADK**: The execution environment that processes approved Workflows using LLMs

## Requirements

### Requirement 1

**User Story:** As a workflow creator, I want to view all my team's workflows in a centralized list, so that I can quickly access and manage existing workflows.

#### Acceptance Criteria

1. WHEN a user navigates to the main page THEN the Workflow Designer SHALL display a page titled "My Team's Agent Workflows"
2. WHEN the main page loads THEN the Workflow Designer SHALL retrieve all Workflows from MongoDB and display them in a table format
3. WHEN displaying Workflows in the table THEN the Workflow Designer SHALL show the workflow name, last editor, last edit timestamp, and production status for each Workflow
4. WHEN a Workflow has been promoted to production THEN the Workflow Designer SHALL display a visual indicator in the production status column
5. WHEN the table contains more than 20 Workflows THEN the Workflow Designer SHALL implement pagination with configurable page size

### Requirement 2

**User Story:** As a workflow creator, I want to create new workflows using a visual designer, so that I can build agent workflows without writing JSON manually.

#### Acceptance Criteria

1. WHEN a user clicks a create button on the main page THEN the Workflow Designer SHALL navigate to a new workflow editing interface
2. WHEN the workflow editing interface loads THEN the Workflow Designer SHALL display a canvas area, component palette, and Properties Panel
3. WHEN the application starts THEN the Workflow Designer SHALL load all Component definitions from JSON files in a designated directory
4. WHEN Component definitions are loaded THEN the Workflow Designer SHALL populate the component palette with available Components
5. WHEN a user drags a Component from the palette to the canvas THEN the Workflow Designer SHALL create a new Node instance at the drop location

### Requirement 3

**User Story:** As a workflow creator, I want to configure individual workflow nodes, so that I can customize each operation's behavior.

#### Acceptance Criteria

1. WHEN a user clicks on a Node in the canvas THEN the Workflow Designer SHALL display the Properties Panel for that Node
2. WHEN the Properties Panel is displayed THEN the Workflow Designer SHALL render input fields based on the Component's JSON definition
3. WHEN a user modifies a property value THEN the Workflow Designer SHALL update the Node's configuration immediately
4. WHEN a property has validation rules defined in the Component JSON THEN the Workflow Designer SHALL validate input and display error messages for invalid values
5. WHEN a user deselects a Node THEN the Workflow Designer SHALL hide or clear the Properties Panel

### Requirement 4

**User Story:** As a workflow creator, I want to connect workflow nodes with arrows, so that I can define the execution flow between operations.

#### Acceptance Criteria

1. WHEN a user clicks and drags from a Node's output port THEN the Workflow Designer SHALL display a connection line following the cursor
2. WHEN a user releases the drag over another Node's input port THEN the Workflow Designer SHALL create a connection between the two Nodes
3. WHEN a connection is created THEN the Workflow Designer SHALL render an arrow from the source Node to the target Node
4. WHEN a user clicks on a connection arrow THEN the Workflow Designer SHALL allow deletion of that connection
5. WHEN a user moves a Node THEN the Workflow Designer SHALL update all connected arrows to maintain proper positioning

### Requirement 5

**User Story:** As a workflow creator, I want to save my workflow changes, so that my work is persisted and can be retrieved later.

#### Acceptance Criteria

1. WHEN a user clicks a save button THEN the Workflow Designer SHALL serialize the canvas state to JSON format
2. WHEN the Workflow is serialized THEN the Workflow Designer SHALL include all Nodes, connections, positions, and property values
3. WHEN the JSON is generated THEN the Workflow Designer SHALL store the Workflow in MongoDB with metadata including creator, timestamp, and version number
4. WHEN a save operation completes successfully THEN the Workflow Designer SHALL display a confirmation message to the user
5. WHEN a save operation fails THEN the Workflow Designer SHALL display an error message with details about the failure

### Requirement 6

**User Story:** As a workflow creator, I want to edit existing workflows, so that I can update and improve workflows over time.

#### Acceptance Criteria

1. WHEN a user clicks on a Workflow in the main table THEN the Workflow Designer SHALL navigate to the workflow editing interface
2. WHEN the editing interface loads for an existing Workflow THEN the Workflow Designer SHALL retrieve the Workflow JSON from MongoDB
3. WHEN the Workflow JSON is retrieved THEN the Workflow Designer SHALL deserialize and render all Nodes, connections, and properties on the canvas
4. WHEN a user makes changes to an existing Workflow THEN the Workflow Designer SHALL track the modification and update the last editor metadata
5. WHEN a user saves changes to an existing Workflow THEN the Workflow Designer SHALL create a new version entry in the Audit Log

### Requirement 7

**User Story:** As a workflow creator, I want to view the version history of workflows, so that I can track changes and revert to previous versions if needed.

#### Acceptance Criteria

1. WHEN a user accesses a Workflow's version history THEN the Workflow Designer SHALL retrieve all versions from the Audit Log in MongoDB
2. WHEN displaying version history THEN the Workflow Designer SHALL show version number, editor, timestamp, and change description for each version
3. WHEN a user selects a previous version THEN the Workflow Designer SHALL display that version's JSON in a read-only view
4. WHEN viewing a previous version THEN the Workflow Designer SHALL provide an option to restore that version as the current working version
5. WHEN a version is restored THEN the Workflow Designer SHALL create a new version entry indicating the restoration action

### Requirement 8

**User Story:** As a business approver, I want to review and approve workflows before production deployment, so that I can ensure quality and compliance.

#### Acceptance Criteria

1. WHEN a workflow creator submits a Workflow for approval THEN the Workflow Designer SHALL change the Workflow status to "Pending Approval"
2. WHEN a Workflow is pending approval THEN the Workflow Designer SHALL display the Workflow in an approval queue visible to Business Approvers and Delegates
3. WHEN a Business Approver or Delegate reviews a pending Workflow THEN the Workflow Designer SHALL provide options to approve or reject with comments
4. WHEN a Workflow is approved THEN the Workflow Designer SHALL mark the Workflow as production-ready and record the approver and timestamp
5. WHEN a Workflow is rejected THEN the Workflow Designer SHALL return the Workflow to draft status and notify the creator with rejection comments

### Requirement 9

**User Story:** As a team administrator, I want to configure component definitions through JSON files, so that I can extend the workflow designer without code changes.

#### Acceptance Criteria

1. WHEN the application starts THEN the Workflow Designer SHALL scan a designated directory for Component definition JSON files
2. WHEN a Component JSON file is found THEN the Workflow Designer SHALL parse and validate the file structure
3. WHEN a Component definition includes property specifications THEN the Workflow Designer SHALL use those specifications to generate the Properties Panel UI
4. WHEN a Component definition includes visual metadata THEN the Workflow Designer SHALL use that metadata for rendering the Component in the palette and canvas
5. WHEN a Component JSON file is invalid THEN the Workflow Designer SHALL log an error and skip that Component without crashing the application

### Requirement 10

**User Story:** As a compliance officer, I want to view a complete audit log of workflow changes, so that I can track all modifications for compliance purposes.

#### Acceptance Criteria

1. WHEN a user accesses the audit log THEN the Workflow Designer SHALL retrieve all audit entries from MongoDB
2. WHEN displaying audit entries THEN the Workflow Designer SHALL show timestamp, user, action type, workflow name, and change details
3. WHEN a user filters the audit log THEN the Workflow Designer SHALL support filtering by date range, user, workflow, and action type
4. WHEN audit entries are displayed THEN the Workflow Designer SHALL order them chronologically with most recent first
5. WHEN an audit entry is selected THEN the Workflow Designer SHALL display detailed information including before and after states

### Requirement 11

**User Story:** As a workflow creator, I want to move nodes around the canvas freely, so that I can organize my workflow visually.

#### Acceptance Criteria

1. WHEN a user clicks and drags a Node THEN the Workflow Designer SHALL move the Node to follow the cursor position
2. WHEN a Node is being dragged THEN the Workflow Designer SHALL update connected arrows in real-time
3. WHEN a user releases a dragged Node THEN the Workflow Designer SHALL fix the Node at the final position
4. WHEN multiple Nodes are selected THEN the Workflow Designer SHALL allow moving all selected Nodes together
5. WHEN a Node is moved THEN the Workflow Designer SHALL mark the Workflow as modified requiring save

### Requirement 12

**User Story:** As a workflow creator, I want to delete nodes and connections, so that I can remove unwanted elements from my workflow.

#### Acceptance Criteria

1. WHEN a user selects a Node and presses delete THEN the Workflow Designer SHALL remove the Node from the canvas
2. WHEN a Node is deleted THEN the Workflow Designer SHALL remove all connections associated with that Node
3. WHEN a user clicks on a connection and presses delete THEN the Workflow Designer SHALL remove only that connection
4. WHEN an element is deleted THEN the Workflow Designer SHALL mark the Workflow as modified requiring save
5. WHEN a user attempts to delete a Node THEN the Workflow Designer SHALL prompt for confirmation before deletion

### Requirement 13

**User Story:** As a workflow creator, I want to duplicate existing workflows, so that I can create variations without starting from scratch.

#### Acceptance Criteria

1. WHEN a user selects a Workflow and clicks duplicate THEN the Workflow Designer SHALL create a copy of the Workflow with a new unique identifier
2. WHEN a Workflow is duplicated THEN the Workflow Designer SHALL append a suffix to the name indicating it is a copy
3. WHEN a duplicate is created THEN the Workflow Designer SHALL set the creator to the current user and reset the production status to draft
4. WHEN a duplicate is created THEN the Workflow Designer SHALL preserve all Nodes, connections, and property values from the original
5. WHEN a duplicate is saved THEN the Workflow Designer SHALL store it as a new independent Workflow in MongoDB

### Requirement 14

**User Story:** As a workflow creator, I want to search and filter workflows, so that I can quickly find specific workflows in large lists.

#### Acceptance Criteria

1. WHEN a user types in a search field THEN the Workflow Designer SHALL filter the workflow table to show only matching Workflows
2. WHEN searching THEN the Workflow Designer SHALL match against workflow name, creator, and last editor fields
3. WHEN a user applies a status filter THEN the Workflow Designer SHALL display only Workflows matching the selected status
4. WHEN a user applies a date range filter THEN the Workflow Designer SHALL display only Workflows modified within that range
5. WHEN filters are cleared THEN the Workflow Designer SHALL restore the full workflow list

### Requirement 15

**User Story:** As a workflow creator, I want to validate my workflow before submission, so that I can catch errors early.

#### Acceptance Criteria

1. WHEN a user clicks a validate button THEN the Workflow Designer SHALL check the Workflow for structural errors
2. WHEN validation runs THEN the Workflow Designer SHALL verify all required Node properties are populated
3. WHEN validation runs THEN the Workflow Designer SHALL check for disconnected Nodes and circular dependencies
4. WHEN validation errors are found THEN the Workflow Designer SHALL display error messages with specific Node references
5. WHEN validation passes THEN the Workflow Designer SHALL display a success message and enable submission for approval

### Requirement 16

**User Story:** As a workflow creator, I want to export and import workflows as JSON files, so that I can share workflows or migrate them between environments.

#### Acceptance Criteria

1. WHEN a user clicks an export button THEN the Workflow Designer SHALL generate a JSON file containing the complete Workflow definition
2. WHEN exporting THEN the Workflow Designer SHALL include all Nodes, connections, properties, and metadata in the JSON
3. WHEN a user clicks an import button THEN the Workflow Designer SHALL prompt for a JSON file selection
4. WHEN a JSON file is imported THEN the Workflow Designer SHALL validate the file structure before loading
5. WHEN an imported Workflow is loaded THEN the Workflow Designer SHALL render it on the canvas as a new draft Workflow

### Requirement 17

**User Story:** As a workflow creator, I want to see visual feedback during drag operations, so that I understand where elements will be placed.

#### Acceptance Criteria

1. WHEN a user drags a Component from the palette THEN the Workflow Designer SHALL display a ghost image following the cursor
2. WHEN a dragged Component is over a valid drop zone THEN the Workflow Designer SHALL highlight the drop zone
3. WHEN a dragged Component is over an invalid area THEN the Workflow Designer SHALL display a visual indicator that dropping is not allowed
4. WHEN creating a connection THEN the Workflow Designer SHALL display a temporary line from the source port to the cursor
5. WHEN a connection target is valid THEN the Workflow Designer SHALL highlight the target port

### Requirement 18

**User Story:** As a workflow creator, I want to undo and redo my changes, so that I can easily correct mistakes.

#### Acceptance Criteria

1. WHEN a user makes a change to the Workflow THEN the Workflow Designer SHALL add the change to an undo stack
2. WHEN a user clicks undo or presses Ctrl+Z THEN the Workflow Designer SHALL revert the last change and update the canvas
3. WHEN a user clicks redo or presses Ctrl+Y THEN the Workflow Designer SHALL reapply the last undone change
4. WHEN the undo stack is empty THEN the Workflow Designer SHALL disable the undo button
5. WHEN the redo stack is empty THEN the Workflow Designer SHALL disable the redo button

### Requirement 19

**User Story:** As a workflow creator, I want to zoom and pan the canvas, so that I can work with large workflows effectively.

#### Acceptance Criteria

1. WHEN a user scrolls the mouse wheel THEN the Workflow Designer SHALL zoom the canvas in or out centered on the cursor position
2. WHEN a user clicks and drags on empty canvas space THEN the Workflow Designer SHALL pan the viewport
3. WHEN a user clicks a fit-to-screen button THEN the Workflow Designer SHALL adjust zoom and position to show all Nodes
4. WHEN zooming THEN the Workflow Designer SHALL maintain readable text and proportional Node sizes
5. WHEN the canvas is panned or zoomed THEN the Workflow Designer SHALL preserve the viewport state when saving

### Requirement 20

**User Story:** As a system administrator, I want to configure team membership and approver roles, so that I can control who can approve workflows.

#### Acceptance Criteria

1. WHEN an administrator accesses team settings THEN the Workflow Designer SHALL display a list of team members
2. WHEN an administrator assigns the Business Approver role THEN the Workflow Designer SHALL grant that user approval permissions
3. WHEN an administrator assigns the Delegate role THEN the Workflow Designer SHALL grant that user approval permissions equivalent to the Business Approver
4. WHEN a user without approval permissions views a pending Workflow THEN the Workflow Designer SHALL display the Workflow in read-only mode
5. WHEN approver roles are changed THEN the Workflow Designer SHALL update permissions immediately without requiring logout
