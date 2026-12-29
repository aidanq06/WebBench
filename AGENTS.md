# WebBench

## Git history

- Track every intentional project change in Git. Keep unrelated work separate and leave generated files, model weights, and secrets out of the repository.
- Make each commit describe one functional change. Include the tests and documentation that belong to it.
- Write short, lowercase, imperative commit messages in plain language. Name the behavior that changed. Skip prefixes, emoji, and trailing punctuation.
- Review the staged diff before committing. Check the working tree before handing off and flag any changes left uncommitted.

Example messages

    check webgpu support before downloading models
    accept equivalent time formats in scheduling tests
    exclude model warmup from response times
