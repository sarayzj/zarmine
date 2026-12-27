import csv
import io
import json
import os
import tempfile
import xml.etree.ElementTree as ET
import zipfile
from typing import Any, Dict, List, Optional

import httpx
import pymupdf
import shapefile
from pyproj import Transformer


def _utm_to_wgs84(easting: float, northing: float, zone: int = 39) -> List[float]:
    # Iran lies in UTM zones 38N..41N (EPSG:32638 .. EPSG:32641)
    epsg = 32600 + max(1, min(60, int(zone)))
    transformer = Transformer.from_crs(f"EPSG:{epsg}", "EPSG:4326", always_xy=True)
    lon, lat = transformer.transform(easting, northing)
    return [round(lon, 6), round(lat, 6)]


def parse_gis_file(filename: str, content: bytes, default_utm_zone: int = 39) -> Dict[str, Any]:
    lower = filename.lower()

    # 1. GeoJSON / JSON
    if lower.endswith(".geojson") or lower.endswith(".json"):
        data = json.loads(content.decode("utf-8-sig"))
        if data.get("type") == "FeatureCollection":
            return {"format": "GeoJSON", "geojson": data, "featureCount": len(data.get("features", []))}
        if data.get("type") == "Feature":
            fc = {"type": "FeatureCollection", "features": [data]}
            return {"format": "GeoJSON", "geojson": fc, "featureCount": 1}
        raise ValueError("ساختار فایل GeoJSON معتبر نیست.")

    # 2. KML
    if lower.endswith(".kml"):
        root = ET.fromstring(content)
        features = []
        for pm in root.iter():
            if pm.tag.endswith("Placemark"):
                name = "محدوده KML"
                for child in pm:
                    if child.tag.endswith("name") and child.text:
                        name = child.text.strip()
                for coords_el in pm.iter():
                    if coords_el.tag.endswith("coordinates") and coords_el.text:
                        pts = []
                        for token in coords_el.text.strip().split():
                            parts = token.split(",")
                            if len(parts) >= 2:
                                pts.append([float(parts[0]), float(parts[1])])
                        if len(pts) == 1:
                            features.append(
                                {
                                    "type": "Feature",
                                    "properties": {"name": name},
                                    "geometry": {"type": "Point", "coordinates": pts[0]},
                                }
                            )
                        elif len(pts) >= 3:
                            if pts[0] != pts[-1]:
                                pts.append(pts[0])
                            features.append(
                                {
                                    "type": "Feature",
                                    "properties": {"name": name},
                                    "geometry": {"type": "Polygon", "coordinates": [pts]},
                                }
                            )
        return {
            "format": "KML",
            "geojson": {"type": "FeatureCollection", "features": features},
            "featureCount": len(features),
        }

    # 3. CSV / TXT (Supports both WGS84 lat/lon and UTM Easting/Northing/Zone!)
    if lower.endswith(".csv") or lower.endswith(".txt"):
        text = content.decode("utf-8-sig")
        reader = csv.DictReader(io.StringIO(text))
        ring = []
        point_features = []
        for row in reader:
            norm = {k.strip().lower(): (v.strip() if v else "") for k, v in row.items() if k}
            label = norm.get("name") or norm.get("point") or norm.get("id") or "نقطه UTM"
            if ("easting" in norm or "x" in norm) and ("northing" in norm or "y" in norm):
                e = float(norm.get("easting") or norm.get("x"))
                n = float(norm.get("northing") or norm.get("y"))
                zone = int(float(norm.get("zone") or default_utm_zone))
                if e > 180 or n > 90:
                    lonlat = _utm_to_wgs84(e, n, zone)
                else:
                    lonlat = [e, n]
                ring.append(lonlat)
                point_features.append(
                    {
                        "type": "Feature",
                        "properties": {"name": label, "easting": e, "northing": n, "zone": zone},
                        "geometry": {"type": "Point", "coordinates": lonlat},
                    }
                )
            elif ("lat" in norm or "latitude" in norm) and ("lon" in norm or "lng" in norm or "longitude" in norm):
                lat = float(norm.get("lat") or norm.get("latitude"))
                lon = float(norm.get("lon") or norm.get("lng") or norm.get("longitude"))
                lonlat = [lon, lat]
                ring.append(lonlat)
                point_features.append(
                    {
                        "type": "Feature",
                        "properties": {"name": label},
                        "geometry": {"type": "Point", "coordinates": lonlat},
                    }
                )

        features = list(point_features)
        if len(ring) >= 3:
            closed = ring + ([ring[0]] if ring[0] != ring[-1] else [])
            features.insert(
                0,
                {
                    "type": "Feature",
                    "properties": {"name": f"پلیگون {filename}"},
                    "geometry": {"type": "Polygon", "coordinates": [closed]},
                },
            )
        return {
            "format": "UTM / CSV",
            "geojson": {"type": "FeatureCollection", "features": features},
            "featureCount": len(features),
        }

    # 4. Zipped Shapefile (.zip containing .shp)
    if lower.endswith(".zip"):
        with tempfile.TemporaryDirectory() as tmpdir:
            with zipfile.ZipFile(io.BytesIO(content)) as zf:
                zf.extractall(tmpdir)
            shp_path = None
            for root_dir, _, files in os.walk(tmpdir):
                for f in files:
                    if f.lower().endswith(".shp"):
                        shp_path = os.path.join(root_dir, f)
                        break
            if not shp_path:
                raise ValueError("فایل .shp داخل آرشیو ZIP یافت نشد.")

            sf = shapefile.Reader(shp_path)
            features = []
            fields = [f[0] for f in sf.fields[1:]]
            for sr in sf.shapeRecords():
                geom = sr.shape.__geo_interface__
                # Convert UTM coordinates if values exceed lon/lat range
                def _maybe_convert(coords):
                    if isinstance(coords, (list, tuple)) and len(coords) >= 2 and isinstance(coords[0], (int, float)):
                        if abs(coords[0]) > 180 or abs(coords[1]) > 90:
                            return _utm_to_wgs84(float(coords[0]), float(coords[1]), default_utm_zone)
                        return [float(coords[0]), float(coords[1])]
                    return [_maybe_convert(c) for c in coords]

                geom_converted = {
                    "type": geom["type"],
                    "coordinates": _maybe_convert(geom["coordinates"]),
                }
                props = dict(zip(fields, sr.record))
                features.append({"type": "Feature", "properties": props, "geometry": geom_converted})

            return {
                "format": "Shapefile (ZIP)",
                "geojson": {"type": "FeatureCollection", "features": features},
                "featureCount": len(features),
            }

    raise ValueError("فرمت پشتیبانی‌شده: KML، GeoJSON، CSV/UTM یا Shapefile (ZIP).")


def extract_pdf_text(content: bytes, max_chars: int = 12000) -> Dict[str, Any]:
    doc = pymupdf.open(stream=content, filetype="pdf")
    pages = len(doc)
    chunks = []
    for idx, page in enumerate(doc):
        txt = page.get_text("text").strip()
        if txt:
            chunks.append(f"--- صفحه {idx + 1} ---\n{txt}")
    full_text = "\n\n".join(chunks)
    return {
        "pages": pages,
        "text": full_text[:max_chars],
        "charCount": len(full_text),
    }


def call_llm_or_fallback(
    system_prompt: str,
    user_prompt: str,
    fallback_text: str,
    api_key_override: Optional[str] = None,
) -> Dict[str, Any]:
    api_key = (api_key_override or os.getenv("OPENROUTER_API_KEY") or "").strip()
    if not api_key:
        return {"reply": fallback_text, "provider": "تحلیلگر داخلی ZarMine (بدون کلید LLM خارجی)", "usedExternalLlm": False}

    try:
        resp = httpx.post(
            "https://openrouter.ai/api/v1/chat/completions",
            headers={
                "Authorization": f"Bearer {api_key}",
                "Content-Type": "application/json",
                "HTTP-Referer": "https://zarmine.local",
                "X-Title": "ZarMine Mining Management",
            },
            json={
                "model": os.getenv("ZARMINE_AI_MODEL", "openai/gpt-4o-mini"),
                "messages": [
                    {"role": "system", "content": system_prompt},
                    {"role": "user", "content": user_prompt},
                ],
                "temperature": 0.2,
                "max_tokens": 900,
            },
            timeout=25.0,
        )
        if resp.status_code == 200:
            data = resp.json()
            content = data["choices"][0]["message"]["content"]
            return {"reply": content, "provider": "OpenRouter LLM (مدل واقعی)", "usedExternalLlm": True}
        return {
            "reply": f"{fallback_text}\n\n(یادداشت: پاسخ مدل خارجی خطای HTTP {resp.status_code} داد و تحلیل داخلی جایگزین شد.)",
            "provider": "تحلیلگر داخلی (Fallback)",
            "usedExternalLlm": False,
        }
    except Exception as exc:
        return {
            "reply": f"{fallback_text}\n\n(یادداشت: اتصال به مدل خارجی برقرار نشد: {str(exc)[:80]})",
            "provider": "تحلیلگر داخلی (Fallback)",
            "usedExternalLlm": False,
        }
