// Generates src/content/planning-logs-batch-a.json (O02-O05) and
// planning-logs-batch-b.json (O06-O08, O10) — sharded so each manualChunk in
// vite.config.ts stays inside the 500 kB bundle budget: the Planning & Logs completion
// batch (O02-O05, O06-O08, O10) from docs/printables/production-plan.json.
//
// Slots are selected by plan slot number (O02-03..20, O03-03..20, O04-03..20,
// O05-04..20, O06-03..20, O07-03..20, O08-03..20, O10-03..20 = 143 sheets), so
// re-running after the plan flips those activities to `implemented` still
// reproduces the identical file. Slugs and titles always come from the plan;
// summaries, instructions, prompts, form sections, and layout variants are
// authored per leaf format below and rotated deterministically by slot index.
//
// Usage: node scripts/generate-planning-logs-batch.mjs [--check]
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';

const plan = JSON.parse(readFileSync(new URL('../docs/printables/production-plan.json', import.meta.url), 'utf8'));
const outPaths = {
  a: new URL('../src/content/planning-logs-batch-a.json', import.meta.url),
  b: new URL('../src/content/planning-logs-batch-b.json', import.meta.url),
};
const A_LEAVES = new Set(['O02', 'O03', 'O04', 'O05']);

const lc = (s) => s.charAt(0).toLowerCase() + s.slice(1);
const fill = (template, brief) => template.replaceAll('{brief}', lc(brief)).replaceAll('{Brief}', brief);
const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const LAYOUTS = ['matrix', 'timeline', 'itinerary', 'table', 'agenda', 'checklist', 'ledger', 'inventory'];

// --- Per-leaf authoring -----------------------------------------------------
// summaries/instructions: 3 rotated templates each (brief is interpolated, so
// every sheet's text is unique). prompts: 6 rotated pairs that add a step
// rather than restating the instructions. blueprints: form-section builders
// rotated by slot index; the first heading carries the brief, so no two
// sheets render the same grid.

const LEAF_CONFIG = {
  O02: {
    summaries: [
      'A one-week planner built around {brief}, with room for priorities, day-by-day commitments, and an end-of-week review.',
      'Plan {brief} across a full week: fixed points first, flexible work second, and a deliberate carryover strip at the end.',
      'A weekly workflow sheet for {brief} that balances a realistic schedule with space to notice what the week actually taught you.',
    ],
    instructions: [
      'Write the week starting date first, then shape this week around {brief}. Place fixed appointments and deadlines before flexible work, give each commitment one concrete next step, and keep time windows honest. At the end of the week, review what happened, move unfinished items on purpose, and write one adjustment for the next week.',
      'Start by naming the week and the two or three outcomes that matter most for {brief}. Block fixed commitments into the seven-day map before adding flexible tasks around them. Leave buffer where a day is crowded, and finish with a short review that records what to keep, move, or drop next week.',
      'Treat this as a working week map for {brief}, not a wish list. Enter immovable appointments first, then place deeper work in the quietest available windows. Check the plan midweek, repair it when reality changes, and close by carrying unfinished items forward with a reason instead of quietly deleting them.',
    ],
    promptPairs: [
      ['Name the one outcome that would make this week feel successful.', 'Which commitment cannot move, and what must bend around it?'],
      ['Give every fixed appointment a preparation step and a time window.', 'Where is the deepest quiet block in this week, and what deserves it?'],
      ['Write next steps small enough to start in ten minutes.', 'What will you deliberately leave undone this week, and why?'],
      ['Mark one buffer slot per crowded day before filling anything else.', 'Which task keeps slipping, and what is really blocking it?'],
      ['Pair each deadline with the material or decision it needs beforehand.', 'What did last week teach you about realistic timing?'],
      ['Schedule one review moment before the week ends, not after it fails.', 'Which carryover item deserves a fresh start instead of a repeat?'],
    ],
    blueprints: [
      (b) => [
        { heading: b, columns: ['Day', 'Fixed commitments', 'Flexible focus'], rows: 7, labels: DAYS },
        { heading: 'Three outcomes', columns: ['Outcome', 'First step', 'Done'], rows: 3, labels: ['1', '2', '3'] },
        { heading: 'Review and carryover', columns: ['Keep / move / drop', 'Next step'], rows: 3 },
      ],
      (b) => [
        { heading: 'Priorities this week', columns: ['Priority', 'Why now', 'First step'], rows: 3 },
        { heading: b, columns: ['Day', 'Morning', 'Afternoon', 'Evening'], rows: 7, labels: DAYS },
        { heading: 'Notes for the week', columns: ['Note', 'For'], rows: 4 },
      ],
      (b) => [
        { heading: b, columns: ['Time block', 'Planned', 'Actual', 'Difference'], rows: 5, labels: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'] },
        { heading: 'Appointments and deadlines', columns: ['Item', 'When', 'Preparation needed'], rows: 4 },
        { heading: 'End-of-week reset', columns: ['Unfinished item', 'Reason it moved', 'New slot'], rows: 3 },
      ],
      (b) => [
        { heading: 'Week starting', columns: ['Date', 'Main outcome', 'Support needed'], rows: 2 },
        { heading: b, columns: ['Day', 'Must do', 'Could do', 'Done ✓'], rows: 7, labels: DAYS },
        { heading: 'What the week taught', columns: ['Observation', 'Adjustment'], rows: 3 },
      ],
    ],
  },
  O03: {
    summaries: [
      'An undated month planner for {brief}, with a four-week rhythm, dated commitments when they are known, and a month-end carry-forward.',
      'Map {brief} onto an un-dated month: important dates first, weekly focus second, and a calm review before the next month begins.',
      'A month-at-a-glance planning sheet for {brief} that keeps recurring commitments visible without forcing a specific calendar month.',
    ],
    instructions: [
      'Write the month this sheet covers, then enter {brief} items into the important-dates table before filling the weekly rhythm. Give each week one dominant focus and protect it when new requests arrive. Close the month by reviewing what shipped, what slipped, and what carries forward with fresh dates.',
      'Start with fixed dates for {brief}, then spread the remaining work across four weekly blocks so no single week carries the whole month. Mark recurring commitments once and reuse them. End with a workload-balance check: if one week is overloaded, deliberately move work instead of hoping for slack.',
      'Use this undated month sheet for {brief} by anchoring known dates first and planning in weekly layers afterward. Keep each week\'s load visibly balanced, note preparation lead times, and finish with a carry-forward list where every unfinished item gets a new date or an explicit release.',
    ],
    promptPairs: [
      ['Which dates are already fixed, and what preparation do they need?', 'Which week looks overloaded, and what can move out of it?'],
      ['Name the month\'s single most valuable outcome.', 'Where does this month need buffer for the unexpected?'],
      ['List recurring commitments once, then reuse them week to week.', 'What deserves a deadline earlier than feels comfortable?'],
      ['Estimate each week\'s load before accepting new work into it.', 'Which item keeps rolling over, and what is its real blocker?'],
      ['Give every important date a preparation lead time.', 'What would a successful month-end review celebrate first?'],
      ['Write the carry-forward list while the month is still fresh.', 'Which commitment should shrink, pause, or stop entirely?'],
    ],
    blueprints: [
      (b) => [
        { heading: b, columns: ['Date', 'Commitment', 'Preparation'], rows: 6 },
        { heading: 'Four-week rhythm', columns: ['Week', 'Main focus', 'Key dates'], rows: 4, labels: ['Week 1', 'Week 2', 'Week 3', 'Week 4'] },
        { heading: 'Month-end review', columns: ['Worked well', 'Carry forward', 'New date'], rows: 3 },
      ],
      (b) => [
        { heading: 'Month focus', columns: ['Outcome', 'Why it matters', 'First step'], rows: 3 },
        { heading: b, columns: ['Week', 'Planned load (light / steady / heavy)', 'Notes'], rows: 5, labels: ['Week 1', 'Week 2', 'Week 3', 'Week 4', 'Week 5'] },
        { heading: 'Recurring dates reference', columns: ['Commitment', 'Rhythm', 'Next occurrence'], rows: 4 },
      ],
      (b) => [
        { heading: b, columns: ['Week', 'Focus', 'Must happen', 'Done ✓'], rows: 4, labels: ['Week 1', 'Week 2', 'Week 3', 'Week 4'] },
        { heading: 'Important dates', columns: ['Date', 'Event', 'Ready by'], rows: 5 },
        { heading: 'Balance check', columns: ['Too much', 'Move to', 'Release'], rows: 3 },
      ],
      (b) => [
        { heading: 'Goals for the month', columns: ['Goal', 'Weeks it touches', 'Evidence of progress'], rows: 4 },
        { heading: b, columns: ['Date', 'Commitment', 'People involved', 'Status'], rows: 6 },
        { heading: 'Carry-forward plan', columns: ['Item', 'New date or release', 'First step'], rows: 3 },
      ],
    ],
  },
  O04: {
    summaries: [
      'A project workflow sheet for {brief}, with space for scope, owners, dependencies, and a review that turns decisions into next steps.',
      'Plan {brief} on one page: break the work into deliverables, assign owners, surface risks early, and track decisions as you go.',
      'A practical project organizer for {brief} — milestones, questions, assumptions, and handoff notes kept where the work happens.',
    ],
    instructions: [
      'Open with the project frame: purpose, deadline, and who receives the result of {brief}. Break the work into deliverables small enough to own, name an owner for each, and mark dependencies before scheduling. Keep questions, assumptions, and decisions in their own logs, and review risks at every checkpoint rather than only at the end.',
      'For {brief}, write the outcome in one sentence, then list deliverables, owners, and the order they must happen in. Record assumptions next to a way to verify each one, and log decisions with the reason they were made. Close the sheet with the next checkpoint date and the single riskiest open item.',
      'Use this page to run {brief}: scope first, breakdown second, schedule third. Give every task an owner (even if the owner is you), note what each milestone depends on, and keep a running question log so unknowns get answered instead of rediscovered. Finish with handoff notes the next person could act on cold.',
    ],
    promptPairs: [
      ['What does done look like, in one sentence a stranger would understand?', 'Which deliverable carries the most risk if it slips?'],
      ['Name an owner for every task, even when the owner is you.', 'What assumption would hurt most if it turned out false?'],
      ['Sequence the work by dependency, not by enthusiasm.', 'Which question needs an answer before real work can start?'],
      ['Write the fallback plan while things are going well.', 'Who needs to see progress, and how often?'],
      ['Record each decision with its reason, not just its outcome.', 'What is the smallest useful milestone you could reach this week?'],
      ['Plan the handoff now: what would a newcomer need?', 'Which task is secretly two tasks wearing a trench coat?'],
    ],
    blueprints: [
      (b) => [
        { heading: 'Project frame', columns: ['Item', 'Detail'], rows: 4, labels: ['Purpose', 'Audience', 'Deadline', 'Success looks like'] },
        { heading: b, columns: ['Deliverable', 'Owner', 'Depends on', 'Done ✓'], rows: 5 },
        { heading: 'Risks and fallbacks', columns: ['Risk', 'Fallback', 'Trigger to act'], rows: 3 },
      ],
      (b) => [
        { heading: b, columns: ['Milestone', 'By when', 'Depends on', 'Evidence done'], rows: 5 },
        { heading: 'Decision log', columns: ['Decision', 'Reason', 'Date'], rows: 4 },
        { heading: 'Next checkpoint', columns: ['Review item', 'Owner', 'Action'], rows: 3 },
      ],
      (b) => [
        { heading: 'Task and owner table', columns: ['Task', 'Owner', 'Support needed', 'Status'], rows: 6 },
        { heading: b, columns: ['Question or assumption', 'How to verify', 'Answer'], rows: 4 },
        { heading: 'Handoff notes', columns: ['Where things stand', 'Watch out for', 'Files / links'], rows: 3 },
      ],
      (b) => [
        { heading: b, columns: ['Stage', 'Work involved', 'Owner', 'Done ✓'], rows: 5 },
        { heading: 'Materials and resources', columns: ['Needed', 'Source', 'Have it?'], rows: 4 },
        { heading: 'Retrospective prompts', columns: ['What to repeat', 'What to change', 'Lesson'], rows: 3 },
      ],
    ],
  },
  O05: {
    summaries: [
      'A reading tracking sheet for {brief}, with structured session records, honest stopping points, and a place for memorable lines.',
      'Log {brief} with dates, pages, and minutes that add up — plus room for reactions while the reading is still fresh.',
      'A book-tracker page for {brief}: sessions, loans, and exits recorded neatly enough to find again months later.',
    ],
    instructions: [
      'Record each reading session for {brief} as it happens: date, title, pages or chapter, minutes spent, and the exact stopping point. Add one honest reaction line while the session is fresh, and note any quote worth keeping word for word. Review the log weekly to spot patterns in pace, format, and taste.',
      'For {brief}, keep one row per sitting rather than one row per book, so short sessions with a demanding text still count visibly. Note where you stopped and why, especially when you paused mid-chapter. Finish each entry with a rating or a single verdict phrase you will understand later.',
      'Use this tracker for {brief} by logging sessions, loans, and returns in the same place. Capture stopping points precisely enough to resume without rereading, and keep a quote or two with page references. Periodically review which formats and times of day actually produced finished books.',
    ],
    promptPairs: [
      ['End every session by marking the exact stopping point.', 'Which format held your attention longest today, and why?'],
      ['Write the verdict in one phrase future-you will understand.', 'Did you stop from tiredness, boredom, or a natural break?'],
      ['Record minutes honestly; short sessions still count.', 'Which line from today deserves to be copied word for word?'],
      ['Note who recommended each book and whether they were right.', 'What are you reading next, and when does it start?'],
      ['Track loans and returns in the same row as the reading.', 'Which genre keeps surprising you, in a good way?'],
      ['Rate the experience, not the book\'s reputation.', 'What interrupted you, and how could tomorrow avoid it?'],
    ],
    blueprints: [
      (b) => [
        { heading: b, columns: ['Date', 'Title', 'Pages / chapter', 'Minutes', 'Stopping point'], rows: 6 },
        { heading: 'Session reactions', columns: ['Session', 'One-line verdict', 'Continue?'], rows: 3 },
      ],
      (b) => [
        { heading: 'Books finished', columns: ['Title', 'Finished', 'Rating (1–5)', 'One-line verdict'], rows: 5 },
        { heading: b, columns: ['Title', 'Source', 'Why this one next', 'Started'], rows: 4 },
        { heading: 'Quotes to keep', columns: ['Quote (short)', 'Page', 'Why it stays'], rows: 3 },
      ],
      (b) => [
        { heading: b, columns: ['Borrowed', 'Title', 'Due back', 'Returned', 'Renewed'], rows: 5 },
        { heading: 'Formats compared', columns: ['Format', 'Pages/minutes', 'Comfort', 'Verdict'], rows: 4 },
        { heading: 'Exploration notes', columns: ['Genre / author', 'Tried', 'Worth more?'], rows: 3 },
      ],
      (b) => [
        { heading: 'Daily session log', columns: ['Date', 'Session', 'Minutes', 'Stopped at', 'Mood'], rows: 7 },
        { heading: b, columns: ['Prompt', 'Notes'], rows: 3, labels: ['What pulled me back?', 'Where did I drift?', 'Tomorrow I will…'] },
      ],
    ],
  },
  O06: {
    summaries: [
      'A study planning sheet for {brief}, with topic inventory, timed sessions, and review built in before the deadline arrives.',
      'Plan {brief} backwards from the assessment date: topics, sessions, and spaced reviews scheduled while there is still slack.',
      'A study workflow page for {brief} that turns a syllabus into sessions, checks understanding early, and converts feedback into action.',
    ],
    instructions: [
      'Inventory every topic for {brief} and rate your confidence honestly before scheduling anything. Work backwards from the assessment date, placing first study sessions early and spaced reviews after them. After each session, record what retrieval actually recalled and adjust the next session instead of repeating the same plan.',
      'For {brief}, list topics, their weight in the assessment, and your current confidence beside each. Schedule short, dated sessions with a named method for each — practice questions, reading, problem sets, or explanation from memory. Keep an error log so mistakes become a review list rather than a surprise.',
      'Treat this sheet as the operating plan for {brief}: requirements first, then a session calendar with methods attached. Turn every piece of feedback into one scheduled action with a date. End the topic with a self-check you cannot bluff — one page written from memory, then compared against the source.',
    ],
    promptPairs: [
      ['Rate confidence per topic before you schedule a single session.', 'Which topic hides the most assessment weight?'],
      ['Plan backwards from the date, not forwards from today.', 'What will retrieval practice look like for this topic?'],
      ['Turn each error into a scheduled recheck, not a resolution.', 'Which session method produced recall you could verify?'],
      ['Write questions for your teacher while studying, not after.', 'What feedback have you not yet turned into an action?'],
      ['Space reviews at growing intervals instead of cramming.', 'What does your week look like if every subject gets a fair share?'],
      ['End each topic with a from-memory page, then check it.', 'Which topic feels fluent only because you recognize it?'],
    ],
    blueprints: [
      (b) => [
        { heading: 'Topic inventory', columns: ['Topic', 'Confidence (1–5)', 'Next study step', 'Done ✓'], rows: 6 },
        { heading: b, columns: ['Date', 'Topic', 'Method', 'Minutes'], rows: 5 },
        { heading: 'Error review', columns: ['Mistake', 'Type', 'Fix', 'Rechecked'], rows: 3 },
      ],
      (b) => [
        { heading: b, columns: ['Topic', 'Session 1', 'Review 1', 'Review 2', 'Confident ✓'], rows: 5 },
        { heading: 'Requirements overview', columns: ['Requirement', 'Where assessed', 'Evidence ready'], rows: 4 },
        { heading: 'Questions to ask', columns: ['Question', 'Asked', 'Answer'], rows: 3 },
      ],
      (b) => [
        { heading: 'Session plan', columns: ['Date', 'Subject / topic', 'Method', 'Goal'], rows: 6 },
        { heading: b, columns: ['Feedback received', 'Action it becomes', 'Date scheduled'], rows: 4 },
        { heading: 'Environment experiment', columns: ['Change tried', 'Effect on focus', 'Keep or drop'], rows: 3 },
      ],
      (b) => [
        { heading: b, columns: ['Week', 'Subject balance', 'Deep-work sessions', 'Light review ✓'], rows: 4, labels: ['Week 1', 'Week 2', 'Week 3', 'Week 4'] },
        { heading: 'End-of-topic review', columns: ['Check', 'From memory?', 'Gap to close'], rows: 4 },
      ],
    ],
  },
  O07: {
    summaries: [
      'A practice log for {brief}, with dated sessions, honest results, and a weekly review that turns observations into adjustments.',
      'Track {brief} session by session: focus, repetitions, results, and the one tweak that made the next attempt better.',
      'A skill-building record for {brief} — what you practiced, what actually improved, and what to change next time.',
    ],
    instructions: [
      'Log each practice session for {brief} with the date, the exact focus, and a measurable result — reps, minutes, accuracy, or a finished artifact. Note the single tweak you tried and whether it helped. Review weekly: keep what improved results, change what plateaued, and set one measurable goal for the next round.',
      'For {brief}, practice in short focused blocks and write down the outcome while it is fresh. Record errors by type rather than as a general feeling of failure, so patterns become visible. End each week by choosing one skill element to prioritize and retiring the exercises that no longer teach you anything.',
      'Use this log for {brief} by treating every session as a small experiment: focus, method, result, adjustment. Compare attempts across days instead of trusting memory, and note comfort and fatigue alongside accuracy. Reset goals whenever the log shows a plateau instead of simply practicing harder.',
    ],
    promptPairs: [
      ['Record one measurable result per session, not a mood.', 'Which error type appeared most often this week?'],
      ['Change exactly one variable per session so effects stay readable.', 'What felt easier today than last week, concretely?'],
      ['Note comfort and fatigue beside accuracy; both matter.', 'Which exercise has stopped teaching you anything?'],
      ['Describe the tweak you tried and whether it helped.', 'What would a coach tell you to practice next?'],
      ['Compare today\'s attempt with one from a week ago.', 'Where is the plateau, and what might break it?'],
      ['Set the next goal as a number you can check.', 'Which small win deserves to be repeated deliberately?'],
    ],
    blueprints: [
      (b) => [
        { heading: b, columns: ['Date', 'Focus', 'Reps / minutes', 'Result', 'Next tweak'], rows: 6 },
        { heading: 'Error and observation log', columns: ['What happened', 'Likely cause', 'Try next'], rows: 4 },
        { heading: 'Weekly review', columns: ['Improved', 'Plateaued', 'Next priority'], rows: 3 },
      ],
      (b) => [
        { heading: 'Technique trials', columns: ['Technique', 'Attempt', 'What changed', 'Keep?'], rows: 5 },
        { heading: b, columns: ['Date', 'Session result', 'Comfort (1–5)', 'Notes'], rows: 5 },
      ],
      (b) => [
        { heading: b, columns: ['Goal', 'Measure', 'By when', 'Progress'], rows: 4 },
        { heading: 'Session comparison', columns: ['Session A (earlier)', 'Session B (now)', 'Difference'], rows: 3 },
        { heading: 'Goal reset', columns: ['Old goal', 'Evidence', 'New goal'], rows: 2 },
      ],
      (b) => [
        { heading: 'Daily practice record', columns: ['Date', 'Focus', 'Time', 'Result', 'Done ✓'], rows: 7 },
        { heading: b, columns: ['Feedback / observation', 'Action it becomes', 'When'], rows: 3 },
      ],
    ],
  },
  O08: {
    summaries: [
      'A household checklist for {brief}, with tick-boxes where they help and notes space where a plain box would hide useful detail.',
      'Stay on top of {brief} with a room-by-room or task-by-task checklist designed to be finished, filed, and reused.',
      'A practical home organizer for {brief} — inventories, restocks, and recurring tasks kept visible instead of remembered.',
    ],
    instructions: [
      'Work through {brief} one area at a time, ticking items only when they are genuinely done and adding a note whenever reality differs from the list. Keep quantities, locations, and dates beside the items you count. When the list is finished, move recurring items onto a calendar so next cycle starts from the list instead of from memory.',
      'For {brief}, list everything before judging any of it — inventories fail when they editorialize mid-count. Mark condition and location as you go, and flag anything borrowed, broken, or due for replacement. Finish by converting the recurring items into scheduled tasks with owners and dates.',
      'Use this checklist for {brief} in pencil so quantities can change as you count. Separate “done” from “noted” from “to buy or fix,” because they need different follow-up. Close by reviewing anything left unticked and giving it an owner and a date instead of letting it linger.',
    ],
    promptPairs: [
      ['Tick only when the work is truly done, then add a note.', 'What did you find that the list did not expect?'],
      ['Count first, judge later; inventories hate improvising.', 'Which items need buying, fixing, or returning soon?'],
      ['Give every recurring item an owner and a rhythm.', 'What belongs in a different room than where you found it?'],
      ['Photograph or note locations before moving anything.', 'What can be donated, recycled, or released today?'],
      ['Separate done, noted, and to-buy into different columns.', 'Which task will future-you wish you had finished?'],
      ['End by scheduling the leftovers instead of starring them.', 'What condition did you find things in, honestly?'],
    ],
    blueprints: [
      (b) => [
        { heading: b, columns: ['Item / task', 'Done ✓', 'Notes'], rows: 8 },
        { heading: 'Follow-ups', columns: ['To buy / fix / return', 'Owner', 'By when'], rows: 4 },
      ],
      (b) => [
        { heading: 'Inventory', columns: ['Item', 'Quantity / location', 'Condition', 'Action'], rows: 6 },
        { heading: b, columns: ['Area', 'Checked ✓', 'Notes', 'Next due'], rows: 5 },
      ],
      (b) => [
        { heading: b, columns: ['Step', 'Done ✓', 'Notes'], rows: 6 },
        { heading: 'Supplies needed', columns: ['Supply', 'On hand?', 'Buy with'], rows: 4 },
        { heading: 'Recurring schedule', columns: ['Task', 'Rhythm', 'Owner', 'Next date'], rows: 3 },
      ],
      (b) => [
        { heading: b, columns: ['Task', 'Owner', 'Rhythm', 'Next date', 'Done ✓'], rows: 6 },
        { heading: 'Condition notes', columns: ['Item / area', 'Condition found', 'Action needed'], rows: 4 },
      ],
    ],
  },
  O10: {
    summaries: [
      'An optional reflection journal for {brief}, paced to notice facts first, interpret second, and choose one small next step.',
      'Reflect on {brief} with structured prompts that keep description separate from judgment, and everything written stay on the page.',
      'A private paper journal for {brief}: ordinary moments, honest evidence, and a next step small enough to actually take.',
    ],
    instructions: [
      'Choose an ordinary moment connected with {brief}, not a private event you would rather keep off paper. Describe what happened before evaluating it, and skip any prompt you prefer not to answer — blank fields are complete answers here. This is an optional reflection sheet, not a mental-health assessment or treatment; nothing is submitted or stored.',
      'For {brief}, start with observable facts: what happened, in what order, and what you actually did. Then separate interpretation from evidence, naming one choice that was within your control. Write one small, concrete next step and when you might try it. Leave anything unfinished unfinished; the journal keeps no score.',
      'Approach {brief} the way you would a notebook page nobody else will read: specific, ordinary, and honest. Notice one detail you would normally overlook, test an alternative explanation for it, and end with something you would keep, change, or simply continue. If a line of thought is better left unwritten, write “skip” and move on.',
    ],
    promptPairs: [
      ['Describe the moment in plain sequence before judging it.', 'What detail would you have missed without this page?'],
      ['Name one choice that was genuinely within your control.', 'What evidence supports the story you are telling yourself?'],
      ['Write the next step small enough to do this week.', 'Which assumption did this reflection quietly challenge?'],
      ['Note what helped, even slightly, and what hindered.', 'What would you tell a friend in this same spot?'],
      ['Keep names and private details out; use roles instead.', 'What stayed uncertain, and is that acceptable for now?'],
      ['End with one thing to keep doing exactly as is.', 'If you revisited this in a month, what might read differently?'],
    ],
    blueprints: [
      (b) => [
        { heading: b, columns: ['Prompt', 'Response'], rows: 3, labels: ['What happened, in order?', 'What did I notice?', 'What did I do?'] },
        { heading: 'Make sense of it', columns: ['Prompt', 'Response'], rows: 3, labels: ['What helped or hindered?', 'What was within my control?', 'Another way to read it?'] },
        { heading: 'Next step', columns: ['One small action', 'When'], rows: 2 },
      ],
      (b) => [
        { heading: 'Notice', columns: ['What happened?', 'What helped?'], rows: 3 },
        { heading: b, columns: ['One choice within my control', 'What I would keep or change'], rows: 3 },
        { heading: 'Next step', columns: ['One small action', 'When I might try it'], rows: 2 },
      ],
      (b) => [
        { heading: b, columns: ['Evidence', 'Interpretation'], rows: 4 },
        { heading: 'Perspective check', columns: ['Another viewpoint', 'What it changes'], rows: 3 },
        { heading: 'Keep / change / release', columns: ['Keep doing', 'Change next time', 'Let go of'], rows: 2 },
      ],
      (b) => [
        { heading: 'Start here', columns: ['Prompt', 'Response'], rows: 3, labels: ['The moment, plainly', 'Why it stayed with me', 'What I felt at the time'] },
        { heading: b, columns: ['Prompt', 'Response'], rows: 3, labels: ['What I learned', 'What remains unclear', 'One small next step'] },
      ],
    ],
  },
};

// Slot ranges that this batch implements (plan numbering is stable).
const SLOT_RANGES = { O02: [3, 20], O03: [3, 20], O04: [3, 20], O05: [4, 20], O06: [3, 20], O07: [3, 20], O08: [3, 20], O10: [3, 20] };

const records = [];
let globalIndex = 0;
for (const [leafId, [from, to]] of Object.entries(SLOT_RANGES)) {
  const category = plan.categories.find(c => c.id === leafId);
  assert.ok(category, `${leafId} exists in the plan`);
  const config = LEAF_CONFIG[leafId];
  for (let slot = from; slot <= to; slot++) {
    const activity = category.activities.find(a => a.id === `${leafId}-${String(slot).padStart(2, '0')}`);
    assert.ok(activity, `${leafId}-${slot} exists in the plan`);
    assert.equal(activity.action, 'create-original', `${activity.id} is an original activity`);
    const brief = activity.brief;
    const summary = fill(config.summaries[slot % config.summaries.length], brief);
    const instructions = fill(config.instructions[slot % config.instructions.length], brief);
    const prompts = config.promptPairs[slot % config.promptPairs.length];
    const sections = config.blueprints[slot % config.blueprints.length](brief);
    records.push({
      leafId,
      slotId: activity.id,
      slug: activity.slug,
      title: activity.title,
      summary,
      instructions,
      prompts: [...prompts],
      activity: { type: 'form', sections },
      layout: LAYOUTS[globalIndex % LAYOUTS.length],
    });
    globalIndex++;
  }
}

assert.equal(records.length, 143, 'Planning & Logs batch holds 143 sheets');
assert.equal(new Set(records.map(r => r.slug)).size, records.length, 'batch slugs are unique');
assert.equal(new Set(records.map(r => r.summary)).size, records.length, 'batch summaries are unique');
assert.equal(new Set(records.map(r => r.instructions)).size, records.length, 'batch instructions are unique');
assert.equal(new Set(records.map(r => JSON.stringify(r.activity.sections))).size, records.length, 'batch grids are unique');
for (const r of records) {
  assert.ok(r.summary.length >= 60, `${r.slug} summary length`);
  assert.ok(r.instructions.length >= 80, `${r.slug} instructions length`);
  assert.equal(r.prompts.length, 2, `${r.slug} prompt count`);
  for (const p of r.prompts) {
    assert.ok(p.length >= 25 && p.length <= 240, `${r.slug} prompt length`);
    assert.ok(!r.instructions.includes(p), `${r.slug} prompt adds a step instead of restating instructions`);
  }
  assert.ok(r.activity.sections.length >= 2 && r.activity.sections.length <= 4, `${r.slug} section count`);
  for (const s of r.activity.sections) {
    assert.ok(s.columns.length >= 2 && s.columns.length <= 7, `${r.slug} column count`);
    assert.ok(s.rows >= 1 && s.rows <= 10, `${r.slug} row count`);
    if (s.labels) assert.equal(s.labels.length, s.rows, `${r.slug} labels align with rows`);
  }
}

const serializeShard = (shard) => JSON.stringify(
  records.filter(r => A_LEAVES.has(r.leafId) === (shard === 'a')),
  null, 2) + '\n';
if (process.argv.includes('--check')) {
  for (const shard of ['a', 'b']) {
    assert.equal(readFileSync(outPaths[shard], 'utf8'), serializeShard(shard), `src/content/planning-logs-batch-${shard}.json differs from generator output (run without --check)`);
  }
  console.log(`Planning & Logs batch in sync: ${records.length} sheets across ${Object.keys(SLOT_RANGES).length} leaves.`);
} else {
  for (const shard of ['a', 'b']) writeFileSync(outPaths[shard], serializeShard(shard));
  console.log(`Wrote ${records.length} Planning & Logs sheets to src/content/planning-logs-batch-a.json and planning-logs-batch-b.json.`);
}
