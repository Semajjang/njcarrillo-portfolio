---
title: PhilMatch
summary: Matches resumes with jobs, then explains why they fit.
note: Undergraduate thesis, 2026
shape: match
builtWith: [Python, Sentence-BERT, FAISS, GLiNER]
madeWith: [Leander Jay A. Villar]
---

PhilMatch matches resumes with jobs for call centers and virtual assistants in the Philippines. It works in both directions, and lists the skills behind every match.

## The problem

Many hiring tools look for the same keywords in a resume and a job post. If the post says "customer support" and the resume says "client care", a good applicant can be missed.

Two things make this harder in the Philippines. Resumes and job posts often mix English and Filipino, sometimes in the same sentence. And most tools only give a score, so neither the applicant nor the recruiter knows what it is based on.

## How it works

A recruiter can paste a job post to rank resumes, or a job seeker can use a resume to rank jobs.

<ol class="steps">
  <li><b>Read</b> A language model that knows both English and Filipino turns each document into numbers that capture its meaning.</li>
  <li><b>Shortlist</b> A fast search finds the 50 closest documents, even when the wording is different.</li>
  <li><b>Compare skills</b> A second model picks out the skills, experience and education in each one.</li>
  <li><b>Explain</b> The final ranking shows which skills match and which are missing.</li>
</ol>

What counts most depends on the role. For a fresh graduate, education matters more and experience less. For a senior role, experience counts for much more. The starting weights follow published research on hiring, and a recruiter can change them.

## The decision that mattered

A common way to improve a ranking is to add one more model that reads each pair of documents and gives a final score. It can be accurate, but it can't say which skills led to that score.

We scored matches on skills, experience and education instead. That may give up some accuracy, but every result lists the skills that match and the ones that are missing. When a tool affects who gets an interview, people should be able to check its reasons.

## What worked and what didn't

We tested the recruiter side, with 338 job posts and 1,035 resumes with personal details removed. This is how often the first resume it suggested was judged a relevant match:

<ul class="bars">
  <li class="key" style="--value: 75"><b>75%</b> PhilMatch</li>
  <li style="--value: 71"><b>71%</b> Matching by meaning only</li>
  <li style="--value: 19"><b>19%</b> Matching by keywords</li>
</ul>

Understanding meaning made the biggest difference by far. Adding skills helped a little more, but that last gain was not statistically significant, so we can't claim it would hold up elsewhere. What the skills add is a reason people can check.

We also tested the other direction, finding jobs for a resume. There, PhilMatch did not beat matching by meaning alone. The grades for that direction were incomplete, so this is the part I'd test again first.

The matches were graded by an AI model and then reviewed by hand. That made it possible to grade almost 17,000 pairs, but it isn't the same as asking that many recruiters.

Most of the job posts were for junior roles too, so adjusting for seniority had little chance to show its value. More senior roles, and more recruiters doing the grading, would be the best next test.

The code and data aren't public, because they were built from real people's resumes.
