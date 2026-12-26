# BoliLab

What happens when someone types **“lab ki locashan bta do”** in a class group chat?

The whole-word classifier guesses **Deadlines**. The character model picks **Rooms**. BoliLab lets you change the spelling, remove words and see which training examples pulled the prediction in each direction.

![On 30 synthetic campus messages, character fragments scored 29 correct versus 25 for words. With missing letters the scores were 27 and 21.](preview.png)

**[Download the demo](https://github.com/Naqash99123/bolilab/archive/refs/heads/main.zip)** · Unzip the folder and open `index.html` in a browser. Everything runs locally. No API key or installation is needed.

## Try a failure case

1. In **Test bench**, turn on **Show errors only**.
2. Load `calculus k notess milain ge`. The word model has no match and the fragment model guesses Lost & found.
3. Change `notess` to `notes` and compare the nearest examples. Remove one word at a time to see how the score changes.

## The experiment

[examples.txt](examples.txt) contains synthetic Roman Urdu and English messages about deadlines, rooms, transport, lost items, study material and finding a team. Each topic has 16 training examples above the divider and 5 held-out examples below it.

Both classifiers use the same training split, weighting and scoring. Only the unit of text changes.

- **Whole words** use exact tokens after lowercasing and removing punctuation.
- **Character fragments** use overlapping groups of 2, 3 and 4 characters, including word boundaries. For example, `lab` gives the bigrams `^l`, `la`, `ab` and `b$`.
- Each distinct feature gets a smoothed inverse document frequency weight learned from the training set. The model averages the top three cosine similarities for each topic and picks the highest average.

A zero match returns **Unknown**. A score below 0.18 or a lead below 0.04 triggers **Review**. These are exploratory thresholds. Scores measure similarity and have no probability interpretation.

| Test condition | Whole words | Character fragments |
| --- | ---: | ---: |
| Original messages | 25/30 | 29/30 |
| Third letter removed from each word of length 4 or more | 21/30 | 27/30 |

The second row reuses the same 30 messages. A review flag still counts as a prediction. Unknown counts as a miss. These results describe a small constructed dataset with a single spelling perturbation. A useful next test would use independently collected, consented examples from new speakers and include unrelated questions.

## Reproduce the results

From the project folder, with Python 3.9+ and Node.js 18+ installed, run

```sh
python3 experiment.py
node test.js
```

[experiment.py](experiment.py) trains the models, prints the counts and regenerates `data.js`. The browser runs its own classifier in [model.js](model.js). The tests check all 120 decisions against the Python output, plus empty inputs, repeated words and unfamiliar text.
