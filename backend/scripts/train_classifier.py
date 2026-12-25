"""Train and evaluate the multilingual urgency classifier.

Run from the repository root:
    py -3.13 -m pip install -r backend/requirements.txt
    py -3.13 backend/scripts/train_classifier.py
"""
from __future__ import annotations

import csv
import json
from pathlib import Path

import joblib
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import classification_report, confusion_matrix
from sklearn.model_selection import train_test_split
from sklearn.pipeline import Pipeline

ROOT = Path(__file__).resolve().parents[2]
DATASET = ROOT / "backend" / "data" / "urgency_dataset.csv"
MODEL_DIR = ROOT / "backend" / "models"
LABELS = ["critical", "high", "normal", "low"]


def load_dataset() -> tuple[list[str], list[str]]:
    texts: list[str] = []
    labels: list[str] = []
    with DATASET.open(encoding="utf-8", newline="") as file:
        for row in csv.DictReader(file):
            text = row["text"].strip()
            label = row["urgency"].strip()
            if text and label in LABELS:
                texts.append(text)
                labels.append(label)
    if len(texts) < 80 or set(labels) != set(LABELS):
        raise ValueError("Dataset must contain at least 80 rows and all four urgency labels.")
    return texts, labels


def main() -> None:
    texts, labels = load_dataset()
    x_train, x_test, y_train, y_test = train_test_split(
        texts, labels, test_size=0.2, random_state=42, stratify=labels
    )
    model = Pipeline([
        ("tfidf", TfidfVectorizer(
            analyzer="char",
            ngram_range=(2, 5),
            min_df=1,
            sublinear_tf=True,
            max_features=50000,
        )),
        ("classifier", LogisticRegression(
            max_iter=2000,
            class_weight="balanced",
            random_state=42,
        )),
    ])
    model.fit(x_train, y_train)
    predictions = model.predict(x_test)
    report = classification_report(
        y_test, predictions, labels=LABELS, zero_division=0, output_dict=True
    )
    matrix = confusion_matrix(y_test, predictions, labels=LABELS)

    MODEL_DIR.mkdir(parents=True, exist_ok=True)
    joblib.dump(model, MODEL_DIR / "urgency_classifier.joblib")
    (MODEL_DIR / "classification_report.json").write_text(
        json.dumps({
            "dataset_rows": len(texts),
            "train_rows": len(x_train),
            "test_rows": len(x_test),
            "labels": LABELS,
            "classification_report": report,
        }, indent=2),
        encoding="utf-8",
    )
    with (MODEL_DIR / "confusion_matrix.csv").open("w", encoding="utf-8", newline="") as file:
        writer = csv.writer(file)
        writer.writerow(["actual\\predicted", *LABELS])
        for label, values in zip(LABELS, matrix.tolist(), strict=True):
            writer.writerow([label, *values])

    print(f"Dataset rows: {len(texts)}")
    print(f"Train rows:   {len(x_train)}")
    print(f"Test rows:    {len(x_test)}")
    print("\nClassification report:")
    print(classification_report(y_test, predictions, labels=LABELS, zero_division=0))
    print("Confusion matrix (rows=actual, columns=predicted):")
    print(matrix)
    print(f"\nSaved model and evaluation artifacts to: {MODEL_DIR}")


if __name__ == "__main__":
    main()
