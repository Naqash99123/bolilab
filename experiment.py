"""Small, reproducible text classifier. No packages or model downloads."""
import json
import math
import re
from collections import Counter
from pathlib import Path

ROOT = Path(__file__).parent


def read_data():
    train, test = [], []
    for line in (ROOT / 'examples.txt').read_text().splitlines():
        if line.startswith('['):
            label = line[1:-1]
            split = train
        elif line == '---':
            split = test
        elif line:
            split.append((line, label))
    return train, test


def features(text, mode):
    words = re.findall('[a-z0-9]+', text.lower())
    if mode == 'words':
        return set(words)
    grams = set()
    for word in words:
        token = '^' + word + '$'
        for size in (2, 3, 4):
            for i in range(len(token) - size + 1):
                grams.add(token[i:i + size])
    return grams


class Classifier:
    def __init__(self, train, mode):
        self.mode = mode
        df = Counter()
        for text, _ in train:
            df.update(features(text, mode))
        self.idf = {f: 1 + math.log((len(train) + 1) / (n + 1))
                    for f, n in df.items()}
        self.rows = [(self.vector(t), label) for t, label in train]

    def vector(self, text):
        vec = {f: self.idf[f] for f in features(text, self.mode) if f in self.idf}
        norm = math.sqrt(sum(v*v for v in vec.values()))
        return {f: v/norm for f, v in vec.items()}

    def predict(self, text):
        query = self.vector(text)
        groups = {}
        for row, label in self.rows:
            score = sum(v * query.get(k, 0) for k, v in row.items())
            groups.setdefault(label, []).append(score)
        scores = {k: sum(sorted(v, reverse=True)[:3]) / 3 for k, v in groups.items()}
        label = max(scores, key=scores.get)
        return label if scores[label] > 0 else 'Unknown'


def stress(text):
    # Drop one interior character from longer words, deterministically.
    return re.sub('[a-zA-Z0-9]{4,}', lambda m: m[0][:2] + m[0][3:], text)


def run():
    train, test = read_data()
    assert not set(t for t, _ in train).intersection(t for t, _ in test)
    data = dict(train=train, test=test, stress=[stress(t) for t, _ in test])
    for mode in ['words', 'grams']:
        model = Classifier(train, mode)
        data[mode] = []
        stressed = [(stress(t), y) for t, y in test]
        for name, variant in [('original', test), ('stress', stressed)]:
            predictions = [model.predict(t) for t, _ in variant]
            hits = sum(a == y for a, (_, y) in zip(predictions, variant))
            print(mode, name, hits, '/', len(test))
            data[mode].append(predictions)
    (ROOT / 'data.js').write_text('const corpus = ' + json.dumps(data, indent=2) + ';\n')


if __name__ == '__main__':
    run()
