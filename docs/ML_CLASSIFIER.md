# Multilingual urgency classifier

## Dataset

`backend/data/urgency_dataset.csv` contains 180 labelled examples:
- 4 urgency labels: critical, high, normal, low
- 3 text styles: English, Tamil, Tanglish
- 15 examples per label/language pair

The current rows are **synthetic starter examples authored for development**. They are not user messages, production telemetry, or an independently validated corpus. Before production use, expand and review the dataset with native Tamil speakers and real, consented, de-identified examples. In particular, evaluate spelling variation, code-switching, negation, sarcasm, and context-dependent urgency.

## Train and evaluate

From the repository root on Windows:

```cmd
py -3.13 -m pip install -r backend/requirements.txt
py -3.13 backend/scripts/train_classifier.py
```

The script uses a stratified 80/20 split with a fixed random seed, character-level TF-IDF features, and Logistic Regression. It prints precision, recall, F1 and a confusion matrix. Generated artifacts are saved under `backend/models/` and ignored by Git:
- `urgency_classifier.joblib`
- `classification_report.json`
- `confusion_matrix.csv`

## Runtime behavior

The existing keyword rules run first and retain precedence. If no rule matches, the API attempts to load the trained model. Predictions are accepted only when the highest class probability is at least 0.55. If the model is missing, cannot load, errors during prediction, or is below the threshold, the existing conservative `normal` result with `needs_ml=true` is retained. Alert processing therefore does not depend on a trained model being present.

## Important limitations

A successful training run is not proof of real-world accuracy. The dataset is small and synthetic, so reported evaluation metrics are only a development baseline. Do not claim production-grade multilingual understanding until the dataset is independently reviewed, expanded, and evaluated on a separate real-world holdout set.


## Optional Ollama fallback and reviewed feedback

After keyword rules and the trained classifier, the API can optionally ask a local Ollama model to classify an ambiguous message. Configure OLLAMA_BASE_URL, OLLAMA_MODEL and OLLAMA_TIMEOUT_SECONDS in the backend environment. Leave OLLAMA_MODEL empty to disable the integration. The request is sent only to the configured local Ollama endpoint; if it times out, returns invalid JSON, or produces an unsupported label, the API retains the conservative normal/needs_ml fallback.

Authenticated users can submit a corrected urgency through POST /alerts/{alert_id}/feedback. Corrections are stored with account ownership and can be retrieved as a small set of lexical matches to guide later Ollama prompts. This is a lightweight feedback-retrieval prototype, not vector RAG. Do not treat it as an automatically retrained model: corrections do not alter the saved Logistic Regression artifact.
