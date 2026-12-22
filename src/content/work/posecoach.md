---
title: PoseCoach
summary: Watches you exercise and speaks up when your form is off.
note: AI-powered physical therapy and posture coach, 2026
shape: pose
madeWith: [Carl Emmanuel M. Macabales, Cedric Isaiah D. Bautista, John Paul Benedict R. Monteon, Maria Junella May E. Oalican, Chesney Kayzle A. Bumakil]
links:
  - { label: See the code, url: 'https://github.com/cemmacabales/pose_est_v2' }
---

PoseCoach uses a camera to follow your movement during nine exercises, and tells you out loud when something looks wrong. After the workout, you can ask it questions about how you did.

## The problem

Doing physical therapy exercises at home is hard to get right. Nobody is there to tell you that your knees are caving in, and regular sessions with a therapist cost time and money.

Software can already track a body on video, but it tends to report things like "spine angle off by 15 degrees". Most people need to hear "try to keep your back a little straighter".

## How it works

Everything during the workout runs on a Raspberry Pi 5, a computer about the size of a bank card. It keeps up with live video at 25 to 30 frames per second.

<ol class="steps">
  <li><b>Track</b> The camera image becomes a simple skeleton of joints.</li>
  <li><b>Recognize</b> A small model reads about one second of movement, and names the exercise and whether the form looks right.</li>
  <li><b>Speak</b> If a mistake lasts more than three seconds, a voice tells you how to fix it.</li>
  <li><b>Talk it over</b> After the workout, a chat answers questions using your session and trusted exercise guides.</li>
</ol>

The chat has its own guide to all nine exercises, and checks which one you're asking about, so advice for a lunge doesn't turn up in an answer about squats.

## The decision that mattered

The first results looked excellent, at about 97% accuracy. But the model was being tested on people it had already seen in training. It could score well by recognizing the person instead of the movement.

So the team tested it again, using videos of strangers filmed with different cameras. That gave a much lower number, and it is the one that tells you what a new user would get.

## What worked and what didn't

<ul class="bars">
  <li style="--value: 97"><b>97%</b> People it had already seen</li>
  <li class="key" style="--value: 65"><b>65%</b> New people, give or take 6 points</li>
  <li style="--value: 80"><b>Over 80%</b> New people, when it can make two guesses</li>
</ul>

Squats, hurdle steps and inline lunges carried over well to new people. Sitting down and standing up was often mistaken for a squat, and similar arm raises were confused with each other. Judging whether the form was good was harder still, and a stricter test scored lower again.

We tried the usual ways to help a model cope with new people, and each one made it worse. The real limit was the data: only two people had been recorded for each exercise. More people would help more than a better model.

The chat did better at staying with its sources. About 89% of what it said was backed by the guides, measured by an AI model over 15 questions, so that is a good sign and not final proof.

PoseCoach is a training aid. It doesn't replace a physical therapist.
