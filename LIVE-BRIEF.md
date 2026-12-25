# Brief: a live snake

A handover for whoever builds this (planned: Gemini). It describes what to build and how to judge it. It deliberately contains no training data, training code, settings or weights: write those fresh.

## The idea

One page, `live/index.html`, where the reader steers the snake and a real language model sets the pulls. The model is called **SnakeLLM**. It is tiny, trained from scratch, and knows only a small closed world of simple stories (animals, places, what they do there). It is not a general LLM: a rough one would distract from the aim, which is building intuition.

## Rules

- **No typing.** The reader swaps words, lays an offered word, or lets the snake draw by chance. Every choice stays inside the little world.
- **Only what fits the allegory.** See README.md. If no part of a snake or a field naturally stands for something, leave it out.
- **Nothing faked.** Pulls and sightlines come from the model. What is only drawn (the grain of the ground, where words lie) is said to be drawn.
- **No build step, no server, no dependencies on the page.** It must work opened from disk, so load weights from a script file rather than with `fetch`. A few hundred KB at most.
- Leave the chapters alone. Don't link the page from them until it has been approved.

## The model

- A small transformer whose shape matches the picture: three layers (strata), three heads per layer, a vocabulary of whole words.
- The hole the snake comes from is a natural start-of-text token.
- The reader can shorten the body, so texts that begin midway must not be new to the model.
- "It" should need a look back: more than one animal in some stories, with a clear rule for which one "it" is.
- What happens next should depend on both who and where, so that different heads have something to find.

### Held-back combinations

Keep some pairs of animal and place out of training, to show the model carrying over what it learned from a similar animal. Take care: if an animal is often seen where a word would fit and that word never follows, the model rightly learns that it never does. Hold back the whole situation, not only the word.

## The page

Panel, top to bottom: things to try, the path, spots ahead, heads and settings, what is real here.

- **Path:** each word as a button; tapping one offers words of the same kind. Swapping a place also fixes its preposition.
- **Spots ahead:** the strongest few with percentages, and a tick showing each pull before the last change.
- **Heads:** three in the hood, each showing what it looks at. Tapping one closes its eyes (its output is set to zero).
- **Settings:** temperature, body length, and a switch between the view from above and the strata.
- **Strata view:** at each layer, the word the drop would lay if the ground stopped there.
- Next draws a word by chance; Back takes the last word away; the arrow keys do the same, except inside a slider.

Things to try, one idea each: start with one animal; swap it; add a second animal and ask who "it" is; close a head's eyes; shorten the body until the animal is out; a held-back pair; the strata view.

## Using the existing engine

`snake.js` draws everything already; don't copy it.

- Load a script that defines `REFS` and `PARTS` (one chapter with `hydra:true`, `len` the body length, `max` the longest story), then `../snake.js`, then the page's own script. Style with `../snake.css`.
- `snake.js` expects the element ids used in `index.html`. Hidden stand-ins are fine for the ones the page doesn't need, such as `#chap` and `#steps`.
- For each change, build one scene (`path`, `at`, `fan`, `heads`, or `strata`), add it to `CH[0].steps`, set `si`, and call `show(0, si)`. The scene format is documented at the top of `chapters.js`.
- In a head's targets, index `-1` is the burrow.
- The strata view draws only the last nine words. Say so on the page.

## How to judge it

Write a check that runs the shipped model and tests every claim the captions make, plus browser checks for the controls, phone sizes and both themes. It is good enough when:

1. Swapping the animal clearly moves the pulls.
2. A held-back pair behaves like its closest relative, and a check confirms that it never occurs in the training stories.
3. At least one head visibly finds the right animal when two are present.

If heads have to be nudged to become readable, or one model is picked out of several, say so on the page. Name a head's job only after measuring it, and only show the name while it is doing that job. A head looking at a word doesn't prove the look is used: test that by closing its eyes, and don't write a caption that claims otherwise.

## Later: worn tracks

The same model could show the ground at several stages of training, one version trained on too few paths until it knows them by heart, facts that work in only one direction, and a familiar riddle with one detail changed.

## Before publishing

Check the terms of whichever AI service writes the training data or code, for rules on training models with its output.
