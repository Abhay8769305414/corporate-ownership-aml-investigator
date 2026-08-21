# Corporate Ownership & AML Investigator

An interactive full-stack graph application designed to investigate multi-hop corporate structures, ultimate beneficial owners (UBO), circular ownership networks, and shared nominee director risks. Backed by **CognoDB** (using OpenCypher via the Bolt protocol) and built with **FastAPI** (Python) and **Next.js** (App Router, Tailwind CSS, and React Force Graph).

---

## Why a Graph Database?

Relational databases (RDBMS) struggle with the variable-length traversals and complex topology analysis required in modern Anti-Money Laundering (AML) investigations.

1. **Exponentially Slow Joins**: Identifying an Ultimate Beneficial Owner (UBO) who controls an operating company through 4–5 hops of holding companies requires multiple self-joins or recursive Common Table Expressions (CTEs). As data grows, query performance degrades exponentially.
2. **Relational Nightmares for Cycles**: Finding circular ownership structures (e.g., Company A owns Company B -> owns Company C -> owns Company A) is extremely difficult to express in SQL, requiring complex recursion and loop-breaking logic. In Cypher, it is a single line: `(c:Company)-[:OWNS*2..6]->(c)`.
3. **Dynamic Schema & Heterogeneous Paths**: Graph databases allow entities (Persons, Companies, Jurisdictions) and their relationships (OWNS, DIRECTOR_OF, LOCATED_IN) to have unique properties (percentages, shares, appointment dates) and traverse them dynamically without rigid schema joins.
4. **Shortest Path Analysis**: Uncovering covert connections between two seemingly unrelated entities is a native, optimized traversal algorithm in graph databases (`shortestPath`), whereas in SQL it requires computing all combinations of paths.

---

## Data Model & Schema

```mermaid
classDiagram
    class Person {
        +String id
        +String name
        +String nationality
        +Boolean is_pep
        +Float net_worth
    }
    class Company {
        +String id
        +String name
        +String country
        +String jurisdiction
        +String incorporation_date
        +Float risk_score
    }
    class Jurisdiction {
        +String code
        +String name
        +Boolean is_tax_haven
    }

    Person --> Company : OWNS {percentage: Float, shares: Int}
    Company --> Company : OWNS {percentage: Float, shares: Int}
    Person --> Company : DIRECTOR_OF {appointed_date: String}
    Company --> Jurisdiction : LOCATED_IN
```

### Nodes
- **`Company`**: Represents corporate entities. Includes attributes such as `risk_score` (representing AML risk) and corporate jurisdiction.
- **`Person`**: Represents human individuals. Includes attributes for Politically Exposed Person (`is_pep`) status and net worth.
- **`Jurisdiction`**: Represents countries or sovereign jurisdictions, detailing whether they are tax havens.

### Relationships
- **`OWNS`**: Links a `Person` or a `Company` to another `Company` with properties `percentage` (float representation of ownership percentage) and `shares` (integer).
- **`DIRECTOR_OF`**: Links a `Person` to a `Company` with the `appointed_date` string.
- **`LOCATED_IN`**: Links a `Company` to its incorporating `Jurisdiction`.

---

## CognoDB Setup Guide

CognoDB is a managed graph database service. It is fully compatible with the official Neo4j Bolt driver and supports standard OpenCypher queries.

1. **Instance Creation**:
   - Access the CognoDB console.
   - Deploy a new graph database instance.
   - Choose OpenCypher / Neo4j compatible mode.
2. **Credentials Extraction**:
   - Save the Bolt connection URL (`bolt+s://...`).
   - Extract the auto-generated password.
   - Set the default username to `cognodb` (unless configured otherwise).
3. **Environment Setup**:
   - Copy `.env.example` to `.env` in the root folder.
   - Replace the placeholders with your connection details:
     ```env
     COGNODB_URI=bolt+s://your-instance-domain.cogno.db:7687
     COGNODB_USER=cognodb
     COGNODB_PASSWORD=your-secret-password
     ```

---

## Core Cypher Queries Breakdown

### 1. Ultimate Beneficial Ownership (UBO) Detection
Finds all human owners (`Person`) who control a company directly or indirectly across 1 to 5 hops of ownership:
```cypher
MATCH path = (p:Person)-[:OWNS*1..5]->(target:Company {id: $companyId})
RETURN p, path, length(path) as depth
```
* **Breakdown**: Traverses the `OWNS` edge from a human node (`Person`) through any intermediate corporate nodes to the target company, calculating path length.

### 2. Circular Ownership Loop Detection
Discovers complex holding networks where a company owns part of itself through a loop of other companies:
```cypher
MATCH path = (c:Company {id: $companyId})-[:OWNS*2..6]->(c)
RETURN path
```
* **Breakdown**: Starts at a specific company, follows the `OWNS` relationship across 2 to 6 hops, and terminates back at the starting company node.

### 3. Shared Intermediaries & Directorship Networks
Identifies nominee directors managing multiple legal entities, which is a common red flag for shell companies:
```cypher
MATCH (p:Person)-[:DIRECTOR_OF]->(c1:Company), (p)-[:DIRECTOR_OF]->(c2:Company)
WHERE c1.id <> c2.id
RETURN p, c1, c2
```
* **Breakdown**: Matches any individual who serves as a director for two distinct company nodes, returning the shared individual and the linked companies.

### 4. Shortest Path Covert Connections
Finds the shortest network path (up to 10 connections deep) between two arbitrary entities:
```cypher
MATCH path = shortestPath((start)-[*1..10]-(end))
WHERE start.id = $startId AND end.id = $endId
RETURN path
```
* **Breakdown**: Uses the native graph `shortestPath` function to find any connection (regardless of relationship type or direction) between a start and target node.

---

## Local Setup & Run Commands

### Prerequisites
- Python 3.10+
- Node.js 18+
- npm or yarn

### 1. Setup Backend & Seed Database
```bash
# Navigate to backend
cd backend

# Create virtual environment
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt

# Run seed script (from the root directory, with activated venv)
cd ..
python scripts/seed.py

# Run backend server (from backend directory)
cd backend
uvicorn main:app --reload --port 8000
```

### 2. Setup Frontend
```bash
# Navigate to frontend
cd frontend

# Install dependencies
npm install

# Run dev server
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) to access the interactive investigator UI.
