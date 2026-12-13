# Third-party notices

## Three.js

- Files: `game/vendor/three.module.min.js` and `game/vendor/three.core.min.js`
  (the module build imports the core build; both are vendored unmodified so
  the game runs with no network requests)
- Version: revision 180, as recorded in the vendored build
- License: MIT
- Copyright 2010-2025 Three.js Authors

Each vendored file keeps its original license header
(`SPDX-License-Identifier: MIT`). The MIT License text:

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

Everything else in this repository — game code, styling, screenshots, and the
local static server — is the project's own work under the MIT License in
`LICENSE`. There are no other third-party libraries, fonts, images, or audio
files; sound is synthesised at runtime.
