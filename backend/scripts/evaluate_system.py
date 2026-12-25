"""Evaluate Rules vs ML vs Hybrid on a strictly held-out synthetic test set.

Also measures noise reduction and delivery success on a simulated workload.
Run from the repository root:
    .\.venv\Scripts\python.exe backend/scripts/evaluate_system.py
"""
from __future__ import annotations

import csv
import json
import sys
from datetime import datetime, timedelta
from pathlib import Path
from tempfile import TemporaryDirectory
from typing import Any

from sklearn.metrics import accuracy_score, classification_report, confusion_matrix, f1_score

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "backend"))

from app import classifier, service  # noqa: E402
from app.config import Settings  # noqa: E402
from app.db import Database  # noqa: E402

TRAIN_DATASET = ROOT / "backend" / "data" / "urgency_dataset.csv"
HOLDOUT_DATASET = ROOT / "backend" / "data" / "urgency_holdout.csv"
OUT_REPORT = ROOT / "backend" / "models" / "phase7_evaluation.json"
LABELS = ["critical", "high", "normal", "low"]


def _load_csv(path: Path) -> tuple[list[str], list[str]]:
    texts: list[str] = []
    labels: list[str] = []
    with path.open(encoding="utf-8", newline="") as file:
        for row in csv.DictReader(file):
            text = row["text"].strip()
            label = row["urgency"].strip()
            if text and label in LABELS:
                texts.append(text)
                labels.append(label)
    return texts, labels


def _rules_only(text: str) -> str:
    lowered = text.lower()
    for urgency, rules in (
        ("critical", classifier.CRITICAL_RULES),
        ("high", classifier.HIGH_RULES),
        ("low", classifier.LOW_RULES),
    ):
        if classifier._find_rule(lowered, rules):
            return urgency
    return "normal"


def _ml_only(model, text: str) -> str:
    if model is None:
        return "normal"
    probs = model.predict_proba([text])[0]
    idx = int(probs.argmax())
    return str(model.classes_[idx])


def _hybrid_rules_ml(text: str) -> str:
    return classifier.classify(text).urgency


def _metrics_block(y_true: list[str], y_pred: list[str]) -> dict:
    return {
        "accuracy": round(float(accuracy_score(y_true, y_pred)), 4),
        "macro_f1": round(float(f1_score(y_true, y_pred, labels=LABELS, average="macro")), 4),
        "confusion_matrix": confusion_matrix(y_true, y_pred, labels=LABELS).tolist(),
        "report": classification_report(
            y_true, y_pred, labels=LABELS, zero_division=0, output_dict=True
        ),
    }


def _evaluate_pipeline() -> dict[str, Any]:
    with TemporaryDirectory() as tmp:
        db = Database(f"sqlite:///{Path(tmp) / 'eval_pipeline.db'}", create_schema=True)
        try:
            cfg = Settings(
                jwt_secret_key="eval-only-secret-key-with-32-chars",
                embeddings_enabled=False,
            )
            t_day = datetime(2026, 12, 25, 14, 0)
            t_night = datetime(2026, 12, 25, 23, 30)
            workload = [
                ("monitoring", "Server down in production", t_day, []),
                ("monitoring", "Server down in production", t_day + timedelta(minutes=2), []),
                ("lms", "Exam hall ticket released", t_day, ["push"]),
                ("lms", "Exam hall ticket released", t_day + timedelta(minutes=3), []),
                ("library", "Library will open at 9", t_night, []),
                ("marketing", "Weekend sale: 50% discount", t_day, []),
                ("monitoring", "Transient failure test", t_day, ["push", "sms", "email"]),
            ]
            for source, text, ts, fails in workload:
                service.process_alert(db, "eval-user", source, text, ts, fails, settings=cfg)
            return db.metrics("eval-user")
        finally:
            db.engine.dispose()


def main() -> None:
    train_texts, _ = _load_csv(TRAIN_DATASET)
    holdout_texts, holdout_labels = _load_csv(HOLDOUT_DATASET)
    overlap = set(t.lower() for t in train_texts) & set(t.lower() for t in holdout_texts)
    if overlap:
        raise ValueError(f"Holdout set overlaps training set: {overlap}")

    model = classifier._load_model()
    if model is None:
        raise RuntimeError(
            "Trained model not found. Run backend/scripts/train_classifier.py first."
        )

    rules_pred = [_rules_only(t) for t in holdout_texts]
    ml_pred = [_ml_only(model, t) for t in holdout_texts]
    hybrid_pred = [_hybrid_rules_ml(t) for t in holdout_texts]

    results: dict[str, Any] = {
        "note": "Synthetic held-out dataset (48 rows, 0 overlap with 180-row training CSV).",
        "holdout_rows": len(holdout_texts),
        "labels": LABELS,
        "rules_only": _metrics_block(holdout_labels, rules_pred),
        "ml_only": _metrics_block(holdout_labels, ml_pred),
        "hybrid_rules_ml": _metrics_block(holdout_labels, hybrid_pred),
        "pipeline_metrics": _evaluate_pipeline(),
    }

    OUT_REPORT.parent.mkdir(parents=True, exist_ok=True)
    OUT_REPORT.write_text(json.dumps(results, indent=2), encoding="utf-8")

    print(f"Holdout rows: {len(holdout_texts)} (synthetic, 0 training overlap)")
    for name in ("rules_only", "ml_only", "hybrid_rules_ml"):
        block = results[name]
        print(f"\n=== {name} ===")
        print(f"Accuracy: {block['accuracy']:.4f} | Macro F1: {block['macro_f1']:.4f}")
        print(f"Confusion matrix (rows=actual, cols=predicted {LABELS}):")
        for row in block["confusion_matrix"]:
            print(" ", row)
    print("\n=== Simulated Pipeline Metrics ===")
    print(json.dumps(results["pipeline_metrics"], indent=2))
    print(f"\nSaved evaluation report to: {OUT_REPORT}")


if __name__ == "__main__":
    main()
