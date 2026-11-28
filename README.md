# 团啾岁时记
羽毛邮局的小鸟插画收藏游戏。六个篇章共 96 张卡，可以逐张拆包、读鸟笺、收集合照，把喜欢的卡挂进展览馆，也可以用余卡和邮票兑换缺款。

[在线拆一包](https://chirp-almanac.xuyue189.chatgpt.site/) · [收藏册](https://chirp-almanac.xuyue189.chatgpt.site/#album) · [展览馆](https://chirp-almanac.xuyue189.chatgpt.site/#exhibit) · [兑换处](https://chirp-almanac.xuyue189.chatgpt.site/#exchange)

插画随站点提供，音效在浏览器内生成。每位玩家的进度保存在自己的浏览器中，需要换设备时可从设置导出、导入存档。

## 本地运行
在仓库根目录运行 `python3 -m http.server 8000`，然后用浏览器打开 `http://localhost:8000/`。

## 静态部署
将根目录部署到静态网站托管服务即可。在 GitHub Pages 设置中选择 **Deploy from a branch**、**main**、**/ (root)**。网站使用相对资源路径和哈希路由，可部署在项目子路径下。
