import os
from neo4j import GraphDatabase
from dotenv import load_dotenv

# Load environment variables
load_dotenv(dotenv_path=os.path.join(os.path.dirname(os.path.dirname(__file__)), ".env"))

COGNODB_URI = os.getenv("COGNODB_URI")
COGNODB_USER = os.getenv("COGNODB_USER", "cognodb")
COGNODB_PASSWORD = os.getenv("COGNODB_PASSWORD")

_driver = None

def get_driver():
    global _driver
    if _driver is None:
        if not COGNODB_URI or not COGNODB_PASSWORD:
            # We don't crash immediately so the API can start and show disconnected status
            print("Warning: COGNODB_URI and COGNODB_PASSWORD are not configured. Database actions will fail.")
            return None
        try:
            _driver = GraphDatabase.driver(
                COGNODB_URI,
                auth=(COGNODB_USER, COGNODB_PASSWORD),
                max_connection_lifetime=200,
                max_connection_pool_size=50
            )
            print("Neo4j/CognoDB driver initialized successfully.")
        except Exception as e:
            print(f"Error initializing Neo4j/CognoDB driver: {e}")
            _driver = None
    return _driver

def close_driver():
    global _driver
    if _driver is not None:
        try:
            _driver.close()
            print("Neo4j/CognoDB driver closed.")
        except Exception as e:
            print(f"Error closing driver: {e}")
        _driver = None

def get_db_session():
    driver = get_driver()
    if driver is None:
        raise Exception("Database driver is not initialized. Check environment variables.")
    
    session = driver.session()
    try:
        yield session
    finally:
        session.close()

def check_connection():
    driver = get_driver()
    if driver is None:
        return False, "Driver not initialized (missing config)"
    try:
        # Simple query to verify connectivity
        with driver.session() as s:
            s.run("RETURN 1").single()
        return True, "Connected successfully"
    except Exception as e:
        return False, f"Connection failed: {str(e)}"
