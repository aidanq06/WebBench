# WebBench

## Product direction

- Keep Proof Studio with the Dial model selector as the default. Use the WebBench name in plain text without a logo.
- Follow the restraint of OpenAI and Anthropic's consumer interfaces. Keep the palette grayscale with generous spacing. Reserve small accents for provider marks, grading evidence, and special events. Use motion to clarify focus or a change in state and respect reduced motion.
- Give each landing page experiment its own layout and interaction. Keep the model, test selection, and run action easy to reach.
- Keep the question, the model's explanation, and the grader's evidence visually distinct. Prefer a synthetic question with a clear diagram over a public question that needs a generic text layout.
- For public examples, record the source and split. Keep training examples and simulated responses out of measured benchmark scores.

## Git history

- Track every intentional project change in Git. Keep unrelated work separate and leave generated files, model weights, and secrets out of the repository.
- Make each commit describe one functional change. Include the tests and documentation that belong to it.
- Write short, lowercase, imperative commit messages in plain language. Name the behavior that changed. Skip prefixes, emoji, and trailing punctuation.
- Review the staged diff before committing. Check the working tree before handing off and flag any changes left uncommitted.

Example messages

    check webgpu support before downloading models
    accept equivalent time formats in scheduling tests
    exclude model warmup from response times
