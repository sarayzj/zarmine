import io
import os
import sys
from pathlib import Path

import pymupdf
import pytest
from fastapi.testclient import TestClient

sys.path.insert(0, str(Path(__file__).resolve().parent))
os.environ["DATABASE_URL"] = "sqlite:////tmp/zarmine_test.db"

if Path("/tmp/zarmine_test.db").exists():
    Path("/tmp/zarmine_test.db").unlink()

from main import app  # noqa: E402


@pytest.fixture(scope="module")
def client():
    with TestClient(app) as c:
        yield c


def _login(client: TestClient, username: str, password: str = "zarmine123") -> str:
    res = client.post("/api/auth/login", json={"username": username, "password": password})
    assert res.status_code == 200, res.text
    return res.json()["accessToken"]


def test_health_and_auth_rbac(client: TestClient):
    assert client.get("/api/health").status_code == 200

    # Unauthenticated bootstrap must be 401
    assert client.get("/api/bootstrap").status_code == 401

    # Wrong password must be 401
    bad = client.post("/api/auth/login", json={"username": "ceo", "password": "wrong"})
    assert bad.status_code == 401

    # Valid CEO login
    ceo_token = _login(client, "ceo")
    me = client.get("/api/auth/me", headers={"Authorization": f"Bearer {ceo_token}"})
    assert me.status_code == 200
    assert me.json()["user"]["role"] == "مدیرعامل"

    # Specialist cannot approve stage (RBAC 403)
    mine_token = _login(client, "mine")
    forb = client.post(
        "/api/mines/m-ghaniabad/advance-stage",
        json={"nextStageId": "stage-8", "docTitle": "پروانه"},
        headers={"Authorization": f"Bearer {mine_token}"},
    )
    assert forb.status_code == 403


def test_crud_automation_and_file_upload(client: TestClient):
    ceo_token = _login(client, "ceo")
    headers = {"Authorization": f"Bearer {ceo_token}"}

    # Bootstrap returns seeded data
    boot = client.get("/api/bootstrap", headers=headers).json()
    assert len(boot["mines"]) == 6
    assert len(boot["alerts"]) >= 3

    # Advance stage on m-ghaniabad (stage-7 -> stage-8) triggers auto-4 automation rule
    adv = client.post(
        "/api/mines/m-ghaniabad/advance-stage",
        json={"nextStageId": "stage-8", "docTitle": "پروانه بهره‌برداری نهایی غنی‌آباد"},
        headers=headers,
    )
    assert adv.status_code == 200, adv.text
    data = adv.json()
    assert data["mine"]["stageId"] == "stage-8"
    assert data["autoTask"] is not None
    assert "[خودکار]" in data["autoTask"]["title"]

    # Real Document File Upload & Download
    up = client.post(
        "/api/documents",
        data={
            "mineId": "m-ghaniabad",
            "title": "نامه آزمایشی صمت",
            "docType": "نامه صادره",
            "letterNumber": "زم-۱۴۰۵/۹۹۹",
        },
        files={"file": ("letter.txt", b"ZarMine official document test", "text/plain")},
        headers=headers,
    )
    assert up.status_code == 200, up.text
    doc_id = up.json()["id"]
    dl = client.get(f"/api/documents/{doc_id}/download")
    assert dl.status_code == 200
    assert dl.content == b"ZarMine official document test"


def test_phase3_alerts_and_phase4_gis_and_pdf_ai(client: TestClient):
    ceo_token = _login(client, "ceo")
    headers = {"Authorization": f"Bearer {ceo_token}"}

    # Phase 3: Dispatch smart alerts
    disp = client.post("/api/alerts/dispatch", json={"channels": ["داخلی سامانه"]}, headers=headers)
    assert disp.status_code == 200
    assert len(disp.json()["logs"]) == 1

    # Phase 4: Real GIS UTM CSV upload & conversion to WGS84 GeoJSON
    utm_csv = "name,easting,northing,zone\nP1,550000,3480000,40\nP2,555000,3480000,40\nP3,555000,3485000,40\nP4,550000,3485000,40\n"
    gis = client.post(
        "/api/gis/upload",
        data={"name": "پهنه تست UTM", "utmZone": "40"},
        files={"file": ("test_utm.csv", utm_csv.encode("utf-8"), "text/csv")},
        headers=headers,
    )
    assert gis.status_code == 200, gis.text
    assert gis.json()["fileFormat"] == "UTM / CSV"
    assert gis.json()["featureCount"] == 5  # 1 polygon + 4 corner points

    # Phase 4: Real PDF upload & summarization
    pdf_doc = pymupdf.open()
    page = pdf_doc.new_page()
    page.insert_text((72, 72), "ZarMine Mining License Report: Deadline 1405/11/20. Action required.")
    pdf_bytes = pdf_doc.tobytes()
    pdf_doc.close()

    ai_pdf = client.post(
        "/api/ai/summarize-pdf",
        files={"file": ("report.pdf", pdf_bytes, "application/pdf")},
        headers=headers,
    )
    assert ai_pdf.status_code == 200, ai_pdf.text
    assert ai_pdf.json()["pages"] == 1
    assert "report.pdf" in ai_pdf.json()["summary"]
