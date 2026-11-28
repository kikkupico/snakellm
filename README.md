# SnakeLLM

How language models work, drawn as a snake crawling across a field.

Live: https://kikkupico.github.io/snakellm/

- The path the snake leaves is the text; words are laid on the ground and never move.
- The body is the context window.
- Attention heads rise from the body on necks and reach back to the words they read.

Plain HTML, CSS and JS with no build step. Open `index.html`, or serve the folder:

```sh
python3 -m http.server
```

Split out of [genai-park](https://github.com/kikkupico/genai-park) (its `snake/` folder), with history.
