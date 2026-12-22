# Quiz data format (quizzes/data/<slug>.json)

Each quiz is one JSON file. `scripts/build_quizzes.py` turns it into
`quizzes/<slug>.html`. The shared engine is `quizzes/quiz.css` + `quizzes/quiz.js`.

Read STYLE.md first. Voice: short sentences, plain words, a little rough, true.
Second person. No emojis. No marketing polish. No medical or clinical claims.

```json
{
  "slug": "spirit-animal",
  "quizName": "Spirit Animal",
  "kicker": "SPIRIT ANIMAL · FREE QUIZ",
  "cardKicker": "SPIRIT ANIMAL · FREE QUIZ",
  "h1": "What's your spirit animal?",
  "lede": "One or two sentences that set the hook.",
  "time": "12 choices. About two minutes. No account, no ads.",
  "disclaimer": "A parlor game, not a diagnosis. Answer first, think later.",
  "startLabel": "Start the quiz",
  "resultsLabel": "The creatures",
  "allResultsLabel": "See all 6 cards",
  "shareQuestion": "What's your spirit animal?",
  "shareTitle": "What's Your Spirit Animal? — LeonLink",
  "shareUrl": "https://www.leonlink.net/quizzes/spirit-animal.html",
  "shareTextPrefix": "I'm",
  "results": [
    {
      "id": "wolf",
      "name": "The Wolf",
      "tagline": "Loyal to the pack. Honest to the bone.",
      "art": "wolf.jpg",
      "blurb": "2-3 sentences in second person, straight talk about who this is.",
      "gift": "1-2 sentences: what this creature does best.",
      "shadow": "1-2 sentences: where it goes wrong.",
      "people": "1-2 sentences: how it loves and treats friends.",
      "next": "One plain, practical line. Something to do this week.",
      "runsWith": ["raven", "bear"],
      "clashesWith": ["cat"]
    }
  ],
  "questions": [
    {
      "q": "Question text?",
      "options": [
        { "t": "Choice text", "w": { "wolf": 2, "bear": 1 } },
        { "t": "Choice text", "w": { "raven": 2, "fox": 1 } },
        { "t": "Choice text", "w": { "fox": 2, "owl": 1 } },
        { "t": "Choice text", "w": { "bear": 2, "wolf": 1 } }
      ]
    }
  ]
}
```

## Rules

- Exactly 12 questions. Exactly 4 options per question.
- `w` maps result ids to points. Use 2 for the main result and 1 for a second
  one (or 2 alone). Never 0, never negative. Weights must be balanced so every
  result can win: across the 48 options, each result should be the main (2)
  choice roughly the same number of times. Every result must be reachable.
- Vary where the main choice sits (A/B/C/D). Do not order options by result.
- Keep every option under about 90 characters. Keep questions under about 110.
- `tagline` under 64 characters. `blurb` 200-320 characters. `gift`, `shadow`,
  `people`, `next` each under 220 characters.
- `runsWith` and `clashesWith` use valid result ids from the same quiz.
  Give 2 ids in each list (spread them around, do not repeat the same pair).
- Result ids are fixed. Use the exact ids and art file names given in the brief.
- Valid JSON (double quotes, no comments, no trailing commas).
