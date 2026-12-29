# WebBench

WebBench is an interactive prototype for exploring how small language models handle everyday problems. The goal is to run each model locally in the browser with WebGPU.

## Try the preview

Open [prototype/index.html](prototype/index.html) in a modern browser. No server or package installation is required.

Choose a model and press **Run benchmark**. The default run includes all twelve examples across reasoning, language, quantitative skills, and practical tasks. Open **All 12 tests** to choose a subset. Pause a run to inspect a diagram, or select a completed test in the results to review the explanation and grade.

The preview uses scripted reasoning summaries and answers. Each grade compares a sample answer with a fixed reference. The preview downloads no model weights, performs no inference, and provides no measurements of real models or hardware.

Run the example checks with `node --test tests/demo.test.cjs`.

## First live experiment

Give two models the same pair of calendars as text. Ask each for the earliest shared 30-minute opening. Compute the answer in code and draw each proposed meeting on the calendar. Use the results to answer three questions.

- Can the smallest model understand the prompt across several phrasings?
- Can the grader accept equivalent times and flag ambiguous answers?
- Does seeing accuracy alongside response time help someone choose a model for their device?
