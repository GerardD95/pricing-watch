# Ready-to-post drafts (Pricing Watch)
Disclose "I built this". Site: https://gerardd95.github.io/pricing-watch/

## A. Show HN
Title: Show HN: Pricing Watch - diff-verified pricing and free-tier changes for ~30 dev tools
Body: A GitHub Action fetches public pricing pages daily (respecting robots.txt, identifying User-Agent), stores every version in git, and only publishes a change after it has been seen on two consecutive runs, as a word-for-word, source-linked diff. There is no LLM-written prose. Output: static site, RSS feed and a markdown digest. Limits: pages that render prices client-side are not supported, and extracted lines can be stale (the site says so). Source: https://github.com/GerardD95/pricing-watch . Which tools should I add?

## B. Change post template (use only for a real confirmed change in data/changes.json)
Title: <Tool> changed <what> on <date> (before / after)
Body: Before: "<verbatim old line>" After: "<verbatim new line>". Source: <vendor pricing URL>. History and diff: <tool page URL>. (I run Pricing Watch, which detected this; RSS: <feed URL>.)

## C. Reddit (r/webdev, r/devops, r/SideProject)
Title: I track 30 dev tools' pricing pages daily and publish only confirmed changes (RSS, free)
Text: Short version of A, with one concrete example of a tool page. Check each subreddit's self-promotion rule first.

## D. Monthly article skeleton (dev.to / Hashnode)
"Dev tool free-tier changes: <Month>" - list confirmed changes from digest.md (verbatim quotes with source links), "tools I could not check and why", link to the feed. If there were no confirmed changes, do not publish.

## E. Directory / reader copy
Feed title: Pricing Watch: all changes. Description: Confirmed, diffed pricing and free-tier changes for developer tools, checked daily.
