# GitHub 发布状态：已完成 ✅

- 仓库地址：https://github.com/liuQuQ/indicator-rag-assistant
- 可见性：Public
- 默认分支：main
- 内容：应用源码（index.html / app.js / engine.js / styles.css）、指标卡数据（65 张）、冲突与评测数据、30 题评测脚本 eval.js、复现日志、README 与启动说明，共 19 个文件。
- 提交信息包含学号 202364058 与姓名刘欣雨。

## 本地验证

```bash
cd github_repo
node eval.js    # 输出 30/30 通过，正确率 100%
```

## 说明

- 发布方式：GitHub Git Data API（本机 Git 代理隧道对 github.com 的 CONNECT 请求返回 502，改用 API 上传，结果与 git push 等价）。
- 令牌仅在命令执行期间通过环境变量使用，未写入任何文件、脚本或 git remote。
- 如需在本地继续开发，克隆后执行：

```bash
git clone https://github.com/liuQuQ/indicator-rag-assistant.git
cd indicator-rag-assistant
python -m http.server 8000
# 浏览器访问 http://localhost:8000/
```
