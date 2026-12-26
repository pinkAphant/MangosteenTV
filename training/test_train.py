import json
import tempfile
import unittest
from pathlib import Path
from train import split_data

class DatasetTests(unittest.TestCase):
    def split(self, pairs):
        with tempfile.TemporaryDirectory() as directory:
            path = Path(directory) / 'pairs.jsonl'
            path.write_text(''.join(json.dumps({'messages': [
                {'role': 'user', 'content': prompt},
                {'role': 'assistant', 'content': answer}
            ]})+'\n' for prompt, answer in pairs))
            return split_data([path])

    def test_family_and_duplicates(self):
        data = self.split([('A','one'), ('A','one'), ('A\n\nRevision request:\nblue','two'), ('B','three')])
        self.assertEqual(len(data['valid']), 2)
        self.assertEqual(len(data['train']), 1)

    def test_reject_bad_pairs(self):
        for pairs in [[('A','one')], [('A','one'), ('A','two'), ('B','three')], [('A',''), ('B','two')]]:
            with self.assertRaises(ValueError):
                self.split(pairs)
