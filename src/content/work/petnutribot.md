---
title: PetNutriBot
summary: Ask what your pet should eat, and get an answer straight from veterinary guidelines.
note: IEEE conference paper, ICICI 2026
shape: paw
builtWith: [Python, MiniLM, FAISS, BM25, DeBERTa-v3, FLAN-T5]
madeWith: [Rafael Francisco V. Drilon, Maria Junella May E. Oalican, Lysa V. Comia]
links:
  - { label: Read the paper, url: 'https://doi.org/10.1109/icici68773.2026.11580418' }
  - { label: Try the demo, url: 'https://huggingface.co/spaces/johnnydang88/Nutri' }
---

PetNutriBot answers questions about feeding cats and dogs. It looks things up in two trusted veterinary guides, and shows where each answer came from.

## The problem

Good advice on pet food exists, but it sits in long technical documents written for experts. A pet owner who wants to know how much protein a kitten needs won't read a whole manual to find one number.

Asking a general chatbot is easier, but it can make things up. With an animal's health involved, an answer that only sounds right isn't good enough.

## How it works

PetNutriBot searches only two sources: the FEDIAF nutritional guidelines and the WALTHAM guide to cat and dog nutrition. Both were split into short passages, each labelled with where it came from.

<ol class="steps">
  <li><b>Search twice</b> One search looks for the same meaning, the other for the same words.</li>
  <li><b>Pick the best</b> The two result lists are merged, then a second model sorts them by how well they fit.</li>
  <li><b>Find the answer</b> A reading model marks the exact words that answer the question.</li>
  <li><b>Say it clearly</b> A small language model turns those words into a readable sentence, shown with its source.</li>
</ol>

Searching twice matters because people and manuals use different words. An owner might ask about "not enough vitamins" where the guide says "nutrient deficiency", and a search by meaning can connect the two. Exact terms, such as the name of a nutrient, are where a word search does better.

If the system isn't confident in what it found, it can say so instead of guessing.

## The decision that mattered

We compared three models for finding the answer inside a passage: BERT, RoBERTa and DeBERTa-v3. DeBERTa-v3 scored highest in our test, but it took about twice as long as the other two.

We chose it anyway. Waiting a little over a second for a better answer is a fair trade when the question is about an animal's health. For a tool that had to answer thousands of people at once, the choice might have been different.

## What worked and what didn't

Finding the right passage was the strong part. In our tests, the search reliably brought back text that held the answer.

Marking exactly where an answer starts and ends was much harder. Checked question by question, the system often found part of the answer but rarely the exact words we expected. Questions whose answer was spread over several places were the hardest.

The test was also small, at 14 questions. That is enough for a first comparison, but not for a firm ranking of the models, or to promise how the system does on any question a pet owner might ask. The next step I'd take is a much larger set of questions, written by people who weren't involved in building it.

PetNutriBot helps people find what the guidelines say. It doesn't replace a vet.
