# WebBench

Run a small language model in your browser, watch its answers arrive and inspect each grade. WebBench is a React and TypeScript app built with Vite. A dedicated WebGPU worker loads [Transformers.js](https://huggingface.co/docs/transformers.js) for DeepSeek R1 or [WebLLM](https://webllm.mlc.ai/) for Qwen, Llama and Gemma.

## Run locally

Use Node.js 22.12+ and npm. From the project directory, run

```sh
npm ci
npm run dev
```

Keep the terminal running and open the address Vite prints in a WebGPU-capable browser. Use localhost or HTTPS. Choose a model and press **Run 12 tests** to check compatibility and see the estimated download and GPU memory. The count updates when you **Edit tests**. **Load model and run** starts loading the model. Qwen3 0.6B is the default and the only model marked **Recommended**. It has the smallest first download at about 352 MB plus runtime files.

The Notebook homepage cycles through four worked examples. Select a drawing to jump to a category or use the playback controls to revisit a step. These examples run without a model. They leave your test selection and scores untouched.

The browser caches the files internally. They won’t appear in your Downloads folder. Stay on the same address and browser to reuse the model and run history. For example, `localhost` and `127.0.0.1` have separate storage. If the site refuses a connection, check the address and port printed by Vite. Opening the HTML file directly cannot run the benchmark.

The browser fetches weights and runtime files over the network and reuses its cache when available. Actual memory use varies by device. The app keeps prompts, replies and grades on your device. **Try a sample run** starts a scripted walkthrough with the same questions and diagrams. It skips WebGPU and never contributes to measured results or history.

Open [About WebBench](http://localhost:5173/#about) for a short note on why Aidan built it and a link to his portfolio. During a run, **How it works** opens a short guide without leaving the benchmark.

## Chat with a local model

Choose [Free chat](http://localhost:5173/#chat) beside **Question bank**. The model follows your home selection. Use the picker inside the message box to change models at any time between replies, including to continue the same conversation. A model loads when you send the first message. The size beside the picker is the approximate first download. A cached model can load without downloading all its weights again.

Press **Enter** to send or **Shift + Enter** for a new line. The suggestions fill in an editable prompt. You can stop generation, edit your latest message, retry with a different model and copy replies or code. DeepSeek R1’s emitted reasoning appears separately from the answer.

Free chat renders LaTeX locally with KaTeX. Replies can use `$…$` or `\(…\)` for inline math and `$$…$$` or `\[…\]` for display equations. Code stays literal. **Copy message** preserves the original LaTeX.

There’s no message quota. Each response uses the latest complete exchanges that fit the local 4,096-token context window, reserving up to 1,536 tokens for the reply. The full transcript stays visible. Stopped replies, failures and reasoning are excluded from future prompts. Chat activity never enters benchmark history or scores.

Use **New chat** in the sidebar to start fresh. Search prompts and replies, select a conversation to reopen it, or use its trash icon to delete it. On phones, open the sidebar with the menu button in the upper left.

WebBench uses this tab’s session storage, so a refresh keeps your conversations and closing the tab normally clears them. When browser storage is full or blocked, copy important replies before leaving chat.

## Explore the question bank

Open [Question bank](http://localhost:5173/#questions) from any home layout. The [bank](src/bench/bank.ts) has 1,200 synthetic questions across 12 tests. Each test has 100 numbered variations. The [generators](src/bench/variants) build the prompt, diagram, answer key and explanation from the same inputs.

- Search by test, question number or words in the prompt. Drag the ruler, use the arrow keys while it has focus, or roll the dice to jump to another question. Bookmark questions to keep them under **Saved** in this browser.
- Try an answer or reveal the answer key to see the diagram change. Practice uses the benchmark grader and stays out of your scores and history.
- **Use in run** selects that question for its test. **In run** lets you review the set before you start. You can choose tests, shuffle questions or switch models from the bank.
- A run includes one question per selected test. Automatic draws cycle through all 100 variations of each test before repeating. Started runs and scripted samples count toward the rotation. Browsing and practice do not. Bookmarks and rotation stay in browser storage when available.
- From results, **Same questions** preserves the exact set. Use **Change** in setup to compare a different model. **New questions** draws another set for the same tests.

The [time estimate](src/bench/estimate.ts) includes response playback, grading and Auto-next reading pauses. It excludes model download and setup. It starts with a rough estimate based on model size and example replies. After local runs it uses the median of up to five recent responses to each test on that model. Turning off Auto-next hides the remaining time.

## Deploy on Vercel

Import the repository root as a Vite project with Node 22.12+ and use the checked-in [Vercel config](vercel.json). The install step skips an unnecessary native CUDA download. Deploy the entire project so [the session endpoint](api/owner.ts) and [routing middleware](middleware.ts) protect the prototype files in `dist/private/`. A plain static file server would expose those files.

The public benchmark works without secrets. For owner access, set both [server environment variables](https://vercel.com/docs/environment-variables) for each intended deployment and redeploy. Locally, copy [.env.example](.env.example) to `.env.local`, fill in both values and restart Vite. Never use a `VITE_` prefix for these variables.

| Variable | Value |
| --- | --- |
| `WEBBENCH_OWNER_PIN` | Six digits, including any leading zeros |
| `WEBBENCH_SESSION_SECRET` | An independent random key of at least 32 characters. Generate one with `openssl rand -hex 32`. |

After deploying, use a private browser window to check that `/?layout=gallery&line=2` opens Notebook. Verify a direct request to a built `/private/PrototypeTools-*.js` file returns 404 while locked. Unlock, change layouts, reload and lock again. On a WebGPU device over HTTPS, test an actual run with Qwen3 and DeepSeek R1 to cover both runtimes. Follow the [development checks](#development) for history and samples.

## Change the home page

On the [local homepage](http://localhost:5173/), click the lock in the top right and enter the PIN. On a deployed site, append `#owner` to the home URL the first time. After a successful unlock, that browser remembers the lock shortcut. Other visitors see no icon on the public homepage.

Click the open lock to end the session. The shortcut stays visible, but the prototype tools, saved layouts and preview links require a verified session.

The server issues an eight-hour, signed HttpOnly cookie. Anyone with the PIN can unlock the tools. Failed attempts are limited per warm server instance, so use a [Vercel Firewall rate limit](https://vercel.com/docs/vercel-firewall/vercel-waf/rate-limiting) on `POST /api/owner` for a public deployment. Changing either credential invalidates sessions on the new deployment. Keep this PIN limited to the design controls.

Use the layout menu in the top left. Switching layouts preserves the model and test selection.

[Compare subtitles](http://localhost:5173/?layout=studio-dial&line=1) under “What should we test?” with the arrows above the heading. The URL tracks your choice. Close the preview to return to the default, the subtitle in [ProofHeading.tsx](src/landings/ProofHeading.tsx).

Choose **Preview test selection** in the Studio layout menu to [compare nine ways to select tests](http://localhost:5173/?layout=studio-dial&art=fold&selection=checks). Use the arrows to switch designs or select the name for the full list. **Original** shows the earlier Proof Studio controls. The preview uses Fold without replacing your saved artwork. Closing it keeps your model and tests. The link shares the design only.

Try turning off Reasoning to take the run from 12 tests to 9. In **Split**, the tile toggles the category and the count below it opens its three tests. **Details** always opens that editor. **Checklist** and **Focus** change individual tests immediately. **Tally** offers Undo for the last category change. **Solo** picks one category or all twelve tests. **Edit tests** opens the full picker in every new design.

Choose **Preview question demos** to [compare five animated walkthroughs](http://localhost:5173/?layout=notebook&demo=notebook). Select a Fold drawing to jump to its example. Pause or tap a segment to revisit a step. Stack also supports swiping through questions. Playback pauses in the background and starts paused with reduced motion.

Each design uses the same four questions from the bank with scripted steps. Watching an example runs no model, consumes no questions and records no score. **Edit tests** controls which tests the benchmark runs. Switch designs with the arrows beside WebBench or close the preview to return to your selected layout.

Proof layouts start with **Fold**. Select the grid icon next to the layout menu to open [Illustrations](http://localhost:5173/?layout=studio-dial#illustrations). Compare 20 sets with the original four drawings. Choose a set to see it on the page, or use the arrows beside the grid to step through sets. The left and right arrow keys work while the picker has focus.

Use the hearts to save favorites in this browser. Choose **Saved** and open one of your favorites to cycle through the shortlist when you have at least two. Choose **All** to return to every set. The selected set and layout travel together in links like [Fold with Dial](http://localhost:5173/?layout=studio-dial&art=fold). To add a set or change the default, edit the [illustration registry](src/landings/art/index.tsx).

In Proof Studio, Fold animates one selected category at a time. The crane flies, a letter rises from its envelope, the solid turns and the map traces a route. Each gets one turn per shuffle, with a short pause between animations. The drawings stay still when reduced motion is enabled.

Select **Preview Fold motion** from the layout menu to [compare animation studies](http://localhost:5173/?layout=studio-dial&art=fold&motion=shuffle). Use the arrows to step through them or select the name for the full list. Pause freezes a frame and **Still** gives you a static reference. Closing the preview restores your artwork. The preview choice stays in the URL.

The **Proof Studio selectors** section in that menu changes just the model picker. Choose [Proof Studio](http://localhost:5173/?layout=proof-studio) under **Home layouts** to restore the original download comparison.

| Selector | Interaction |
| --- | --- |
| [Quiet](http://localhost:5173/?layout=studio-quiet) | Scan all seven models. Select or hover over a row to see its download size. |
| [Families](http://localhost:5173/?layout=studio-families) | Pick a size beside each model family. Gemma includes the version alongside the parameter count. |
| [Dial](http://localhost:5173/?layout=studio-dial) | Swipe left or right on phones and up or down on wider screens. You can also tap a nearby model or use the arrow keys. |
| [Focus](http://localhost:5173/?layout=studio-focus) | Step through the sculptures with the arrows or open the full list from the model name. |

Each [selector](src/landings/studio) shares the [Proof Studio layout](src/landings/ProofStudio.tsx). Register a new picker with `studioWith` in [studioSelectors](src/landings/index.ts).

| Layout | Try it locally | Edit the design |
| --- | --- | --- |
| Notebook | [Follow a worked example](http://localhost:5173/?layout=notebook) | [Component](src/landings/walkthrough/Walkthrough.tsx) · [CSS](src/landings/walkthrough/walkthrough.css) |
| Gallery | [Choose a sculpture](http://localhost:5173/?layout=gallery) | [Component](src/landings/Gallery.tsx) · [CSS](src/landings/gallery.css) |
| Proof | [Select illustrated groups](http://localhost:5173/?layout=proof) | [Component](src/landings/Proof.tsx) · [CSS](src/landings/proof.css) |
| Proof List | [Pick individual tests under each drawing](http://localhost:5173/?layout=proof-list) | [Component](src/landings/ProofList.tsx) · [CSS](src/landings/proof-list.css) |
| Proof Preview | [Browse selected questions and diagrams](http://localhost:5173/?layout=proof-preview) | [Component](src/landings/ProofPreview.tsx) · [CSS](src/landings/proof-preview.css) |
| Proof Studio | [Compare models beside the skills](http://localhost:5173/?layout=proof-studio) | [Component](src/landings/ProofStudio.tsx) · [CSS](src/landings/proof-studio.css) |
| Sentence | [Edit the headline](http://localhost:5173/?layout=sentence) | [Component](src/landings/Sentence.tsx) · [CSS](src/landings/sentence.css) |
| Letter | [Tap the stamp to change models](http://localhost:5173/?layout=letter) | [Component](src/landings/Letter.tsx) · [CSS](src/landings/letter.css) |
| Composer | [Build a test set on the waveform](http://localhost:5173/?layout=composer) | [Component](src/landings/Composer.tsx) · [CSS](src/landings/composer.css) |
| Atlas | [Compare estimated GPU memory](http://localhost:5173/?layout=atlas) | [Component](src/landings/Atlas.tsx) · [CSS](src/landings/atlas.css) |
| Deck | [Choose an engraved model card](http://localhost:5173/?layout=deck) | [Component](src/landings/Deck.tsx) · [CSS](src/landings/deck.css) |

[The homepage setting](src/landings/home.ts) selects **Notebook** for the public site and the initial owner layout. Choose **Dial** in the unlocked layout menu to revisit Proof Studio with its original selector. [PrototypeTools](src/landings/PrototypeTools.tsx) loads the private [layout registry](src/landings/index.ts) after unlock. In the owner workspace a valid URL choice takes priority, followed by the saved preference and then `defaultLayout`.

To add a layout, copy [Sentence.tsx](src/landings/Sentence.tsx), rename the component, give it a scoped stylesheet and register it in `layouts`. The menu and URL handling pick it up automatically. [LandingProps and shared controls](src/landings/controls.tsx) connect it to the existing model picker, test picker, run and sample actions. [App](src/App.tsx) owns the setup and navigation. The [base styles](src/styles/base.css) set typography, spacing and light and dark colors.

## How a run works

Open [Methodology](http://localhost:5173/#methodology) from the home page or **More options** on a phone. Try the scheduling example to see how the benchmark grades three different answers. **View prompt** shows the actual text used for that question. The example runs without downloading a model or recording a score.

The References section links to the Hugging Face builds in the model catalog and to research on evaluation and browser inference. WebBench generates the questions in its own bank. Scores apply to this suite alone.

- [The catalog](src/inference/catalog.ts) lists the exact model builds, estimated file sizes and WebGPU requirements. Each worker warms up once and starts fresh for every question. WebLLM requests up to 160 tokens at temperature zero with a fixed seed.
- **DeepSeek R1 1.5B** runs the [pinned Distill Qwen ONNX model](https://huggingface.co/onnx-community/DeepSeek-R1-Distill-Qwen-1.5B-ONNX/tree/90c5edf28c2538b20f85a3c83e6413810b7579ee) in q4f16 on a GPU with 16-bit shader support. The first model download is about 1.4 GB. The 2.5 GB GPU estimate includes a rough allowance for working memory. The [R1 worker](src/inference/deepseek.ts) serves ONNX runtime files from WebBench and uses greedy decoding for up to 1,024 tokens including reasoning. This is a longer output budget than the other models receive. Compare speeds using the same model and runtime.
- [Model candidates](docs/model-candidates.md) compares download sizes, GPU estimates and benchmark fit for possible additions.
- [The suite](src/bench/suite.ts) has twelve synthetic tasks in four groups. Each model receives a text prompt. The diagrams illustrate the same inputs and reveal [grading evidence](src/components/Evidence.tsx) after the reply. Six tasks ask for a short explanation. The others require a specific output format.
- Each task earns one point for a matching answer. Explanation tasks accept a standalone answer or one final line labeled `Answer:` after the explanation. The grader rejects competing answer lines. It accepts selected equivalent forms such as `10:45` and `10:45 AM`. JSON field order is flexible and value types must match. Explanations receive no points.
- Fast replies appear gradually so you can read the model’s own explanation before the grade appears. **Show answer** skips the remaining playback once generation finishes. Switching tabs or opening **How it works** pauses playback. Reduced motion uses the model’s original streaming speed.
- R1 streams its generated reasoning into a separate, collapsible panel. The panel closes when the final reply arrives and can be reopened in results or local history. Reasoning tokens count toward speed and the output limit. Only the reply after the reasoning block is eligible for grading. A missing final answer earns zero.
- The rate is total generated tokens divided by total response seconds, including prompt processing. Downloads, warmup, playback and reading time are excluded. Accuracy and speed are reported separately. Turn off **Auto-next** to stay on a grade. Select a result to see its prompt, reply and answer key.
- [History](src/bench/history.ts) keeps up to 15 completed local runs. It stores the test and question number so the original prompt and diagram can be reconstructed. Earlier v1 reports still open with the original questions. Incomplete runs and samples are excluded. Clearing history leaves cached model files intact. Bump `suiteVersion` when changing prompts, questions or grading rules.

This is a small exploratory suite. One result can reflect formatting mistakes as well as reasoning errors. Compare runs on the same questions and suite version.

## Explore the simulated leaderboard

Choose **Leaderboard** on any home layout or open [the local leaderboard](http://localhost:5173/#leaderboard). The preview contains 94,562 fictional full runs over 90 days. Its scores and hardware speeds are illustrative. Use **Test this model locally** on a row to open the real benchmark setup.

- **Models** ranks seven models by average accuracy. Filter by parameter count to compare similarly sized models.
- **GPUs** ranks model and GPU pairs by median tokens per second. Choose one model to isolate hardware differences.
- **Runs** shows individual results. Open one to inspect its test outcomes, GPU, browser, OS, token count and elapsed response time.

The [seeded generator](src/leaderboard/synthetic.ts) samples 21 hardware profiles, biases lower-power devices toward smaller models, repeats common answer patterns and varies system load. Each run has a timestamp, a synthetic tag and one outcome per test. The clock anchors to the latest full hour. The same seed and timestamp reproduce the same results.

Only the leaderboard starts the [simulation worker](src/leaderboard/worker.ts). It keeps the full dataset in memory and returns [filtered rankings](src/leaderboard/rank.ts), ten rows at a time. The speed histogram covers the entire filtered set. Leaving the page releases the worker. No generated datasets are stored in Git or local history.

New benchmark runs update local history only. For a shared board, a Vercel Function could accept opt-in results and store them in [Supabase Postgres](https://supabase.com/docs/guides/integrations/vercel-marketplace). Validate suite versions and completed tests on the server. Keep prompts and responses local, exclude samples, and display these client-reported results separately from the simulation through [the ranking data source](src/leaderboard/useRankings.ts).

## Development

- `npm test` runs the app tests and the original prototype checks. Automated tests use a mock inference engine and require no model download.
- `npm run build` checks TypeScript and builds the static site in `dist/`. Use `npm run preview` to inspect it.
- For a live smoke test, select **Scheduling** alone and start a local run. Check that the diagram reveals the first shared opening after the response. Refresh and reopen the run in **Run history**. Run a scripted sample and verify the history count stays unchanged.

See the [design archive](prototype/README.md), [public question bank notes](docs/question-banks.md) and [provider mark credits](docs/marks.md). The bAbI training example stays in the design archive.
