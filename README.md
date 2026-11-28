# 团啾岁时记
羽毛邮局的小鸟插画收藏游戏。六个篇章共 96 张卡，可以逐张拆包、读鸟笺、收集合照，把喜欢的卡挂进展览馆，也可以用余卡和邮票兑换缺款。

[在线拆一包](https://flewolfxy.github.io/chirp-almanac/) · [收藏册](https://flewolfxy.github.io/chirp-almanac/#album) · [展览馆](https://flewolfxy.github.io/chirp-almanac/#exhibit) · [兑换处](https://flewolfxy.github.io/chirp-almanac/#exchange)

插画随站点提供，音效在浏览器内生成。每位玩家的进度保存在自己的浏览器中，需要换设备时可从设置导出、导入存档。

## 本地运行
在仓库根目录运行 `python3 -m http.server 8000`，然后用浏览器打开 `http://localhost:8000/`。

## 静态部署
本站由 GitHub Pages 从 `gh-pages` 分支根目录发布。游戏文件均使用相对路径，收藏册、展览馆和兑换处共用同一网址下的浏览器存档。更新游戏后，将准备发布的 `main` 提交同步到 `gh-pages`。
