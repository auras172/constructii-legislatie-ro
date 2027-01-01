# OCKI local: RAG and MiniGPT

Two independent, offline tools for the repository's delimited official text:
lexical retrieval with citations, and an experimental byte-level language model.
No API key or paid service is required. The repository is not an official legal
source; verify citations against the linked official source in each act.

## Search (Python 3)

From the repository root:

```bash
python3 tools/ocki-local/ocki_rag.py "recepția lucrărilor de construcții" -k 5
python3 -m unittest discover -s tools/ocki-local -p 'test_*.py'
```

Search reads only `OFFICIAL_TEXT_START/END` blocks and returns ranked text and
repository-relative citations as JSON. Metadata-only acts are not full-text
search results. The ranking is lexical, not a legal status or relevance judgment.

## Experimental MiniGPT (optional PyTorch)

```bash
python3 -m venv tools/ocki-local/.venv
source tools/ocki-local/.venv/bin/activate
python -m pip install -r tools/ocki-local/requirements-minigpt.txt
python tools/ocki-local/train.py --steps 1500
python tools/ocki-local/generate.py --prompt "recepția lucrărilor" --rag
```

Training holds out entire acts for validation and selects MPS, CUDA or CPU
automatically. Checkpoints are written under `tools/ocki-local/checkpoints/`
and are not committed. A compatible checkpoint is required for generation.
Use `--checkpoint PATH` for another checkpoint; `--temp` controls sampling.
The optional `--rag` retrieves short excerpts and prints both repository anchors
and official source URLs separately.
The model has a 256-byte context window, so only short excerpts fit. Its output
is experimental, may be inaccurate, and is not an authoritative legal answer.
Use the search command to inspect the full retrieved passages.

The tools read the current checkout; pass `--repo PATH` to use another checkout.
Training can take significant time and memory. Generated text does not replace
the official text or establish the validity of any act.
