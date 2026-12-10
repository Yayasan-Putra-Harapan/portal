"""Evaluasi RAGAS (Faithfulness & Answer Relevancy) untuk 24 pertanyaan in-scope.

Prasyarat:
    pip install pandas datasets ragas

Alur:
    1. docker compose exec -T app php artisan rag:export-ragas
    2. Salin storage/app/rag_evaluation/hasil_uji_chatbot_24_inscope.json ke mesin ini
    3. python tests/rag_evaluation/ragas_evaluation.py

Catatan: set GEMINI_API_KEY / OPENAI_API_KEY di environment sebelum menjalankan,
karena RAGAS memakai LLM sebagai juri.
"""

import json
import os

import pandas as pd
from datasets import Dataset
from ragas import evaluate
from ragas.metrics import answer_relevancy, faithfulness

INPUT = os.environ.get(
    "RAGAS_INPUT", "storage/app/rag_evaluation/hasil_uji_chatbot_24_inscope.json"
)
OUTPUT = os.environ.get("RAGAS_OUTPUT", "skor_ragas_bab4.csv")

# RAGAS expects an LLM judge; configure via env (mis. provider OpenAI/Gemini).
os.environ.setdefault("RAGAS_DO_NOT_TRACK", "true")

with open(INPUT, encoding="utf-8") as handle:
    rows = json.load(handle)

df = pd.DataFrame(rows)

# Pastikan kolom contexts bertipe list of strings.
df["contexts"] = df["contexts"].apply(
    lambda value: value if isinstance(value, list) else [str(value)]
)

dataset = Dataset.from_pandas(df[["question", "answer", "contexts", "ground_truth"]])

result = evaluate(
    dataset,
    metrics=[faithfulness, answer_relevancy],
)

result_df = result.to_pandas()
result_df.to_csv(OUTPUT, index=False)

print("Rata-rata skor RAGAS:")
print(result)
print(f"\nDetail per pertanyaan disimpan ke: {OUTPUT}")
