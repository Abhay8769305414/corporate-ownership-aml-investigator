from neo4j import Session
from neo4j.graph import Node, Relationship, Path
from typing import Dict, List, Any, Optional
from models import SearchEntityResult, DatabaseStats

def serialize_graph_elements(records) -> Dict[str, List[Dict[str, Any]]]:
    """
    Utility function to parse any combination of Node, Relationship, and Path objects
    returned by a Cypher query into a standard D3-compliant format:
    {
      "nodes": [{"id": "...", "label": "...", "properties": {...}}],
      "links": [{"source": "...", "target": "...", "type": "...", "properties": {...}}]
    }
    """
    nodes = {}
    links = []
    seen_relationships = set()

    def get_node_id(node: Node) -> str:
        # Prefer business ID 'id' or 'code', fallback to element_id
        return node.get("id") or node.get("code") or str(node.element_id)

    def add_node(node: Node):
        node_id = get_node_id(node)
        if not node_id:
            return
        
        labels = list(node.labels)
        label = labels[0] if labels else "Unknown"
        
        if node_id not in nodes:
            # Copy properties and filter out sensitive/internal if needed
            props = dict(node.items())
            nodes[node_id] = {
                "id": node_id,
                "label": label,
                "properties": props
            }

    def add_relationship(rel: Relationship):
        source_id = get_node_id(rel.start_node)
        target_id = get_node_id(rel.end_node)
        rel_id = str(rel.element_id)

        if source_id and target_id and rel_id not in seen_relationships:
            seen_relationships.add(rel_id)
            links.append({
                "source": source_id,
                "target": target_id,
                "type": rel.type,
                "properties": dict(rel.items())
            })

    for record in records:
        for value in record.values():
            if isinstance(value, Node):
                add_node(value)
            elif isinstance(value, Relationship):
                add_node(value.start_node)
                add_node(value.end_node)
                add_relationship(value)
            elif isinstance(value, Path):
                for node in value.nodes:
                    add_node(node)
                for rel in value.relationships:
                    add_relationship(rel)
            elif isinstance(value, list):
                for item in value:
                    if isinstance(item, Node):
                        add_node(item)
                    elif isinstance(item, Relationship):
                        add_node(item.start_node)
                        add_node(item.end_node)
                        add_relationship(item)
                    elif isinstance(item, Path):
                        for node in item.nodes:
                            add_node(node)
                        for rel in item.relationships:
                            add_relationship(rel)

    return {
        "nodes": list(nodes.values()),
        "links": links
    }

def get_stats(session: Session) -> DatabaseStats:
    """Retrieves high-level summary statistics of the graph database."""
    query = """
    CALL {
        MATCH (n) RETURN count(n) as total_nodes
    }
    CALL {
        MATCH ()-[r]->() RETURN count(r) as total_rels
    }
    CALL {
        MATCH (c:Company) RETURN count(c) as companies
    }
    CALL {
        MATCH (p:Person) RETURN count(p) as persons
    }
    CALL {
        MATCH (p:Person {is_pep: true}) RETURN count(p) as peps
    }
    CALL {
        MATCH (j:Jurisdiction {is_tax_haven: true}) RETURN count(j) as tax_havens
    }
    RETURN total_nodes, total_rels, companies, persons, peps, tax_havens
    """
    result = session.run(query)
    record = result.single()
    if record:
        return DatabaseStats(
            node_count=record["total_nodes"],
            relationship_count=record["total_rels"],
            company_count=record["companies"],
            person_count=record["persons"],
            pep_count=record["peps"],
            tax_haven_count=record["tax_havens"]
        )
    return DatabaseStats(node_count=0, relationship_count=0, company_count=0, person_count=0, pep_count=0, tax_haven_count=0)

def search_entities(session: Session, search_query: str) -> List[SearchEntityResult]:
    """Performs a case-insensitive search by name or ID on Companies and Persons."""
    query = """
    MATCH (n)
    WHERE (n:Company OR n:Person) AND 
          (tolower(n.name) CONTAINS tolower($search_query) OR tolower(n.id) CONTAINS tolower($search_query))
    RETURN n
    LIMIT 20
    """
    result = session.run(query, search_query=search_query)
    entities = []
    for record in result:
        node = record["n"]
        labels = list(node.labels)
        label = labels[0] if labels else "Unknown"
        
        entities.append(SearchEntityResult(
            id=node.get("id"),
            name=node.get("name", "Unknown"),
            label=label,
            risk_score=node.get("risk_score"),
            is_pep=node.get("is_pep"),
            country=node.get("country"),
            nationality=node.get("nationality")
        ))
    return entities

def get_entity_neighborhood(session: Session, entity_id: str) -> Dict[str, Any]:
    """Retrieves a single node and its direct 1-hop connections (edges & neighbors)."""
    query = """
    MATCH (n)
    WHERE n.id = $entity_id OR n.code = $entity_id
    OPTIONAL MATCH (n)-[r]-(neighbor)
    RETURN n, r, neighbor
    """
    result = session.run(query, entity_id=entity_id)
    records = list(result)
    return serialize_graph_elements(records)

def get_ubo_chain(session: Session, company_id: str) -> Dict[str, Any]:
    """
    Finds all ultimate beneficial owners (Person) controlling a company
    directly or indirectly (up to 5 levels deep).
    """
    query = """
    MATCH path = (p:Person)-[:OWNS*1..5]->(target:Company {id: $companyId})
    RETURN path
    """
    result = session.run(query, companyId=company_id)
    return serialize_graph_elements(list(result))

def get_circular_ownership(session: Session, company_id: Optional[str] = None) -> Dict[str, Any]:
    """
    Finds circular ownership networks where a company owns part of itself through a loop.
    If company_id is provided, search loop containing that company.
    Otherwise, search all loops of length 2 to 6.
    """
    if company_id:
        query = """
        MATCH path = (c:Company {id: $companyId})-[:OWNS*2..6]->(c)
        RETURN path
        """
        result = session.run(query, companyId=company_id)
    else:
        query = """
        MATCH path = (c:Company)-[:OWNS*2..6]->(c)
        RETURN path
        """
        result = session.run(query)
    return serialize_graph_elements(list(result))

def get_shared_directorship_network(session: Session) -> Dict[str, Any]:
    """
    Discovers nominee directors or individuals acting as shared directors
    across 2 or more distinct companies.
    """
    query = """
    MATCH (p:Person)-[d1:DIRECTOR_OF]->(c1:Company), (p)-[d2:DIRECTOR_OF]->(c2:Company)
    WHERE c1.id <> c2.id
    RETURN p, d1, c1, d2, c2
    """
    result = session.run(query)
    return serialize_graph_elements(list(result))

def get_shortest_path(session: Session, start_id: str, end_id: str) -> Dict[str, Any]:
    """
    Uses the native shortest path algorithm to find the shortest covert path
    (up to 10 connections deep) between two arbitrary entities.
    """
    query = """
    MATCH (start), (end)
    WHERE (start.id = $start_id OR start.code = $start_id) AND 
          (end.id = $end_id OR end.code = $end_id)
    MATCH path = shortestPath((start)-[*1..10]-(end))
    RETURN path
    """
    result = session.run(query, start_id=start_id, end_id=end_id)
    return serialize_graph_elements(list(result))

def get_tax_haven_hotspots(session: Session) -> Dict[str, Any]:
    """
    Finds companies incorporated in tax haven jurisdictions and their ownership chains.
    """
    query = """
    MATCH (j:Jurisdiction {is_tax_haven: true})<-[l:LOCATED_IN]-(c:Company)
    OPTIONAL MATCH (owner)-[o:OWNS]->(c)
    RETURN j, l, c, owner, o
    """
    result = session.run(query)
    return serialize_graph_elements(list(result))
