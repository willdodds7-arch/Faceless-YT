# The night shift

Load Path makes one episode a week without anyone at the keyboard. Scheduled runs do the work overnight in Sydney, when the plan's usage is otherwise idle. Each run is a fresh session, so everything it needs to know is in this repository and in the project's files.

All times are Sydney time. An episode goes public at **2 am every Thursday**, and its four Shorts follow at 2 am on the next four days.

| Run | When | Job |
| --- | --- | --- |
| Make | twice a night | Moves the next episode one stage on |
| Check | once a night, between them | Reviews whatever the Make run finished, as the Critic |
| Post | Monday and Wednesday afternoon | Shows the owner the next episode and schedules it on YouTube |

## Every run

1. If another run is still working on an episode, stop.
2. Get the latest `main`. If an open pull request is titled `Episode <number>: ...`, merge its branch into yours, carry on from there, and close it once your own pull request holds its work. Leave alone any pull request that another thread is still working on.
3. Do one stage well instead of rushing two. Push as you go, because a run can be cut off at any time.
4. Before you stop, leave a note in the pull request: what is done, what is next, what worries you.
5. Merge your own pull request once its checks pass. An episode that is waiting for a review fails its checks, so it stays open.
6. Say nothing to the owner unless a run is stuck, something needs their decision, or an episode is ready to watch.

## Make

Work on the earliest episode that is not finished. Do the first of these that applies:

1. A review failed: fix what it found.
2. Its script passed, or its remake is reviewed on paper: narrate, render and look hard at the result.
3. It has a script but no finished storyboard: storyboard it, find the photos and footage, and look at every still.
4. It is a remake: keep the script and narration, and redo the pictures and sound in the newest style.
5. It is new: follow the Editor skill from the start. Spend a whole run on evidence and script.

If two finished episodes are already waiting to go out, use the run to improve the next one, not to start more.

The owner wants real effort in each episode, spread over several nights. After the first full render, spend at least one more run watching it as a stranger would, frame by frame, and fixing the weakest third. Stop when another pass would not make it clearly better.

Set the machine up with `source scripts/setup.sh`. Run long jobs in the background, wait for them, and do one heavy job at a time: narration needs about 11 GB of memory.

Keep big files out of the repository. Copy the build folder to `/mnt/project-files/build/<number>/` (voiced lines, pictures, videos, `qc.json`), and copy it back at the start of the next run. That folder adds a small tag to every video and sound file saved in it, which changes the file's fingerprint. So also save the finished videos, captions, thumbnail and `qc.json` there as `final.tar`, which is left alone.

## Check

Follow the Critic skill. You must not be the run that made the episode. Review the script if the status is `drafted`, the video if it is `rendered`, and both if either review is out of date. Unpack `/mnt/project-files/build/<number>/final.tar` and check that their fingerprints match `qc.json`. If nothing is waiting, stop.

## Post

The owner agreed to approve each of the first four episodes, and that later ones go out unless they object.

1. Find the next episode due. If it has passed both reviews and is on `main`, give the owner the long video, the Shorts and the thumbnail.
   - Up to episode 4, ask whether to post it, once, and wait for a yes. A remake counts as a new episode.
   - From episode 5, schedule it straight away and say when it goes out. The owner needs at least a full day to watch it and stop it. If that is no longer possible, use the next week's slot.
2. Unpack `/mnt/project-files/build/<number>/final.tar` into `build/final`, then schedule it:

   ```
   python -m channel publish episodes/<episode> --build build/final --at <2 am Thursday, with its time zone>
   ```

   This needs the three `YOUTUBE_` values from `docs/youtube-setup.md` in the session's environment. Add `--replace` if an older version is already scheduled. It is safe to run again. YouTube accepts about ten uploads a day from this channel, so a refusal for that reason waits a day.
3. Run `python -m channel advance`, commit `published.json`, and tell the owner the dates.
4. Check that the last episode really went public. If the next one will not be ready in time, say so on Monday, not on Wednesday night.

5. On Monday, once an episode has been public for a week, follow the Analyst skill.

To stop an episode that is already scheduled, run `python -m channel hold episodes/<episode>`. It deletes nothing.
