"""Offline retrieval from the repository's delimited official text blocks."""
import argparse
from collections import Counter
from html.parser import HTMLParser
import json
import math
from pathlib import Path
import re
import unicodedata

ROOT = Path(__file__).resolve().parents[2]
BLOCK = re.compile(r"OFFICIAL_TEXT_START[^\n]*\n(.*?)\n[^\n]*OFFICIAL_TEXT_END", re.S)
ANCHOR = re.compile(r"\{#([a-z0-9-]+)\}|<a\s+(?:id|name)=[\"']([a-z0-9-]+)[\"'][^>]*>\s*</a>", re.I)
WORD = re.compile(r"[a-z0-9]+", re.I)
HTML = re.compile(r"<\s*/?\s*[a-z][^>]*>", re.I)


class TextExtractor(HTMLParser):
    """Extract readable text from the HTML embedded in some official blocks."""
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.parts = []

    def handle_starttag(self, tag, attrs):
        if tag in {"br", "p", "div", "tr", "td", "li"}:
            self.parts.append("\n")

    def handle_endtag(self, tag):
        if tag in {"p", "div", "tr", "td", "li"}:
            self.parts.append("\n")

    def handle_data(self, data):
        self.parts.append(data)


def readable(text):
    text = re.sub(r"\{#[a-z0-9-]+\}", "", text, flags=re.I)
    text = re.sub(r"<a\s+(?:id|name)=[\"'][a-z0-9-]+[\"'][^>]*>\s*</a>", "", text, flags=re.I)
    if not HTML.search(text):
        return text.strip()
    parser = TextExtractor()
    parser.feed(text)
    parser.close()
    return "\n".join(line.strip() for line in "".join(parser.parts).splitlines() if line.strip())


def tokens(text):
    folded = unicodedata.normalize("NFKD", text.lower())
    return WORD.findall("".join(c for c in folded if not unicodedata.combining(c)))


def chunks(root=ROOT):
    """Yield only text inside official blocks; never treat metadata as law."""
    for path in sorted((root / "legi").glob("*.md")):
        match = BLOCK.search(path.read_text(encoding="utf-8"))
        if not match:
            continue
        metadata_path = root / "metadata" / "acts" / f"{path.stem}.json"
        official_url = ""
        if metadata_path.exists():
            metadata = json.loads(metadata_path.read_text(encoding="utf-8"))
            official_url = metadata.get("source_url") or metadata.get("official_detail_url") or ""
        block = match.group(1)
        anchors = []
        for match in ANCHOR.finditer(block):
            name = match.group(1) or match.group(2)
            if anchors:
                prev = anchors[-1]
                prev_name = prev.group(1) or prev.group(2)
                # HTML targets can be immediately followed by the same heading ID.
                if name == prev_name and not block[prev.end():match.start()].strip():
                    continue
            anchors.append(match)
        if not anchors:
            yield {"citation": f"legi/{path.name}", "official_url": official_url,
                   "text": readable(block)}
            continue
        starts = []
        for anchor in anchors:
            line_start = block.rfind("\n", 0, anchor.start()) + 1
            prefix = block[line_start:anchor.start()]
            starts.append(line_start if re.match(r"^\s*#{1,6}\s+", prefix) else anchor.start())
        for i, anchor in enumerate(anchors):
            name = anchor.group(1) or anchor.group(2)
            end = starts[i + 1] if i + 1 < len(anchors) else len(block)
            yield {"citation": f"legi/{path.name}#{name}", "official_url": official_url,
                   "text": readable(block[starts[i]:end])}


def search(docs, query, k=5):
    docs = list(docs)
    if not docs or k <= 0:
        return []
    counts = [Counter(tokens(d["citation"] + " " + d["text"])) for d in docs]
    df = Counter(t for count in counts for t in count)
    lengths = [sum(count.values()) for count in counts]
    avg = max(sum(lengths) / len(lengths), 1)
    terms = set(tokens(query))
    scored = []
    for doc, count, length in zip(docs, counts, lengths):
        score = 0.0
        for term in sorted(terms):
            freq = count[term]
            if freq:
                idf = math.log(1 + (len(docs) - df[term] + 0.5) / (df[term] + 0.5))
                score += idf * freq * 2.5 / (freq + 1.5 * (0.25 + 0.75 * length / avg))
        if score:
            scored.append({**doc, "score": score})
    return sorted(scored, key=lambda d: (-d["score"], d["citation"]))[:k]


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("query")
    parser.add_argument("-k", type=int, default=5)
    parser.add_argument("--repo", type=Path, default=ROOT)
    args = parser.parse_args()
    print(json.dumps(search(chunks(args.repo), args.query, args.k), ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
