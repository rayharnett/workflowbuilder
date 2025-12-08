# Component Catalog

This document provides a quick reference for all available workflow components.

## LLM Components

### LLM Prompt
**File:** `llm/prompt.json`  
**ID:** `llm-prompt`  
**Icon:** MessageSquare  
**Color:** #8B5CF6 (purple)

Send a prompt to a language model and receive a response.

**Inputs:**
- Input (string, required)

**Outputs:**
- Response (string, required)

**Key Properties:**
- Model selection (GPT-4, GPT-3.5 Turbo, Claude 3)
- Prompt template (textarea)
- Temperature (0-2)
- Max tokens (1-4096)

**Use Cases:**
- Simple text generation
- Question answering
- Text analysis
- Content creation

---

### LLM Chat
**File:** `llm/chat.json`  
**ID:** `llm-chat`  
**Icon:** MessageCircle  
**Color:** #8B5CF6 (purple)

Maintain a conversation with a language model using chat history.

**Inputs:**
- User Message (string, required)
- Chat History (array, optional)

**Outputs:**
- Assistant Response (string, required)
- Updated History (array, required)

**Key Properties:**
- Model selection (GPT-4, GPT-3.5 Turbo, Claude 3)
- System prompt (textarea)
- Temperature (0-2)

**Use Cases:**
- Multi-turn conversations
- Contextual interactions
- Chatbots
- Interactive assistants

---

### LLM Completion
**File:** `llm/completion.json`  
**ID:** `llm-completion`  
**Icon:** Sparkles  
**Color:** #8B5CF6 (purple)

Generate text completion using a language model with advanced configuration options.

**Inputs:**
- Prompt (string, required)
- Context (string, optional)

**Outputs:**
- Completion (string, required)
- Metadata (object, optional)

**Key Properties:**
- Model selection (GPT-4, GPT-4 Turbo, GPT-3.5 Turbo, Claude 3 Opus, Claude 3 Sonnet)
- Temperature (0-2)
- Max tokens (1-8192)
- Top P (0-1)
- Frequency penalty (-2 to 2)
- Presence penalty (-2 to 2)
- Stop sequences
- Include metadata flag

**Use Cases:**
- Fine-tuned text generation
- Advanced prompt engineering
- Custom completion parameters
- Metadata collection

---

## Data Components

### Fetch Data
**File:** `data/fetch.json`  
**ID:** `data-fetch`  
**Icon:** Download  
**Color:** #10B981 (green)

Fetch data from an external API or database.

**Inputs:**
- Trigger (any, optional)

**Outputs:**
- Fetched Data (any, required)
- Error (string, optional)

**Key Properties:**
- URL (text, required)
- HTTP method (GET, POST, PUT, DELETE)
- Headers (JSON)
- Request body (JSON)

**Use Cases:**
- API integration
- External data retrieval
- HTTP requests
- RESTful API calls

---

### Transform Data
**File:** `data/transform.json`  
**ID:** `data-transform`  
**Icon:** Shuffle  
**Color:** #10B981 (green)

Transform data using JavaScript expressions or templates.

**Inputs:**
- Input Data (any, required)

**Outputs:**
- Transformed Data (any, required)

**Key Properties:**
- Transform type (JavaScript, Template, JSON Path)
- Expression (textarea, required)

**Use Cases:**
- Data mapping
- Format conversion
- Field extraction
- Data manipulation

---

### Store Data
**File:** `data/store.json`  
**ID:** `data-store`  
**Icon:** Database  
**Color:** #10B981 (green)

Store data to a database, cache, or external storage system.

**Inputs:**
- Data to Store (any, required)
- Storage Key (string, optional)

**Outputs:**
- Success (boolean, required)
- Stored Key (string, required)
- Error (string, optional)

**Key Properties:**
- Storage type (Database, Cache, File System, S3, Blob Storage)
- Collection/table name (text, required)
- Operation (Insert, Update, Upsert, Replace)
- TTL for cache (conditional)
- File path (conditional)
- Bucket name (conditional)
- Overwrite existing flag
- Validate schema flag

**Use Cases:**
- Data persistence
- Caching
- File storage
- Cloud storage integration
- Database operations

---

## Control Flow Components

### Condition
**File:** `control/condition.json`  
**ID:** `control-condition`  
**Icon:** GitBranch  
**Color:** #F59E0B (amber)

Branch workflow execution based on a condition.

**Inputs:**
- Input (any, required)

**Outputs:**
- True Branch (any, optional)
- False Branch (any, optional)

**Key Properties:**
- Condition (textarea, required)
- Operator (Equals, Not Equals, Greater Than, Less Than, Contains, Custom)
- Compare value (text)

**Use Cases:**
- Conditional logic
- Decision making
- Flow control
- Branch execution

---

### Loop
**File:** `control/loop.json`  
**ID:** `control-loop`  
**Icon:** Repeat  
**Color:** #F59E0B (amber)

Iterate over a collection and execute workflow for each item.

**Inputs:**
- Collection (array, required)

**Outputs:**
- Current Item (any, required)
- Current Index (number, required)
- All Results (array, required)

**Key Properties:**
- Max iterations (1-10000)
- Run in parallel flag

**Use Cases:**
- Array processing
- Batch operations
- Iterative tasks
- Collection transformation

---

### Parallel Execution
**File:** `control/parallel.json`  
**ID:** `control-parallel`  
**Icon:** Layers  
**Color:** #F59E0B (amber)

Execute multiple workflow branches in parallel and aggregate results.

**Inputs:**
- Input Data (any, required)

**Outputs:**
- Branch 1 Output (any, optional)
- Branch 2 Output (any, optional)
- Branch 3 Output (any, optional)
- Aggregated Results (array, required)

**Key Properties:**
- Number of branches (2-10)
- Wait for all branches flag
- Timeout in seconds (1-300)
- Aggregation strategy (Array, Merge, First Complete, Fastest)
- Fail on any error flag
- Max concurrency (1-20)

**Use Cases:**
- Concurrent execution
- Performance optimization
- Multiple API calls
- Parallel processing
- Result aggregation

---

## Component Categories

### By Category

**LLM (3 components)**
- LLM Prompt
- LLM Chat
- LLM Completion

**Data (3 components)**
- Fetch Data
- Transform Data
- Store Data

**Control (3 components)**
- Condition
- Loop
- Parallel Execution

### By Use Case

**Text Generation**
- LLM Prompt
- LLM Chat
- LLM Completion

**Data Integration**
- Fetch Data
- Store Data

**Data Processing**
- Transform Data
- Loop

**Flow Control**
- Condition
- Loop
- Parallel Execution

**Performance**
- Parallel Execution
- Loop (with parallel flag)

## Quick Reference

| Component | Category | Inputs | Outputs | Key Feature |
|-----------|----------|--------|---------|-------------|
| LLM Prompt | llm | 1 | 1 | Simple prompting |
| LLM Chat | llm | 2 | 2 | Conversation history |
| LLM Completion | llm | 2 | 2 | Advanced parameters |
| Fetch Data | data | 1 | 2 | HTTP requests |
| Transform Data | data | 1 | 1 | Data transformation |
| Store Data | data | 2 | 3 | Data persistence |
| Condition | control | 1 | 2 | Branching logic |
| Loop | control | 1 | 3 | Iteration |
| Parallel Execution | control | 1 | 4 | Concurrent execution |

## Adding More Components

To extend the component library:

1. Identify the category (llm, data, control, or create new)
2. Create a JSON file following the schema
3. Add entry to this catalog
4. Update README.md examples section
5. Test the component in the designer

See `COMPONENT_SCHEMA.md` for detailed schema documentation.
