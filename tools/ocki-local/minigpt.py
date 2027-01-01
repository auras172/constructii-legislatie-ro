"""Experimental byte-level causal language model. Requires PyTorch."""
import torch
from torch import nn
from torch.nn import functional as F

BLOCK_SIZE = 256


def device():
    if torch.backends.mps.is_available():
        return "mps"
    return "cuda" if torch.cuda.is_available() else "cpu"


class MiniGPT(nn.Module):
    def __init__(self):
        super().__init__()
        self.tok = nn.Embedding(256, 256)
        self.pos = nn.Embedding(BLOCK_SIZE, 256)
        layer = nn.TransformerEncoderLayer(
            d_model=256, nhead=4, dim_feedforward=1024,
            batch_first=True, norm_first=True, dropout=0.1)
        self.blocks = nn.TransformerEncoder(layer, num_layers=4)
        self.ln_f = nn.LayerNorm(256)
        self.head = nn.Linear(256, 256, bias=False)

    def forward(self, idx, targets=None):
        length = idx.shape[1]
        x = self.tok(idx) + self.pos(torch.arange(length, device=idx.device))
        mask = nn.Transformer.generate_square_subsequent_mask(length, device=idx.device)
        logits = self.head(self.ln_f(self.blocks(x, mask=mask, is_causal=True)))
        loss = F.cross_entropy(logits.reshape(-1, 256), targets.reshape(-1)) if targets is not None else None
        return logits, loss
