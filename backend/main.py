import uvicorn
from fastapi import FastAPI, Depends, HTTPException, Query, status
from fastapi.middleware.cors import CORSMiddleware
from neo4j import Session
from typing import List, Dict, Any, Optional

from database import get_db_session, close_driver, check_connection
from models import (
    GraphDataResponse,
    ConnectionStatus,
    DatabaseStats,
    SearchEntityResult,
    ShortestPathRequest
)
import services

app = FastAPI(
    title="Corporate Ownership & AML Investigator API",
    description="FastAPI graph traversal backend backed by CognoDB / Neo4j.",
    version="1.0.0"
)

# CORS Setup
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"], # In development, allow all origins
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.on_event("shutdown")
def shutdown_event():
    close_driver()

@app.get("/api/health", response_model=ConnectionStatus, tags=["Health"])
def health_check():
    connected, message = check_connection()
    return ConnectionStatus(connected=connected, message=message)

@app.get("/api/stats", response_model=DatabaseStats, tags=["Metadata"])
def get_database_stats(session: Session = Depends(get_db_session)):
    try:
        return services.get_stats(session)
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to query database stats: {str(e)}"
        )

@app.get("/api/search", response_model=List[SearchEntityResult], tags=["Search"])
def search_entities(
    q: str = Query(..., description="Query string to search for names or IDs"),
    session: Session = Depends(get_db_session)
):
    try:
        return services.search_entities(session, q)
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Search failed: {str(e)}"
        )

@app.get("/api/entity/{entity_id}", response_model=GraphDataResponse, tags=["Graph Query"])
def get_entity_details(
    entity_id: str,
    session: Session = Depends(get_db_session)
):
    try:
        data = services.get_entity_neighborhood(session, entity_id)
        if not data["nodes"]:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Entity with ID {entity_id} not found."
            )
        return data
    except HTTPException as he:
        raise he
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to load entity neighborhood: {str(e)}"
        )

@app.get("/api/ubo/{company_id}", response_model=GraphDataResponse, tags=["AML Playbooks"])
def get_ultimate_beneficial_owners(
    company_id: str,
    session: Session = Depends(get_db_session)
):
    try:
        return services.get_ubo_chain(session, company_id)
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to fetch UBO chain: {str(e)}"
        )

@app.get("/api/circular-all", response_model=GraphDataResponse, tags=["AML Playbooks"])
def get_all_circular_loops(session: Session = Depends(get_db_session)):
    try:
        return services.get_circular_ownership(session)
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to fetch circular loops: {str(e)}"
        )

@app.get("/api/circular/{company_id}", response_model=GraphDataResponse, tags=["AML Playbooks"])
def get_circular_loops_for_company(
    company_id: str,
    session: Session = Depends(get_db_session)
):
    try:
        return services.get_circular_ownership(session, company_id)
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to fetch circular loops for company: {str(e)}"
        )

@app.get("/api/shared-directors", response_model=GraphDataResponse, tags=["AML Playbooks"])
def get_shared_directors_network(session: Session = Depends(get_db_session)):
    try:
        return services.get_shared_directorship_network(session)
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to fetch shared directorship network: {str(e)}"
        )

@app.get("/api/tax-havens", response_model=GraphDataResponse, tags=["AML Playbooks"])
def get_tax_haven_hotspots(session: Session = Depends(get_db_session)):
    try:
        return services.get_tax_haven_hotspots(session)
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to fetch tax haven hotspots: {str(e)}"
        )

@app.post("/api/shortest-path", response_model=GraphDataResponse, tags=["Graph Query"])
def get_shortest_path(
    body: ShortestPathRequest,
    session: Session = Depends(get_db_session)
):
    try:
        data = services.get_shortest_path(session, body.start_id, body.end_id)
        if not data["nodes"]:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"No path found between {body.start_id} and {body.end_id}."
            )
        return data
    except HTTPException as he:
        raise he
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Shortest path search failed: {str(e)}"
        )

if __name__ == "__main__":
    uvicorn.run("backend.main:app", host="0.0.0.0", port=8000, reload=True)
