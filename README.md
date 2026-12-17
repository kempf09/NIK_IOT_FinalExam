# NIK IoT Final Exam – study site

Flashcards, a quiz and a topic checklist for the IoT final exam, published with GitHub Pages:

**https://kempf09.github.io/NIK_IOT_FinalExam/**

Open it on any device. On a phone, use "Add to Home Screen" to get it like an app.

## Editing the content

All topics, flashcards and quiz questions live in [`data/content.js`](data/content.js).
The current content is a sample on general IoT basics; replace it with the official exam topics.

- `topics`: `{ id, title }`
- `cards`: `{ topic, q, a }`
- `quiz`: `{ topic, q, options: [...], answer: <index of correct option>, explain }`

Topic checkboxes are stored in the browser, so they are per device.

## Notes

This repository is public. Do not commit university lecture slides or anything secret.
