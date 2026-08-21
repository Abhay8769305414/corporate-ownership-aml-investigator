from pydantic import BaseModel, Field
from typing import List, Dict, Any, Optional, Union

class GraphNode(BaseModel):
    id: str
    label: str  # "Company", "Person", or "Jurisdiction"
    properties: Dict[str, Any]

class GraphLink(BaseModel):
    source: str
    target: str
    type: str  # "OWNS", "DIRECTOR_OF", "LOCATED_IN"
    properties: Dict[str, Any]

class GraphDataResponse(BaseModel):
    nodes: List[GraphNode]
    links: List[GraphLink]

class ConnectionStatus(BaseModel):
    connected: bool
    message: str

class DatabaseStats(BaseModel):
    node_count: int
    relationship_count: int
    company_count: int
    person_count: int
    pep_count: int
    tax_haven_count: int

class SearchEntityResult(BaseModel):
    id: str
    name: str
    label: str
    risk_score: Optional[float] = None
    is_pep: Optional[bool] = None
    country: Optional[str] = None
    nationality: Optional[str] = None

class ShortestPathRequest(BaseModel):
    start_id: str
    end_id: str
