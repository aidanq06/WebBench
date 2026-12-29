# WebBench

WebBench is an interactive prototype for exploring how small language models handle everyday problems. The goal is to run each model locally in the browser with WebGPU.

## Try the preview

Open [prototype/index.html](prototype/index.html) in a modern browser. No server or package installation is required.

Gallery opens by default. Use the menu beside **WebBench** to switch between designs. Each one keeps its own model, tests, and run history until you reload. In-progress runs pause while you explore other designs.

- [Gallery](prototype/index.html#gallery) lets you choose a model by selecting its sculpture.
- [Folio](prototype/index.html#folio) pairs each model family with a monochrome print. Choose a print and use the parameter count to change size.
- [Orbit](prototype/index.html#orbit) shows one sculptural form at a time. Drag across it or use the arrows to change models.
- [Sentence](prototype/index.html#sentence) puts the two choices directly in the headline.
- [Proof](prototype/index.html#proof) lets you select whole groups of tests by clicking the illustrations.
- [Tide](prototype/index.html#tide) sets the controls alongside a moving field of curves.
- [Index](prototype/index.html#index) lets you search by model, provider, or size. Enter selects the first match.
- [Dial](prototype/index.html#dial) starts with parameter count. Slide to another size or open the model menu for the full list.
- [Reel](prototype/index.html#reel) lets you preview individual problems and run a single test.
- [Notebook](prototype/index.html#notebook) lets you browse the selected questions before running them.
- [Knot](prototype/index.html#knot) keeps the original compact controls and rotating point cloud.

Choose a model and press **Run benchmark**. Small [provider marks](docs/marks.md) identify Qwen3, Meta’s Llama 3.2, and Google’s Gemma 3. The default run includes all twelve examples across reasoning, language, quantitative skills, and practical tasks. Open **All 12 tests** to choose a subset. Pause a run to inspect a diagram, or select a completed test in the results to review the explanation and grade.

The twelve tests use synthetic questions, scripted reasoning summaries, and scripted answers. Each grade compares a sample answer with a fixed reference. The preview downloads no model weights, performs no inference, and provides no measurements of real models or hardware.

Open **How it works** and choose **Check answer** to see how the grader uses a story and a floor plan to verify a location. This example comes from the training split of [Meta bAbI](https://huggingface.co/datasets/facebook/babi_qa) and stays outside the scored run.

Run the example checks with `node --test tests/demo.test.cjs`.

See [public question banks](docs/question-banks.md) for six candidate datasets, grading options, and a proposed pilot protocol.

## First live experiment

Give two models the same pair of calendars as text. Ask each for the earliest shared 30-minute opening. Compute the answer in code and draw each proposed meeting on the calendar. Use the results to answer three questions.

- Can the smallest model understand the prompt across several phrasings?
- Can the grader accept equivalent times and flag ambiguous answers?
- Does seeing accuracy alongside response time help someone choose a model for their device?
