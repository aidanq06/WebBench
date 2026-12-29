# WebBench

Run a small language model in your browser, watch its answers arrive and inspect each grade. WebBench is a React and TypeScript app built with Vite. A dedicated worker runs [WebLLM](https://webllm.mlc.ai/) on WebGPU.

## Run locally

Use Node.js 22.12+ and npm. From the project directory, run

```sh
npm ci
npm run dev
```

Keep the terminal running and open the address Vite prints in a WebGPU-capable browser. Use localhost or HTTPS. Choose a model and press **Run benchmark** to check compatibility and see the estimated download and GPU memory. **Load model and run** starts loading the model. Qwen3 0.6B has the smallest first download at about 352 MB plus runtime files.

The browser caches the files internally. They won’t appear in your Downloads folder. Stay on the same address and browser to reuse the model and run history. For example, `localhost` and `127.0.0.1` have separate storage. If the site refuses a connection, check the address and port printed by Vite. Opening the HTML file directly cannot run the benchmark.

The browser fetches weights and runtime files over the network and reuses its cache when available. Actual memory use varies by device. The app keeps prompts, replies and grades on your device. **Try a sample without downloading** runs a scripted walkthrough with the same questions and diagrams. It skips WebGPU and never contributes to measured results or history.

## Change the home page

Use the menu beside **WebBench**. Switching layouts preserves the model and test selection. To share a layout, copy its URL.

| Layout | Try it locally | Edit the design |
| --- | --- | --- |
| Gallery | [Choose a sculpture](http://localhost:5173/?layout=gallery) | [Component](src/landings/Gallery.tsx) · [CSS](src/landings/gallery.css) |
| Proof | [Select illustrated groups](http://localhost:5173/?layout=proof) | [Component](src/landings/Proof.tsx) · [CSS](src/landings/proof.css) |
| Sentence | [Edit the headline](http://localhost:5173/?layout=sentence) | [Component](src/landings/Sentence.tsx) · [CSS](src/landings/sentence.css) |

In [src/landings/index.ts](src/landings/index.ts), change `defaultLayout` from `'gallery'` to `'proof'` or `'sentence'` to change what new visitors see. A valid URL choice takes priority, followed by the browser’s saved preference. Set `showLayoutMenu` to `false` to hide the switcher and ignore saved preferences. Direct links still work for anyone with the URL.

To add a layout, copy [Sentence.tsx](src/landings/Sentence.tsx), rename the component, give it a scoped stylesheet and register it in `layouts`. The menu and URL handling pick it up automatically. [LandingProps and shared controls](src/landings/controls.tsx) connect it to the existing model picker, test picker, run and sample actions. [App](src/App.tsx) owns the setup and navigation. The [base styles](src/styles/base.css) set typography, spacing and light and dark colors.

## How a run works

- [The catalog](src/inference/catalog.ts) lists the exact model builds, estimated file sizes and WebGPU requirements. The worker warms up once and resets chat for every question. It requests up to 160 tokens at temperature zero with a fixed seed.
- [The suite](src/bench/suite.ts) has twelve synthetic tasks in four groups. Each model receives a text prompt. The diagrams illustrate the same inputs and reveal [grading evidence](src/components/Evidence.tsx) after the reply. Six tasks ask for a short explanation. The others require a specific output format.
- Each task earns one point for a matching answer. Explanation tasks accept a standalone answer or one final line labeled `Answer:` after the explanation. The grader rejects competing answer lines. It accepts selected equivalent forms such as `10:45` and `10:45 AM`. JSON field order is flexible and value types must match. Explanations receive no points.
- The rate is total generated tokens divided by total response seconds, including prompt processing. Downloads, warmup and reading time are excluded. Accuracy and speed are reported separately. Turn off **Auto-next** to stay on a grade. Select a result to see its prompt, reply and answer key.
- [History](src/bench/history.ts) keeps up to 15 completed local runs for the current suite version in browser storage. Incomplete runs and samples are excluded. Clearing history leaves cached model files intact. Bump `suiteVersion` when changing prompts, questions or grading rules.

This is a small exploratory suite. One result can reflect formatting mistakes as well as reasoning errors. Compare runs on the same questions and suite version. For a future opt-in leaderboard, use full runs, group models by size and separate device performance from accuracy. Treat browser submissions as client-reported. The current app has no remote database, accounts or uploads.

## Development

- `npm test` runs the app tests and the original prototype checks. Automated tests use a mock inference engine and require no model download.
- `npm run build` checks TypeScript and builds the static site in `dist/`. Use `npm run preview` to inspect it.
- For a live smoke test, select **Scheduling** alone and start a local run. Check that the diagram reveals the first shared opening after the response. Refresh and reopen the run in **Run history**. Run a scripted sample and verify the history count stays unchanged.

See the [design archive](prototype/README.md), [public question bank notes](docs/question-banks.md) and [provider mark credits](docs/marks.md). The bAbI training example stays in the design archive.
