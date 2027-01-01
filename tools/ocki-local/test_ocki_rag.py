import tempfile
import unittest
from pathlib import Path

from ocki_rag import chunks, readable, search, tokens


class RetrievalTests(unittest.TestCase):
    def test_extracts_only_official_text_and_deduplicates_anchor_markers(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            (root / "legi").mkdir()
            (root / "metadata/acts").mkdir(parents=True)
            (root / "metadata/acts/test.json").write_text(
                '{"source_url":"https://legislatie.just.ro/Public/DetaliiDocument/1"}',
                encoding="utf-8")
            (root / "legi/test.md").write_text(
                'Outside\n<!-- OFFICIAL_TEXT_START -->\n'
                '<a id="art-1"></a>{#art-1}\nRecepția lucrărilor.\n'
                '### Art. 2 {#art-2}\nAutorizație.\n'
                '<!-- OFFICIAL_TEXT_END -->\nOutside again', encoding="utf-8")
            docs = list(chunks(root))
            self.assertEqual(len(docs), 2)
            self.assertEqual(docs[0]["citation"], "legi/test.md#art-1")
            self.assertIn("### Art. 2", docs[1]["text"])
            self.assertEqual(docs[0]["official_url"],
                             "https://legislatie.just.ro/Public/DetaliiDocument/1")
            self.assertNotIn("Outside", docs[0]["text"] + docs[1]["text"])
            self.assertEqual(search(docs, "receptia")[0]["citation"], "legi/test.md#art-1")

    def test_empty_and_deterministic_search(self):
        docs = [{"citation": "b", "text": "lucrări"}, {"citation": "a", "text": "lucrări"}]
        self.assertEqual(tokens("Ştiință"), ["stiinta"])
        self.assertEqual(search([], "test"), [])
        self.assertEqual(search(docs, "lucrari", 0), [])
        self.assertEqual([x["citation"] for x in search(docs, "lucrari")], ["a", "b"])
        self.assertEqual(search(docs, "absent"), [])

    def test_embedded_html_is_readable(self):
        text = readable('<a id="art-1"></a>{#art-1}<span>Articolul 1</span>'
                        '<a href="https://example.test">portal</a><br/>Lucrări &amp; recepție')
        self.assertIn("Articolul 1", text)
        self.assertIn("Lucrări & recepție", text)
        self.assertIn("portal", text)
        self.assertNotIn("<span>", text)


if __name__ == "__main__":
    unittest.main()
