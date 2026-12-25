import type { GuideArticle } from './schemas';

export const guideArticles: readonly GuideArticle[] = [
  {
    id: 'guide-interface-contrast',
    slug: 'a-practical-guide-to-interface-contrast',
    status: 'published',
    title: 'A practical guide to checking interface contrast',
    summary: 'A repeatable workflow for checking text contrast in real components, themes, states, and layered backgrounds, with clear limits on what a ratio can prove.',
    section: 'guides',
    kind: 'guide',
    category: 'Accessible design',
    tags: ['accessibility', 'contrast', 'color', 'design systems', 'testing'],
    featured: true,
    publishedAt: '2026-11-16',
    updatedAt: '2026-11-16',
    seo: {
      title: 'A practical guide to checking interface contrast | NoCharge Guides',
      description: 'Review text contrast across interface themes, rendered states, translucent layers, and gradients with a repeatable workflow and honest limits.',
    },
    relatedSlugs: ['contrast-checker', 'a-local-first-workflow-for-browser-tools'],
    sections: [
      {
        heading: 'Begin with meaning, not the palette',
        paragraphs: [
          'A contrast review is easier to use when it starts with the words on a page instead of a spreadsheet of brand colors. Find the text that explains an action, identifies a field, reports an error, or tells someone what happened. Small labels and quiet captions can carry important meaning, so include them even when a design system calls them secondary.',
          'The WCAG 2.x contrast criterion compares text with its immediate background. For AA, normal-sized text uses a 4.5:1 minimum and qualifying large text uses 3:1. The AAA text levels are higher: 7:1 for normal text and 4.5:1 for large text. First establish which level and scope you are evaluating; do not quietly substitute a house preference for the criterion itself.',
          'Make an inventory of what is visible in a real task. Include field labels, instructions, validation messages, navigation, status badges, captions, and text inside controls. If a word is needed to understand a choice or result, it belongs in the review even when it appears only after an interaction.',
        ],
      },
      {
        heading: 'Understand what a ratio can and cannot say',
        paragraphs: [
          'The ratio is calculated from relative luminance, a measure of the light reflected or emitted by a color in the sRGB model. It ranges from 1:1 for equal luminance to 21:1 for black against white. Hue names alone are not enough: two colors can feel different while carrying nearly the same luminance, or appear similar while producing a useful separation.',
          'A calculation is only as good as the colors supplied to it. Opaque hex values are straightforward; a translucent foreground or background must first be composited in the order the browser displays it. A card on a tinted panel over an image can involve several layers. A gradient also contains a range of possible backgrounds, so inspect the least favorable point that can appear under the text.',
          'The ratio does not measure font shape, weight, antialiasing, visual crowding, or the comfort of every reader. It does not tell you whether text is meaningful, whether an icon is recognizable, or whether an action can be completed with a keyboard. Keep the numeric result in its lane and write down the other questions that need a separate check.',
        ],
      },
      {
        heading: 'Use a checker for the pair you actually see',
        paragraphs: [
          'A small calculator is a good first pass for a pair of opaque colors. Choose the foreground and the background directly behind the glyphs, not a nearby token that looks related. Compare the full result with the applicable threshold, then retain the exact pair and interface state in your notes so another person can reproduce the check.',
          'When a color token is used over several surfaces, check each combination or deliberately constrain the component to one verified surface. If a brand token appears in both light and dark themes, treat those as separate cases. A pair that passes on a cream card may fail when the card becomes transparent or the text changes to a muted role.',
          'If a calculator says the ratio passes but the words still seem difficult to find, do not stop at the number. Check whether the text is too small, thin, crowded, hidden by nearby decoration, or dependent on color alone. A successful contrast result answers one measurable question, not every question about perception.',
        ],
      },
      {
        heading: 'Walk through states and layouts',
        paragraphs: [
          'Review a component through the states people encounter: default, hover, focus, pressed, selected, disabled, loading, and error. Some states replace the background without changing the text color; others put the same text on a different layer. The keyboard focus outline needs its own consideration because a text ratio does not measure the outline against adjacent surfaces.',
          'Repeat the review at the widths where the layout changes. Text can wrap onto a banner, a caption can move below a tinted image, or an inline control can become a full-width button. Seasonal themes and user-selected display preferences can also alter color tokens. Capture the rendered view when a static token list cannot show which layers meet on screen.',
          'Prioritize the combinations that communicate action or state. A decorative illustration may have different requirements from a label that tells someone which choice is selected. Record why a text element is in scope rather than assuming that every pale pixel must be treated identically.',
        ],
      },
      {
        heading: 'Run a reproducible review',
        paragraphs: [
          'A written method makes a small design review easier to repeat after a component or theme changes. Scope the route, state, viewport, and display mode before calculating anything. Save the names of the roles and surfaces, not just raw color values, so the result remains useful when tokens are reorganized.',
        ],
        steps: [
          'List the pages, themes, viewport widths, and interaction states that the review covers.',
          'Identify meaningful text and the exact rendered surface immediately behind each line.',
          'Resolve transparency and layered backgrounds before entering an opaque pair into the calculator.',
          'Compare the unrounded ratio with the applicable text threshold and record the result with its context.',
          'Retest after changing a shared token, then inspect focus, reflow, and color-independent cues separately.',
        ],
      },
      {
        heading: 'Fix recurring causes instead of isolated symptoms',
        paragraphs: [
          'A repeated failure across many pages often points to a semantic token rather than a single screen. If secondary text is consistently too faint, update the role that names that text instead of adding slightly darker one-off values everywhere. A component-specific exception can still be right when it has a truly different background or meaning; document the reason so later edits do not undo it.',
          'A local fix should also preserve the rest of the interface. Darkening one label may create a new mismatch with its icon, hover state, or disabled treatment. Re-run the route and state matrix after changing a token because shared values can affect more pages than the one where the first issue appeared.',
          'Automated checks help prevent known color pairs from regressing, while manual review covers gradients, artwork, motion, and unusual compositing. Keep both: a screenshot can reveal an unexpected background, and a repeatable numeric check can confirm that a deliberate correction continues to meet its target.',
        ],
      },
      {
        heading: 'Report the result without overstating it',
        paragraphs: [
          'Describe what was measured, where it appeared, and which threshold applied. “The body-text token on the default panel measured 5.2:1 at the desktop state” is more useful than “the page is accessible.” The first statement can be checked and reproduced; the second implies a much broader review that one color pair cannot establish.',
          'If a pair falls short, record the problem and the next action in plain language. It may require a darker text token, a more solid surface, a different placement, or a non-color label. If a pair passes, keep the scope attached to the result and continue with keyboard operation, focus visibility, reflow, and other relevant checks.',
        ],
      },
    ],
  },
  {
    id: 'guide-local-browser-tools',
    slug: 'a-local-first-workflow-for-browser-tools',
    status: 'published',
    title: 'A local-first workflow for browser tools',
    summary: 'Choose browser utilities with clear data boundaries, limit what you enter, inspect the output, and finish with an intentional cleanup step.',
    section: 'guides',
    kind: 'guide',
    category: 'Privacy & everyday tools',
    tags: ['privacy', 'browser tools', 'local-first', 'data hygiene', 'workflow'],
    featured: true,
    publishedAt: '2026-11-16',
    updatedAt: '2026-11-16',
    seo: {
      title: 'A local-first workflow for browser tools | NoCharge Guides',
      description: 'Use browser utilities carefully by minimizing input, verifying processing and storage behavior, reviewing output, and clearing the working session.',
    },
    relatedSlugs: ['word-counter', 'json-workbench', 'contrast-checker'],
    sections: [
      {
        heading: 'Decide what the task really needs',
        paragraphs: [
          'Before opening a utility, describe the result you want in one sentence. A short word limit may need only the paragraph being edited; a JSON formatter needs only the value you intend to inspect. Starting with the task makes it easier to notice when a page asks for more material than the job requires.',
          'Reduce the input before you paste it. Replace personal names with neutral labels, remove access tokens and private identifiers, and keep only the rows or fields that explain the issue. A small, representative excerpt is often enough to test a method without exposing the full source.',
          'Some material should not go into a general-purpose browser form at all. Passwords, recovery phrases, private keys, session cookies, regulated records, and confidential customer data deserve a tool and process that have been specifically approved for that purpose. Convenience is not evidence that a destination is appropriate.',
        ],
      },
      {
        heading: 'Understand the page and the processing boundary',
        paragraphs: [
          'A web page can run its calculation in the browser while still downloading its own scripts, fonts, or images from a server. That ordinary page loading is different from sending the text you enter to a processing service. Look for a precise explanation of what stays in the page, what is stored, and whether any action transmits your input.',
          'A phrase such as “private” or “secure” does not explain a data flow by itself. Prefer concrete descriptions: which button performs a calculation, whether an account is involved, whether a result is retained, and where any upload goes. If those details matter and cannot be established, use harmless material or choose another workflow.',
          'For a task that is meant to stay local, you can verify the implementation or observe network activity in the browser developer tools. Check the relevant action, not only the initial page request, and pay attention to optional integrations. Local processing is a useful boundary, but it does not protect a document you later copy into a shared folder or message.',
        ],
      },
      {
        heading: 'Prefer one clear operation at a time',
        paragraphs: [
          'Choose a utility that explains what it changes and shows the result before you depend on it. A counter should name its counting convention; a formatter should distinguish parsing from schema validation; a contrast calculator should state which two colors its ratio uses. A visible result is easier to review than an unexplained one-click transformation.',
          'Separate inspection from commitment. Keep a copy of the source before editing a document, and compare the output with what you expected. A successful display does not prove a file is valid for the next program or that all important information survived serialization.',
          'Use the narrowest action that completes the job. If a page offers export, sync, or sharing, those controls create additional destinations and should be chosen deliberately. Do not assume a tool needs access to a clipboard, account, or file permission merely because the feature appears beside its main calculation.',
        ],
      },
      {
        heading: 'Handle results as carefully as inputs',
        paragraphs: [
          'A result can reveal as much as the original. A cleaned table may still include account numbers; a diagnostic message can quote a sensitive field; a URL can preserve a query value in browser history. Review what you plan to copy and share only the smallest result that helps the recipient.',
          'Keep an authoritative source somewhere you control before using a temporary browser result for an important decision. An open tab is not a backup, and a formatted output is not proof of correctness. If a tool produces a downloadable file, confirm its name and destination before you overwrite anything.',
          'When the result is meant for another application, check the receiving application’s expectations. JSON syntax can be valid while required fields are missing; a character count can follow a different convention from a publisher’s form. Carry forward the method along with the result when the distinction matters.',
        ],
      },
      {
        heading: 'Finish with a tidy session',
        paragraphs: [
          'Page-local input may remain visible until a tab closes or reloads, even when the tool does not retain it after the session. Clear the editor when the task ends, close the page when appropriate, and avoid putting private material into a URL. Browser history, copied links, screenshots, and shared devices are separate places where information can linger.',
          'A clear button usually empties a field in the open page; it cannot erase a file you copied from, an output saved elsewhere, or a browser backup. Use the right cleanup control for each destination and do not treat a page reset as a universal deletion operation.',
          'If you use a shared computer, review the browser profile and download location before leaving. Sign out of any service you intentionally used and follow the organization’s process for temporary files. The tool’s own description only covers its part of the workflow.',
        ],
      },
      {
        heading: 'A repeatable before-and-after checklist',
        paragraphs: [
          'A short routine is easier to follow than a promise to remember every risk. Use it for ordinary browser utilities, then add the requirements of your workplace or subject area whenever the data has higher stakes.',
        ],
        steps: [
          'Name the task and reduce the input to the smallest useful excerpt before opening the page.',
          'Read the processing, storage, and sharing explanation; do not infer behavior from the tool’s appearance.',
          'Keep a separate source copy, run one understandable operation, and inspect the output before relying on it.',
          'Check whether the result contains information that should not travel to its next destination.',
          'Clear the current field, close the page if appropriate, and clean up any separate downloads or copies.',
        ],
      },
      {
        heading: 'Know when local processing is not enough',
        paragraphs: [
          'Local-first describes where a particular calculation happens; it is not a general certification of privacy, security, accuracy, or suitability. The browser and device may be shared, compromised, backed up, or managed by an organization. A page can also include unrelated services that follow their own rules.',
          'For regulated work, business records, medical details, financial identifiers, or code containing credentials, use the approved system and consult the responsible policy owner. A convenient public utility should not replace a reviewed workflow. When in doubt, ask whether the input may be used there before testing with real data.',
          'The aim is not to avoid every online tool. It is to make each handoff visible, keep unnecessary material out of the page, and leave with a result you understand. That modest discipline makes everyday utilities easier to assess without claiming more protection than the workflow actually provides.',
        ],
      },
    ],
  },
];
