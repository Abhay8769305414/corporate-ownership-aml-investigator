import os
import sys
from dotenv import load_dotenv
from neo4j import GraphDatabase

# Load environment variables
load_dotenv()

COGNODB_URI = os.getenv("COGNODB_URI")
COGNODB_USER = os.getenv("COGNODB_USER", "cognodb")
COGNODB_PASSWORD = os.getenv("COGNODB_PASSWORD")

if not COGNODB_URI or not COGNODB_PASSWORD:
    print("Error: COGNODB_URI and COGNODB_PASSWORD must be set in the environment or .env file.")
    sys.exit(1)

def run_seed():
    print(f"Connecting to database at {COGNODB_URI} as user '{COGNODB_USER}'...")
    try:
        driver = GraphDatabase.driver(
            COGNODB_URI,
            auth=(COGNODB_USER, COGNODB_PASSWORD),
            max_connection_lifetime=200,
            max_connection_pool_size=50
        )
    except Exception as e:
        print(f"Failed to initialize Neo4j driver: {e}")
        sys.exit(1)

    with driver.session() as session:
        # 1. Clear database
        print("Clearing existing data...")
        session.run("MATCH (n) DETACH DELETE n")

        # 2. Create constraints (Cypher 5 compatible syntax)
        print("Creating uniqueness constraints...")
        try:
            session.run("CREATE CONSTRAINT company_id_unique IF NOT EXISTS FOR (c:Company) REQUIRE c.id IS UNIQUE")
            session.run("CREATE CONSTRAINT person_id_unique IF NOT EXISTS FOR (p:Person) REQUIRE p.id IS UNIQUE")
            session.run("CREATE CONSTRAINT jurisdiction_code_unique IF NOT EXISTS FOR (j:Jurisdiction) REQUIRE j.code IS UNIQUE")
        except Exception as e:
            print(f"Warning: Failed to create constraints. Some database flavors might not support constraints: {e}")

        # 3. Create Jurisdictions
        print("Seeding Jurisdictions...")
        jurisdictions = [
            {"code": "CYM", "name": "Cayman Islands", "is_tax_haven": True},
            {"code": "VGB", "name": "British Virgin Islands", "is_tax_haven": True},
            {"code": "PAN", "name": "Panama", "is_tax_haven": True},
            {"code": "USA", "name": "United States", "is_tax_haven": False},
            {"code": "GBR", "name": "United Kingdom", "is_tax_haven": False}
        ]
        for j in jurisdictions:
            session.run(
                """
                MERGE (j:Jurisdiction {code: $code})
                SET j.name = $name, j.is_tax_haven = $is_tax_haven
                """,
                code=j["code"], name=j["name"], is_tax_haven=j["is_tax_haven"]
            )

        # 4. Create Persons
        print("Seeding Persons...")
        persons = [
            {"id": "P001", "name": "Alexander Sterling", "nationality": "Caymanian", "is_pep": True, "net_worth": 150000000.0},
            {"id": "P002", "name": "Dmitry Volkov", "nationality": "Russian", "is_pep": True, "net_worth": 45000000.0},
            {"id": "P003", "name": "Sarah Jenkins", "nationality": "British", "is_pep": False, "net_worth": 1200000.0},
            {"id": "P004", "name": "Juan Ortega", "nationality": "Panamanian", "is_pep": False, "net_worth": 85000.0},  # Nominee
            {"id": "P005", "name": "Lady Victoria Cavendish", "nationality": "British", "is_pep": True, "net_worth": 85000000.0} # PEP
        ]
        for p in persons:
            session.run(
                """
                MERGE (p:Person {id: $id})
                SET p.name = $name, p.nationality = $nationality, p.is_pep = $is_pep, p.net_worth = $net_worth
                """,
                id=p["id"], name=p["name"], nationality=p["nationality"], is_pep=p["is_pep"], net_worth=p["net_worth"]
            )

        # 5. Create Companies
        print("Seeding Companies...")
        companies = [
            # Circular Loop Companies
            {"id": "C001", "name": "Apex Holdings Ltd", "country": "Cayman Islands", "jurisdiction": "CYM", "incorporation_date": "2015-04-12", "risk_score": 85.5},
            {"id": "C002", "name": "Vertex International", "country": "British Virgin Islands", "jurisdiction": "VGB", "incorporation_date": "2016-08-22", "risk_score": 72.0},
            {"id": "C003", "name": "Zenith Enterprises", "country": "Panama", "jurisdiction": "PAN", "incorporation_date": "2018-11-05", "risk_score": 78.0},
            
            # Multi-Hop UBO Chain Companies
            {"id": "C004", "name": "Nova Retail Corp", "country": "United States", "jurisdiction": "USA", "incorporation_date": "2020-01-15", "risk_score": 15.0},
            {"id": "C005", "name": "Atlas Trade Ltd", "country": "British Virgin Islands", "jurisdiction": "VGB", "incorporation_date": "2019-03-10", "risk_score": 68.0},
            {"id": "C006", "name": "Pacific Logistics Inc", "country": "Panama", "jurisdiction": "PAN", "incorporation_date": "2019-10-01", "risk_score": 58.0},

            # Nominee Director / Shared Intermediary Shell Companies
            {"id": "C007", "name": "Zephyr Consulting Group", "country": "British Virgin Islands", "jurisdiction": "VGB", "incorporation_date": "2021-02-14", "risk_score": 92.0},
            {"id": "C008", "name": "Oceanic Shipping SA", "country": "Panama", "jurisdiction": "PAN", "incorporation_date": "2020-09-18", "risk_score": 81.0},
            {"id": "C009", "name": "Aurora Real Estate Ltd", "country": "United Kingdom", "jurisdiction": "GBR", "incorporation_date": "2022-06-25", "risk_score": 28.5},

            # Additional node for covert shortest path check
            {"id": "C010", "name": "Starlight Wealth Management", "country": "United Kingdom", "jurisdiction": "GBR", "incorporation_date": "2023-01-20", "risk_score": 45.0}
        ]
        for c in companies:
            session.run(
                """
                MERGE (c:Company {id: $id})
                SET c.name = $name, c.country = $country, c.jurisdiction = $jurisdiction,
                    c.incorporation_date = $incorporation_date, c.risk_score = $risk_score
                """,
                id=c["id"], name=c["name"], country=c["country"], jurisdiction=c["jurisdiction"],
                incorporation_date=c["incorporation_date"], risk_score=c["risk_score"]
            )

        # 6. Create LOCATED_IN relationships to Jurisdiction
        print("Linking Companies to Jurisdictions...")
        for c in companies:
            session.run(
                """
                MATCH (c:Company {id: $company_id})
                MATCH (j:Jurisdiction {code: $jurisdiction_code})
                MERGE (c)-[:LOCATED_IN]->(j)
                """,
                company_id=c["id"], jurisdiction_code=c["jurisdiction"]
            )

        # 7. Create OWNS and DIRECTOR_OF relationships
        print("Seeding Ownership & Directorship relationships...")
        relationships = [
            # Circular Loop: Apex (C001) -> Vertex (C002) -> Zenith (C003) -> Apex (C001)
            {"type": "OWNS", "from_label": "Company", "from_id": "C001", "to_id": "C002", "percentage": 40.0, "shares": 40000},
            {"type": "OWNS", "from_label": "Company", "from_id": "C002", "to_id": "C003", "percentage": 50.0, "shares": 50000},
            {"type": "OWNS", "from_label": "Company", "from_id": "C003", "to_id": "C001", "percentage": 60.0, "shares": 60000},

            # Multi-Hop UBO Chain: Alexander (P001) -> Atlas Trade (C005) -> Pacific Logistics (C006) -> Nova Retail (C004)
            {"type": "OWNS", "from_label": "Person", "from_id": "P001", "to_id": "C005", "percentage": 100.0, "shares": 100000},
            {"type": "OWNS", "from_label": "Company", "from_id": "C005", "to_id": "C006", "percentage": 80.0, "shares": 80000},
            {"type": "OWNS", "from_label": "Company", "from_id": "C006", "to_id": "C004", "percentage": 75.0, "shares": 75000},

            # Dmitry Volkov (PEP) owns Zephyr (C007)
            {"type": "OWNS", "from_label": "Person", "from_id": "P002", "to_id": "C007", "percentage": 90.0, "shares": 9000},

            # Sarah Jenkins owns Aurora Real Estate (C009)
            {"type": "OWNS", "from_label": "Person", "from_id": "P003", "to_id": "C009", "percentage": 100.0, "shares": 10000},

            # Lady Victoria Cavendish (PEP) owns Starlight Wealth (C010)
            {"type": "OWNS", "from_label": "Person", "from_id": "P005", "to_id": "C010", "percentage": 100.0, "shares": 50000},
            
            # Starlight Wealth (C010) owns 25% of Atlas Trade (C005) - makes a covert link between PEP 1 and PEP 2!
            {"type": "OWNS", "from_label": "Company", "from_id": "C010", "to_id": "C005", "percentage": 25.0, "shares": 25000},

            # Directorships (Nominee Director Juan Ortega P004)
            {"type": "DIRECTOR_OF", "from_label": "Person", "from_id": "P004", "to_id": "C007", "appointed_date": "2021-02-15"},
            {"type": "DIRECTOR_OF", "from_label": "Person", "from_id": "P004", "to_id": "C008", "appointed_date": "2020-09-20"},
            {"type": "DIRECTOR_OF", "from_label": "Person", "from_id": "P004", "to_id": "C009", "appointed_date": "2022-06-26"},
            {"type": "DIRECTOR_OF", "from_label": "Person", "from_id": "P004", "to_id": "C003", "appointed_date": "2023-01-10"},

            # Dmitry Volkov (PEP) is a Director of Apex Holdings (C001)
            {"type": "DIRECTOR_OF", "from_label": "Person", "from_id": "P002", "to_id": "C001", "appointed_date": "2018-05-01"}
        ]

        for r in relationships:
            if r["type"] == "OWNS":
                session.run(
                    f"""
                    MATCH (from:{r['from_label']} {{id: $from_id}})
                    MATCH (to:Company {{id: $to_id}})
                    MERGE (from)-[o:OWNS]->(to)
                    SET o.percentage = $percentage, o.shares = $shares
                    """,
                    from_id=r["from_id"], to_id=r["to_id"],
                    percentage=r["percentage"], shares=r["shares"]
                )
            elif r["type"] == "DIRECTOR_OF":
                session.run(
                    f"""
                    MATCH (from:Person {{id: $from_id}})
                    MATCH (to:Company {{id: $to_id}})
                    MERGE (from)-[d:DIRECTOR_OF]->(to)
                    SET d.appointed_date = $appointed_date
                    """,
                    from_id=r["from_id"], to_id=r["to_id"],
                    appointed_date=r["appointed_date"]
                )

    driver.close()
    print("Database seeding completed successfully.")

if __name__ == "__main__":
    run_seed()
