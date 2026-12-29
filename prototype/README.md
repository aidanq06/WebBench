# WebBench design archive

This is the original set of eleven scripted concepts. The [React app](../README.md) runs the live benchmark.

## Try the preview

Open [index.html](index.html) in a modern browser. No server or package installation is required.

Gallery opens by default. Use the menu beside **WebBench** to switch between designs. Each one keeps its own model, tests, and run history until you reload. In-progress runs pause while you explore other designs.

- [Gallery](index.html#gallery) lets you choose a model by selecting its sculpture.
- [Folio](index.html#folio) pairs each model family with a monochrome print. Choose a print and use the parameter count to change size.
- [Orbit](index.html#orbit) shows one sculptural form at a time. Drag across it or use the arrows to change models.
- [Sentence](index.html#sentence) puts the two choices directly in the headline.
- [Proof](index.html#proof) lets you select whole groups of tests by clicking the illustrations.
- [Tide](index.html#tide) sets the controls alongside a moving field of curves.
- [Index](index.html#index) lets you search by model, provider, or size. Enter selects the first match.
- [Dial](index.html#dial) starts with parameter count. Slide to another size or open the model menu for the full list.
- [Reel](index.html#reel) lets you preview individual problems and run a single test.
- [Notebook](index.html#notebook) lets you browse the selected questions before running them.
- [Knot](index.html#knot) keeps the original compact controls and rotating point cloud.

Choose a model and press **Run benchmark**. Small [provider marks](../docs/marks.md) identify Qwen3, Meta’s Llama 3.2, and Google’s Gemma 3. The default run includes all twelve examples across reasoning, language, quantitative skills, and practical tasks. Open **All 12 tests** to choose a subset. Pause a run to inspect a diagram, or select a completed test in the results to review the explanation and grade.

The twelve tests use synthetic questions, scripted reasoning summaries, and scripted answers. Each grade compares a sample answer with a fixed reference. The preview downloads no model weights, performs no inference, and provides no measurements of real models or hardware.

Open **How it works** and choose **Check answer** to see how the grader uses a story and a floor plan to verify a location. This example comes from the training split of [Meta bAbI](https://huggingface.co/datasets/facebook/babi_qa) and stays outside the scored run.

Run the example checks from the repository root with `node --test tests/demo.test.cjs`.

See [public question banks](../docs/question-banks.md) for six candidate datasets, grading options, and a proposed pilot protocol.
