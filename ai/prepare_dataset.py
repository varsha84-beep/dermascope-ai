"""Prepare a broad multi-disorder dermatology dataset combining SCIN and ISIC Archive.

Downloads:
1. Google Research / Stanford Medicine SCIN (Skin Condition Image Network) open dataset
   from `https://storage.googleapis.com/dx-scin-public-data/dataset/`
2. Additional ISIC Archive v2 lesion classes (Basal cell carcinoma, Actinic keratosis,
   Squamous cell carcinoma, Dermatofibroma) alongside existing local ISIC images.

Produces `dataset/raw/multi_disorder_metadata.csv` compatible with `ai.train`.
"""

from __future__ import annotations

import ast
import csv
import io
import json
import random
import urllib.parse
import urllib.request
from collections import defaultdict
from concurrent.futures import ThreadPoolExecutor, as_completed
from pathlib import Path
from typing import Dict, List, Optional, Tuple

import cv2
import numpy as np


RAW_DIR = Path("dataset/raw")
SCIN_DIR = RAW_DIR / "scin_images"
ISIC_EXTRA_DIR = RAW_DIR / "isic_extra_images"
LOCAL_ISIC_CSV = RAW_DIR / "isic_metadata.csv"
OUTPUT_CSV = RAW_DIR / "multi_disorder_metadata.csv"

SCIN_BUCKET_URL = "https://storage.googleapis.com/dx-scin-public-data"
SCIN_BASE_URL = f"{SCIN_BUCKET_URL}/dataset"
ISIC_SEARCH_URL = "https://api.isic-archive.com/api/v2/images/search/"

# Consolidate SCIN into clean, well-populated dermatological disorder categories
SCIN_LABEL_MAP: Dict[str, Optional[str]] = {
    "Eczema": "eczema",
    "Lichen Simplex Chronicus": "eczema",
    "Stasis Dermatitis": "eczema",
    "Allergic Contact Dermatitis": "contact_dermatitis",
    "Irritant Contact Dermatitis": "contact_dermatitis",
    "CD - Contact dermatitis": "contact_dermatitis",
    "Photodermatitis": "contact_dermatitis",
    "Urticaria": "urticaria",
    "Insect Bite": "insect_bite",
    "Folliculitis": "folliculitis",
    "Keratosis pilaris": "folliculitis",
    "Miliaria": "folliculitis",
    "Psoriasis": "psoriasis",
    "Tinea": "tinea_fungal",
    "Tinea Versicolor": "tinea_fungal",
    "Intertrigo": "tinea_fungal",
    "Impetigo": "bacterial_infection",
    "Cellulitis": "bacterial_infection",
    "Abscess": "bacterial_infection",
    "Herpes Zoster": "herpes_viral",
    "Herpes Simplex": "herpes_viral",
    "Acne": "acne",
    "Perioral Dermatitis": "acne",
    "Rosacea": "rosacea",
    "Drug Rash": "exanthem_drug_rash",
    "Viral Exanthem": "exanthem_drug_rash",
    "Pityriasis rosea": "exanthem_drug_rash",
    "Pigmented purpuric eruption": "purpura_vasculitis",
    "Purpura": "purpura_vasculitis",
    "O/E - ecchymoses present": "purpura_vasculitis",
    "Leukocytoclastic Vasculitis": "purpura_vasculitis",
    "Verruca vulgaris": "wart_molluscum",
    "Molluscum Contagiosum": "wart_molluscum",
}

LOCAL_ISIC_MAP: Dict[str, str] = {
    "nv": "melanocytic_nevus",
    "bkl": "seborrheic_keratosis",
    "mel": "melanoma",
    "vasc": "hemangioma",
}

ISIC_EXTRA_QUERIES: Dict[str, str] = {
    "basal_cell_carcinoma": 'diagnosis_3:"Basal cell carcinoma"',
    "actinic_keratosis": 'diagnosis_3:"Solar or actinic keratosis"',
    "squamous_cell_carcinoma": 'diagnosis_3:"Squamous cell carcinoma, NOS"',
    "dermatofibroma": 'diagnosis_3:"Dermatofibroma"',
}


def _fetch_bytes(url: str, timeout: int = 45, retries: int = 2) -> Optional[bytes]:
    for attempt in range(retries + 1):
        req = urllib.request.Request(url, headers={"User-Agent": "DermaScopeAI/1.0"})
        try:
            with urllib.request.urlopen(req, timeout=timeout) as resp:
                return resp.read()
        except Exception:
            if attempt == retries:
                return None
    return None


def _save_resized_jpeg(raw_bytes: bytes, dest_path: Path, max_side: int = 512) -> bool:
    if dest_path.is_file() and dest_path.stat().st_size > 1000:
        return True
    arr = np.frombuffer(raw_bytes, dtype=np.uint8)
    bgr = cv2.imdecode(arr, cv2.IMREAD_COLOR)
    if bgr is None or bgr.size == 0:
        return False
    h, w = bgr.shape[:2]
    if min(h, w) < 64:
        return False
    longest = max(h, w)
    if longest > max_side:
        scale = max_side / float(longest)
        new_w = max(1, int(round(w * scale)))
        new_h = max(1, int(round(h * scale)))
        bgr = cv2.resize(bgr, (new_w, new_h), interpolation=cv2.INTER_AREA)
    dest_path.parent.mkdir(parents=True, exist_ok=True)
    ok, buf = cv2.imencode(".jpg", bgr, [int(cv2.IMWRITE_JPEG_QUALITY), 93])
    if not ok:
        return False
    dest_path.write_bytes(buf.tobytes())
    return True


def _download_one(task: Tuple[str, Path]) -> bool:
    url, dest = task
    if dest.is_file() and dest.stat().st_size > 1000:
        return True
    raw = _fetch_bytes(url)
    if not raw:
        return False
    return _save_resized_jpeg(raw, dest)


def _prepare_scin_records(
    min_cases: int = 20,
    max_cases_per_class: int = 135,
    seed: int = 42,
) -> List[Dict[str, str]]:
    print("[prepare_dataset] Fetching SCIN cases & labels metadata...")
    cases_csv = _fetch_bytes(f"{SCIN_BASE_URL}/scin_cases.csv")
    labels_csv = _fetch_bytes(f"{SCIN_BASE_URL}/scin_labels.csv")
    if not cases_csv or not labels_csv:
        raise RuntimeError("Failed to download SCIN CSV metadata.")

    cases = list(csv.DictReader(io.StringIO(cases_csv.decode("utf-8"))))
    labels = {
        r["case_id"]: r
        for r in csv.DictReader(io.StringIO(labels_csv.decode("utf-8")))
    }

    by_class: Dict[str, List[Dict[str, str]]] = defaultdict(list)

    for case in cases:
        cid = case["case_id"]
        lbl_row = labels.get(cid, {})
        weighted_raw = (lbl_row.get("weighted_skin_condition_label") or "").strip()
        if not weighted_raw or weighted_raw == "{}":
            continue
        try:
            weighted_dict = ast.literal_eval(weighted_raw)
        except Exception:
            continue
        if not weighted_dict:
            continue

        top_cond, top_weight = max(weighted_dict.items(), key=lambda kv: kv[1])
        # Require stronger dermatologist consensus
        if float(top_weight) < 0.40:
            continue

        mapped = SCIN_LABEL_MAP.get(top_cond)
        if not mapped:
            continue

        # Filter to CLOSE_UP and AT_AN_ANGLE shots so distant whole-body shots do not pollute training
        img_paths = []
        for idx_col in (1, 2, 3):
            p = (case.get(f"image_{idx_col}_path") or "").strip()
            shot = (case.get(f"image_{idx_col}_shot_type") or "").strip()
            if p and shot in ("CLOSE_UP", "AT_AN_ANGLE"):
                img_paths.append(p)
        if not img_paths:
            continue

        fst = (
            lbl_row.get("dermatologist_fitzpatrick_skin_type_label_1")
            or case.get("fitzpatrick_skin_type")
            or ""
        ).strip()

        by_class[mapped].append(
            {
                "case_id": f"scin_{cid}",
                "dx": mapped,
                "fst": fst,
                "img_paths": img_paths,
            }
        )

    rng = random.Random(seed)
    selected_items: List[Tuple[str, Path, Dict[str, str]]] = []

    for dx, case_list in sorted(by_class.items()):
        if len(case_list) < min_cases:
            print(f"  [SCIN] Skipping sparse class '{dx}' ({len(case_list)} cases < {min_cases})")
            continue
        case_list_sorted = sorted(case_list, key=lambda x: x["case_id"])
        if len(case_list_sorted) > max_cases_per_class:
            case_list_sorted = rng.sample(case_list_sorted, max_cases_per_class)

        for item in case_list_sorted:
            for rel_path in item["img_paths"]:
                stem = Path(rel_path).stem
                dest = SCIN_DIR / f"{stem}.jpg"
                rel_clean = rel_path.lstrip("/")
                url = (
                    f"{SCIN_BUCKET_URL}/{rel_clean}"
                    if rel_clean.startswith("dataset/")
                    else f"{SCIN_BASE_URL}/{rel_clean}"
                )
                selected_items.append(
                    (
                        url,
                        dest,
                        {
                            "image_id": f"scin_images/{stem}.jpg",
                            "dx": dx,
                            "lesion_id": item["case_id"],
                            "source": "SCIN",
                            "fitzpatrick_scale": item["fst"],
                        },
                    )
                )

    print(f"[prepare_dataset] Downloading {len(selected_items)} SCIN images (skipping cached)...")
    SCIN_DIR.mkdir(parents=True, exist_ok=True)
    records: List[Dict[str, str]] = []

    with ThreadPoolExecutor(max_workers=10) as pool:
        future_to_meta = {
            pool.submit(_download_one, (url, dest)): meta
            for url, dest, meta in selected_items
        }
        done_count = 0
        ok_count = 0
        for fut in as_completed(future_to_meta):
            done_count += 1
            if fut.result():
                ok_count += 1
                records.append(future_to_meta[fut])
            if done_count % 250 == 0 or done_count == len(selected_items):
                print(f"  [SCIN] Processed {done_count}/{len(selected_items)} images (saved={ok_count})...")

    return records


def _prepare_local_isic_records() -> List[Dict[str, str]]:
    if not LOCAL_ISIC_CSV.is_file():
        return []
    records: List[Dict[str, str]] = []
    with open(LOCAL_ISIC_CSV, "r", encoding="utf-8-sig") as f:
        for row in csv.DictReader(f):
            img_id = (row.get("image_id") or "").strip()
            raw_dx = (row.get("dx") or "").strip().lower()
            mapped = LOCAL_ISIC_MAP.get(raw_dx)
            if not img_id or not mapped:
                continue
            img_file = RAW_DIR / "images" / f"{img_id}.jpg"
            if not img_file.is_file():
                continue
            records.append(
                {
                    "image_id": f"images/{img_id}.jpg",
                    "dx": mapped,
                    "lesion_id": (row.get("lesion_id") or f"isic_{img_id}").strip(),
                    "source": "ISIC_LOCAL",
                    "fitzpatrick_scale": "",
                }
            )
    print(f"[prepare_dataset] Loaded {len(records)} local ISIC records.")
    return records


def _prepare_isic_extra_records(per_class: int = 200) -> List[Dict[str, str]]:
    ISIC_EXTRA_DIR.mkdir(parents=True, exist_ok=True)
    download_tasks: List[Tuple[str, Path, Dict[str, str]]] = []

    for dx, query in ISIC_EXTRA_QUERIES.items():
        collected: List[dict] = []
        # Prefer clinical close-up first, then dermoscopic
        for sub_filter in [' AND image_type:"clinical: close-up"', ""]:
            if len(collected) >= per_class:
                break
            full_q = f"{query}{sub_filter}"
            url = (
                f"{ISIC_SEARCH_URL}?query={urllib.parse.quote(full_q)}"
                f"&limit={per_class}"
            )
            raw = _fetch_bytes(url, timeout=25)
            if not raw:
                continue
            data = json.loads(raw.decode("utf-8"))
            seen_ids = {r["isic_id"] for r in collected}
            for item in data.get("results", []):
                if item.get("isic_id") not in seen_ids:
                    collected.append(item)
                    seen_ids.add(item["isic_id"])
                if len(collected) >= per_class:
                    break

        print(f"  [ISIC API] Selected {len(collected)} images for '{dx}'")
        for item in collected:
            isic_id = item["isic_id"]
            full_url = (item.get("files") or {}).get("full", {}).get("url")
            if not full_url:
                continue
            dest = ISIC_EXTRA_DIR / f"{isic_id}.jpg"
            lesion_id = (
                (item.get("metadata") or {}).get("clinical", {}).get("lesion_id")
                or f"isic_{isic_id}"
            )
            download_tasks.append(
                (
                    full_url,
                    dest,
                    {
                        "image_id": f"isic_extra_images/{isic_id}.jpg",
                        "dx": dx,
                        "lesion_id": str(lesion_id),
                        "source": "ISIC_API_V2",
                        "fitzpatrick_scale": "",
                    },
                )
            )

    print(f"[prepare_dataset] Downloading {len(download_tasks)} ISIC extra images...")
    records: List[Dict[str, str]] = []
    with ThreadPoolExecutor(max_workers=16) as pool:
        future_to_meta = {
            pool.submit(_download_one, (url, dest)): meta
            for url, dest, meta in download_tasks
        }
        for fut in as_completed(future_to_meta):
            if fut.result():
                records.append(future_to_meta[fut])
    return records


def main() -> None:
    scin_records = _prepare_scin_records(min_cases=20, max_cases_per_class=135, seed=42)
    isic_local = _prepare_local_isic_records()
    isic_extra = _prepare_isic_extra_records(per_class=200)

    all_records = scin_records + isic_local + isic_extra
    all_records.sort(key=lambda r: (r["dx"], r["image_id"]))

    RAW_DIR.mkdir(parents=True, exist_ok=True)
    fieldnames = ["image_id", "dx", "lesion_id", "source", "fitzpatrick_scale"]
    with open(OUTPUT_CSV, "w", newline="", encoding="utf-8") as f:
        writer = csv.DictWriter(f, fieldnames=fieldnames)
        writer.writeheader()
        writer.writerows(all_records)

    counts: Dict[str, int] = defaultdict(int)
    for r in all_records:
        counts[r["dx"]] += 1

    print(f"\n[prepare_dataset] Wrote {len(all_records)} records across {len(counts)} disorders to {OUTPUT_CSV}")
    for dx, cnt in sorted(counts.items(), key=lambda x: -x[1]):
        print(f"  {cnt:4d}  {dx}")


if __name__ == "__main__":
    main()
