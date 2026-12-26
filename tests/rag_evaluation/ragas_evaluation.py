"""Evaluasi RAGAS (Faithfulness & Answer Relevancy) untuk 24 pertanyaan in-scope.

Prasyarat:
    pip install ragas datasets pandas langchain-google-genai

Alur:
    1. docker compose exec -T app php artisan rag:export-ragas
    2. python tests/rag_evaluation/ragas_evaluation.py

Untuk satu konfigurasi (hasil rag:evaluate --with-answers), set RAGAS_INPUT ke
jawaban_chunk<ukuran>_topk<K>.json dan RAGAS_OUTPUT ke berkas skornya.

Juri LLM = Gemini (faithfulness & answer relevancy butuh model generasi +
embedding). Set GEMINI_API_KEY dan GEMINI_MODEL (default gemini-3.5-flash-lite).
"""

import json
import os

import pandas as pd
from datasets import Dataset
from ragas import evaluate
from ragas.metrics import faithfulness
from ragas.metrics import answer_relevancy
from ragas.run_config import RunConfig

# strictness=1 avoids requesting multiple LLM candidates, which the selected
# Gemini model does not support. Answer relevancy remains a valid single-sample
# estimate of how well the answer addresses the question.
answer_relevancy.strictness = 1

INPUT = os.environ.get(
    "RAGAS_INPUT", "storage/app/rag_evaluation/hasil_uji_chatbot_24_inscope.json"
)
OUTPUT = os.environ.get("RAGAS_OUTPUT", "skor_ragas_bab4.csv")

GEMINI_API_KEY = os.environ.get("GEMINI_API_KEY")
GEMINI_MODEL = os.environ.get("GEMINI_MODEL", "gemini-3.5-flash-lite")
GEMINI_EMBED_MODEL = os.environ.get("GEMINI_EMBED_MODEL", "models/gemini-embedding-001")

if not GEMINI_API_KEY:
    raise SystemExit(
        "Set GEMINI_API_KEY terlebih dahulu (dipakai sebagai juri LLM & embedding RAGAS)."
    )

os.environ.setdefault("RAGAS_DO_NOT_TRACK", "true")

with open(INPUT, encoding="utf-8") as handle:
    rows = json.load(handle)

df = pd.DataFrame(rows)
df["contexts"] = df["contexts"].apply(
    lambda value: value if isinstance(value, list) else [str(value)]
)

dataset = Dataset.from_pandas(df[["question", "answer", "contexts", "ground_truth"]])

from langchain_google_genai import (
    ChatGoogleGenerativeAI,
    GoogleGenerativeAIEmbeddings,
)

judge = ChatGoogleGenerativeAI(
    model=GEMINI_MODEL,
    google_api_key=GEMINI_API_KEY,
    temperature=0,
    timeout=int(os.environ.get("GEMINI_TIMEOUT", "120")),
    max_retries=int(os.environ.get("GEMINI_MAX_RETRIES", "4")),
)
embeddings = GoogleGenerativeAIEmbeddings(
    model=GEMINI_EMBED_MODEL,
    google_api_key=GEMINI_API_KEY,
    timeout=int(os.environ.get("GEMINI_TIMEOUT", "120")),
    max_retries=int(os.environ.get("GEMINI_MAX_RETRIES", "4")),
)

result = evaluate(
    dataset,
    metrics=[
        faithfulness,
        answer_relevancy,
    ],
    llm=judge,
    embeddings=embeddings,
    # Few parallel requests, so a free-tier quota does not turn rows into nan.
    run_config=RunConfig(
        max_workers=int(os.environ.get("RAGAS_MAX_WORKERS", "2")), timeout=300
    ),
    raise_exceptions=False,
)

result_df = result.to_pandas()
result_df.to_csv(OUTPUT, index=False)

print("Rata-rata skor RAGAS (baris nan = timeout/kuota pada baris tersebut):")
print(result)

faithfulness_mean = result_df["faithfulness"].dropna().mean()
relevancy_mean = result_df["answer_relevancy"].dropna().mean()

print(f"\nFaithfulness (rata-rata valid)   : {faithfulness_mean:.4f}")
print(f"Answer Relevancy (rata-rata valid): {relevancy_mean:.4f}")
print(f"Baris valid: {result_df['faithfulness'].notna().sum()}/{len(result_df)}")
print(f"\nDetail per pertanyaan disimpan ke: {OUTPUT}")
