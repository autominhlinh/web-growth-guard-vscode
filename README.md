# Web Growth Guard for VS Code

Run local SEO checks on static HTML in VS Code as you type. See which line blocks indexing, compare two translations for missing hreflang links, or catch an unexpected canonical before you ship. Free, open source and local.

**[Install from VS Code Marketplace](https://marketplace.visualstudio.com/items?itemName=autominhlinh.web-growth-guard)** · [Interactive demo](https://autominhlinh.github.io/web-growth-guard-vscode/) · [Tiếng Việt](https://autominhlinh.github.io/web-growth-guard-vscode/vi/) · [Watch the demo](https://raw.githubusercontent.com/autominhlinh/web-growth-guard-vscode/main/docs/demo.mp4) · [Example HTML](examples/) · [Build from source](#local-build) · [Privacy](https://autominhlinh.github.io/web-growth-guard-vscode/privacy.html) · [Privacy in Vietnamese](https://autominhlinh.github.io/web-growth-guard-vscode/privacy-vi.html)

![Illustration of two findings in a sample tea journal page](docs/preview.png)

## Find your first two issues

1. [Install Web Growth Guard for free from Visual Studio Marketplace](https://marketplace.visualstudio.com/items?itemName=autominhlinh.web-growth-guard) or follow [Local build](#local-build). Open the Command Palette and run **Web Growth Guard: Open an example with mistakes**.
2. Open **Problems**. Select the image warning and hover over the tag, or use Quick Fix (Ctrl+. on Windows and Linux, Cmd+. on macOS) and choose **Web Growth Guard · Explain image text**. The guide explains what to write. You edit the document yourself.
3. Add `alt="Green tea in a white cup"` to the sample image. The count should fall from two to one with live checks on. Keep `noindex` if the preview should stay out of search results. It does not protect confidential content.

Try [en.html](examples/en.html) and [vi-missing.html](examples/vi-missing.html) side by side. Compare the translations, then replace the second editor with [vi-fixed.html](examples/vi-fixed.html) and compare again.

## Check a WordPress export before release

[Walk through a noindex tag and a broken hreflang pair](https://autominhlinh.github.io/web-growth-guard-vscode/guides/wordpress-seo-checks/) with four fictional HTML files. Start with the staging page, then compare English and Vietnamese exports. The checker reads the HTML open in your editor. It cannot inspect HTTP headers or change WordPress settings.

## Dùng thử bằng tiếng Việt

1. [Cài miễn phí từ Visual Studio Marketplace](https://marketplace.visualstudio.com/items?itemName=autominhlinh.web-growth-guard). Nếu đã cài, chuyển sang bước 2. Nếu cần tự đóng gói, làm theo mục [Local build](#local-build) rồi cài bằng **Install from VSIX…** trong Extensions.
2. Nhấn Ctrl+Shift+P rồi chọn **Web Growth Guard: Open an example with mistakes**. Tệp mẫu chưa lưu chứa hai vấn đề, một thẻ robots có noindex và một ảnh thiếu alt.
3. Nhấn Ctrl+Shift+M để mở Problems. Chọn từng dòng để tới vị trí cần xem. Chỉ bỏ noindex nếu muốn cho phép lập chỉ mục. Mô tả ảnh có ý nghĩa. Với ảnh trang trí có thể dùng alt rỗng.
   Di chuột lên cảnh báo hoặc nhấn Ctrl+. rồi chọn hướng dẫn Web Growth Guard. Tiện ích chỉ giải thích, bạn tự quyết định cách sửa.
4. Để thử hai ngôn ngữ, mở hai trang HTML có canonical riêng cạnh nhau. Chọn **Web Growth Guard: Compare two open translations**. Sửa nội dung sẽ xóa kết quả so sánh cũ. Chạy lại lệnh để kiểm tra cả hai trang.
5. Để kiểm tra canonical, mở hai phiên bản của cùng một trang cạnh nhau. Chọn bản mới rồi chạy **Web Growth Guard: Compare canonical with the other editor**. Tiện ích coi trang ở bên kia là bản chuẩn và chỉ báo khác biệt trên bản mới.
6. Vào Settings, tìm `webGrowthGuard.language` và chọn `vi` để đọc thông báo tiếng Việt. Tắt `webGrowthGuard.live` nếu chỉ muốn chạy theo lệnh. Tên lệnh hiển thị theo ngôn ngữ giao diện VS Code.

Tiện ích không tự sửa hoặc lưu tệp. Trang dùng noindex có chủ ý và nhiều H1 có thể hợp lệ. Hãy xem cảnh báo trong ngữ cảnh. Không có cảnh báo không đồng nghĩa trang đã được lập chỉ mục.

## Try a check

In the Command Palette, search for **Web Growth Guard**. Open the example to get an unsaved HTML document with a robots directive and an image missing its alt attribute. Open Problems to navigate to each finding. The status bar count refers to findings from this extension.

- **Check current HTML** runs immediately. Live checks run 450 ms after typing stops.
- **Compare two open translations** checks for links in both directions and self-references using distinct absolute canonicals as page identifiers. Keep exactly two HTML documents visible. An x-default fallback alone does not count as a language link. Rerun after edits.
- **Compare canonical with the other editor** uses the active document as candidate and the other visible HTML document as a reviewed baseline. Use two versions of the same route. Only the canonical URL is compared. This is separate from the translation check.
- **Clear findings** removes the current diagnostics. Disable `webGrowthGuard.live` to keep checks manual.
- Set `webGrowthGuard.language` to `en`, `vi` or `auto`. Automatic mode follows the VS Code display language.

## Coverage and limits

Checks include titles, descriptions, absolute canonical syntax and duplicates, robots and Googlebot noindex or none, language, H1, missing alt attributes, incomplete Open Graph tags when present, JSON-LD syntax and alternate links. An empty alt attribute is allowed. Full-page missing-tag checks need an explicit html or head element. Fragments are checked only for elements the parser recognizes.

Static checks cannot verify HTTP headers, redirects, JavaScript-generated markup, canonical intent, content quality, structured data eligibility or search indexing. URL comparisons preserve query strings and trailing slashes. This version does not check language-code semantics. Treat findings as review prompts.

Analysis runs in a separate worker with a two-second deadline. For responsiveness, documents over 524,288 UTF-16 units or 24,000 traversed nodes are skipped. Checks cover up to 50 JSON-LD blocks and 250,000 JSON-LD characters. The first 100 single-page findings per document are shown, with an overflow notice.

## Privacy

The extension processes editor buffers in memory, including unsaved edits. In remote windows, text passes through the VS Code client. The extension issues no network requests, runs no page scripts, writes no files, stores no results on disk and sends no telemetry. Standard VS Code features such as editor history, backups and Problems apply independently. Closing an editor, changing focus or editing a comparison clears stale results. No automatic fixes.

The examples are fictional. For local testing, use HTML mode with files or unsaved documents. Disable or uninstall the extension from Extensions to stop all checks.

## Local build

Use Node 24.18.0 and npm in a disposable local working folder with the source package and lockfile. The build uses the public npm registry unless dependencies are already cached.

```sh
npm ci --ignore-scripts --no-audit --no-fund
npm test
npm run build
npm run package:local
```

In VS Code, open Extensions, choose **Install from VSIX…** and select the locally built `web-growth-guard-0.2.1.vsix`. Install only from a trusted checkout. Keep editor security checks enabled. To view the illustrated page locally, open `docs/index.html` in your browser.

The optional `npm run test:host` step downloads VS Code 1.148.0 and tests the installed package in an isolated profile. On a headless Linux runner, use `xvfb-run -a npm run test:host`. Use a fresh checkout for host tests.

## Technical feedback

[Open an issue](https://github.com/autominhlinh/web-growth-guard-vscode/issues) with a minimal fictional snippet, OS, VS Code version, expected and observed result. Remove real addresses, tokens, personal data and private paths. For checking built pages outside the editor, see [Web Growth Guard](https://github.com/autominhlinh/web-growth-guard).

Version 0.2.1 · Free · MIT license. See THIRD_PARTY_NOTICES.txt for bundled libraries.

[Contributor guide](https://github.com/autominhlinh/web-growth-guard-vscode/blob/main/CONTRIBUTING.md)
