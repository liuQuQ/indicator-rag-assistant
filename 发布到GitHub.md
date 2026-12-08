# 发布到 GitHub（一键脚本）

本机 Git 凭据管理器中缓存的 GitHub 账号 `haoyuting123` 令牌已失效（API 返回 401 Bad credentials），因此无法由助手自动创建远端仓库。源码已整理为本地 Git 仓库（已完成首次提交），你只需重新登录一次即可推送。

## 操作步骤

### 1. 重新登录 GitHub

打开命令行，执行（会弹出浏览器让你登录 GitHub）：

```bash
git credential-manager github login
```

如果提示找不到命令，改用：

```bash
git credential reject
printf "protocol=https\nhost=github.com\n\n" | git credential fill
```

后一条命令会提示输入用户名和密码（密码需使用 Personal Access Token，可在 GitHub → Settings → Developer settings → Personal access tokens 生成，勾选 `repo` 权限）。

### 2. 创建远端仓库并推送

在 GitHub 网页端新建一个仓库，建议名称：

```
indicator-rag-assistant
```

选择 Public，不要勾选 Initialize with README（本地已有 README）。创建后执行：

```bash
cd "C:/Users/liuuu/WorkBuddy/2026-12-07-22-34-04/github_repo"
git remote add origin https://github.com/<你的用户名>/indicator-rag-assistant.git
git branch -M main
git push -u origin main
```

把 `<你的用户名>` 替换为你的 GitHub 用户名。

### 3. 验证

打开 `https://github.com/<你的用户名>/indicator-rag-assistant`，确认能看到 README、源码与 data 目录；在本地执行 `node eval.js` 应输出 30/30 通过。

## 补充说明

- 本地仓库已完成首次提交 `c32610a`，提交信息包含学号与姓名。
- 提交中不含任何密钥、个人绝对路径或真实个人数据。
- 若你希望改用其他仓库名，只需在 `git remote add origin` 中替换仓库名即可。
- 推送成功后，请把仓库链接补充到报告的「在线访问」与 README 中。
