# Model logos

The [React app](../src/assets) uses four vector files from [Lobe Icons, version 1.107.0](https://www.npmjs.com/package/@lobehub/icons-static-svg/v/1.107.0). The [original prototype](../prototype/marks.js) uses the first three.

- Qwen uses [qwen-color.svg](https://unpkg.com/@lobehub/icons-static-svg@1.107.0/icons/qwen-color.svg).
- Llama uses [meta-color.svg](https://unpkg.com/@lobehub/icons-static-svg@1.107.0/icons/meta-color.svg).
- Gemma uses [google-color.svg](https://unpkg.com/@lobehub/icons-static-svg@1.107.0/icons/google-color.svg).
- DeepSeek R1 uses [deepseek-color.svg](https://unpkg.com/@lobehub/icons-static-svg@1.107.0/icons/deepseek-color.svg) from [LobeHub’s DeepSeek collection](https://lobehub.com/icons/deepseek).

WebBench bundles the original vectors and their [license](../public/licenses/marks.txt) for offline use. Dark mode lightens Qwen’s blue for contrast. [ModelName](../src/components/ModelName.tsx) displays the images beside text labels with empty alt text. Each Meta image has its own SVG gradient scope.

The marks identify the models’ providers. Each brand belongs to its respective owner.

## [Lobe Icons license](https://github.com/lobehub/lobe-icons/blob/master/LICENSE)

MIT License

Copyright (c) 2023 LobeHub

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
