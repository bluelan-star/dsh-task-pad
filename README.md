# dsh-task-pad

> 在 DSH 右侧栏和 agent 共用一份待办清单，双方都能添加、勾选和修改。

<!-- 配图建议：assets/task-pad.png，只包含合成任务，只截取右侧栏；不要露出真实会话、余额、路径或真实任务。 -->

dsh-task-pad adds a persistent right-sidebar todo pad shared between you and the agent. Tasks can live in the current session, the current workspace, or globally, with nested subtasks and automatic parent completion. The agent uses the `task_pad` tool to add, list, move, rename, toggle, and remove tasks; you can manage the same list in the sidebar. Task data is stored locally, and the plugin adds no telemetry or external network requests. Requires DSH 0.2.3 or later, and `dsh-better-sidebar` for the sidebar tab.

## 它能帮你做什么

- **不用翻聊天记录**：任务列在右侧栏，长任务时也能直接看到进度。
- **任务保存在本机**：刷新或重启 DSH 后，任务仍然存在。
- **你与 agent 共用一份清单**：agent 可以记录、更新和勾选，你也可以随时补充和修改。
- **按范围保存**：本会话、本工作区和全局各有清单，临时事项和长期事项可以分开管理。
- **支持子任务**：最多 4 层；子任务全部完成后，父任务会自动完成；勾选或取消父任务时，所有子任务会一起勾选或取消。

插件不会自动从聊天中提取待办：需要 agent 调用 `task_pad`（可以在提示里要求它这样做），或由你在侧栏手动添加。

### 和 DSH“任务管理”的区别

DSH 自带的“任务管理”用来查看主代理和子代理的运行状态；这里的“待办”则是一份你可以直接编辑和勾选的清单。两者用途不同，可以同时使用。

## 功能

- **三种范围**：本会话、本工作区、全局。
- **你和 agent 共用**：双方都能添加、改名、勾选和删除；界面会区分创建者和完成者。
- **子任务与拖拽**：支持 4 层子任务；长按拖动排序，拖到其他主任务上可变为子任务，右键标题可改名。
- **搜索与清理**：按标题搜索；清空已完成；删除/清空后可在提示条里撤销。
- **复制与备份**：复制当前清单为 Markdown；导出当前范围的 JSON；导入 JSON 并合并到当前清单。
- **更新提醒**：agent 更新时在侧栏提示并高亮变化。
- **设置**：拖动/嵌套判定时间、agent 通知时长（可永久显示）、普通提示时长、撤销条时长、悬停清除高亮、恢复默认。
- **界面语言**：跟随系统，或手动选择简体中文、繁體中文、English、日本語、한국어、Español、Français、Deutsch、Русский。

## 安装

### 前置依赖

- DSH 0.2.3 或更高版本（本地 API 使用 DSH 的 `connection.requestRejection` 做路由准入）。
- [dsh-better-sidebar](https://github.com/omdsh-dev/DSH-better-sidebar)：用于注册右侧栏标签，请先安装并启用。

### 安装本插件

1. 安装 `dsh-better-sidebar`。
2. 在 DSH 的插件市场/插件管理器中搜索 `dsh-task-pad`，或把本仓库地址作为插件源添加：
   `https://github.com/bluelan-star/dsh-task-pad`
3. 重新加载或重启 DSH，在右侧栏打开“待办”页签。

如果标签没有出现，先确认 `dsh-better-sidebar` 已安装并启用。本插件不自带服务，也不需要单独设置端口；它通过 DSH 当前提供的访问地址工作。

## 使用

### 在侧栏里

- 切换“本会话 / 本工作区 / 全局”。
- 在输入框添加主任务；点击任务前的方框标记完成；已完成的项会进入“已完成”区块。
- 右键标题改名；长按拖动排序；拖到另一个主任务上可变成它的子任务（最多 4 层）。
- 每条任务都可以添加子任务、删除；删除或清空已完成可以在提示条里撤销。
- 按标题搜索；搜索时不能使用“清空已完成”，需要先清空搜索框。
- agent 更新清单时，侧栏会提示并高亮变化；可在设置里调整停留时间或永久显示。

### 让 agent 使用

注册给 agent 的工具名是 `task_pad`。不指定 `scope` 时默认是 `session`。

| 动作 | 作用 | 主要参数 |
| --- | --- | --- |
| `add` | 添加任务，或给任务添加子任务 | `title`；可选 `parentId` |
| `list` | 查看当前范围的完整清单 | — |
| `toggle` | 勾选/取消；省略 `done` 时取反 | `id`；可选 `done` |
| `remove` | 删除任务或子任务 | `id` |
| `clear_done` | 清除已完成任务 | — |
| `rename` | 修改标题 | `id`、`title` |
| `move` | 移动到另一个任务下成为子任务 | `id`、`parentId` |

所有动作都可带 `scope`：`session`（默认）、`workspace` 或 `global`。每次调用后，工具会返回当前范围的完整清单，任务 id 也在返回结果里。

- 子 agent 调用 `session` 范围时，会写回主会话的清单。
- 界面会标出任务由 agent 还是你创建、由谁完成。
- 插件不会自动从聊天内容里提取待办；需要 agent 调用工具，或由你手动添加。

可以直接这样告诉 agent：

```text
把这件任务拆成待办，用 task_pad 记到本会话清单里；
每完成一项就用 task_pad 勾掉，并告诉我还剩什么。
```

```text
查看本会话的待办，还差什么？
```

```text
把这两个长期事项记到全局待办。
```

## 范围与数据

| 范围 | 共享给谁 | 说明 |
| --- | --- | --- |
| 本会话 `session` | 当前会话 | 默认范围；子 agent 的 `session` 操作落到主会话。 |
| 本工作区 `workspace` | 同一个工作目录下的会话 | 以工作目录路径区分；移动目录会被视为新的工作区。 |
| 全局 `global` | 所有会话 | 适合长期保留、跨会话共用的事项。 |

- 任务数据保存在 `$DSH_HOME/task-pad/tasks.json`；没有设置 `DSH_HOME` 时是 `~/.dsh/task-pad/tasks.json`。
- 数据是明文 JSON，刷新、重启后保留；没有云同步。
- 界面设置（包括语言）保存在当前浏览器的本地存储里。
- 卸载插件不会删除任务数据；如需清理，请手动删除上述任务目录。

## 备份、导入与复制

- **导出 JSON**：导出当前选中范围的清单，包含子任务。
- **导入 JSON**：合并到当前清单；重复或无效的任务会被跳过，格式不正确会提示错误。请使用本插件导出的 JSON 格式。
- **复制 Markdown**：把当前清单复制为 Markdown 列表，便于贴到文档或其他工具中。

## 设置与语言

在“待办”页签右上角的齿轮里，可以调整：

- 拖动判定时间、按住不动变为子任务的时间、提示延迟。
- agent 更新通知的停留时间，以及是否永久显示。
- 普通提示的停留时间、撤销条的停留时间。
- 悬停时是否清除高亮。
- 两组“恢复默认”各自只重置对应设置。
- 界面语言：跟随系统，或从 9 种语言中手动选择。

语言设置会影响本插件的界面文案；任务标题、agent 工具返回内容以及 DSH 宿主自己的界面不会被翻译。

## 隐私与安全

- 插件不采集遥测或使用统计，也不会向外部服务发送任务数据。
- 任务数据以明文保存在本机；同机有权限的程序可以读取，请自行保护 DSH 数据目录。
- 任务标题和清单会作为 `task_pad` 工具结果进入会话，并发送给你选择的模型提供方；请不要把密钥等敏感内容写进任务标题。
- 插件 API 通过 DSH 自己的 Web 服务提供，每个请求先经 DSH `connection.requestRejection` 的 Host/Origin 校验与浏览器登录认证（需要 DSH 0.2.3 或更高版本）；不要将 DSH 服务直接暴露到不可信网络。
- 反馈时请不要公开真实任务数据；安全问题请使用私密漏洞报告。

## 已知限制

- 每条任务目前只有标题，没有备注、附件、优先级、截止日期或标签。
- 没有定时提醒或日历提醒；“agent 更新通知”只是侧栏内的变化提示。
- 没有账号、云同步、多人协作或跨设备同步。
- 不会自动从聊天中提取待办。
- 子任务最多 4 层。
- agent 每次读取或修改都会收到当前范围的完整清单；清单很长时，会占用更多模型上下文。

## 常见问题

**为什么右侧栏没有“待办”？**  
先确认 `dsh-better-sidebar` 已安装并启用，然后重新加载或重启 DSH。插件依赖它注册右侧栏标签。

**为什么 agent 没有自动写待办？**  
插件不会解析聊天内容。请在提示里明确让它调用 `task_pad`，或直接在侧栏添加。

**为什么“本工作区”不可用？**  
当前会话没有工作目录时，本工作区范围不可用；切换到本会话或全局即可。

**卸载后任务还在吗？**  
在。任务文件是本机明文 JSON；如需删除，请手动删除 `$DSH_HOME/task-pad/` 目录。

**可以把当前清单分享给别人吗？**  
可以复制 Markdown 或导出 JSON。导出/导入针对当前选中的范围，不包含其他范围。

## 反馈

- 问题与建议：[GitHub Issues](https://github.com/bluelan-star/dsh-task-pad/issues/new/choose)。提交前请先搜索已有 Issue；Issue 是公开的，需要 GitHub 账号。
- 请勿在 Issue 中粘贴真实任务标题、任务数据文件、工作区路径、Session ID、日志原文、配置或密钥；截图也请先脱敏。
- 安全漏洞请使用 [私密漏洞报告](https://github.com/bluelan-star/dsh-task-pad/security/advisories/new)，不要公开贴出利用细节。详见 [SECURITY.md](SECURITY.md)。

## 开发

仓库没有构建步骤，文件职责如下：

```text
index.js           Host：注册 task_pad 工具和 /task-pad/api，读写本地任务
client.js          Client：右侧栏界面、交互和 9 种界面语言
cordis.patch.yml   插件 bundle 的 Host 入口
package.json       DSH 插件的包清单
test/              Node 内置测试运行器：宿主 API、防原型污染、导入校验、语言回落
```

宿主通过 DSH 的 Web 服务提供接口，客户端使用相对于当前页面的 `/task-pad/api` 路径，不监听自己的端口。本地开发时，把本目录作为本地插件加入 DSH profile，修改文件后重新加载或重启 DSH 即可。

回归测试不依赖第三方包，使用临时 `DSH_HOME`，不会读写真实任务数据。运行：

```powershell
node --test
```

## 许可证

[MIT](LICENSE)
