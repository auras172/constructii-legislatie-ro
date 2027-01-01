"""Train locally on official blocks, holding out entire acts for validation."""
import argparse
from pathlib import Path
import random

import torch
from minigpt import BLOCK_SIZE, MiniGPT, device
from ocki_rag import ROOT, chunks


def main():
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--repo", type=Path, default=ROOT)
    ap.add_argument("--steps", type=int, default=1500)
    ap.add_argument("--out", type=Path, default=Path(__file__).parent / "checkpoints/minigpt.pt")
    args = ap.parse_args()
    if args.steps < 1:
        ap.error("--steps must be positive")
    torch.manual_seed(42)
    docs = list(chunks(args.repo))
    slugs = sorted({d["citation"].split("#")[0] for d in docs})
    if len(slugs) < 2:
        ap.error("at least two full-text acts are required")
    random.Random(42).shuffle(slugs)
    held_out = set(slugs[:max(1, len(slugs) // 10)])
    buffers = {"train": bytearray(), "val": bytearray()}
    for doc in docs:
        split = "val" if doc["citation"].split("#")[0] in held_out else "train"
        buffers[split].extend(("\n<" + doc["citation"] + ">\n" + doc["text"]).encode())
    if min(map(len, buffers.values())) <= BLOCK_SIZE:
        ap.error("training and validation splits must each exceed the block size")
    data = {k: torch.tensor(list(v), dtype=torch.long) for k, v in buffers.items()}
    target = device()

    def batch(split):
        src = data[split]
        starts = torch.randint(len(src) - BLOCK_SIZE, (16,))
        x = torch.stack([src[i:i + BLOCK_SIZE] for i in starts])
        y = torch.stack([src[i + 1:i + BLOCK_SIZE + 1] for i in starts])
        return x.to(target), y.to(target)

    model = MiniGPT().to(target)
    opt = torch.optim.AdamW(model.parameters(), lr=3e-4)
    for step in range(1, args.steps + 1):
        _, loss = model(*batch("train"))
        opt.zero_grad()
        loss.backward()
        torch.nn.utils.clip_grad_norm_(model.parameters(), 1.0)
        opt.step()
        if step % 100 == 0 or step == args.steps:
            model.eval()
            with torch.no_grad():
                _, val = model(*batch("val"))
            model.train()
            print(f"step {step} train_loss={loss.item():.3f} val_loss={val.item():.3f}", flush=True)
    args.out.parent.mkdir(parents=True, exist_ok=True)
    torch.save(model.state_dict(), args.out)
    print(f"Saved {args.out}")


if __name__ == "__main__":
    main()
