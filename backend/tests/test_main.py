from fastapi.testclient import TestClient

from app.main import app

client = TestClient(app)


def test_health_check_returns_healthy():
    # Act: send a GET request to the /health endpoint
    response = client.get("/health")

    # Assert: expect HTTP 200 OK and {"status": "healthy"}
    assert response.status_code == 200
    assert response.json() == {"status": "healthy"}
