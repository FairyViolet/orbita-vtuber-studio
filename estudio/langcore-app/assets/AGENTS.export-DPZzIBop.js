const r=`# 给 AI 的说明\r
\r
[English](#instructions-for-the-ai)\r
\r
这个文件夹是 LangCore Live2D Studio 导出的角色包。用户把它交给你，是要你把它变成 VTube Studio 能直接加载的 Live2D 模型。用用户说话的语言回复。\r
\r
## 包里有什么\r
\r
| 文件 | 用途 |\r
|---|---|\r
| \`<角色>.psd\` | 分层 PSD，一个部件一层，图层名就是部件 ID |\r
| \`parts.json\`、\`parameters.json\` | 部件表（位置、分组、是否默认隐藏、锚点）和参数表 |\r
| \`expressions/*.exp3.json\`、\`reference/\` | 工作室的表情和对照数据 |\r
| \`get-vts-kit.py\` | 引导脚本：下载转换工具到 \`vts-kit/\` |\r
| \`PROMPT.md\` | 另一条路线：在 Cubism Editor 里手工绑定时用的提示词 |\r
\r
转换工具不在包里，它是单独的项目 [langcore-vts-kit](https://github.com/BEIzzI-awa/langcore-vts-kit)（MIT 许可）。\r
\r
## 怎么做\r
\r
1. **确认能不能跑**。转换只能在 Windows 电脑上跑，需要 Python 3.9 或更新（\`python --version\`）。不是 Windows 就直接告诉用户：这个包里的 PSD 和 \`PROMPT.md\` 仍然可以拿去 Cubism Editor 手工绑定，自动转换做不了。\r
2. **取转换工具**。告诉用户接下来要从 GitHub 下载转换脚本（约 50 KB，地址写在 \`get-vts-kit.py\` 里），用户同意后在这个文件夹里运行：\r
\r
   \`\`\`\r
   python get-vts-kit.py\r
   \`\`\`\r
\r
   脚本只下载固定的一个版本，会核对 SHA-256。校验不一致或下载失败时把报错原样告诉用户，不要换别的地址，不要跳过校验。\r
3. **读规则再动手**。完整读一遍 \`vts-kit/AGENTS.md\`，之后的每一步（检查并安装组件、转换、看检查图、放进 VTube Studio、怎么汇报、不能做的事）都按它来。\r
\r
## 在读到 \`vts-kit/AGENTS.md\` 之前就要守的几条\r
\r
- 不要用生成的图片冒充建模结果，不要修改 PSD 里的图层内容。\r
- 要下载东西、要往 VTube Studio 里放文件之前，先问用户。\r
- 没做的事不要说成做了。\r
\r
---\r
\r
# Instructions for the AI\r
\r
This LangCore Live2D Studio export contains a layered character. The user wants a model that VTube Studio can load. Reply in the user's language.\r
\r
## Package contents\r
\r
| File | Purpose |\r
|---|---|\r
| \`<character>.psd\` | Layered PSD with one layer per part and part IDs as layer names |\r
| \`parts.json\`, \`parameters.json\` | Part positions, groups, default visibility, anchors and parameters |\r
| \`expressions/*.exp3.json\`, \`reference/\` | Studio expressions and reference data |\r
| \`get-vts-kit.py\` | Downloads the conversion kit into \`vts-kit/\` |\r
| \`PROMPT.md\` | Instructions for manual rigging in Cubism Editor |\r
\r
## Conversion steps\r
\r
1. Automatic conversion requires Windows and Python 3.9 or later. Check \`python --version\`. On other systems, explain that automatic conversion is unavailable and point the user to the PSD and \`PROMPT.md\` for manual rigging.\r
2. The [conversion kit](https://github.com/BEIzzI-awa/langcore-vts-kit) is a separate MIT-licensed project. Explain that the helper downloads about 50 KB from GitHub using the address in \`get-vts-kit.py\`. Ask for permission first. After the user agrees, run \`python get-vts-kit.py\` in this folder.\r
3. The helper pins a specific release and verifies its SHA-256. If the download or checksum fails, stop and report the exact error. Never change the source or bypass verification.\r
4. Read all of \`vts-kit/AGENTS.md\` before continuing. Follow its instructions for dependency checks, installation, conversion, preview review, VTube Studio setup and reporting.\r
\r
## Throughout the process\r
\r
- Ask before downloading anything or placing files in VTube Studio.\r
- Preserve the artwork in the PSD. Never present a generated image as a rigged model.\r
- Report only the steps you completed.\r
`;export{r as default};
