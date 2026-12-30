# CSC105 Finals Lab

A study site for the CSC105 Computer Organization and Architecture final: notes with highlights, visual labs, flashcards, quizzes, practice problems with drawn solutions, and the class problem set explained item by item.

**Live site:** https://csc105-finals-lab.vercel.app

## What is inside

| Page | What it does |
|---|---|
| **Learn** | Seven topics. Five highlighters: subject, predicate, what is unique, exam trap, number or formula. Point at a highlight, or tap it, to see why it is marked. *Cover highlights* keeps the subject and hides the rest so you can test yourself. |
| **Labs** | Step-by-step visualizers, such as a MARIE simulator, a pipeline diagram builder and RAID write and rebuild. |
| **Practice** | Problems with new numbers every time. Answers are checked, and the solution is shown step by step with a picture. |
| **Flashcards** | Missed cards come back soon. Known cards come back after a few hours, then the next day. |
| **Quiz** | Learn mode explains every choice. Exam mode is timed. The mock final has 60 items in 120 minutes. |
| **Problem set** | All 62 items, reworded, with the reason each choice is right or wrong. |
| **Cheat sheet** | The key facts of every topic for the last day. It prints. |

Topics: Assembly, MARIE, instruction set architecture, operating systems, disk and RAID, pipelining, memory.

Progress is saved in the browser you use. Nothing is sent anywhere.

The site follows your system's light or dark setting. The button in the header switches it and remembers your choice.

## Run locally

Open `index.html`. There is no build step and nothing to install.

## Tests

```bash
for t in tests/*.test.js; do node "$t"; done
```

`tests/site.test.js` checks all content, the answer key, and every practice generator.

## Layout

```
index.html
css/style.css        shared design
css/labs-*.css       styles for one topic's labs
js/core.js           content registry, saved progress, step player
js/topics/*.js       notes, cards, quiz and problem-set items for each topic
js/labs/*.js         visualizers and practice generators for each topic
js/icons.js          tool icons on the home page
js/study.js          mastery, flashcard timing, quiz building, answer checking
js/app.js            pages and routing
```

## About the answers

The class problem set has no official answer key. The answers here were worked out from the class handouts and the references listed at the end of each topic. If your instructor says otherwise, follow your instructor.

## Credits

Colors, radii and shadows follow Microsoft's [Fluent UI](https://github.com/microsoft/fluentui). Icons are from [Fluent UI System Icons](https://github.com/microsoft/fluentui-system-icons), copyright Microsoft Corporation, MIT License. This is a student project and is not made or endorsed by Microsoft.
