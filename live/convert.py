"""Pack a ready-made SimpleStories model into weights.js, so the page can load it from disk without fetch.

    python3 convert.py <folder with model.safetensors and tokenizer.json> > weights.js

Nothing is trained here. Each row of a matrix is rounded to 8 bits with its own scale; the norms stay 32-bit.
Files: https://huggingface.co/SimpleStories/SimpleStories-V2-1.25M
"""
import array, base64, json, struct, sys

folder = sys.argv[1]
raw = open(folder + '/model.safetensors', 'rb').read()
n = struct.unpack('<Q', raw[:8])[0]
head = json.loads(raw[8:8 + n])
tok = json.load(open(folder + '/tokenizer.json', encoding='utf-8'))
ids = dict(tok['model']['vocab'])
ids.update({a['content']: a['id'] for a in tok.get('added_tokens', [])})
vocab = [w for w, _ in sorted(ids.items(), key=lambda x: x[1])]
assert [ids[w] for w in vocab] == list(range(len(vocab))) and not any(' ' in w for w in vocab)

out, index, at = bytearray(), {}, 0
for name in sorted(k for k in head if k != '__metadata__'):
    t = head[name]
    assert t['dtype'] == 'F32'
    a, b = t['data_offsets']
    v = array.array('f', raw[8 + n + a:8 + n + b])
    index[name.replace('model.', '', 1).replace('.weight', '')] = [len(out), t['shape']]
    if len(t['shape']) == 1:
        out += v.tobytes()
        continue
    rows, cols = t['shape']
    scales, q = array.array('f'), array.array('b')
    for r in range(rows):
        row = v[r * cols:(r + 1) * cols]
        s = max(map(abs, row)) / 127 or 1.0
        scales.append(s)
        q.extend(max(-127, min(127, round(x / s))) for x in row)
    out += scales.tobytes() + q.tobytes()
    out += b'\0' * (-len(out) % 4)

print('/* SimpleStories-V2-1.25M, rounded to 8 bits by convert.py. Not trained by this project.')
print('   Model: https://huggingface.co/SimpleStories/SimpleStories-V2-1.25M (MIT licence, per its model card)')
print('   Paper: Finke et al. 2025, Parameterized Synthetic Text Generation with SimpleStories, https://arxiv.org/abs/2504.09184 */')
print('const WEIGHTS=' + json.dumps(dict(vocab=' '.join(vocab), index=index, data=base64.b64encode(out).decode()), ensure_ascii=False, separators=(',', ':')) + ';')
