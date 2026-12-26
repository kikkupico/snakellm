# SnakeLLM

How language models work, drawn as a snake crawling across a field.

Live: https://kikkupico.github.io/snakellm/

- The path the snake leaves is the text; words are laid on the ground and never move.
- The body is the context window.
- The ground is the weights: the same grain everywhere, shaped by training. The snake only reads it.
- The strata under the ground are the layers.
- Attention heads sit in a hood around the main head and look back along the body.
- A drop sinking through the strata is a vector: what one word has gathered so far.
- Chalk is anything not yet path: a scout's guesses, or attempts in training.

It has 22 chapters in six parts: the snake, how it grew (n-grams to transformers), shaping the ground (training), what the path can do (prompting to agents), moving quickly (inference), and looking inside.

The aim is intuition. A concept gets a chapter only if the snake or its field already has something that behaves like it. The rest is left out, and the last chapter says so.

Plain HTML, CSS and JS with no build step. Open `index.html`, or serve the folder:

```sh
python3 -m http.server
```

- `chapters.js`: the chapters, as lists of scenes, and the vocabulary scenes are written in. Start here to edit or add one.
- `snake.js`: the engine that draws a scene and moves between scenes.

Every step has a caption in the snake's terms and a note in machine-learning terms. Percentages are illustrative unless a note says otherwise.

## The live snake

The pages in `live/` can be played with. On all but one, a real, tiny language model sets the pulls. The model is [SimpleStories-V2-1.25M](https://huggingface.co/SimpleStories/SimpleStories-V2-1.25M) by [Finke et al.](https://arxiv.org/abs/2504.09184) (MIT licence, per its model card). It is only run here, not trained.

| Page | What you steer |
|---|---|
| `index.html` | the whole snake: swap words, close a head's eyes, shorten the body, look under the ground |
| `tastes.html` | word vectors and tokens |
| `draw.html` | temperature, top-k and top-p |
| `tracks.html` | an n-gram snake that only counts; no neural network |
| `scent.html` | the KV cache, with the work counted |
| `light.html` | the weights rounded to fewer bits |

- Each sim is one file (`draw.js` and so on) holding its captions, its logic and its panel; `live/shell.js` has the parts they share. The first page is `live/world.js` (captions and swappable words) and `live/live.js`.
- `live/model.js` runs the model; `live/convert.py` made `live/weights.js` from the published files.
- A chapter links to its page through `play` in `chapters.js`.
- `node live/check.js` tests what the captions claim; add a page's name, such as `draw`, for just that one. Run it after editing a caption.

Its rules: no typing; nothing faked, and whatever is only drawn or hand-picked is said to be; it works opened from disk. A head's name shows only while it is doing that job, and no caption says a look matters unless closing that head's eyes shows it.

Split out of [genai-park](https://github.com/kikkupico/genai-park) (its `snake/` folder), with history.
