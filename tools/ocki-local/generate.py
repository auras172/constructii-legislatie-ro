"""Generate experimental text locally, optionally displaying RAG context."""
import argparse
from pathlib import Path

import torch
from torch.nn import functional as F
from minigpt import BLOCK_SIZE, MiniGPT, device
from ocki_rag import ROOT, chunks, search


def main():
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--checkpoint", type=Path, default=Path(__file__).parent / "checkpoints/minigpt.pt")
    ap.add_argument("--prompt", required=True)
    ap.add_argument("--tokens", type=int, default=100)
    ap.add_argument("--temp", type=float, default=0.8)
    ap.add_argument("--rag", action="store_true", help="retrieve context for the prompt")
    ap.add_argument("--repo", type=Path, default=ROOT)
    args = ap.parse_args()
    if not args.prompt or args.tokens < 1 or args.temp <= 0:
        ap.error("prompt, tokens and temperature must be nonempty/positive")
    prompt = args.prompt
    if args.rag:
        hits = search(chunks(args.repo), args.prompt, 3)
        # Reserve space for the question in the model's byte-sized window.
        question = prompt.encode()
        if len(question) > BLOCK_SIZE // 2:
            ap.error("RAG prompt must fit within half the model context window")
        budget = BLOCK_SIZE - len(question) - 2
        context = b""
        for hit in hits:
            label = (hit["citation"] + " | " + hit["official_url"] + "\n").encode()
            remaining = budget - len(context) - len(label) - 1
            if remaining < 16:
                break
            excerpt = hit["text"].encode()[:remaining].decode("utf-8", errors="ignore").encode()
            context += label + excerpt + b"\n"
            print("Source:", hit["citation"], "|", hit["official_url"])
        prompt = (context + b"\n" + question).decode("utf-8")
    target = device()
    model = MiniGPT().to(target)
    model.load_state_dict(torch.load(args.checkpoint, map_location=target, weights_only=True))
    model.eval()
    idx = torch.tensor([list(prompt.encode())], dtype=torch.long, device=target)
    generated = []
    with torch.no_grad():
        for _ in range(args.tokens):
            logits, _ = model(idx[:, -BLOCK_SIZE:])
            nxt = torch.multinomial(F.softmax(logits[:, -1] / args.temp, dim=-1), 1)
            generated.append(nxt.item())
            idx = torch.cat((idx, nxt), dim=1)
    print(bytes(generated).decode("utf-8", errors="replace"))


if __name__ == "__main__":
    main()
