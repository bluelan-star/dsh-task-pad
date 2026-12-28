/**
 * dsh-task-pad — Client half.
 * Registers a right-sidebar tab through dsh-better-sidebar's `ctx.betterSidebar.registerTab`.
 */
window.__ModuleLoader__.load({
  id: 'dsh-task-pad',
  factory(require) {
    const React = require('react')
    const h = React.createElement
    const API = '/task-pad/api'

    const SCOPES = [
      { id: 'session', label: 'scope.session', hint: 'scope.sessionHint' },
      { id: 'workspace', label: 'scope.workspace', hint: 'scope.workspaceHint' },
      { id: 'global', label: 'scope.global', hint: 'scope.globalHint' },
    ]
    /** Must match the Host: 4 levels in total, a top-level task is level 1. */
    const MAX_DEPTH = 4
    /** Defaults for the timing settings (all milliseconds). */
    const DEFAULT_SETTINGS = {
      pressMs: 150,
      nestHoldMs: 1500,
      nestHintDelayMs: 350,
      agentNoticeMs: 2600,
      agentNoticePermanent: false,
      hoverClearFlash: true,
      eggMs: 2600,
      undoMs: 12000,
      language: 'auto',
    }
    /** Slider definitions for the settings panel. */
    const TIMING_SETTINGS = [
      { key: 'pressMs', label: 'setting.pressMs.label', min: 50, max: 600, step: 10, hint: 'setting.pressMs.hint' },
      { key: 'nestHoldMs', label: 'setting.nestHoldMs.label', min: 300, max: 5000, step: 50, hint: 'setting.nestHoldMs.hint' },
      { key: 'nestHintDelayMs', label: 'setting.nestHintDelayMs.label', min: 0, max: 4950, step: 25, hint: 'setting.nestHintDelayMs.hint' },
      { key: 'agentNoticeMs', label: 'setting.agentNoticeMs.label', min: 500, max: 60000, step: 100, hint: 'setting.agentNoticeMs.hint' },
      { key: 'eggMs', label: 'setting.eggMs.label', min: 500, max: 15000, step: 100, hint: 'setting.eggMs.hint' },
      { key: 'undoMs', label: 'setting.undoMs.label', min: 1000, max: 60000, step: 500, hint: 'setting.undoMs.hint' },
    ]
    const LANGUAGES = [
      { id: 'zh-CN', label: '简体中文' },
      { id: 'zh-TW', label: '繁體中文' },
      { id: 'en', label: 'English' },
      { id: 'ja', label: '日本語' },
      { id: 'ko', label: '한국어' },
      { id: 'es', label: 'Español' },
      { id: 'fr', label: 'Français' },
      { id: 'de', label: 'Deutsch' },
      { id: 'ru', label: 'Русский' },
    ]

    /**
     * UI copy for every supported language. The Simplified Chinese table is the
     * source of truth: a missing key in any other table falls back to it.
     * Placeholders use {name} and are filled by translate().
     */
    const I18N = {
      'zh-CN': {
        'scope.session': '本会话',
        'scope.sessionHint': '只属于当前这个会话',
        'scope.workspace': '本工作区',
        'scope.workspaceHint': '同一个工作目录下的会话共用',
        'scope.global': '全局',
        'scope.globalHint': '所有会话都共用这一份',
        'scope.workspaceLabel': '工作区：{name}',
        'scope.noWorkspace': '当前会话没有工作目录',
        'setting.pressMs.label': '按住拖动判定',
        'setting.pressMs.hint': '按住这么久，或移动 8px，就开始拖动',
        'setting.nestHoldMs.label': '按住不动变为子任务',
        'setting.nestHoldMs.hint': '主任务按住不动多久后，可移入其他主任务',
        'setting.nestHintDelayMs.label': '变为子任务提示延迟',
        'setting.nestHintDelayMs.hint': '按住后多久才显示“变为子任务”提示',
        'setting.agentNoticeMs.label': 'agent 更新通知时长',
        'setting.agentNoticeMs.hint': '超时自动消失；勾选永久后不自动消失',
        'setting.eggMs.label': '本地提示时长',
        'setting.eggMs.hint': '复制、导入等操作反馈的停留时间',
        'setting.undoMs.label': '撤销栏停留时长',
        'setting.undoMs.hint': '删除/清除后底部撤销条多久消失',
        'settings.timing': '时间参数',
        'settings.timingHint': '单位毫秒。点击任意数值可直接输入，回车确认、Esc 取消；拖动判定、变为子任务与提示延迟立即生效，各提示停留时长在下一条生效。',
        'settings.notifications': '通知与悬停',
        'settings.permanent': 'agent 更新通知永久显示（不自动消失）',
        'settings.hover': '悬停时清除高亮',
        'settings.hoverHint': '开启：悬停任一高亮任务或通知框，高亮全清、普通通知关闭；关闭：悬停不清除、改为点击。删除撤销不会丢失（保留在通知右侧或移到下方撤销条）。',
        'settings.resetTiming': '恢复时间默认',
        'settings.resetBehavior': '恢复通知与悬停默认',
        'settings.done': '完成',
        'settings.language': '语言',
        'settings.languageAria': '界面语言',
        'settings.msAria': '{label}（毫秒）',
        'settings.valueTitle': '点击后可直接输入毫秒数',
        'settings.title': '设置',
        'title': '待办',
        'import.title': '导入 JSON（合并到当前清单）',
        'import.aria': '导入待办',
        'copy.title': '复制为 Markdown 清单',
        'copy.aria': '复制为 Markdown',
        'export.title': '导出为 JSON 备份',
        'export.aria': '导出待办',
        'refresh': '刷新',
        'loading': '加载中…',
        'empty.session': '还没有待办。在下面加一条，或者让我帮你加。',
        'empty.workspace': '本工作区还没有待办。',
        'empty.global': '全局还没有待办。',
        'empty.search': '没有匹配「{query}」的待办',
        'done.header': '已完成 · {count}',
        'done.searching': '（搜索中）',
        'clearDone': '清空已完成',
        'clearDoneTitle': '搜索时不会清空全部已完成，请先清空搜索框',
        'add.placeholder': '添加一条待办，回车提交',
        'add.aria': '新待办',
        'add.button': '添加',
        'child.placeholder': '子任务内容，回车提交',
        'child.aria': '新子任务',
        'search.placeholder': '搜索待办标题…',
        'search.aria': '搜索待办',
        'row.collapse': '收起子任务',
        'row.expand': '展开子任务',
        'row.longPressHint': '长按拖动 · 右键标题改名',
        'row.markDone': '点击标记完成',
        'row.unmarkDone': '点击取消完成',
        'row.markDoneAria': '标记完成：{title}',
        'row.unmarkDoneAria': '取消完成：{title}',
        'row.editAria': '编辑标题',
        'row.editTitle': '右键编辑标题 · 长按拖动排序',
        'row.addSub': '添加子任务',
        'row.tooDeep': '不能再往下分啦，会坏掉的！',
        'row.delete': '删除',
        'row.deleteSub': '删除这条子任务',
        'row.deleteTask': '删除这条任务',
        'row.byAgentDone': '由 agent 标记完成',
        'row.byYouDone': '由你标记完成',
        'row.byAgentCreated': '由 agent 创建',
        'row.byYouCreated': '由你创建',
        'drag.into': '移入此主任务',
        'drag.cannot': '不能再塞',
        'drag.ready': '可移入其他主任务',
        'drag.waiting': '按住不动可变为子任务移入其他主任务',
        'drag.warn': '箱中箱已有 {max} 层，不能再塞进其他主任务下',
        'notice.added': '新增 {count} 项：{names}',
        'notice.done': '完成 {count} 项：{names}',
        'notice.reopened': '取消完成 {count} 项：{names}',
        'notice.edited': '修改 {count} 项：{names}',
        'notice.moved': '移动 {count} 项：{names}',
        'notice.removed': '删除 {count} 项：{names}',
        'notice.removedKidsSuffix': '（含 {kids} 个子任务）',
        'notice.agent': 'agent 更新了清单：{parts}',
        'list.sep': '、',
        'list.more': '{list} 等',
        'notice.partsSep': '；',
        'status.deleted': '已删除 {count} 项',
        'status.cleared': '已清除 {count} 项',
        'status.restored': '已恢复 {count} 项',
        'status.copied': '已复制当前清单为 Markdown',
        'status.copyFail': '复制失败：{message}',
        'status.exported': '已导出 {count} 条主任务',
        'status.exportFail': '导出失败：{message}',
        'status.badFormat': '文件格式不对：请用导出的 JSON 文件',
        'status.imported': '已导入 {count} 条',
        'status.importedWithSkipped': '已导入 {count} 条，跳过 {skipped} 条重复/无效',
        'status.importFail': '导入失败：{message}',
        'toast.undoHint': '点“撤销”恢复删除',
        'toast.hoverHint': '鼠标悬停即可关闭',
        'toast.clickHint': '点击即可关闭',
        'undo': '撤销',
        'language.auto': '跟随系统',
        'tab.description': '本会话、本工作区或全局的待办清单：支持子任务，agent 和你都能添加、打勾。',
      },
      'zh-TW': {
        'scope.session': '本會話',
        'scope.sessionHint': '只屬於目前這個會話',
        'scope.workspace': '本工作區',
        'scope.workspaceHint': '同一個工作目錄下的會話共用',
        'scope.global': '全域',
        'scope.globalHint': '所有會話都共用這一份',
        'scope.workspaceLabel': '工作區：{name}',
        'scope.noWorkspace': '目前會話沒有工作目錄',
        'setting.pressMs.label': '按住拖曳判定',
        'setting.pressMs.hint': '按住這麼久，或移動 8px，就開始拖曳',
        'setting.nestHoldMs.label': '按住不動變為子任務',
        'setting.nestHoldMs.hint': '主任務按住不動多久後，可移入其他主任務',
        'setting.nestHintDelayMs.label': '變為子任務提示延遲',
        'setting.nestHintDelayMs.hint': '按住後多久才顯示「變為子任務」提示',
        'setting.agentNoticeMs.label': 'agent 更新通知時長',
        'setting.agentNoticeMs.hint': '逾時自動消失；勾選永久後不自動消失',
        'setting.eggMs.label': '本機提示時長',
        'setting.eggMs.hint': '複製、匯入等操作回饋的停留時間',
        'setting.undoMs.label': '復原列停留時長',
        'setting.undoMs.hint': '刪除/清除後底部復原列多久消失',
        'settings.timing': '時間參數',
        'settings.timingHint': '單位毫秒。點擊任意數值可直接輸入，Enter 確認、Esc 取消；拖曳判定、變為子任務與提示延遲立即生效，各提示停留時長於下一條生效。',
        'settings.notifications': '通知與懸停',
        'settings.permanent': 'agent 更新通知永久顯示（不自動消失）',
        'settings.hover': '懸停時清除高亮',
        'settings.hoverHint': '開啟：懸停任一高亮任務或通知框，高亮全清、一般通知關閉；關閉：懸停不清除、改為點擊。刪除復原不會遺失（保留在通知右側或移到下方復原列）。',
        'settings.resetTiming': '恢復時間預設',
        'settings.resetBehavior': '恢復通知與懸停預設',
        'settings.done': '完成',
        'settings.language': '語言',
        'settings.languageAria': '介面語言',
        'settings.msAria': '{label}（毫秒）',
        'settings.valueTitle': '點擊後可直接輸入毫秒數',
        'settings.title': '設定',
        'title': '待辦',
        'import.title': '匯入 JSON（合併到目前清單）',
        'import.aria': '匯入待辦',
        'copy.title': '複製為 Markdown 清單',
        'copy.aria': '複製為 Markdown',
        'export.title': '匯出為 JSON 備份',
        'export.aria': '匯出待辦',
        'refresh': '重新整理',
        'loading': '載入中…',
        'empty.session': '還沒有待辦。在下面加一條，或者讓我幫你加。',
        'empty.workspace': '本工作區還沒有待辦。',
        'empty.global': '全域還沒有待辦。',
        'empty.search': '沒有符合「{query}」的待辦',
        'done.header': '已完成 · {count}',
        'done.searching': '（搜尋中）',
        'clearDone': '清除已完成',
        'clearDoneTitle': '搜尋時不會清空全部已完成，請先清空搜尋框',
        'add.placeholder': '新增一項待辦，按 Enter 送出',
        'add.aria': '新增待辦',
        'add.button': '新增',
        'child.placeholder': '子任務內容，按 Enter 送出',
        'child.aria': '新增子任務',
        'search.placeholder': '搜尋待辦標題…',
        'search.aria': '搜尋待辦',
        'row.collapse': '收合子任務',
        'row.expand': '展開子任務',
        'row.longPressHint': '長按拖曳 · 右鍵標題改名',
        'row.markDone': '點擊標記完成',
        'row.unmarkDone': '點擊取消完成',
        'row.markDoneAria': '標記完成：{title}',
        'row.unmarkDoneAria': '取消完成：{title}',
        'row.editAria': '編輯標題',
        'row.editTitle': '右鍵編輯標題 · 長按拖曳排序',
        'row.addSub': '新增子任務',
        'row.tooDeep': '不能再往下分了，會壞掉的！',
        'row.delete': '刪除',
        'row.deleteSub': '刪除這條子任務',
        'row.deleteTask': '刪除這條任務',
        'row.byAgentDone': '由 agent 標記完成',
        'row.byYouDone': '由你標記完成',
        'row.byAgentCreated': '由 agent 建立',
        'row.byYouCreated': '由你建立',
        'drag.into': '移入此主任務',
        'drag.cannot': '不能再放入',
        'drag.ready': '可移入其他主任務',
        'drag.waiting': '按住不動可變為子任務移入其他主任務',
        'drag.warn': '巢狀已達 {max} 層，不能再放入其他主任務下',
        'notice.added': '新增 {count} 項：{names}',
        'notice.done': '完成 {count} 項：{names}',
        'notice.reopened': '取消完成 {count} 項：{names}',
        'notice.edited': '修改 {count} 項：{names}',
        'notice.moved': '移動 {count} 項：{names}',
        'notice.removed': '刪除 {count} 項：{names}',
        'notice.removedKidsSuffix': '（含 {kids} 個子任務）',
        'notice.agent': 'agent 更新了清單：{parts}',
        'list.sep': '、',
        'list.more': '{list} 等',
        'notice.partsSep': '；',
        'status.deleted': '已刪除 {count} 項',
        'status.cleared': '已清除 {count} 項',
        'status.restored': '已復原 {count} 項',
        'status.copied': '已複製目前清單為 Markdown',
        'status.copyFail': '複製失敗：{message}',
        'status.exported': '已匯出 {count} 條主任務',
        'status.exportFail': '匯出失敗：{message}',
        'status.badFormat': '檔案格式不對：請用匯出的 JSON 檔案',
        'status.imported': '已匯入 {count} 條',
        'status.importedWithSkipped': '已匯入 {count} 條，略過 {skipped} 條重複/無效',
        'status.importFail': '匯入失敗：{message}',
        'toast.undoHint': '點「復原」找回刪除項目',
        'toast.hoverHint': '滑鼠懸停即可關閉',
        'toast.clickHint': '點擊即可關閉',
        'undo': '復原',
        'language.auto': '跟隨系統',
        'tab.description': '本會話、本工作區或全域的待辦清單：支援子任務，agent 和你都能新增、打勾。',
      },
      'en': {
        'scope.session': 'This session',
        'scope.sessionHint': 'Only this session',
        'scope.workspace': 'This workspace',
        'scope.workspaceHint': 'Shared by sessions in the same working directory',
        'scope.global': 'Global',
        'scope.globalHint': 'Shared by all sessions',
        'scope.workspaceLabel': 'Workspace: {name}',
        'scope.noWorkspace': 'This session has no working directory',
        'setting.pressMs.label': 'Drag threshold',
        'setting.pressMs.hint': 'Hold this long, or move 8px, to start dragging',
        'setting.nestHoldMs.label': 'Hold still to nest',
        'setting.nestHoldMs.hint': 'Hold a main task still this long, then drop it into another main task',
        'setting.nestHintDelayMs.label': 'Nest hint delay',
        'setting.nestHintDelayMs.hint': 'How long before the “nest as subtask” hint appears',
        'setting.agentNoticeMs.label': 'Agent notice duration',
        'setting.agentNoticeMs.hint': 'Hides automatically after this time; stays open if “keep agent notices” is on',
        'setting.eggMs.label': 'Local toast duration',
        'setting.eggMs.hint': 'How long copy, import and similar feedback stays visible',
        'setting.undoMs.label': 'Undo bar duration',
        'setting.undoMs.hint': 'How long the undo bar stays after deleting or clearing',
        'settings.timing': 'Timing',
        'settings.timingHint': 'In milliseconds. Click any value to type it: Enter confirms, Esc cancels. Drag threshold, nesting and hint delay apply immediately; notice durations apply from the next notice.',
        'settings.notifications': 'Notifications & hover',
        'settings.permanent': 'Keep agent update notices open (do not auto-hide)',
        'settings.hover': 'Clear highlights on hover',
        'settings.hoverHint': 'On: hovering any highlighted task or a notice clears all highlights and closes ordinary notices. Off: hover does nothing; click to clear. Deletion undo is never lost (it stays on the notice or moves to the undo bar below).',
        'settings.resetTiming': 'Reset timing defaults',
        'settings.resetBehavior': 'Reset notification & hover defaults',
        'settings.done': 'Done',
        'settings.language': 'Language',
        'settings.languageAria': 'Interface language',
        'settings.msAria': '{label} (ms)',
        'settings.valueTitle': 'Click to type a value in milliseconds',
        'settings.title': 'Settings',
        'title': 'To-dos',
        'import.title': 'Import JSON (merge into this list)',
        'import.aria': 'Import to-dos',
        'copy.title': 'Copy as Markdown checklist',
        'copy.aria': 'Copy as Markdown',
        'export.title': 'Export as JSON backup',
        'export.aria': 'Export to-dos',
        'refresh': 'Refresh',
        'loading': 'Loading…',
        'empty.session': 'No to-dos yet. Add one below, or ask me to add one.',
        'empty.workspace': 'No to-dos in this workspace yet.',
        'empty.global': 'No global to-dos yet.',
        'empty.search': 'No to-dos match “{query}”',
        'done.header': 'Completed · {count}',
        'done.searching': ' (searching)',
        'clearDone': 'Clear completed',
        'clearDoneTitle': 'Can’t clear all completed while searching; clear the search box first',
        'add.placeholder': 'Add a to-do and press Enter',
        'add.aria': 'New to-do',
        'add.button': 'Add',
        'child.placeholder': 'Subtask title, press Enter to add',
        'child.aria': 'New subtask',
        'search.placeholder': 'Search to-do titles…',
        'search.aria': 'Search to-dos',
        'row.collapse': 'Collapse subtasks',
        'row.expand': 'Expand subtasks',
        'row.longPressHint': 'Long-press to drag · right-click to rename',
        'row.markDone': 'Mark as done',
        'row.unmarkDone': 'Mark as not done',
        'row.markDoneAria': 'Mark as done: {title}',
        'row.unmarkDoneAria': 'Mark as not done: {title}',
        'row.editAria': 'Edit title',
        'row.editTitle': 'Right-click to edit title · long-press to reorder',
        'row.addSub': 'Add subtask',
        'row.tooDeep': 'No more levels — it would break!',
        'row.delete': 'Delete',
        'row.deleteSub': 'Delete this subtask',
        'row.deleteTask': 'Delete this task',
        'row.byAgentDone': 'Marked done by agent',
        'row.byYouDone': 'Marked done by you',
        'row.byAgentCreated': 'Created by agent',
        'row.byYouCreated': 'Created by you',
        'drag.into': 'Move into this main task',
        'drag.cannot': 'Too deep',
        'drag.ready': 'Can move into another main task',
        'drag.waiting': 'Hold still to nest it under another main task',
        'drag.warn': 'Already {max} levels deep; can’t nest under another main task',
        'notice.added': '{count} added: {names}',
        'notice.done': '{count} completed: {names}',
        'notice.reopened': '{count} reopened: {names}',
        'notice.edited': '{count} edited: {names}',
        'notice.moved': '{count} moved: {names}',
        'notice.removed': '{count} removed: {names}',
        'notice.removedKidsSuffix': ' ({kids} subtasks)',
        'notice.agent': 'Agent updated the list: {parts}',
        'list.sep': ', ',
        'list.more': '{list}, etc.',
        'notice.partsSep': '; ',
        'status.deleted': 'Deleted {count} items',
        'status.cleared': 'Cleared {count} items',
        'status.restored': 'Restored {count} items',
        'status.copied': 'Copied the list as Markdown',
        'status.copyFail': 'Copy failed: {message}',
        'status.exported': 'Exported {count} top-level tasks',
        'status.exportFail': 'Export failed: {message}',
        'status.badFormat': 'Unrecognized file: use an exported JSON file',
        'status.imported': 'Imported {count} tasks',
        'status.importedWithSkipped': 'Imported {count} tasks, skipped {skipped} duplicate/invalid',
        'status.importFail': 'Import failed: {message}',
        'toast.undoHint': 'Click “Undo” to restore the deleted items',
        'toast.hoverHint': 'Hover to dismiss',
        'toast.clickHint': 'Click to dismiss',
        'undo': 'Undo',
        'language.auto': 'Follow system',
        'tab.description': 'To-dos for this session, this workspace or globally: subtasks supported; both you and the agent can add and complete them.',
      },
      'ja': {
        'scope.session': 'このセッション',
        'scope.sessionHint': 'このセッションだけのリスト',
        'scope.workspace': 'このワークスペース',
        'scope.workspaceHint': '同じ作業ディレクトリのセッションで共有',
        'scope.global': 'グローバル',
        'scope.globalHint': 'すべてのセッションで共有',
        'scope.workspaceLabel': 'ワークスペース：{name}',
        'scope.noWorkspace': 'このセッションには作業ディレクトリがありません',
        'setting.pressMs.label': 'ドラッグ開始の長押し時間',
        'setting.pressMs.hint': 'この時間押し続けるか 8px 動かすとドラッグ開始',
        'setting.nestHoldMs.label': '静止でサブタスク化',
        'setting.nestHoldMs.hint': 'メインタスクをこの時間押し続けると、他のメインタスクへ移せます',
        'setting.nestHintDelayMs.label': 'サブタスク化ヒントの遅延',
        'setting.nestHintDelayMs.hint': '押し続けてから「サブタスク化」ヒントを出すまでの時間',
        'setting.agentNoticeMs.label': 'agent 更新通知の表示時間',
        'setting.agentNoticeMs.hint': '時間経過で自動的に消えます。「通知を常に表示」を ON にすると消えません',
        'setting.eggMs.label': 'ローカル通知の表示時間',
        'setting.eggMs.hint': 'コピーやインポートなどのフィードバックを表示する時間',
        'setting.undoMs.label': '元に戻すバーの表示時間',
        'setting.undoMs.hint': '削除・クリア後に元に戻すバーを表示する時間',
        'settings.timing': '時間設定',
        'settings.timingHint': '単位はミリ秒。数値をクリックすると直接入力できます（Enter で確定、Esc でキャンセル）。ドラッグ判定・サブタスク化・ヒント遅延はすぐに反映され、通知の表示時間は次回から反映されます。',
        'settings.notifications': '通知とホバー',
        'settings.permanent': 'agent の更新通知を常に表示（自動で消さない）',
        'settings.hover': 'ホバーでハイライトを消す',
        'settings.hoverHint': 'ON：ハイライトされたタスクや通知にホバーすると、ハイライトをすべて消し、通常の通知を閉じます。OFF：ホバーでは消えず、クリックで消します。削除の元に戻しは失われません（通知の右側、または下の元に戻すバーに残ります）。',
        'settings.resetTiming': '時間設定を初期化',
        'settings.resetBehavior': '通知とホバーを初期化',
        'settings.done': '完了',
        'settings.language': '言語',
        'settings.languageAria': '表示言語',
        'settings.msAria': '{label}（ミリ秒）',
        'settings.valueTitle': 'クリックでミリ秒を直接入力',
        'settings.title': '設定',
        'title': 'ToDo',
        'import.title': 'JSON をインポート（現在のリストに統合）',
        'import.aria': 'ToDo をインポート',
        'copy.title': 'Markdown チェックリストとしてコピー',
        'copy.aria': 'Markdown としてコピー',
        'export.title': 'JSON バックアップとしてエクスポート',
        'export.aria': 'ToDo をエクスポート',
        'refresh': '更新',
        'loading': '読み込み中…',
        'empty.session': 'ToDo はまだありません。下に入力するか、私に追加を頼んでください。',
        'empty.workspace': 'このワークスペースにはまだ ToDo がありません。',
        'empty.global': 'グローバルにはまだ ToDo がありません。',
        'empty.search': '「{query}」に一致する ToDo はありません',
        'done.header': '完了 · {count}',
        'done.searching': '（検索中）',
        'clearDone': '完了をクリア',
        'clearDoneTitle': '検索中は完了項目をすべてクリアできません。検索ボックスを空にしてください',
        'add.placeholder': 'ToDo を追加して Enter で確定',
        'add.aria': '新しい ToDo',
        'add.button': '追加',
        'child.placeholder': 'サブタスクの内容、Enter で追加',
        'child.aria': '新しいサブタスク',
        'search.placeholder': 'ToDo のタイトルを検索…',
        'search.aria': 'ToDo を検索',
        'row.collapse': 'サブタスクを折りたたむ',
        'row.expand': 'サブタスクを展開',
        'row.longPressHint': '長押しでドラッグ · 右クリックで名前変更',
        'row.markDone': 'クリックで完了',
        'row.unmarkDone': 'クリックで未完了に戻す',
        'row.markDoneAria': '完了にする：{title}',
        'row.unmarkDoneAria': '未完了に戻す：{title}',
        'row.editAria': 'タイトルを編集',
        'row.editTitle': '右クリックでタイトル編集 · 長押しで並べ替え',
        'row.addSub': 'サブタスクを追加',
        'row.tooDeep': 'これ以上階層を増やすと壊れちゃう！',
        'row.delete': '削除',
        'row.deleteSub': 'このサブタスクを削除',
        'row.deleteTask': 'このタスクを削除',
        'row.byAgentDone': 'agent が完了にしました',
        'row.byYouDone': '自分が完了にしました',
        'row.byAgentCreated': 'agent が作成',
        'row.byYouCreated': '自分が作成',
        'drag.into': 'このメインタスクへ移動',
        'drag.cannot': 'これ以上入れられません',
        'drag.ready': '他のメインタスクへ移動可能',
        'drag.waiting': '押し続けるとサブタスク化して他のメインタスクへ移動',
        'drag.warn': '入れ子は既に {max} 階層です。これ以上他のメインタスクの下へは入れられません',
        'notice.added': '{count} 件追加：{names}',
        'notice.done': '{count} 件完了：{names}',
        'notice.reopened': '{count} 件完了を取り消し：{names}',
        'notice.edited': '{count} 件変更：{names}',
        'notice.moved': '{count} 件移動：{names}',
        'notice.removed': '{count} 件削除：{names}',
        'notice.removedKidsSuffix': '（サブタスク {kids} 件を含む）',
        'notice.agent': 'agent がリストを更新：{parts}',
        'list.sep': '、',
        'list.more': '{list} など',
        'notice.partsSep': '；',
        'status.deleted': '{count} 件削除しました',
        'status.cleared': '{count} 件クリアしました',
        'status.restored': '{count} 件元に戻しました',
        'status.copied': 'リストを Markdown としてコピーしました',
        'status.copyFail': 'コピーに失敗：{message}',
        'status.exported': 'メインタスク {count} 件をエクスポートしました',
        'status.exportFail': 'エクスポートに失敗：{message}',
        'status.badFormat': 'ファイル形式が正しくありません。エクスポートした JSON を選んでください',
        'status.imported': '{count} 件インポートしました',
        'status.importedWithSkipped': '{count} 件インポートしました（重複/無効 {skipped} 件をスキップ）',
        'status.importFail': 'インポートに失敗：{message}',
        'toast.undoHint': '「元に戻す」で削除を復元',
        'toast.hoverHint': 'ホバーで閉じる',
        'toast.clickHint': 'クリックで閉じる',
        'undo': '元に戻す',
        'language.auto': 'システムに合わせる',
        'tab.description': 'このセッション・ワークスペース・グローバルの ToDo リスト。サブタスク対応で、agent もあなたも追加・完了できます。',
      },
      'ko': {
        'scope.session': '이 세션',
        'scope.sessionHint': '이 세션에서만 보임',
        'scope.workspace': '이 작업 공간',
        'scope.workspaceHint': '같은 작업 디렉터리를 쓰는 세션과 공유',
        'scope.global': '전역',
        'scope.globalHint': '모든 세션과 공유',
        'scope.workspaceLabel': '작업 공간: {name}',
        'scope.noWorkspace': '이 세션에는 작업 디렉터리가 없습니다',
        'setting.pressMs.label': '길게 눌러 드래그 시작',
        'setting.pressMs.hint': '이 시간 동안 누르거나 8px 움직이면 드래그 시작',
        'setting.nestHoldMs.label': '가만히 눌러 하위 작업으로',
        'setting.nestHoldMs.hint': '기본 작업을 이 시간 동안 가만히 누르면 다른 기본 작업으로 옮길 수 있음',
        'setting.nestHintDelayMs.label': '하위 작업 안내 지연',
        'setting.nestHintDelayMs.hint': '누른 뒤 “하위 작업으로” 안내가 뜨기까지의 시간',
        'setting.agentNoticeMs.label': 'agent 업데이트 알림 표시 시간',
        'setting.agentNoticeMs.hint': '시간이 지나면 자동으로 사라짐. “항상 표시”를 켜면 사라지지 않음',
        'setting.eggMs.label': '로컬 알림 표시 시간',
        'setting.eggMs.hint': '복사, 가져오기 등 피드백이 머무는 시간',
        'setting.undoMs.label': '되돌리기 바 표시 시간',
        'setting.undoMs.hint': '삭제/지우기 후 하단 되돌리기 바가 사라지기까지의 시간',
        'settings.timing': '시간 설정',
        'settings.timingHint': '단위는 밀리초입니다. 숫자를 클릭해 직접 입력할 수 있습니다(Enter 확인, Esc 취소). 드래그 기준·하위 작업·안내 지연은 즉시, 알림 표시 시간은 다음 알림부터 적용됩니다.',
        'settings.notifications': '알림 및 호버',
        'settings.permanent': 'agent 업데이트 알림을 항상 표시(자동으로 사라지지 않음)',
        'settings.hover': '호버 시 강조 표시 지우기',
        'settings.hoverHint': '켜짐: 강조된 작업이나 알림에 호버하면 강조가 모두 지워지고 일반 알림이 닫힙니다. 꺼짐: 호버해도 지워지지 않고 클릭해야 지워집니다. 삭제 되돌리기는 사라지지 않습니다(알림 오른쪽 또는 아래 되돌리기 바에 남음).',
        'settings.resetTiming': '시간 설정 기본값 복원',
        'settings.resetBehavior': '알림·호버 기본값 복원',
        'settings.done': '완료',
        'settings.language': '언어',
        'settings.languageAria': '인터페이스 언어',
        'settings.msAria': '{label}(밀리초)',
        'settings.valueTitle': '클릭해 밀리초 직접 입력',
        'settings.title': '설정',
        'title': '할 일',
        'import.title': 'JSON 가져오기(현재 목록에 병합)',
        'import.aria': '할 일 가져오기',
        'copy.title': 'Markdown 체크리스트로 복사',
        'copy.aria': 'Markdown으로 복사',
        'export.title': 'JSON 백업으로 내보내기',
        'export.aria': '할 일 내보내기',
        'refresh': '새로고침',
        'loading': '불러오는 중…',
        'empty.session': '아직 할 일이 없습니다. 아래에 추가하거나 저에게 추가를 요청하세요.',
        'empty.workspace': '이 작업 공간에는 아직 할 일이 없습니다.',
        'empty.global': '전역에는 아직 할 일이 없습니다.',
        'empty.search': '“{query}”과 일치하는 할 일이 없습니다',
        'done.header': '완료됨 · {count}',
        'done.searching': ' (검색 중)',
        'clearDone': '완료 항목 지우기',
        'clearDoneTitle': '검색 중에는 완료 항목을 모두 지울 수 없습니다. 먼저 검색어를 지우세요',
        'add.placeholder': '할 일을 추가하고 Enter로 제출',
        'add.aria': '새 할 일',
        'add.button': '추가',
        'child.placeholder': '하위 작업 내용, Enter로 제출',
        'child.aria': '새 하위 작업',
        'search.placeholder': '할 일 제목 검색…',
        'search.aria': '할 일 검색',
        'row.collapse': '하위 작업 접기',
        'row.expand': '하위 작업 펼치기',
        'row.longPressHint': '길게 눌러 드래그 · 오른쪽 클릭으로 이름 변경',
        'row.markDone': '클릭하여 완료',
        'row.unmarkDone': '클릭하여 완료 해제',
        'row.markDoneAria': '완료로 표시: {title}',
        'row.unmarkDoneAria': '완료 해제: {title}',
        'row.editAria': '제목 편집',
        'row.editTitle': '오른쪽 클릭으로 제목 편집 · 길게 눌러 순서 변경',
        'row.addSub': '하위 작업 추가',
        'row.tooDeep': '더 이상 나눌 수 없어요. 망가져요!',
        'row.delete': '삭제',
        'row.deleteSub': '이 하위 작업 삭제',
        'row.deleteTask': '이 작업 삭제',
        'row.byAgentDone': 'agent가 완료로 표시',
        'row.byYouDone': '내가 완료로 표시',
        'row.byAgentCreated': 'agent가 생성',
        'row.byYouCreated': '내가 생성',
        'drag.into': '이 기본 작업으로 이동',
        'drag.cannot': '더 이상 넣을 수 없음',
        'drag.ready': '다른 기본 작업으로 이동 가능',
        'drag.waiting': '누르고 있으면 하위 작업으로 전환되어 다른 기본 작업으로 이동',
        'drag.warn': '이미 {max}단계 중첩됨. 다른 기본 작업 아래로 더 넣을 수 없음',
        'notice.added': '{count}개 추가: {names}',
        'notice.done': '{count}개 완료: {names}',
        'notice.reopened': '{count}개 완료 취소: {names}',
        'notice.edited': '{count}개 수정: {names}',
        'notice.moved': '{count}개 이동: {names}',
        'notice.removed': '{count}개 삭제: {names}',
        'notice.removedKidsSuffix': ' (하위 작업 {kids}개 포함)',
        'notice.agent': 'agent가 목록을 업데이트: {parts}',
        'list.sep': ', ',
        'list.more': '{list} 등',
        'notice.partsSep': '; ',
        'status.deleted': '{count}개 삭제됨',
        'status.cleared': '{count}개 지워짐',
        'status.restored': '{count}개 복원됨',
        'status.copied': '목록을 Markdown으로 복사했습니다',
        'status.copyFail': '복사 실패: {message}',
        'status.exported': '기본 작업 {count}개 내보냄',
        'status.exportFail': '내보내기 실패: {message}',
        'status.badFormat': '파일 형식이 잘못되었습니다. 내보낸 JSON 파일을 사용하세요',
        'status.imported': '{count}개 가져옴',
        'status.importedWithSkipped': '{count}개 가져옴, 중복/무효 {skipped}개 건너뜀',
        'status.importFail': '가져오기 실패: {message}',
        'toast.undoHint': '“되돌리기”로 삭제 복원',
        'toast.hoverHint': '호버하면 닫힘',
        'toast.clickHint': '클릭하면 닫힘',
        'undo': '되돌리기',
        'language.auto': '시스템 설정 따르기',
        'tab.description': '이 세션·작업 공간·전역의 할 일 목록. 하위 작업을 지원하며 agent와 사용자 모두 추가하고 완료할 수 있습니다.',
      },
      'es': {
        'scope.session': 'Esta sesión',
        'scope.sessionHint': 'Solo esta sesión',
        'scope.workspace': 'Este espacio de trabajo',
        'scope.workspaceHint': 'Compartido por las sesiones de la misma carpeta de trabajo',
        'scope.global': 'Global',
        'scope.globalHint': 'Compartido por todas las sesiones',
        'scope.workspaceLabel': 'Espacio de trabajo: {name}',
        'scope.noWorkspace': 'Esta sesión no tiene carpeta de trabajo',
        'setting.pressMs.label': 'Umbral de arrastre',
        'setting.pressMs.hint': 'Mantén pulsado este tiempo o muévete 8 px para empezar a arrastrar',
        'setting.nestHoldMs.label': 'Mantener para anidar',
        'setting.nestHoldMs.hint': 'Mantén pulsada una tarea principal este tiempo para moverla dentro de otra',
        'setting.nestHintDelayMs.label': 'Retraso del aviso de anidar',
        'setting.nestHintDelayMs.hint': 'Tiempo hasta que aparece el aviso «anidar como subtarea»',
        'setting.agentNoticeMs.label': 'Duración del aviso del agent',
        'setting.agentNoticeMs.hint': 'Se oculta solo; con «avisos siempre visibles» no se oculta',
        'setting.eggMs.label': 'Duración del aviso local',
        'setting.eggMs.hint': 'Tiempo que permanece la respuesta de copiar, importar, etc.',
        'setting.undoMs.label': 'Duración de la barra de deshacer',
        'setting.undoMs.hint': 'Tiempo que queda la barra de deshacer tras borrar o limpiar',
        'settings.timing': 'Tiempo',
        'settings.timingHint': 'En milisegundos. Haz clic en cualquier valor para escribirlo: Enter confirma y Esc cancela. El umbral de arrastre, el anidado y el retraso del aviso se aplican al momento; la duración de los avisos se aplica desde el siguiente.',
        'settings.notifications': 'Avisos y cursor',
        'settings.permanent': 'Mantener los avisos del agent siempre visibles (no ocultar solos)',
        'settings.hover': 'Quitar el resaltado al pasar el cursor',
        'settings.hoverHint': 'Activado: al pasar el cursor por una tarea resaltada o un aviso se quitan todos los resaltados y se cierran los avisos normales. Desactivado: el cursor no hace nada y hay que hacer clic. Deshacer un borrado nunca se pierde (queda en el aviso o pasa a la barra inferior).',
        'settings.resetTiming': 'Restablecer tiempos',
        'settings.resetBehavior': 'Restablecer avisos y cursor',
        'settings.done': 'Listo',
        'settings.language': 'Idioma',
        'settings.languageAria': 'Idioma de la interfaz',
        'settings.msAria': '{label} (ms)',
        'settings.valueTitle': 'Haz clic para escribir los milisegundos',
        'settings.title': 'Ajustes',
        'title': 'Tareas',
        'import.title': 'Importar JSON (combinar con esta lista)',
        'import.aria': 'Importar tareas',
        'copy.title': 'Copiar como lista Markdown',
        'copy.aria': 'Copiar como Markdown',
        'export.title': 'Exportar como copia JSON',
        'export.aria': 'Exportar tareas',
        'refresh': 'Actualizar',
        'loading': 'Cargando…',
        'empty.session': 'Aún no hay tareas. Añade una abajo o pídeme que la añada.',
        'empty.workspace': 'Aún no hay tareas en este espacio de trabajo.',
        'empty.global': 'Aún no hay tareas globales.',
        'empty.search': 'No hay tareas que coincidan con «{query}»',
        'done.header': 'Completadas · {count}',
        'done.searching': ' (en búsqueda)',
        'clearDone': 'Borrar completadas',
        'clearDoneTitle': 'No se pueden borrar todas las completadas durante una búsqueda; vacía antes el buscador',
        'add.placeholder': 'Añade una tarea y pulsa Enter',
        'add.aria': 'Nueva tarea',
        'add.button': 'Añadir',
        'child.placeholder': 'Contenido de la subtarea; pulsa Enter',
        'child.aria': 'Nueva subtarea',
        'search.placeholder': 'Buscar títulos de tareas…',
        'search.aria': 'Buscar tareas',
        'row.collapse': 'Contraer subtareas',
        'row.expand': 'Desplegar subtareas',
        'row.longPressHint': 'Mantén pulsado para arrastrar · clic derecho para renombrar',
        'row.markDone': 'Marcar como completada',
        'row.unmarkDone': 'Marcar como pendiente',
        'row.markDoneAria': 'Marcar como completada: {title}',
        'row.unmarkDoneAria': 'Marcar como pendiente: {title}',
        'row.editAria': 'Editar título',
        'row.editTitle': 'Clic derecho para editar el título · mantener pulsado para ordenar',
        'row.addSub': 'Añadir subtarea',
        'row.tooDeep': '¡No se puede bajar más, se rompería!',
        'row.delete': 'Eliminar',
        'row.deleteSub': 'Eliminar esta subtarea',
        'row.deleteTask': 'Eliminar esta tarea',
        'row.byAgentDone': 'Completada por el agent',
        'row.byYouDone': 'Completada por ti',
        'row.byAgentCreated': 'Creada por el agent',
        'row.byYouCreated': 'Creada por ti',
        'drag.into': 'Mover a esta tarea principal',
        'drag.cannot': 'No cabe más',
        'drag.ready': 'Se puede mover a otra tarea principal',
        'drag.waiting': 'Mantén pulsado para anidarla en otra tarea principal',
        'drag.warn': 'Ya tiene {max} niveles; no se puede anidar en otra tarea principal',
        'notice.added': '{count} añadidas: {names}',
        'notice.done': '{count} completadas: {names}',
        'notice.reopened': '{count} reabiertas: {names}',
        'notice.edited': '{count} editadas: {names}',
        'notice.moved': '{count} movidas: {names}',
        'notice.removed': '{count} eliminadas: {names}',
        'notice.removedKidsSuffix': ' ({kids} subtareas)',
        'notice.agent': 'El agent actualizó la lista: {parts}',
        'list.sep': ', ',
        'list.more': '{list}, etc.',
        'notice.partsSep': '; ',
        'status.deleted': '{count} elementos eliminados',
        'status.cleared': '{count} elementos borrados',
        'status.restored': '{count} elementos restaurados',
        'status.copied': 'Lista copiada como Markdown',
        'status.copyFail': 'Error al copiar: {message}',
        'status.exported': '{count} tareas principales exportadas',
        'status.exportFail': 'Error al exportar: {message}',
        'status.badFormat': 'Formato incorrecto: usa un archivo JSON exportado',
        'status.imported': '{count} tareas importadas',
        'status.importedWithSkipped': '{count} tareas importadas; se omitieron {skipped} duplicadas/no válidas',
        'status.importFail': 'Error al importar: {message}',
        'toast.undoHint': 'Haz clic en «Deshacer» para recuperar',
        'toast.hoverHint': 'Pasa el cursor para cerrar',
        'toast.clickHint': 'Haz clic para cerrar',
        'undo': 'Deshacer',
        'language.auto': 'Seguir el sistema',
        'tab.description': 'Tareas de esta sesión, este espacio de trabajo o globales: admite subtareas; tanto el agent como tú podéis añadir y completar.',
      },
      'fr': {
        'scope.session': 'Cette session',
        'scope.sessionHint': 'Uniquement cette session',
        'scope.workspace': 'Cet espace de travail',
        'scope.workspaceHint': 'Partagé par les sessions du même dossier de travail',
        'scope.global': 'Global',
        'scope.globalHint': 'Partagé par toutes les sessions',
        'scope.workspaceLabel': 'Espace de travail : {name}',
        'scope.noWorkspace': 'Cette session n’a pas de dossier de travail',
        'setting.pressMs.label': 'Seuil de glisser-déposer',
        'setting.pressMs.hint': 'Maintenez aussi longtemps, ou déplacez de 8 px, pour commencer à glisser',
        'setting.nestHoldMs.label': 'Maintenir pour imbriquer',
        'setting.nestHoldMs.hint': 'Maintenez une tâche principale immobile aussi longtemps pour la déposer dans une autre',
        'setting.nestHintDelayMs.label': 'Délai de l’indice d’imbrication',
        'setting.nestHintDelayMs.hint': 'Délai avant l’affichage de l’indice « imbriquer comme sous-tâche »',
        'setting.agentNoticeMs.label': 'Durée des notifications de l’agent',
        'setting.agentNoticeMs.hint': 'Disparition automatique ; cochez « toujours visible » pour les garder',
        'setting.eggMs.label': 'Durée du message local',
        'setting.eggMs.hint': 'Durée d’affichage des retours de copie, import, etc.',
        'setting.undoMs.label': 'Durée de la barre d’annulation',
        'setting.undoMs.hint': 'Durée d’affichage de la barre d’annulation après suppression ou nettoyage',
        'settings.timing': 'Durée',
        'settings.timingHint': 'En millisecondes. Cliquez sur une valeur pour la saisir : Entrée valide, Échap annule. Le seuil de glisser, l’imbrication et le délai d’indice s’appliquent immédiatement ; la durée des notifications s’applique à partir de la suivante.',
        'settings.notifications': 'Notifications et survol',
        'settings.permanent': 'Garder les notifications de l’agent affichées (sans disparition automatique)',
        'settings.hover': 'Effacer les surbrillances au survol',
        'settings.hoverHint': 'Activé : survoler une tâche surlignée ou une notification efface toutes les surbrillances et ferme les notifications ordinaires. Désactivé : le survol ne fait rien, il faut cliquer. L’annulation d’une suppression n’est jamais perdue (elle reste sur la notification ou passe dans la barre du bas).',
        'settings.resetTiming': 'Réinitialiser les durées',
        'settings.resetBehavior': 'Réinitialiser notifications et survol',
        'settings.done': 'Terminé',
        'settings.language': 'Langue',
        'settings.languageAria': 'Langue de l’interface',
        'settings.msAria': '{label} (ms)',
        'settings.valueTitle': 'Cliquez pour saisir en millisecondes',
        'settings.title': 'Paramètres',
        'title': 'À faire',
        'import.title': 'Importer un JSON (fusionner dans cette liste)',
        'import.aria': 'Importer les tâches',
        'copy.title': 'Copier comme liste Markdown',
        'copy.aria': 'Copier en Markdown',
        'export.title': 'Exporter comme sauvegarde JSON',
        'export.aria': 'Exporter les tâches',
        'refresh': 'Actualiser',
        'loading': 'Chargement…',
        'empty.session': 'Aucune tâche pour l’instant. Ajoutez-en une ci-dessous ou demandez-moi de le faire.',
        'empty.workspace': 'Aucune tâche dans cet espace de travail pour l’instant.',
        'empty.global': 'Aucune tâche globale pour l’instant.',
        'empty.search': 'Aucune tâche ne correspond à « {query} »',
        'done.header': 'Terminées · {count}',
        'done.searching': ' (recherche en cours)',
        'clearDone': 'Effacer les terminées',
        'clearDoneTitle': 'Impossible de tout effacer pendant une recherche ; videz d’abord le champ de recherche',
        'add.placeholder': 'Ajoutez une tâche puis validez avec Entrée',
        'add.aria': 'Nouvelle tâche',
        'add.button': 'Ajouter',
        'child.placeholder': 'Contenu de la sous-tâche, puis Entrée',
        'child.aria': 'Nouvelle sous-tâche',
        'search.placeholder': 'Rechercher les titres des tâches…',
        'search.aria': 'Rechercher les tâches',
        'row.collapse': 'Replier les sous-tâches',
        'row.expand': 'Déplier les sous-tâches',
        'row.longPressHint': 'Appui long pour glisser · clic droit pour renommer',
        'row.markDone': 'Marquer comme terminée',
        'row.unmarkDone': 'Marquer comme non terminée',
        'row.markDoneAria': 'Marquer comme terminée : {title}',
        'row.unmarkDoneAria': 'Marquer comme non terminée : {title}',
        'row.editAria': 'Modifier le titre',
        'row.editTitle': 'Clic droit pour modifier le titre · appui long pour réorganiser',
        'row.addSub': 'Ajouter une sous-tâche',
        'row.tooDeep': 'Impossible de descendre encore, ça casserait !',
        'row.delete': 'Supprimer',
        'row.deleteSub': 'Supprimer cette sous-tâche',
        'row.deleteTask': 'Supprimer cette tâche',
        'row.byAgentDone': 'Terminée par l’agent',
        'row.byYouDone': 'Terminée par vous',
        'row.byAgentCreated': 'Créée par l’agent',
        'row.byYouCreated': 'Créée par vous',
        'drag.into': 'Déplacer dans cette tâche principale',
        'drag.cannot': 'Trop profond',
        'drag.ready': 'Peut être déplacée dans une autre tâche principale',
        'drag.waiting': 'Maintenez pour l’imbriquer sous une autre tâche principale',
        'drag.warn': 'Déjà {max} niveaux ; impossible d’imbriquer sous une autre tâche principale',
        'notice.added': '{count} ajoutées : {names}',
        'notice.done': '{count} terminées : {names}',
        'notice.reopened': '{count} rouvertes : {names}',
        'notice.edited': '{count} modifiées : {names}',
        'notice.moved': '{count} déplacées : {names}',
        'notice.removed': '{count} supprimées : {names}',
        'notice.removedKidsSuffix': ' ({kids} sous-tâches)',
        'notice.agent': 'L’agent a mis à jour la liste : {parts}',
        'list.sep': ', ',
        'list.more': '{list}, etc.',
        'notice.partsSep': ' ; ',
        'status.deleted': '{count} éléments supprimés',
        'status.cleared': '{count} éléments effacés',
        'status.restored': '{count} éléments restaurés',
        'status.copied': 'Liste copiée en Markdown',
        'status.copyFail': 'Échec de la copie : {message}',
        'status.exported': '{count} tâches principales exportées',
        'status.exportFail': 'Échec de l’export : {message}',
        'status.badFormat': 'Format incorrect : utilisez un fichier JSON exporté',
        'status.imported': '{count} tâches importées',
        'status.importedWithSkipped': '{count} tâches importées, {skipped} doublons/invalides ignorés',
        'status.importFail': 'Échec de l’import : {message}',
        'toast.undoHint': 'Cliquez sur « Annuler » pour restaurer',
        'toast.hoverHint': 'Survolez pour fermer',
        'toast.clickHint': 'Cliquez pour fermer',
        'undo': 'Annuler',
        'language.auto': 'Suivre le système',
        'tab.description': 'Tâches de cette session, de cet espace de travail ou globales : sous-tâches prises en charge ; l’agent et vous pouvez en ajouter et les cocher.',
      },
      'de': {
        'scope.session': 'Diese Session',
        'scope.sessionHint': 'Nur diese Session',
        'scope.workspace': 'Dieser Arbeitsbereich',
        'scope.workspaceHint': 'Gemeinsam für Sessions im selben Arbeitsordner',
        'scope.global': 'Global',
        'scope.globalHint': 'Von allen Sessions gemeinsam genutzt',
        'scope.workspaceLabel': 'Arbeitsbereich: {name}',
        'scope.noWorkspace': 'Diese Session hat keinen Arbeitsordner',
        'setting.pressMs.label': 'Zieh-Schwelle',
        'setting.pressMs.hint': 'So lange halten oder 8 px bewegen, um das Ziehen zu starten',
        'setting.nestHoldMs.label': 'Stillhalten zum Verschachteln',
        'setting.nestHoldMs.hint': 'Hauptaufgabe so lange still halten, dann in eine andere Hauptaufgabe ziehen',
        'setting.nestHintDelayMs.label': 'Verzögerung des Verschachtelungshinweises',
        'setting.nestHintDelayMs.hint': 'Wie lange es dauert, bis der Hinweis „Als Unteraufgabe“ erscheint',
        'setting.agentNoticeMs.label': 'Anzeigedauer der Agent-Hinweise',
        'setting.agentNoticeMs.hint': 'Verschwindet automatisch; mit „dauerhaft anzeigen“ bleibt er stehen',
        'setting.eggMs.label': 'Dauer lokaler Meldungen',
        'setting.eggMs.hint': 'Wie lange Feedback zu Kopieren, Importieren usw. sichtbar bleibt',
        'setting.undoMs.label': 'Dauer der Rückgängig-Leiste',
        'setting.undoMs.hint': 'Wie lange die Rückgängig-Leiste nach Löschen/Leeren bleibt',
        'settings.timing': 'Zeiten',
        'settings.timingHint': 'In Millisekunden. Klicken Sie auf einen Wert, um ihn einzugeben: Enter bestätigt, Esc bricht ab. Zieh-Schwelle, Verschachteln und Hinweisverzögerung wirken sofort; Anzeigedauern gelten ab dem nächsten Hinweis.',
        'settings.notifications': 'Hinweise & Hover',
        'settings.permanent': 'Agent-Hinweise dauerhaft anzeigen (nicht automatisch ausblenden)',
        'settings.hover': 'Hervorhebungen beim Hover löschen',
        'settings.hoverHint': 'An: Über einer hervorgehobenen Aufgabe oder einem Hinweis zu schweben löscht alle Hervorhebungen und schließt normale Hinweise. Aus: Hover bewirkt nichts, Klick nötig. Das Rückgängigmachen von Löschungen bleibt erhalten (am Hinweis oder in der Leiste unten).',
        'settings.resetTiming': 'Zeiten zurücksetzen',
        'settings.resetBehavior': 'Hinweise & Hover zurücksetzen',
        'settings.done': 'Fertig',
        'settings.language': 'Sprache',
        'settings.languageAria': 'Oberflächensprache',
        'settings.msAria': '{label} (ms)',
        'settings.valueTitle': 'Klicken, um Millisekunden einzugeben',
        'settings.title': 'Einstellungen',
        'title': 'Aufgaben',
        'import.title': 'JSON importieren (in diese Liste zusammenführen)',
        'import.aria': 'Aufgaben importieren',
        'copy.title': 'Als Markdown-Checkliste kopieren',
        'copy.aria': 'Als Markdown kopieren',
        'export.title': 'Als JSON-Backup exportieren',
        'export.aria': 'Aufgaben exportieren',
        'refresh': 'Aktualisieren',
        'loading': 'Lädt…',
        'empty.session': 'Noch keine Aufgaben. Fügen Sie unten eine hinzu oder bitten Sie mich darum.',
        'empty.workspace': 'In diesem Arbeitsbereich gibt es noch keine Aufgaben.',
        'empty.global': 'Es gibt noch keine globalen Aufgaben.',
        'empty.search': 'Keine Aufgaben passen zu „{query}“',
        'done.header': 'Erledigt · {count}',
        'done.searching': ' (Suche läuft)',
        'clearDone': 'Erledigte löschen',
        'clearDoneTitle': 'Während der Suche lassen sich nicht alle erledigten Aufgaben löschen; leeren Sie zuerst das Suchfeld',
        'add.placeholder': 'Aufgabe hinzufügen und mit Enter bestätigen',
        'add.aria': 'Neue Aufgabe',
        'add.button': 'Hinzufügen',
        'child.placeholder': 'Inhalt der Unteraufgabe, Enter zum Hinzufügen',
        'child.aria': 'Neue Unteraufgabe',
        'search.placeholder': 'Aufgabentitel durchsuchen…',
        'search.aria': 'Aufgaben durchsuchen',
        'row.collapse': 'Unteraufgaben einklappen',
        'row.expand': 'Unteraufgaben ausklappen',
        'row.longPressHint': 'Lange drücken zum Ziehen · Rechtsklick zum Umbenennen',
        'row.markDone': 'Als erledigt markieren',
        'row.unmarkDone': 'Als offen markieren',
        'row.markDoneAria': 'Als erledigt markieren: {title}',
        'row.unmarkDoneAria': 'Als offen markieren: {title}',
        'row.editAria': 'Titel bearbeiten',
        'row.editTitle': 'Rechtsklick zum Bearbeiten · lange drücken zum Sortieren',
        'row.addSub': 'Unteraufgabe hinzufügen',
        'row.tooDeep': 'Nicht noch tiefer – das bricht!',
        'row.delete': 'Löschen',
        'row.deleteSub': 'Diese Unteraufgabe löschen',
        'row.deleteTask': 'Diese Aufgabe löschen',
        'row.byAgentDone': 'Vom Agent als erledigt markiert',
        'row.byYouDone': 'Von Ihnen als erledigt markiert',
        'row.byAgentCreated': 'Vom Agent erstellt',
        'row.byYouCreated': 'Von Ihnen erstellt',
        'drag.into': 'In diese Hauptaufgabe verschieben',
        'drag.cannot': 'Zu tief',
        'drag.ready': 'Kann in eine andere Hauptaufgabe verschoben werden',
        'drag.waiting': 'Stillhalten, um sie als Unteraufgabe in eine andere Hauptaufgabe zu verschieben',
        'drag.warn': 'Bereits {max} Ebenen tief; weiter verschachteln nicht möglich',
        'notice.added': '{count} hinzugefügt: {names}',
        'notice.done': '{count} erledigt: {names}',
        'notice.reopened': '{count} wieder geöffnet: {names}',
        'notice.edited': '{count} bearbeitet: {names}',
        'notice.moved': '{count} verschoben: {names}',
        'notice.removed': '{count} gelöscht: {names}',
        'notice.removedKidsSuffix': ' ({kids} Unteraufgaben)',
        'notice.agent': 'Der Agent hat die Liste aktualisiert: {parts}',
        'list.sep': ', ',
        'list.more': '{list}, usw.',
        'notice.partsSep': '; ',
        'status.deleted': '{count} Einträge gelöscht',
        'status.cleared': '{count} Einträge geleert',
        'status.restored': '{count} Einträge wiederhergestellt',
        'status.copied': 'Liste als Markdown kopiert',
        'status.copyFail': 'Kopieren fehlgeschlagen: {message}',
        'status.exported': '{count} Hauptaufgaben exportiert',
        'status.exportFail': 'Exportieren fehlgeschlagen: {message}',
        'status.badFormat': 'Falsches Dateiformat: Bitte eine exportierte JSON-Datei verwenden',
        'status.imported': '{count} Aufgaben importiert',
        'status.importedWithSkipped': '{count} Aufgaben importiert, {skipped} doppelte/ungültige übersprungen',
        'status.importFail': 'Importieren fehlgeschlagen: {message}',
        'toast.undoHint': 'Zum Wiederherstellen „Rückgängig“ klicken',
        'toast.hoverHint': 'Zum Schließen darüberfahren',
        'toast.clickHint': 'Zum Schließen klicken',
        'undo': 'Rückgängig',
        'language.auto': 'System folgen',
        'tab.description': 'Aufgaben für diese Session, diesen Arbeitsbereich oder global: Unteraufgaben werden unterstützt; sowohl der Agent als auch Sie können welche hinzufügen und abhaken.',
      },
      'ru': {
        'scope.session': 'Эта сессия',
        'scope.sessionHint': 'Только для этой сессии',
        'scope.workspace': 'Эта рабочая область',
        'scope.workspaceHint': 'Список общий для сессий в одном рабочем каталоге',
        'scope.global': 'Глобально',
        'scope.globalHint': 'Список общий для всех сессий',
        'scope.workspaceLabel': 'Рабочая область: {name}',
        'scope.noWorkspace': 'У этой сессии нет рабочего каталога',
        'setting.pressMs.label': 'Порог перетаскивания',
        'setting.pressMs.hint': 'Удерживайте столько времени или сдвиньте на 8 px, чтобы начать перетаскивание',
        'setting.nestHoldMs.label': 'Удержание, чтобы сделать подзадачей',
        'setting.nestHoldMs.hint': 'Удерживайте основную задачу неподвижно столько времени, после чего её можно перетащить в другую основную задачу',
        'setting.nestHintDelayMs.label': 'Задержка подсказки «сделать подзадачей»',
        'setting.nestHintDelayMs.hint': 'Через сколько после удержания появится подсказка «сделать подзадачей»',
        'setting.agentNoticeMs.label': 'Длительность уведомления агента',
        'setting.agentNoticeMs.hint': 'Скрывается автоматически; при включённом «показывать всегда» не исчезает',
        'setting.eggMs.label': 'Длительность локального сообщения',
        'setting.eggMs.hint': 'Сколько времени показывается результат копирования, импорта и других действий',
        'setting.undoMs.label': 'Длительность панели отмены',
        'setting.undoMs.hint': 'Сколько времени после удаления или очистки видна панель отмены внизу',
        'settings.timing': 'Время',
        'settings.timingHint': 'В миллисекундах. Нажмите на любое значение, чтобы ввести его вручную: Enter — подтвердить, Esc — отменить; порог перетаскивания, создание подзадачи и задержка подсказки применяются сразу, длительность уведомлений — со следующего.',
        'settings.notifications': 'Уведомления и наведение',
        'settings.permanent': 'Показывать уведомления агента постоянно (не скрывать автоматически)',
        'settings.hover': 'Снимать подсветку при наведении',
        'settings.hoverHint': 'Вкл.: при наведении на подсвеченную задачу или уведомление вся подсветка снимается, обычные уведомления закрываются. Выкл.: наведение не действует, нужно нажать. Отмена удаления не теряется (остаётся в уведомлении или переносится в панель отмены внизу).',
        'settings.resetTiming': 'Сбросить время',
        'settings.resetBehavior': 'Сбросить уведомления и наведение',
        'settings.done': 'Готово',
        'settings.language': 'Язык',
        'settings.languageAria': 'Язык интерфейса',
        'settings.msAria': '{label} (мс)',
        'settings.valueTitle': 'Нажмите, чтобы ввести значение в миллисекундах',
        'settings.title': 'Настройки',
        'title': 'Задачи',
        'import.title': 'Импорт JSON (объединить с этим списком)',
        'import.aria': 'Импортировать задачи',
        'copy.title': 'Копировать как список Markdown',
        'copy.aria': 'Копировать как Markdown',
        'export.title': 'Экспорт резервной копии в JSON',
        'export.aria': 'Экспортировать задачи',
        'refresh': 'Обновить',
        'loading': 'Загрузка…',
        'empty.session': 'Задач пока нет. Добавьте одну ниже или попросите меня.',
        'empty.workspace': 'В этой рабочей области пока нет задач.',
        'empty.global': 'Глобальных задач пока нет.',
        'empty.search': 'Нет задач по запросу «{query}»',
        'done.header': 'Выполнено · {count}',
        'done.searching': ' (поиск)',
        'clearDone': 'Очистить выполненные',
        'clearDoneTitle': 'Во время поиска нельзя очистить все выполненные; сначала очистите поле поиска',
        'add.placeholder': 'Добавьте задачу и нажмите Enter',
        'add.aria': 'Новая задача',
        'add.button': 'Добавить',
        'child.placeholder': 'Название подзадачи, Enter — добавить',
        'child.aria': 'Новая подзадача',
        'search.placeholder': 'Поиск по названиям задач…',
        'search.aria': 'Поиск задач',
        'row.collapse': 'Свернуть подзадачи',
        'row.expand': 'Развернуть подзадачи',
        'row.longPressHint': 'Долгое нажатие — перетаскивание · правый клик по названию — переименование',
        'row.markDone': 'Отметить выполненной',
        'row.unmarkDone': 'Снять отметку о выполнении',
        'row.markDoneAria': 'Отметить выполненной: {title}',
        'row.unmarkDoneAria': 'Снять отметку о выполнении: {title}',
        'row.editAria': 'Редактировать название',
        'row.editTitle': 'Правый клик — редактировать название · долгое нажатие — менять порядок',
        'row.addSub': 'Добавить подзадачу',
        'row.tooDeep': 'Глубже уже нельзя — всё сломается!',
        'row.delete': 'Удалить',
        'row.deleteSub': 'Удалить эту подзадачу',
        'row.deleteTask': 'Удалить эту задачу',
        'row.byAgentDone': 'Выполнено агентом',
        'row.byYouDone': 'Выполнено вами',
        'row.byAgentCreated': 'Создано агентом',
        'row.byYouCreated': 'Создано вами',
        'drag.into': 'Перенести в эту основную задачу',
        'drag.cannot': 'Глубже нельзя',
        'drag.ready': 'Можно перенести в другую основную задачу',
        'drag.waiting': 'Удерживайте, чтобы превратить в подзадачу и перенести в другую основную задачу',
        'drag.warn': 'Глубина вложенности: {max}; нельзя вложить в другую основную задачу',
        'notice.added': 'Добавлено {count}: {names}',
        'notice.done': 'Выполнено {count}: {names}',
        'notice.reopened': 'Снова открыто {count}: {names}',
        'notice.edited': 'Изменено {count}: {names}',
        'notice.moved': 'Перемещено {count}: {names}',
        'notice.removed': 'Удалено {count}: {names}',
        'notice.removedKidsSuffix': ' (подзадач: {kids})',
        'notice.agent': 'Агент обновил список: {parts}',
        'list.sep': ', ',
        'list.more': '{list} и др.',
        'notice.partsSep': '; ',
        'status.deleted': 'Удалено: {count}',
        'status.cleared': 'Очищено: {count}',
        'status.restored': 'Восстановлено: {count}',
        'status.copied': 'Список скопирован как Markdown',
        'status.copyFail': 'Ошибка копирования: {message}',
        'status.exported': 'Экспортировано основных задач: {count}',
        'status.exportFail': 'Ошибка экспорта: {message}',
        'status.badFormat': 'Неверный формат файла: используйте экспортированный JSON-файл',
        'status.imported': 'Импортировано задач: {count}',
        'status.importedWithSkipped': 'Импортировано задач: {count}; пропущено дубликатов/неверных: {skipped}',
        'status.importFail': 'Ошибка импорта: {message}',
        'toast.undoHint': 'Нажмите «Отменить», чтобы восстановить удалённое',
        'toast.hoverHint': 'Наведите, чтобы закрыть',
        'toast.clickHint': 'Нажмите, чтобы закрыть',
        'undo': 'Отменить',
        'language.auto': 'Как в системе',
        'tab.description': 'Задачи этой сессии, этой рабочей области или глобальные: поддерживаются подзадачи; и вы, и агент можете добавлять их и отмечать выполненными.',
      },
    }

    let currentLanguage = 'zh-CN'

    function hasLanguage(code) {
      return typeof code === 'string' && Object.prototype.hasOwnProperty.call(I18N, code)
    }

    function detectSystemLanguage() {
      let raw = ''
      try {
        const list = (typeof navigator !== 'undefined'
          && (navigator.languages && navigator.languages.length ? navigator.languages : navigator.language)) || ''
        raw = Array.isArray(list) ? String(list[0] || '') : String(list)
      } catch (err) { /* no navigator: fall through */ }
      const low = raw.toLowerCase().replace(/_/g, '-')
      if (low.indexOf('zh') === 0) return /(tw|hk|mo|hant)/.test(low) ? 'zh-TW' : 'zh-CN'
      const short = low.split('-')[0]
      return hasLanguage(short) ? short : 'zh-CN'
    }

    function resolveLanguage(pref) {
      if (pref && pref !== 'auto' && hasLanguage(pref)) return pref
      return detectSystemLanguage()
    }

    function translate(language, key, params) {
      const table = hasLanguage(language) ? I18N[language] : I18N['zh-CN']
      let text = table[key]
      if (text === undefined) text = I18N['zh-CN'][key]
      if (text === undefined) return key
      if (!params) return text
      return text.replace(/\{(\w+)\}/g, (match, name) => (
        params[name] === undefined ? match : String(params[name])
      ))
    }

    const SETTINGS_KEY = 'dsh-task-pad.settings.v1'

    function clampSetting(def, value) {
      const n = Number(value)
      if (!Number.isFinite(n)) return null
      return Math.min(def.max, Math.max(def.min, Math.round(n)))
    }

    function loadSettings() {
      const out = Object.assign({}, DEFAULT_SETTINGS)
      try {
        const raw = window.localStorage.getItem(SETTINGS_KEY)
        if (!raw) return out
        const saved = JSON.parse(raw)
        if (!saved || typeof saved !== 'object') return out
        for (const def of TIMING_SETTINGS) {
          if (saved[def.key] === undefined) continue
          const value = clampSetting(def, saved[def.key])
          if (value !== null) out[def.key] = value
        }
        if (typeof saved.agentNoticePermanent === 'boolean') out.agentNoticePermanent = saved.agentNoticePermanent
        if (typeof saved.hoverClearFlash === 'boolean') out.hoverClearFlash = saved.hoverClearFlash
        if (saved.language === 'auto' || hasLanguage(saved.language)) {
          out.language = saved.language
        }
        out.nestHintDelayMs = Math.max(0, Math.min(out.nestHintDelayMs, out.nestHoldMs - 100))
      } catch (err) { /* broken or blocked storage: fall back to defaults */ }
      return out
    }

    currentLanguage = resolveLanguage(loadSettings().language)

    /** Number of levels in a task's subtree (a leaf is 1). */
    function treeHeight(task) {
      let height = 1
      const kids = Array.isArray(task.children) ? task.children : []
      for (const kid of kids) height = Math.max(height, 1 + treeHeight(kid))
      return height
    }

    /** Total number of tasks in a subtree (the task itself counts as 1). */
    function countTasks(task) {
      let n = 1
      for (const kid of (Array.isArray(task.children) ? task.children : [])) n += countTasks(kid)
      return n
    }

    /** Keep notification titles short enough to read at a glance. */
    function shorten(text, max) {
      const s = String(text == null ? '' : text)
      return s.length > max ? s.slice(0, max) + '…' : s
    }

    /** Flat id -> { title, done, parentId } view of a task tree, for diffing agent edits. */
    function flattenTasks(tasks) {
      const out = new Map()
      const walk = (list, parentId) => {
        for (const t of list || []) {
          out.set(t.id, { title: t.title, done: !!t.done, parentId: parentId || '' })
          walk(Array.isArray(t.children) ? t.children : [], t.id)
        }
      }
      walk(tasks, '')
      return out
    }

    /**
     * Removed subtrees from `prevTasks` (topmost missing nodes only), shaped for the
     * host's restore endpoint: { task, index, parentId }.
     */
    function collectRemovedItems(prevTasks, nextTasks) {
      const next = flattenTasks(nextTasks)
      const items = []
      const walk = (list, parentId) => {
        for (let i = 0; i < list.length; i++) {
          const t = list[i]
          if (!next.has(t.id)) {
            items.push({ task: t, index: i, parentId: parentId || null })
          } else if (Array.isArray(t.children) && t.children.length) {
            walk(t.children, t.id)
          }
        }
      }
      walk(Array.isArray(prevTasks) ? prevTasks : [], null)
      return items
    }

    const CSS = `
      .tp-root { padding: 12px 12px 28px; display: flex; flex-direction: column; gap: 10px;
        color: var(--dsw-alias-label-primary); font-size: 13px; line-height: 1.55;
        user-select: none; -webkit-user-select: none; }
      .tp-root input, .tp-root textarea { user-select: text; -webkit-user-select: text; }
      .tp-head { display: flex; align-items: center; justify-content: space-between; }
      .tp-title { font-size: 13px; font-weight: 600; letter-spacing: .2px; }
      .tp-iconbtn { display: inline-flex; align-items: center; justify-content: center;
        width: 26px; height: 26px; border: none; border-radius: 8px; background: transparent;
        color: var(--dsw-alias-label-secondary); cursor: pointer; }
      .tp-iconbtn:hover { background: var(--dsw-alias-bg-layer-1); color: var(--dsw-alias-label-primary); }
      .tp-tabs { display: flex; gap: 4px; padding: 3px; border-radius: 10px;
        background: var(--dsw-alias-bg-layer-1); }
      .tp-tab { flex: 1 1 0; display: inline-flex; align-items: center; justify-content: center; gap: 5px;
        padding: 5px 6px; border: none; border-radius: 8px; background: transparent; cursor: pointer;
        color: var(--dsw-alias-label-secondary); font: inherit; font-size: 12px; line-height: 1.4; }
      .tp-tab:hover { color: var(--dsw-alias-label-primary); }
      .tp-tab[data-on="true"] { background: var(--dsw-alias-bg-base); color: var(--dsw-alias-label-primary);
        font-weight: 600; box-shadow: 0 0 0 1px var(--dsw-alias-border-l1); }
      .tp-count { min-width: 16px; padding: 0 4px; border-radius: 999px; font-size: 11px; font-weight: 500;
        line-height: 16px; text-align: center; color: var(--dsw-alias-label-secondary);
        background: var(--dsw-alias-bg-layer-2); }
      .tp-hint { font-size: 11px; color: var(--dsw-alias-label-tertiary); }
      .tp-addrow { display: flex; gap: 6px; }
      .tp-input { flex: 1 1 auto; min-width: 0; height: 30px; padding: 0 10px; border-radius: 8px;
        border: 1px solid var(--dsw-alias-border-l1); background: var(--dsw-alias-bg-layer-1);
        color: var(--dsw-alias-label-primary); font: inherit; font-size: 12px; outline: none; }
      .tp-input::placeholder { color: var(--dsw-alias-label-tertiary); }
      .tp-input:focus { border-color: var(--dsw-alias-brand-primary); }
      .tp-input:disabled { opacity: .5; cursor: default; }
      .tp-addbtn { flex: 0 0 auto; height: 30px; padding: 0 12px; border: none; border-radius: 8px;
        background: var(--dsw-alias-button-primary-fill); color: var(--dsw-alias-label-primary-foreground);
        font: inherit; font-size: 12px; font-weight: 600; cursor: pointer; }
      .tp-addbtn:hover { background: var(--dsw-alias-button-primary-hover); }
      .tp-addbtn:disabled { opacity: .45; cursor: default; }
      .tp-list { display: flex; flex-direction: column; }
      .tp-row { display: flex; align-items: flex-start; gap: 8px; width: 100%; padding: 7px 8px 7px 4px;
        border-radius: 9px; color: inherit; font-size: 13px; line-height: 1.55; outline: none; }
      .tp-row[data-foldable="true"] { cursor: pointer; }
      .tp-row[data-foldable="true"]:hover { background: var(--dsw-alias-bg-layer-1); }
      .tp-row[data-foldable="true"]:focus-visible { box-shadow: 0 0 0 1px var(--dsw-alias-brand-primary); }
      .tp-chev { flex: 0 0 auto; display: inline-flex; align-items: center; justify-content: center;
        width: 18px; height: 18px; margin-top: 1px; padding: 0; border: none; border-radius: 5px;
        background: transparent; color: var(--dsw-alias-label-tertiary); cursor: pointer; }
      .tp-chev:hover { color: var(--dsw-alias-label-primary); background: var(--dsw-alias-bg-layer-2); }
      .tp-chev svg { transition: transform .15s ease; }
      .tp-chev[data-open="true"] svg { transform: rotate(90deg); }
      .tp-chev-space { flex: 0 0 18px; width: 18px; height: 18px; }
      .tp-box { flex: 0 0 auto; width: 16px; height: 16px; margin-top: 2px; padding: 0; border-radius: 5px;
        border: 1.5px solid var(--dsw-alias-border-l2); display: inline-flex; box-sizing: border-box;
        background: transparent; appearance: none; outline: none; font: inherit; line-height: 1; cursor: pointer;
        align-items: center; justify-content: center; color: var(--dsw-alias-label-primary-foreground); }
      .tp-box:hover { border-color: var(--dsw-alias-brand-primary); }
      .tp-box:focus-visible { outline: 2px solid var(--dsw-alias-brand-primary); outline-offset: 2px; }
      .tp-box[data-on="true"] { background: var(--dsw-alias-brand-primary); border-color: var(--dsw-alias-brand-primary); }
      .tp-text { flex: 1 1 auto; word-break: break-word; }
      .tp-row[data-done="true"] .tp-text { text-decoration: line-through; opacity: .55; }
      .tp-progress { flex: 0 0 auto; display: inline-flex; align-items: center; justify-content: flex-end;
        margin-top: 3px; font-size: 11px; line-height: 1.5;
        color: var(--dsw-alias-label-tertiary); font-variant-numeric: tabular-nums; }
      .tp-by { flex: 0 0 auto; display: inline-flex; align-items: center; justify-content: center;
        width: 18px; height: 18px; margin-top: 1px; color: var(--dsw-alias-label-tertiary); }
      .tp-tools { flex: 0 0 auto; display: inline-flex; align-items: center; gap: 2px; height: 20px; }
      .tp-tools > .tp-progress, .tp-tools > .tp-by { margin-top: 0; height: 20px; }
      .tp-tools > .tp-addsub, .tp-tools > .tp-clear { margin-top: 0; }
      .tp-by-inline { width: 15px; height: 15px; margin: 0 0 0 4px; vertical-align: -2px; opacity: .6; }
      .tp-by-inline svg { width: 11px; height: 11px; }
      .tp-addsub { flex: 0 0 auto; display: inline-flex; align-items: center; justify-content: center;
        width: 20px; height: 20px; padding: 0; border: none; border-radius: 6px; background: transparent;
        color: var(--dsw-alias-label-tertiary); cursor: pointer; opacity: .45; transition: opacity .12s; }
      .tp-row:hover .tp-addsub, .tp-addsub:focus-visible { opacity: 1; }
      .tp-addsub:hover { color: var(--dsw-alias-label-primary); background: var(--dsw-alias-bg-layer-2); }
      .tp-children { margin-left: 16px; padding-left: 12px; border-left: 1px solid var(--dsw-alias-border-l1);
        margin-top: 1px; margin-bottom: 2px; }
      .tp-row.tp-child { padding: 5px 8px 5px 4px; }
      .tp-row.tp-child .tp-text { font-size: 12px; }
      .tp-row.tp-child .tp-box { width: 14px; height: 14px; margin-top: 3px; border-radius: 4px; }
      .tp-inline { display: flex; gap: 6px; margin: 2px 0 4px 16px; padding-left: 12px; }
      .tp-inline .tp-input { height: 26px; }
      .tp-inline .tp-addbtn { height: 26px; padding: 0 10px; }
      .tp-sep { display: flex; align-items: center; justify-content: space-between; margin-top: 8px;
        padding: 8px 8px 2px; border-top: 1px solid var(--dsw-alias-border-l1);
        color: var(--dsw-alias-label-secondary); font-size: 12px; }
      .tp-link { padding: 2px 6px; border: none; border-radius: 6px; background: none; cursor: pointer;
        color: var(--dsw-alias-label-secondary); font: inherit; font-size: 12px; }
      .tp-link:hover { color: var(--dsw-alias-label-primary); background: var(--dsw-alias-bg-layer-1); }
      .tp-link:disabled { opacity: .45; cursor: default; }
      .tp-empty { display: flex; flex-direction: column; align-items: center; gap: 8px;
        padding: 26px 12px; color: var(--dsw-alias-label-secondary); font-size: 12px; text-align: center; }
      .tp-err { padding: 6px 9px; border-radius: 8px; font-size: 12px;
        border: 1px solid var(--dsw-alias-state-error-primary); color: var(--dsw-alias-state-error-primary); }
      .tp-muted { padding: 10px 8px; color: var(--dsw-alias-label-secondary); font-size: 12px; }
      .tp-clear { flex: 0 0 auto; display: inline-flex; align-items: center; justify-content: center;
        width: 20px; height: 20px; padding: 0; border: none; border-radius: 6px; background: transparent;
        color: var(--dsw-alias-label-tertiary); cursor: pointer; opacity: .4; transition: opacity .12s, color .12s; }
      .tp-row:hover .tp-clear, .tp-clear:focus-visible { opacity: 1; }
      .tp-clear:hover { color: var(--dsw-alias-state-error-primary); background: var(--dsw-alias-bg-layer-2); }
      .tp-egg { position: sticky; bottom: 6px; z-index: 2; padding: 7px 10px; border-radius: 10px;
        background: var(--dsw-alias-bg-layer-2); border: 1px solid var(--dsw-alias-state-warn-primary);
        color: var(--dsw-alias-label-primary); font-size: 12px; text-align: center; }
      .tp-undo { position: sticky; bottom: 6px; z-index: 2; display: flex; align-items: center;
        justify-content: space-between; gap: 10px; padding: 7px 10px; border-radius: 10px;
        background: var(--dsw-alias-bg-layer-2); border: 1px solid var(--dsw-alias-border-l1);
        font-size: 12px; color: var(--dsw-alias-label-secondary); }
      .tp-undo-btn { padding: 2px 6px; border: none; border-radius: 6px; background: transparent;
        color: var(--dsw-alias-brand-primary); font: inherit; font-size: 12px; font-weight: 600; cursor: pointer; }
      .tp-undo-btn:hover { background: var(--dsw-alias-bg-layer-1); }
      .tp-undo-btn:disabled { opacity: .45; cursor: default; }
      .tp-headtools { display: flex; align-items: center; gap: 2px; }
      .tp-iconbtn[data-on="true"] { background: var(--dsw-alias-bg-layer-1); color: var(--dsw-alias-label-primary); }
      .tp-settings { display: flex; flex-direction: column; gap: 8px; padding: 10px; border-radius: 10px;
        background: var(--dsw-alias-bg-layer-1); border: 1px solid var(--dsw-alias-border-l1); }
      .tp-setrow { display: grid; grid-template-columns: 1fr auto; align-items: center; column-gap: 8px; row-gap: 2px; font-size: 12px; }
      .tp-setlabel { color: var(--dsw-alias-label-secondary); }
      .tp-setval { color: var(--dsw-alias-label-primary); font-size: 11px; font-variant-numeric: tabular-nums;
        border: none; border-radius: 5px; padding: 1px 5px; background: transparent; font-family: inherit;
        cursor: text; }
      .tp-setval:hover { background: var(--dsw-alias-bg-layer-2); color: var(--dsw-alias-brand-primary); }
      .tp-setvalinput { width: 68px; padding: 1px 5px; border: 1px solid var(--dsw-alias-brand-primary); border-radius: 5px;
        background: var(--dsw-alias-bg-layer-2); color: var(--dsw-alias-label-primary); font: inherit; font-size: 11px;
        text-align: right; font-variant-numeric: tabular-nums; }
      .tp-setvalinput:focus { outline: none; box-shadow: 0 0 0 2px color-mix(in srgb, var(--dsw-alias-brand-primary) 25%, transparent); }
      .tp-setrange { grid-column: 1 / -1; width: 100%; margin: 0; accent-color: var(--dsw-alias-brand-primary); }
      .tp-setrange:disabled { opacity: .4; }
      .tp-sethint { font-size: 10.5px; line-height: 1.5; color: var(--dsw-alias-label-tertiary); }
      .tp-setsection { font-size: 11px; font-weight: 600; color: var(--dsw-alias-label-secondary); }
      .tp-setrowhint { grid-column: 1 / -1; margin-top: -1px; }
      .tp-setcheck { display: flex; align-items: center; gap: 6px; font-size: 12px; color: var(--dsw-alias-label-secondary); cursor: pointer; }
      .tp-setcheck input { accent-color: var(--dsw-alias-brand-primary); }
      .tp-setsep { height: 0; margin: 2px 0; border: 0; border-top: 1px solid var(--dsw-alias-border-l2); }
      .tp-langrow { display: flex; }
      .tp-langsel { width: 100%; padding: 4px 8px; border: 1px solid var(--dsw-alias-border-l1); border-radius: 7px;
        background: var(--dsw-alias-bg-base); color: var(--dsw-alias-label-primary); font: inherit; font-size: 12px; cursor: pointer; }
      .tp-langsel:focus { outline: none; border-color: var(--dsw-alias-brand-primary); }
      .tp-setactions { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-top: 2px; }
      .tp-setresetrow { display: flex; align-items: center; gap: 2px; flex-wrap: wrap; }
      .tp-setreset { padding: 2px 6px; border: none; border-radius: 6px; background: transparent; color: var(--dsw-alias-label-secondary);
        font: inherit; font-size: 12px; cursor: pointer; }
      .tp-setreset:hover { color: var(--dsw-alias-state-error-primary); background: var(--dsw-alias-bg-layer-2); }
      .tp-setreset:disabled { opacity: .55; cursor: default; }
      .tp-setclose { padding: 3px 12px; border: none; border-radius: 7px; background: var(--dsw-alias-button-primary-fill);
        color: var(--dsw-alias-label-primary-foreground); font: inherit; font-size: 12px; font-weight: 600; cursor: pointer; }
      .tp-setclose:hover { background: var(--dsw-alias-button-primary-hover); }
      .tp-agenttoast { position: sticky; bottom: 6px; z-index: 2; display: flex; align-items: center; gap: 6px;
        padding: 7px 10px; border-radius: 10px; background: var(--dsw-alias-bg-layer-2);
        border: 1px solid var(--dsw-alias-brand-primary); color: var(--dsw-alias-label-primary); font-size: 12px;
        animation: tp-toast-in .24s ease-out both; }
      @keyframes tp-toast-in { from { opacity: 0; transform: translateY(6px); } }
      .tp-agentdot { flex: 0 0 auto; width: 6px; height: 6px; border-radius: 50%; background: var(--dsw-alias-brand-primary);
        animation: tp-dot-breathe 2.4s ease-in-out infinite; }
      @keyframes tp-dot-breathe { 0%, 100% { opacity: 1; } 50% { opacity: .35; } }
      .tp-agenttext { flex: 1 1 auto; min-width: 0; overflow-wrap: anywhere; line-height: 1.5; }
      .tp-agenthint { flex: 0 0 auto; font-size: 10px; color: var(--dsw-alias-label-tertiary); white-space: nowrap; }
      .tp-agentundo { flex: 0 0 auto; padding: 1px 8px; border-radius: 6px; border: 1px solid var(--dsw-alias-brand-primary);
        background: transparent; color: var(--dsw-alias-brand-primary); font: inherit; font-size: 11px; font-weight: 600; cursor: pointer;
        transition: background-color .18s ease, color .18s ease; }
      .tp-agentundo:hover { background: var(--dsw-alias-brand-primary); color: var(--dsw-alias-label-primary-foreground); }
      .tp-searchrow { display: flex; }
      .tp-editinput { flex: 1 1 auto; min-width: 0; height: 26px; }
      .tp-row { position: relative; transition: background .18s ease, opacity .18s ease, box-shadow .18s ease; }
      .tp-row::before { content: ''; position: absolute; inset: 2px 0; border-radius: 8px;
        border: 1px solid transparent; background-color: transparent; pointer-events: none;
        transition: background-color .45s ease, border-color .45s ease; }
      .tp-root[data-flash-instant="true"] .tp-row::before { transition: none; }
      .tp-root[data-dragging="true"] { user-select: none; -webkit-user-select: none; }
      .tp-row.tp-pressing { animation: tp-press-in .12s ease .04s both; }
      @keyframes tp-press-in { from { background: transparent; } to { background: var(--dsw-alias-bg-layer-1); } }
      .tp-row.tp-dragging { opacity: .32; background: var(--dsw-alias-bg-layer-1); }
      .tp-row.tp-drop-into { background: var(--dsw-alias-bg-layer-2); }
      .tp-row.tp-drop-into::after { content: ''; position: absolute; inset: -1px; border-radius: 10px;
        border: 1.5px solid var(--dsw-alias-brand-primary); pointer-events: none;
        animation: tp-into-pulse 1.15s ease-in-out infinite; }
      @keyframes tp-into-pulse { 0%, 100% { opacity: .35; } 50% { opacity: 1; } }
      .tp-row.tp-drop-invalid { background: var(--dsw-alias-bg-layer-2);
        box-shadow: inset 0 0 0 1px var(--dsw-alias-state-warn-primary); }
      .tp-row.tp-flash::before {
        border-color: color-mix(in srgb, var(--dsw-alias-brand-primary) 18%, transparent);
        background-color: color-mix(in srgb, var(--dsw-alias-brand-primary) 18%, transparent);
        animation: tp-flash-in .28s ease-out, tp-flash-breathe 2.4s ease-in-out .28s infinite; }
      @keyframes tp-flash-in { from { opacity: 0; } }
      @keyframes tp-flash-breathe { 0%, 100% { opacity: 1; } 50% { opacity: .38; } }
      .tp-dropline { position: fixed; z-index: 9998; height: 2px; border-radius: 2px; opacity: 0;
        background: var(--dsw-alias-brand-primary); box-shadow: 0 0 6px var(--dsw-alias-brand-primary);
        pointer-events: none;
        transition: top .16s cubic-bezier(.22,.7,.3,1), left .16s cubic-bezier(.22,.7,.3,1),
          width .16s cubic-bezier(.22,.7,.3,1), opacity .12s ease; }
      .tp-dropline[data-on="true"] { opacity: 1; }
      .tp-dragghost { position: fixed; left: 0; top: 0; z-index: 9999; pointer-events: none;
        will-change: transform; }
      .tp-dragcard { display: inline-flex; align-items: center; gap: 7px; max-width: 340px;
        padding: 5px 10px 5px 8px; border-radius: 9px;
        background: var(--dsw-alias-bg-layer-2); border: 1px solid var(--dsw-alias-brand-primary);
        color: var(--dsw-alias-label-primary); font-size: 12px; line-height: 1.5;
        box-shadow: 0 10px 24px rgba(0, 0, 0, .35); opacity: .96;
        animation: tp-ghost-in .14s ease-out; }
      .tp-dragdot { flex: 0 0 auto; width: 5px; height: 5px; border-radius: 50%; background: var(--dsw-alias-brand-primary); }
      .tp-dragtitle { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
      .tp-dragmode { flex: 0 0 auto; padding: 1px 6px; border-radius: 6px; font-size: 10px; line-height: 1.6;
        color: var(--dsw-alias-brand-primary); border: 1px solid var(--dsw-alias-brand-primary); white-space: nowrap; }
      .tp-dragmode-wait { position: relative; overflow: hidden; padding-bottom: 3px; animation: tp-wait-in .18s ease-out; }
      @keyframes tp-wait-in { from { opacity: 0; transform: translateY(2px); } to { opacity: 1; transform: translateY(0); } }
      .tp-nestbar { position: absolute; left: 0; bottom: 0; height: 2px; width: 100%; border-radius: 2px;
        background: currentColor; opacity: .8; transform-origin: left center; animation: tp-nest-fill 1.5s linear forwards; }
      @keyframes tp-nest-fill { from { transform: scaleX(0); } to { transform: scaleX(1); } }
      .tp-dragmode-ready { background: var(--dsw-alias-brand-primary); color: var(--dsw-alias-label-primary-foreground);
        border-color: var(--dsw-alias-brand-primary); animation: tp-ready-pop .28s ease-out; }
      @keyframes tp-ready-pop { 0% { transform: scale(.88); } 55% { transform: scale(1.07); } 100% { transform: scale(1); } }
      .tp-dragmode-into { background: var(--dsw-alias-brand-primary); color: var(--dsw-alias-label-primary-foreground);
        border-color: var(--dsw-alias-brand-primary); animation: tp-into-tag .26s ease-out; }
      @keyframes tp-into-tag { 0% { transform: scale(.86); } 60% { transform: scale(1.08); } 100% { transform: scale(1); } }
      .tp-dragwarn { position: fixed; left: 0; top: 0; z-index: 9997; pointer-events: none; max-width: 260px;
        padding: 5px 9px; border-radius: 8px; font-size: 11px; line-height: 1.5;
        color: var(--dsw-alias-label-primary); background: var(--dsw-alias-bg-layer-2);
        border: 1px solid var(--dsw-alias-state-warn-primary); box-shadow: 0 8px 22px rgba(0, 0, 0, .3); }
      @keyframes tp-ghost-in { from { transform: scale(.94); opacity: 0; } to { transform: scale(1); opacity: .96; } }
    `

    const RefreshIcon = () => h('svg', {
      width: 14, height: 14, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor',
      strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': 'true',
    },
      h('path', { d: 'M20 11a8 8 0 1 0-2.4 5.8' }),
      h('path', { d: 'M20 4.5V11h-6.2' }))

    const SettingsIcon = () => h('svg', {
      width: 15, height: 15, viewBox: '0 0 24 24', fill: 'currentColor', 'aria-hidden': 'true',
    },
      h('path', { d: 'M19.14,12.94c0.04-0.3,0.06-0.61,0.06-0.94c0-0.32-0.02-0.64-0.07-0.94l2.03-1.58c0.18-0.14,0.23-0.41,0.12-0.61l-1.92-3.32c-0.12-0.22-0.37-0.29-0.59-0.22l-2.39,0.96c-0.5-0.38-1.03-0.7-1.62-0.94L14.4,2.81c-0.04-0.24-0.24-0.41-0.48-0.41h-3.84c-0.24,0-0.43,0.17-0.47,0.41L9.25,5.35C8.66,5.59,8.12,5.92,7.63,6.29L5.24,5.33c-0.22-0.08-0.47,0-0.59,0.22L2.74,8.87C2.62,9.08,2.66,9.34,2.86,9.48l2.03,1.58C4.84,11.36,4.8,11.69,4.8,12s0.02,0.64,0.07,0.94l-2.03,1.58c-0.18,0.14-0.23,0.41-0.12,0.61l1.92,3.32c0.12,0.22,0.37,0.29,0.59,0.22l2.39-0.96c0.5,0.38,1.03,0.7,1.62,0.94l0.36,2.54c0.05,0.24,0.24,0.41,0.48,0.41h3.84c0.24,0,0.44-0.17,0.47-0.41l0.36-2.54c0.59-0.24,1.13-0.56,1.62-0.94l2.39,0.96c0.22,0.08,0.47,0,0.59-0.22l1.92-3.32c0.12-0.22,0.07-0.47-0.12-0.61L19.14,12.94z M12,15.6c-1.98,0-3.6-1.62-3.6-3.6s1.62-3.6,3.6-3.6s3.6,1.62,3.6,3.6S13.98,15.6,12,15.6z' }))

    const CheckIcon = () => h('svg', {
      width: 11, height: 11, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor',
      strokeWidth: 3.2, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': 'true',
    }, h('path', { d: 'M5 12.5l4.2 4.2L19 7' }))

    const ChevronIcon = () => h('svg', {
      width: 12, height: 12, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor',
      strokeWidth: 2.4, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': 'true',
    }, h('path', { d: 'M9 5l7 7-7 7' }))

    const PlusIcon = () => h('svg', {
      width: 12, height: 12, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor',
      strokeWidth: 2.2, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': 'true',
    }, h('path', { d: 'M12 5v14M5 12h14' }))

    const CloseIcon = () => h('svg', {
      width: 11, height: 11, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor',
      strokeWidth: 2.4, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': 'true',
    }, h('path', { d: 'M6 6l12 12M18 6L6 18' }))

    const DownloadIcon = () => h('svg', {
      width: 14, height: 14, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor',
      strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': 'true',
    }, h('path', { d: 'M12 4v11' }), h('path', { d: 'M7 11l5 5 5-5' }), h('path', { d: 'M5 20h14' }))

    const UploadIcon = () => h('svg', {
      width: 14, height: 14, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor',
      strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': 'true',
    }, h('path', { d: 'M12 15V4' }), h('path', { d: 'M7 8l5-5 5 5' }), h('path', { d: 'M5 20h14' }))

    const CopyIcon = () => h('svg', {
      width: 14, height: 14, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor',
      strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': 'true',
    }, h('rect', { x: 9, y: 9, width: 11, height: 11, rx: 2 }), h('path', { d: 'M5 15V6a2 2 0 0 1 2-2h9' }))

    const SparkleIcon = () => h('svg', {
      width: 12, height: 12, viewBox: '0 0 24 24', fill: 'currentColor', 'aria-hidden': 'true',
    }, h('path', { d: 'M12 2.5c.5 4.6 2.9 7 7.5 7.5-4.6.5-7 2.9-7.5 7.5-.5-4.6-2.9-7-7.5-7.5 4.6-.5 7-2.9 7.5-7.5z' }))

    const UserIcon = () => h('svg', {
      width: 12, height: 12, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor',
      strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': 'true',
    },
      h('circle', { cx: 12, cy: 8, r: 3.6 }),
      h('path', { d: 'M5 20c.6-3.4 3.4-5.4 7-5.4s6.4 2 7 5.4' }))

    const EmptyIcon = () => h('svg', {
      width: 32, height: 32, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor',
      strokeWidth: 1.5, strokeLinecap: 'round', strokeLinejoin: 'round',
      'aria-hidden': 'true', style: { opacity: .35 },
    },
      h('rect', { x: 4, y: 4, width: 16, height: 16, rx: 4 }),
      h('path', { d: 'M8 9h8M8 13h5' }))

    function messageOf(error) {
      return String((error && error.message) || error)
    }

    async function request(url, init) {
      const res = await fetch(url, init)
      let json
      try { json = await res.json() } catch { throw new Error('HTTP ' + res.status) }
      if (!json || !json.ok) throw new Error((json && json.error && json.error.message) || ('HTTP ' + res.status))
      return json.data
    }

    function apiGet(sid, scope, cwd) {
      const query = 'sessionId=' + encodeURIComponent(sid) + '&scope=' + encodeURIComponent(scope)
        + (cwd ? '&cwd=' + encodeURIComponent(cwd) : '')
      return request(API + '/list?' + query)
    }

    function apiPost(method, sid, scope, cwd, body) {
      const payload = Object.assign({ sessionId: sid, scope }, cwd ? { cwd } : {}, body || {})
      return request(API + '/' + method, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(payload),
      })
    }

    function TaskPad(props) {
      const sid = (props.scope && props.scope.sessionId) || ''
      const cwd = (props.scope && props.scope.cwd) || ''
      const visible = props.visible !== false

      const [scope, setScope] = React.useState('session')
      const [tasks, setTasks] = React.useState([])
      const [open, setOpen] = React.useState({ session: 0, workspace: 0, global: 0 })
      const [workspace, setWorkspace] = React.useState(null)
      const [loading, setLoading] = React.useState(true)
      const [busy, setBusy] = React.useState(false)
      const [error, setError] = React.useState('')
      const [draft, setDraft] = React.useState('')
      const [expanded, setExpanded] = React.useState(() => new Set())
      const [childDraftFor, setChildDraftFor] = React.useState(null)
      const [childDraft, setChildDraft] = React.useState('')
      const [undo, setUndo] = React.useState(null)
      const [egg, setEgg] = React.useState(null)
      const [query, setQuery] = React.useState('')
      const [editingId, setEditingId] = React.useState(null)
      const [editDraft, setEditDraft] = React.useState('')
      const [drag, setDrag] = React.useState(null)
      const [pressingId, setPressingId] = React.useState(null)
      const [overParent, setOverParent] = React.useState(null)
      const [invalidParent, setInvalidParent] = React.useState(null)
      const [flashIds, setFlashIds] = React.useState(() => new Set())
      const [instantFlashClear, setInstantFlashClear] = React.useState(false)
      const [settings, setSettings] = React.useState(loadSettings)
      const [settingsOpen, setSettingsOpen] = React.useState(false)
      const lang = resolveLanguage(settings.language)
      currentLanguage = lang
      const tr = (key, params) => translate(lang, key, params)
      const [settingEdit, setSettingEdit] = React.useState(null)
      const [settingDraft, setSettingDraft] = React.useState('')
      const [agentNotice, setAgentNotice] = React.useState(null)
      const [agentNoticeTick, setAgentNoticeTick] = React.useState(0)
      const [removedUndo, setRemovedUndo] = React.useState([])
      const fileInputRef = React.useRef(null)
      const dragRef = React.useRef(null)
      const dropRef = React.useRef(null)
      const lineElRef = React.useRef(null)
      const lineGeoRef = React.useRef(null)
      const dragCancelRef = React.useRef(null)
      const pressCancelRef = React.useRef(null)
      const suppressClickRef = React.useRef(false)
      const prevTasksRef = React.useRef(null)
      const lastLocalRef = React.useRef(0)
      const seqRef = React.useRef(0)
      const settingCancelRef = React.useRef(false)

      React.useEffect(() => {
        try {
          const sidebar = props.ctx && (props.ctx.betterSidebar
            || (typeof props.ctx.get === 'function' && props.ctx.get('betterSidebar')))
          if (sidebar && typeof sidebar.updateTab === 'function' && props.tab && props.tab.id) {
            sidebar.updateTab(props.tab.id, { title: tr('title'), description: tr('tab.description') })
          }
        } catch (err) { /* keep the current tab label */ }
      }, [lang])

      const updateSetting = (key, value) => {
        setSettings(prev => {
          const next = Object.assign({}, prev)
          if (key === 'language') {
            next.language = (value === 'auto' || hasLanguage(value)) ? value : 'auto'
            return next
          } else if (key === 'agentNoticePermanent' || key === 'hoverClearFlash') {
            next[key] = !!value
          } else {
            const def = TIMING_SETTINGS.find(d => d.key === key)
            if (!def) return prev
            const v = clampSetting(def, value)
            if (v === null) return prev
            next[key] = v
          }
          next.nestHintDelayMs = Math.max(0, Math.min(next.nestHintDelayMs, next.nestHoldMs - 100))
          return next
        })
      }

      const resetTimeSettings = () => {
        settingCancelRef.current = false
        setSettingEdit(null)
        setSettings(prev => {
          const next = Object.assign({}, prev)
          for (const def of TIMING_SETTINGS) next[def.key] = DEFAULT_SETTINGS[def.key]
          next.nestHintDelayMs = Math.max(0, Math.min(next.nestHintDelayMs, next.nestHoldMs - 100))
          return next
        })
      }

      const resetBehaviorSettings = () => {
        setSettings(prev => Object.assign({}, prev, {
          agentNoticePermanent: DEFAULT_SETTINGS.agentNoticePermanent,
          hoverClearFlash: DEFAULT_SETTINGS.hoverClearFlash,
        }))
      }

      const timingAreDefault = TIMING_SETTINGS.every(def => settings[def.key] === DEFAULT_SETTINGS[def.key])
      const behaviorAreDefault = settings.agentNoticePermanent === DEFAULT_SETTINGS.agentNoticePermanent
        && settings.hoverClearFlash === DEFAULT_SETTINGS.hoverClearFlash

      const beginSettingEdit = (def, value) => {
        settingCancelRef.current = false
        setSettingEdit(def.key)
        setSettingDraft(String(value))
      }

      const commitSettingEdit = (key) => {
        const def = TIMING_SETTINGS.find(d => d.key === key)
        if (!def) { setSettingEdit(null); return }
        const raw = settingDraft.trim()
        if (raw !== '') updateSetting(key, raw)
        setSettingEdit(null)
      }

      const cancelSettingEdit = () => {
        settingCancelRef.current = true
        setSettingEdit(null)
      }

      const closeSettings = () => {
        settingCancelRef.current = false
        setSettingEdit(null)
        setSettingsOpen(false)
      }

      const clearFlashes = () => {
        setFlashIds(prev => (prev.size > 0 ? new Set() : prev))
      }

      const clearAgentNotice = () => {
        setInstantFlashClear(true)
        setAgentNotice(null)
        setFlashIds(new Set())
        setRemovedUndo([])
      }

      const handleAgentNoticeEnter = () => {
        if (!settings.hoverClearFlash) return
        if (removedUndo.length > 0) clearFlashes()
        else clearAgentNotice()
      }

      const dismissRowHighlights = () => {
        if (removedUndo.length > 0) {
          const items = removedUndo
          setUndo(prev => {
            const base = prev && Array.isArray(prev.items) ? prev.items : []
            return { key: 'status.deleted', count: base.length + items.length, items: base.concat(items) }
          })
        }
        clearAgentNotice()
      }

      /** Format a stored notice group with the current language (open notices follow a switch). */
      const formatAgentNotice = (data) => {
        if (!data) return ''
        const parts = (data.groups || []).map(g => {
          const names = g.items.slice(0, 3).map(it => {
            if (typeof it === 'string') return shorten(it, 24)
            if (typeof it.from === 'string') return shorten(it.from, 24) + '→' + shorten(it.to, 24)
            const kids = it.kids > 0 ? tr('notice.removedKidsSuffix', { kids: it.kids }) : ''
            return shorten(it.title, 24) + kids
          }).join(tr('list.sep'))
          const head = g.items.length > 3 ? tr('list.more', { list: names }) : names
          return tr(g.key, { count: g.items.length, names: head })
        })
        return tr('notice.agent', { parts: parts.join(tr('notice.partsSep')) })
      }

      React.useEffect(() => {
        try { window.localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings)) } catch (err) { /* ignore */ }
      }, [settings])

      const refresh = React.useCallback(async () => {
        if (!sid) { setTasks([]); setLoading(false); return }
        const seq = seqRef.current
        try {
          const data = await apiGet(sid, scope, cwd)
          if (seq !== seqRef.current) return
          const nextTasks = data.tasks || []
          const prev = prevTasksRef.current
          prevTasksRef.current = nextTasks
          if (prev && Date.now() - lastLocalRef.current > 2000) {
            const before = flattenTasks(prev)
            const after = flattenTasks(nextTasks)
            const added = []
            const doneList = []
            const reopenedList = []
            const editedList = []
            const movedList = []
            const flash = []
            for (const [id, a] of after) {
              const b = before.get(id)
              if (!b) { added.push(a); flash.push(id); continue }
              if (b.title !== a.title) {
                editedList.push({ from: b.title, to: a.title })
                flash.push(id)
              } else if (b.parentId !== a.parentId) {
                movedList.push({ title: a.title })
                flash.push(id)
              }
              if (!b.done && a.done) { doneList.push(a); flash.push(id) }
              else if (b.done && !a.done) { reopenedList.push(a); flash.push(id) }
            }
            const removedItems = collectRemovedItems(prev, nextTasks)
            if (added.length || removedItems.length || doneList.length || reopenedList.length || editedList.length || movedList.length) {
              /* Store the change groups, not rendered text: the notice is formatted
                 at render time so an open notice follows a language switch. */
              const groups = []
              if (added.length) groups.push({ key: 'notice.added', items: added.map(a => a.title) })
              if (doneList.length) groups.push({ key: 'notice.done', items: doneList.map(a => a.title) })
              if (reopenedList.length) groups.push({ key: 'notice.reopened', items: reopenedList.map(a => a.title) })
              if (editedList.length) groups.push({ key: 'notice.edited', items: editedList.map(x => ({ from: x.from, to: x.to })) })
              if (movedList.length) groups.push({ key: 'notice.moved', items: movedList.map(x => x.title) })
              if (removedItems.length) groups.push({
                key: 'notice.removed',
                items: removedItems.map(it => ({ title: it.task.title, kids: countTasks(it.task) - 1 })),
              })
              setAgentNotice({ groups })
              setAgentNoticeTick(t => t + 1)
              setFlashIds(new Set(flash))
              setRemovedUndo(removedItems)
            }
          }
          setTasks(nextTasks)
          setOpen(data.open || { session: 0, workspace: 0, global: 0 })
          setWorkspace(data.workspace || null)
          setError('')
        } catch (e) {
          setError(messageOf(e))
        } finally {
          setLoading(false)
        }
      }, [sid, scope, cwd])

      React.useEffect(() => {
        setLoading(true)
        setTasks([])
        setError('')
        setExpanded(new Set())
        setChildDraftFor(null)
        setChildDraft('')
        setUndo(null)
        setEgg(null)
        setAgentNotice(null)
        setQuery('')
        setEditingId(null)
        setEditDraft('')
        if (dragCancelRef.current) dragCancelRef.current()
        if (pressCancelRef.current) pressCancelRef.current()
        dragRef.current = null
        dropRef.current = null
        lineGeoRef.current = null
        suppressClickRef.current = false
        setDrag(null)
        setPressingId(null)
        setOverParent(null)
        setInvalidParent(null)
        seqRef.current += 1
        prevTasksRef.current = null
        lastLocalRef.current = 0
        setFlashIds(new Set())
        setInstantFlashClear(false)
        setAgentNotice(null)
        setRemovedUndo([])
        refresh()
      }, [refresh])

      React.useEffect(() => () => {
        if (dragCancelRef.current) dragCancelRef.current()
        if (pressCancelRef.current) pressCancelRef.current()
      }, [])

      React.useEffect(() => {
        if (!visible || !sid) return undefined
        const timer = setInterval(refresh, 2000)
        return () => clearInterval(timer)
      }, [visible, sid, refresh])

      const applyData = (data) => {
        const nextTasks = data.tasks || []
        prevTasksRef.current = nextTasks
        setTasks(nextTasks)
        setOpen(data.open || { session: 0, workspace: 0, global: 0 })
        setWorkspace(data.workspace || null)
        setError('')
      }

      const post = async (method, body, onApplied) => {
        if (!sid) return null
        seqRef.current += 1
        lastLocalRef.current = Date.now()
        setBusy(true)
        try {
          const data = await apiPost(method, sid, scope, cwd, body)
          applyData(data)
          if (onApplied) onApplied()
          return data
        } catch (e) {
          setError(messageOf(e))
          return null
        } finally {
          setBusy(false)
        }
      }

      const addTask = () => {
        const title = draft.trim()
        if (!title || busy || !sid) return
        setDraft('')
        post('add', { title })
      }

      const toggleExpand = (id) => setExpanded(prev => {
        const next = new Set(prev)
        if (next.has(id)) next.delete(id)
        else next.add(id)
        return next
      })

      const addChild = (parentId) => {
        const title = childDraft.trim()
        if (!title || busy || !sid) return
        setChildDraft('')
        setChildDraftFor(null)
        post('add', { title, parentId }, () => setExpanded(prev => {
          const next = new Set(prev)
          next.add(parentId)
          return next
        }))
      }

      const toggle = (t) => post('toggle', { id: t.id, done: !t.done })

      /** Delete one task (done or not); remember what/where it was so undo regains its place. */
      const clearOne = async (t) => {
        const data = await post('remove', { id: t.id })
        if (data && data.removed) {
          setUndo({
            key: 'status.deleted',
            count: 1,
            items: [{
              task: data.removed,
              index: typeof data.index === 'number' ? data.index : 0,
              parentId: data.parentId || null,
            }],
          })
        }
      }

      const clearDone = async () => {
        if (query.trim()) return
        const data = await post('clear-done', {})
        if (data && Array.isArray(data.removed) && data.removed.length > 0) {
          setUndo({
            key: 'status.cleared',
            count: data.removed.length,
            items: data.removed.map(it => ({ task: it.task, index: it.index, parentId: null })),
          })
        }
      }

      const applyUndo = async () => {
        if (!undo) return
        const data = await post('restore', { items: undo.items })
        if (data) setUndo(null)
      }

      const undoAgentRemoved = async () => {
        if (removedUndo.length === 0 || busy) return
        const items = removedUndo
        const data = await post('restore', { items })
        if (!data) return
        clearAgentNotice()
        const n = Array.isArray(data.restored) ? data.restored.length : items.length
        if (n > 0) setEgg({ key: 'status.restored', params: { count: n } })
      }

      React.useEffect(() => {
        if (!undo) return undefined
        const timer = setTimeout(() => setUndo(null), settings.undoMs)
        return () => clearTimeout(timer)
      }, [undo, settings.undoMs])

      React.useEffect(() => {
        if (!egg) return undefined
        const timer = setTimeout(() => setEgg(null), settings.eggMs)
        return () => clearTimeout(timer)
      }, [egg, settings.eggMs])

      React.useEffect(() => {
        if (!agentNotice) return undefined
        if (settings.agentNoticePermanent) return undefined
        const hold = removedUndo.length > 0
          ? Math.max(settings.undoMs, settings.agentNoticeMs)
          : Math.max(200, settings.agentNoticeMs)
        const timer = setTimeout(clearAgentNotice, hold)
        return () => clearTimeout(timer)
      }, [agentNotice, agentNoticeTick, removedUndo.length, settings.agentNoticePermanent, settings.agentNoticeMs, settings.undoMs])

      React.useEffect(() => {
        if (!instantFlashClear) return undefined
        const timer = setTimeout(() => setInstantFlashClear(false), 400)
        return () => clearTimeout(timer)
      }, [instantFlashClear])

      /** Rename: used by the inline title editor. */
      const saveEdit = async (id) => {
        const title = editDraft.trim()
        if (!title) { setEditingId(null); setEditDraft(''); return }
        const data = await post('rename', { id, title })
        if (data) { setEditingId(null); setEditDraft('') }
      }

      const doReorder = async (id, targetId, position) => {
        await post('reorder', { id, targetId, position })
      }

      const doMove = async (id, parentId) => {
        await post('move', { id, parentId }, () => {
          setExpanded(prev => {
            const next = new Set(prev)
            next.add(parentId)
            return next
          })
        })
      }

      const clearBrowserSelection = () => {
        try {
          const sel = window.getSelection()
          if (sel && sel.removeAllRanges) sel.removeAllRanges()
        } catch (err) {}
      }

      /**
       * A real drag session, started by a long-press. The row follows the pointer,
       * a line shows sibling reordering, and hovering another main task highlights it.
       * A main task may only be nested under another main task after holding still for
       * the configured nest-hold duration; if its subtree would exceed MAX_DEPTH, hovering
       * shows a warning.
       */
      const beginDragSession = (t, ctx, startX, startY, alreadyMoved) => {
        if (dragCancelRef.current) dragCancelRef.current()
        let moved = !!alreadyMoved
        const nestHoldMs = Math.max(300, Number(settings.nestHoldMs) || DEFAULT_SETTINGS.nestHoldMs)
        const nestHintDelayMs = Math.max(0, Math.min(Number(settings.nestHintDelayMs) || 0, nestHoldMs - 100))
        const current = {
          id: t.id, title: t.title, depth: ctx.depth, parentId: ctx.parentId || '',
          rootId: ctx.rootId || t.id, height: treeHeight(t), x: startX, y: startY,
          nest: ctx.depth === 1 ? 'waiting' : 'off', nestHint: false,
        }
        dragRef.current = current
        setDrag(Object.assign({}, current))

        let nestTimer = null
        let hintTimer = null

        const paintLine = (next) => {
          dropRef.current = next
          lineGeoRef.current = next && next.pos !== 'into' ? next : null
          const el = lineElRef.current
          if (!el) return
          if (!next || next.pos === 'into') { el.dataset.on = 'false'; return }
          el.style.top = next.top + 'px'
          el.style.left = next.left + 'px'
          el.style.width = next.width + 'px'
          el.dataset.on = 'true'
        }

        const clearTargets = () => {
          setOverParent(null)
          setInvalidParent(null)
          paintLine(null)
        }

        const setInto = (rootId) => {
          setInvalidParent(null)
          setOverParent(rootId || null)
          paintLine(rootId ? { id: rootId, pos: 'into' } : null)
        }

        const setInvalid = (rootId) => {
          setOverParent(null)
          setInvalidParent(rootId || null)
          paintLine(null)
        }

        const onMove = (ev) => {
          const cur = dragRef.current
          if (!cur) return
          if (!moved && (Math.abs(ev.clientX - startX) > 3 || Math.abs(ev.clientY - startY) > 3)) moved = true
          cur.x = ev.clientX
          cur.y = ev.clientY
          if (nestTimer) {
            const hx = ev.clientX - startX
            const hy = ev.clientY - startY
            if (hx * hx + hy * hy > 36) {
              clearTimeout(nestTimer)
              nestTimer = null
              if (hintTimer) { clearTimeout(hintTimer); hintTimer = null }
              cur.nest = 'off'
              cur.nestHint = false
            }
          }
          setDrag(Object.assign({}, cur))
          const under = document.elementFromPoint(ev.clientX, ev.clientY)
          const insidePanel = under && under.closest ? under.closest('.tp-root') : null
          if (!insidePanel) { clearTargets(); return }
          const rowEl = under.closest ? under.closest('[data-task-id]') : null
          if (!rowEl) return
          const id = rowEl.getAttribute('data-task-id')
          const parent = rowEl.getAttribute('data-parent-id') || ''
          const root = rowEl.getAttribute('data-root-id') || id
          if (id === cur.id) { clearTargets(); return }

          // Another main task's subtree: reparent (subtasks always; main tasks once nest-ready).
          const canNest = root !== cur.rootId && (cur.depth > 1 || (cur.depth === 1 && cur.nest === 'ready'))
          if (canNest) {
            if (cur.height <= MAX_DEPTH - 1) setInto(root)
            else setInvalid(root)
            return
          }

          if (parent === cur.parentId) {
            const box = rowEl.getBoundingClientRect()
            const mid = box.top + box.height / 2
            let pos = ev.clientY < mid ? 'before' : 'after'
            const prev = dropRef.current
            if (prev && prev.pos !== 'into' && prev.id === id && Math.abs(ev.clientY - mid) < 4) pos = prev.pos
            const top = (pos === 'before' ? box.top : box.bottom) - 1
            const left = box.left + 26
            const width = Math.max(40, box.width - 36)
            setOverParent(null)
            setInvalidParent(null)
            if (prev && prev.pos !== 'into' && prev.id === id && prev.pos === pos
              && Math.abs(prev.top - top) < 1 && Math.abs(prev.left - left) < 1) return
            paintLine({ id, pos, top, left, width })
            return
          }
          clearTargets()
        }

        const cleanup = () => {
          if (nestTimer) { clearTimeout(nestTimer); nestTimer = null }
          if (hintTimer) { clearTimeout(hintTimer); hintTimer = null }
          window.removeEventListener('pointermove', onMove)
          window.removeEventListener('pointerup', onUp)
          window.removeEventListener('pointercancel', onCancel)
          window.removeEventListener('keydown', onKey)
          window.removeEventListener('blur', onCancel)
        }
        const finish = (commit) => {
          cleanup()
          const from = dragRef.current
          const to = dropRef.current
          dragCancelRef.current = null
          dragRef.current = null
          dropRef.current = null
          lineGeoRef.current = null
          setDrag(null)
          setOverParent(null)
          setInvalidParent(null)
          if (moved) {
            suppressClickRef.current = true
            setTimeout(() => { suppressClickRef.current = false }, 220)
          }
          if (commit && from && to) {
            if (to.pos === 'into') doMove(from.id, to.id)
            else doReorder(from.id, to.id, to.pos)
          }
        }
        const onUp = () => finish(true)
        const onCancel = () => finish(false)
        const onKey = (ev) => { if (ev.key === 'Escape') { ev.preventDefault(); finish(false) } }

        if (ctx.depth === 1) {
          hintTimer = setTimeout(() => {
            hintTimer = null
            const cur = dragRef.current
            if (!cur || cur.nest !== 'waiting') return
            cur.nestHint = true
            setDrag(Object.assign({}, cur))
          }, nestHintDelayMs)
          nestTimer = setTimeout(() => {
            nestTimer = null
            const cur = dragRef.current
            if (!cur) return
            cur.nest = 'ready'
            setDrag(Object.assign({}, cur))
          }, nestHoldMs)
        }

        window.addEventListener('pointermove', onMove)
        window.addEventListener('pointerup', onUp)
        window.addEventListener('pointercancel', onCancel)
        window.addEventListener('keydown', onKey)
        window.addEventListener('blur', onCancel)
        dragCancelRef.current = () => finish(false)
        onMove({ clientX: startX, clientY: startY })
      }

      /**
       * Press arm: holding the configured press delay or moving more than 8px lifts the row into dragging.
       * A click that does not move stays a click (slow clicks still expand/collapse).
       */
      const beginPress = (e, t, ctx) => {
        if (e.button !== 0) return
        if (editingId === t.id) return
        const target = e.target
        if (target && target.closest && target.closest('button, input, textarea, select, a')) return
        if (dragCancelRef.current) dragCancelRef.current()
        if (pressCancelRef.current) pressCancelRef.current()
        const startX = e.clientX
        const startY = e.clientY
        let lastX = startX
        let lastY = startY
        let timer = null
        setPressingId(t.id)

        const cleanup = () => {
          if (timer) { clearTimeout(timer); timer = null }
          window.removeEventListener('pointermove', onMove)
          window.removeEventListener('pointerup', onUp)
          window.removeEventListener('pointercancel', onUp)
          window.removeEventListener('blur', onUp)
          pressCancelRef.current = null
          setPressingId(null)
        }
        const onMove = (ev) => {
          lastX = ev.clientX
          lastY = ev.clientY
          const dx = ev.clientX - startX
          const dy = ev.clientY - startY
          if (dx * dx + dy * dy > 64) {
            cleanup()
            clearBrowserSelection()
            beginDragSession(t, ctx, lastX, lastY, true)
          }
        }
        const onUp = () => cleanup()
        const activate = () => {
          cleanup()
          clearBrowserSelection()
          beginDragSession(t, ctx, lastX, lastY)
        }

        timer = setTimeout(activate, settings.pressMs)
        window.addEventListener('pointermove', onMove)
        window.addEventListener('pointerup', onUp)
        window.addEventListener('pointercancel', onUp)
        window.addEventListener('blur', onUp)
        pressCancelRef.current = cleanup
      }

      /* Once the drop-line element mounts, apply the gap already chosen by the last pointermove. */
      React.useEffect(() => {
        if (!drag) return
        const el = lineElRef.current
        const geo = lineGeoRef.current
        if (!el) return
        if (!geo) { el.dataset.on = 'false'; return }
        el.style.top = geo.top + 'px'
        el.style.left = geo.left + 'px'
        el.style.width = geo.width + 'px'
        el.dataset.on = 'true'
      }, [drag && drag.id])

      const toMarkdown = () => {
        const lines = []
        const walk = (list, d) => {
          for (const t of list) {
            lines.push('  '.repeat(d) + '- [' + (t.done ? 'x' : ' ') + '] ' + t.title)
            walk(Array.isArray(t.children) ? t.children : [], d + 1)
          }
        }
        walk(tasks, 0)
        return lines.join('\n')
      }

      const copyMarkdown = async () => {
        try {
          await navigator.clipboard.writeText(toMarkdown())
          setEgg({ key: 'status.copied' })
        } catch (e) {
          setEgg({ key: 'status.copyFail', params: { message: messageOf(e) } })
        }
      }

      const exportJson = () => {
        try {
          const payload = { plugin: 'dsh-task-pad', format: 1, scope, exportedAt: new Date().toISOString(), tasks }
          const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' })
          const url = URL.createObjectURL(blob)
          const a = document.createElement('a')
          a.href = url
          a.download = 'dsh-task-pad-' + scope + '.json'
          document.body.appendChild(a)
          a.click()
          a.remove()
          // The desktop asks for a save location; keep the blob alive while that dialog is open.
          setTimeout(() => URL.revokeObjectURL(url), 600000)
          setEgg({ key: 'status.exported', params: { count: tasks.length } })
        } catch (e) {
          setEgg({ key: 'status.exportFail', params: { message: messageOf(e) } })
        }
      }

      const importFile = async (e) => {
        const file = e.target.files && e.target.files[0]
        e.target.value = ''
        if (!file) return
        try {
          const obj = JSON.parse(await file.text())
          const list = Array.isArray(obj) ? obj : (obj && Array.isArray(obj.tasks) ? obj.tasks : null)
          if (!list) { setEgg({ key: 'status.badFormat' }); return }
          const data = await post('import', { tasks: list })
          if (data) {
            setEgg(data.skipped
              ? { key: 'status.importedWithSkipped', params: { count: data.imported, skipped: data.skipped } }
              : { key: 'status.imported', params: { count: data.imported } })
          }
        } catch (err) {
          setEgg({ key: 'status.importFail', params: { message: messageOf(err) } })
        }
      }

      /** Prune the tree for a search query: a hit keeps its whole subtree; ancestors stay as paths. */
      function pruneForSearch(list, needle) {
        if (!needle) return list
        const out = []
        for (const t of list) {
          const kids = Array.isArray(t.children) ? t.children : []
          const fkids = pruneForSearch(kids, needle)
          const hit = String(t.title).toLowerCase().includes(needle)
          if (hit) out.push(t)
          else if (fkids.length) out.push(Object.assign({}, t, { children: fkids }))
        }
        return out
      }

      const activeScope = SCOPES.find(s => s.id === scope) || SCOPES[0]
      let scopeHint = tr(activeScope.hint)
      if (scope === 'workspace') {
        scopeHint = workspace
          ? tr('scope.workspaceLabel', { name: workspace.title || workspace.path })
          : tr('scope.noWorkspace')
      }
      const scopeUsable = scope !== 'workspace' || !!workspace

      const emptyText = scope === 'session'
        ? tr('empty.session')
        : (scope === 'workspace' ? tr('empty.workspace') : tr('empty.global'))

      const attribution = (t) => {
        if (!t.done) return null
        if (t.doneBy === 'agent') {
          return h('span', {
            className: 'tp-by', title: tr('row.byAgentDone'), 'aria-label': tr('row.byAgentDone'),
          }, h(SparkleIcon))
        }
        if (t.doneBy === 'user') {
          return h('span', {
            className: 'tp-by', title: tr('row.byYouDone'), 'aria-label': tr('row.byYouDone'),
          }, h(UserIcon))
        }
        return null
      }

      /** Small inline icon right after the title naming who created the task. */
      const creatorBadge = (t) => {
        if (t.createdBy !== 'agent' && t.createdBy !== 'user') return null
        const agent = t.createdBy === 'agent'
        return h('span', {
          className: 'tp-by tp-by-inline',
          title: agent ? tr('row.byAgentCreated') : tr('row.byYouCreated'),
          'aria-label': agent ? tr('row.byAgentCreated') : tr('row.byYouCreated'),
        }, h(agent ? SparkleIcon : UserIcon))
      }

      /**
       * Render one task and (when expanded) its subtasks, recursively.
       * depth: 1 for a top-level task, 2 for its subtasks, ... up to MAX_DEPTH.
       */
      const renderNode = (t, depth, parentId, rootId) => {
        const kids = Array.isArray(t.children) ? t.children : []
        const hasKids = kids.length > 0
        const searching = query.trim() !== ''
        const isOpen = searching ? true : expanded.has(t.id)
        const doneKids = kids.filter(k => k.done).length
        const nested = depth > 1
        const editing = editingId === t.id
        let rowClass = nested ? 'tp-row tp-child' : 'tp-row'
        if (drag && drag.id === t.id) rowClass += ' tp-dragging'
        if (overParent === t.id) rowClass += ' tp-drop-into'
        if (invalidParent === t.id) rowClass += ' tp-drop-invalid'
        if (pressingId === t.id) rowClass += ' tp-pressing'
        if (flashIds.has(t.id)) rowClass += ' tp-flash'
        return h('div', { key: t.id, className: 'tp-item' },
          h('div', {
            'data-done': t.done ? 'true' : undefined,
            'data-foldable': hasKids ? 'true' : undefined,
            'data-task-id': t.id,
            'data-parent-id': parentId || '',
            'data-root-id': rootId || t.id,
            className: rowClass,
            title: editing ? undefined : ((hasKids ? (isOpen ? tr('row.collapse') : tr('row.expand')) + ' · ' : '') + tr('row.longPressHint')),
            onMouseEnter: settings.hoverClearFlash && flashIds.has(t.id) ? dismissRowHighlights : undefined,
            onClickCapture: editing ? undefined : () => {
              if (!suppressClickRef.current && flashIds.has(t.id)) dismissRowHighlights()
            },
            onPointerDown: (e) => beginPress(e, t, { depth, parentId: parentId || '', rootId }),
            onClick: editing ? undefined : (hasKids ? () => {
              if (suppressClickRef.current) return
              toggleExpand(t.id)
            } : undefined),
          },
            hasKids
              ? h('button', {
                  type: 'button',
                  className: 'tp-chev',
                  'data-open': isOpen ? 'true' : undefined,
                  'aria-label': isOpen ? tr('row.collapse') : tr('row.expand'),
                  title: isOpen ? tr('row.collapse') : tr('row.expand'),
                  onClick: (e) => { e.stopPropagation(); toggleExpand(t.id) },
                }, h(ChevronIcon))
              : h('span', { className: 'tp-chev-space' }),
            h('button', {
              type: 'button',
              role: 'checkbox',
              'aria-checked': !!t.done,
              className: 'tp-box',
              'data-on': t.done ? 'true' : undefined,
              title: t.done ? tr('row.unmarkDone') : tr('row.markDone'),
              'aria-label': t.done
                ? tr('row.unmarkDoneAria', { title: t.title })
                : tr('row.markDoneAria', { title: t.title }),
              onClick: (e) => { e.stopPropagation(); toggle(t) },
            }, t.done ? h(CheckIcon) : null),
            editing
              ? h('input', {
                  className: 'tp-input tp-editinput',
                  value: editDraft,
                  autoFocus: true,
                  'aria-label': tr('row.editAria'),
                  onClick: (e) => e.stopPropagation(),
                  onChange: (e) => setEditDraft(e.target.value),
                  onBlur: () => { setEditingId(null); setEditDraft('') },
                  onKeyDown: (e) => {
                    if (e.key === 'Enter') { e.preventDefault(); saveEdit(t.id) }
                    else if (e.key === 'Escape') { setEditingId(null); setEditDraft('') }
                  },
                })
              : h('span', {
                  className: 'tp-text',
                  title: tr('row.editTitle'),
                  onContextMenu: (e) => {
                    e.preventDefault()
                    e.stopPropagation()
                    setEditingId(t.id)
                    setEditDraft(t.title)
                  },
                }, t.title, creatorBadge(t)),
            h('span', { className: 'tp-tools' },
              hasKids ? h('span', { className: 'tp-progress' }, doneKids + '/' + kids.length) : null,
              attribution(t),
              h('button', {
                type: 'button',
                className: 'tp-addsub',
                'aria-label': tr('row.addSub'),
                title: tr('row.addSub'),
                onClick: (e) => {
                  e.stopPropagation()
                  if (depth >= MAX_DEPTH) {
                    setEgg({ key: 'row.tooDeep' })
                    return
                  }
                  setChildDraft('')
                  setChildDraftFor(childDraftFor === t.id ? null : t.id)
                },
              }, h(PlusIcon)),
              h('button', {
                type: 'button',
                className: 'tp-clear',
                title: tr('row.delete'),
                'aria-label': nested ? tr('row.deleteSub') : tr('row.deleteTask'),
                onClick: (e) => { e.stopPropagation(); clearOne(t) },
              }, h(CloseIcon)))),
          hasKids && isOpen
            ? h('div', { className: 'tp-children' }, kids.map(k => renderNode(k, depth + 1, t.id, rootId || t.id)))
            : null,
          childDraftFor === t.id
            ? h('form', {
                className: 'tp-inline',
                onSubmit: (e) => { e.preventDefault(); addChild(t.id) },
              },
                h('input', {
                  className: 'tp-input',
                  value: childDraft,
                  autoFocus: true,
                  placeholder: tr('child.placeholder'),
                  'aria-label': tr('child.aria'),
                  onChange: (e) => setChildDraft(e.target.value),
                  onKeyDown: (e) => {
                    if (e.key === 'Escape') { setChildDraftFor(null); setChildDraft('') }
                  },
                }),
                h('button', {
                  className: 'tp-addbtn', type: 'submit', disabled: busy || !childDraft.trim(),
                }, tr('add.button')))
            : null)
      }

      const needle = query.trim().toLowerCase()
      const visibleTasks = pruneForSearch(tasks, needle)
      const pending = visibleTasks.filter(t => !t.done)
      const done = visibleTasks.filter(t => t.done)

      let body
      if (loading && tasks.length === 0) {
        body = h('div', { className: 'tp-muted', style: { textAlign: 'center' } }, tr('loading'))
      } else if (tasks.length === 0) {
        body = h('div', { className: 'tp-empty' }, h(EmptyIcon), h('span', null, emptyText))
      } else if (visibleTasks.length === 0) {
        body = h('div', { className: 'tp-empty' }, h(EmptyIcon),
          h('span', null, tr('empty.search', { query: query.trim() })))
      } else {
        body = h(React.Fragment, null,
          h('div', { className: 'tp-list' }, pending.map(t => renderNode(t, 1, '', t.id))),
          done.length > 0
            ? h(React.Fragment, null,
                h('div', { className: 'tp-sep' },
                  h('span', null, tr('done.header', { count: done.length }) + (needle ? tr('done.searching') : '')),
                  h('button', {
                    type: 'button', className: 'tp-link', onClick: clearDone, disabled: busy || !!needle,
                    title: needle ? tr('clearDoneTitle') : undefined,
                  }, tr('clearDone'))),
                h('div', { className: 'tp-list' }, done.map(t => renderNode(t, 1, '', t.id))))
            : null)
      }

      let dragTag = null
      let dragTagClass = 'tp-dragmode'
      let nestBar = null
      if (overParent) { dragTag = tr('drag.into'); dragTagClass += ' tp-dragmode-into' }
      else if (invalidParent) dragTag = tr('drag.cannot')
      else if (drag && drag.depth === 1) {
        if (drag.nest === 'ready') {
          dragTag = tr('drag.ready')
          dragTagClass += ' tp-dragmode-ready'
        } else if (drag.nest === 'waiting' && drag.nestHint) {
          dragTag = tr('drag.waiting')
          dragTagClass += ' tp-dragmode-wait'
          nestBar = h('span', {
            className: 'tp-nestbar',
            style: { animationDuration: settings.nestHoldMs + 'ms', animationDelay: '-' + settings.nestHintDelayMs + 'ms' },
          })
        }
      }

      return h('div', {
        className: 'tp-root',
        'data-dragging': drag ? 'true' : undefined,
        'data-flash-instant': instantFlashClear ? 'true' : undefined,
      },
        h('style', null, CSS),
        h('div', { className: 'tp-head' },
          h('span', { className: 'tp-title' }, tr('title')),
          h('span', { className: 'tp-headtools' },
            h('button', {
              type: 'button', className: 'tp-iconbtn', title: tr('import.title'),
              'aria-label': tr('import.aria'), onClick: () => {
                if (fileInputRef.current) fileInputRef.current.click()
              },
            }, h(UploadIcon)),
            h('button', {
              type: 'button', className: 'tp-iconbtn', title: tr('copy.title'),
              'aria-label': tr('copy.aria'), onClick: copyMarkdown,
            }, h(CopyIcon)),
            h('button', {
              type: 'button', className: 'tp-iconbtn', title: tr('export.title'),
              'aria-label': tr('export.aria'), onClick: exportJson,
            }, h(DownloadIcon)),
            h('button', {
              type: 'button', className: 'tp-iconbtn', title: tr('refresh'), 'aria-label': tr('refresh'), onClick: refresh,
            }, h(RefreshIcon)),
            h('button', {
              type: 'button', className: 'tp-iconbtn', 'data-on': settingsOpen ? 'true' : undefined,
              title: tr('settings.title'), 'aria-label': tr('settings.title'), 'aria-expanded': settingsOpen ? 'true' : 'false',
              onClick: () => { setSettingEdit(null); setSettingsOpen(v => !v) },
            }, h(SettingsIcon))),
          h('input', {
            type: 'file',
            ref: fileInputRef,
            accept: '.json,application/json',
            style: { display: 'none' },
            onChange: importFile,
          })),
        settingsOpen ? h('div', { className: 'tp-settings', role: 'group', 'aria-label': tr('settings.title') },
          h('div', { className: 'tp-setsection' }, tr('settings.language')),
          h('div', { className: 'tp-langrow' },
            h('select', {
              className: 'tp-langsel',
              value: settings.language,
              'aria-label': tr('settings.languageAria'),
              onChange: (e) => updateSetting('language', e.target.value),
            },
              h('option', { value: 'auto' }, tr('language.auto')),
              LANGUAGES.map(l => h('option', { key: l.id, value: l.id }, l.label)))),
          h('hr', { className: 'tp-setsep' }),
          h('div', { className: 'tp-setsection' }, tr('settings.timing')),
          TIMING_SETTINGS.map(def => {
            const max = def.key === 'nestHintDelayMs' ? Math.max(def.min, settings.nestHoldMs - 100) : def.max
            const value = Math.min(settings[def.key], max)
            const disabled = def.key === 'agentNoticeMs' && settings.agentNoticePermanent
            return h('div', { className: 'tp-setrow', key: def.key },
              h('span', { className: 'tp-setlabel' }, tr(def.label)),
              settingEdit === def.key
                ? h('input', {
                    type: 'number', className: 'tp-setvalinput',
                    value: settingDraft, min: def.min, max, step: def.step,
                    autoFocus: true,
                    'aria-label': tr('settings.msAria', { label: tr(def.label) }),
                    onFocus: (e) => e.currentTarget.select(),
                    onChange: (e) => setSettingDraft(e.target.value),
                    onKeyDown: (e) => {
                      if (e.key === 'Enter') { e.preventDefault(); commitSettingEdit(def.key) }
                      else if (e.key === 'Escape') { e.preventDefault(); cancelSettingEdit() }
                    },
                    onBlur: () => {
                      if (settingCancelRef.current) { settingCancelRef.current = false; return }
                      commitSettingEdit(def.key)
                    },
                  })
                : h('button', {
                    type: 'button', className: 'tp-setval', title: tr('settings.valueTitle'),
                    onClick: () => beginSettingEdit(def, value),
                  }, value + ' ms'),
              h('input', {
                type: 'range', className: 'tp-setrange', min: def.min, max, step: def.step, value,
                'aria-label': tr(def.label), disabled,
                onChange: (e) => {
                  const v = Number(e.target.value)
                  if (settingEdit === def.key) setSettingDraft(String(v))
                  updateSetting(def.key, v)
                },
              }),
              h('span', { className: 'tp-sethint tp-setrowhint' }, tr(def.hint)))
          }),
          h('div', { className: 'tp-sethint' }, tr('settings.timingHint')),
          h('hr', { className: 'tp-setsep' }),
          h('div', { className: 'tp-setsection' }, tr('settings.notifications')),
          h('label', { className: 'tp-setcheck' },
            h('input', {
              type: 'checkbox', checked: settings.agentNoticePermanent,
              onChange: (e) => updateSetting('agentNoticePermanent', e.target.checked),
            }), tr('settings.permanent')),
          h('label', { className: 'tp-setcheck' },
            h('input', {
              type: 'checkbox', checked: settings.hoverClearFlash,
              onChange: (e) => updateSetting('hoverClearFlash', e.target.checked),
            }), tr('settings.hover')),
          h('div', { className: 'tp-sethint' }, tr('settings.hoverHint')),
          h('hr', { className: 'tp-setsep' }),
          h('div', { className: 'tp-setactions' },
            h('div', { className: 'tp-setresetrow' },
              h('button', {
                type: 'button', className: 'tp-setreset', onClick: resetTimeSettings, disabled: timingAreDefault,
              }, tr('settings.resetTiming')),
              h('button', {
                type: 'button', className: 'tp-setreset', onClick: resetBehaviorSettings, disabled: behaviorAreDefault,
              }, tr('settings.resetBehavior'))),
            h('button', {
              type: 'button', className: 'tp-setclose', onClick: closeSettings,
            }, tr('settings.done'))),
        ) : null,
        h('div', { className: 'tp-tabs', role: 'tablist' },
          SCOPES.map(s => h('button', {
            key: s.id,
            type: 'button',
            role: 'tab',
            'aria-selected': scope === s.id,
            'data-on': scope === s.id ? 'true' : undefined,
            className: 'tp-tab',
            title: tr(s.hint),
            onClick: () => setScope(s.id),
          },
            h('span', null, tr(s.label)),
            open && open[s.id] > 0 ? h('span', { className: 'tp-count' }, open[s.id]) : null))),
        h('div', { className: 'tp-hint' }, scopeHint),
        h('form', {
          className: 'tp-addrow',
          onSubmit: (e) => { e.preventDefault(); addTask() },
        },
          h('input', {
            className: 'tp-input',
            value: draft,
            placeholder: tr('add.placeholder'),
            'aria-label': tr('add.aria'),
            disabled: !sid || !scopeUsable,
            onChange: (e) => setDraft(e.target.value),
          }),
          h('button', {
            className: 'tp-addbtn',
            type: 'submit',
            disabled: busy || !draft.trim() || !scopeUsable,
          }, tr('add.button'))),
        h('div', { className: 'tp-searchrow' },
          h('input', {
            className: 'tp-input',
            type: 'search',
            value: query,
            placeholder: tr('search.placeholder'),
            'aria-label': tr('search.aria'),
            onChange: (e) => setQuery(e.target.value),
          })),
        error ? h('div', { className: 'tp-err' }, error) : null,
        body,
        egg ? h('div', { className: 'tp-egg', role: 'status' }, tr(egg.key, egg.params)) : null,
        agentNotice
          ? h('div', {
              key: agentNoticeTick,
              className: 'tp-agenttoast' + (removedUndo.length > 0 ? ' tp-hasundo' : ''), role: 'status',
              title: removedUndo.length > 0
                ? tr('toast.undoHint')
                : tr(settings.hoverClearFlash ? 'toast.hoverHint' : 'toast.clickHint'),
              onMouseEnter: handleAgentNoticeEnter,
              onClick: removedUndo.length > 0 ? undefined : clearAgentNotice,
            },
              h('span', { className: 'tp-agentdot' }),
              h('span', { className: 'tp-agenttext' }, formatAgentNotice(agentNotice)),
              removedUndo.length > 0
                ? h('button', {
                    type: 'button',
                    className: 'tp-agentundo',
                    disabled: busy,
                    onClick: (e) => { e.stopPropagation(); undoAgentRemoved() },
                  }, tr('undo'))
                : null)
          : null,
        undo
          ? h('div', { className: 'tp-undo', role: 'status' },
              h('span', null, tr(undo.key, { count: undo.count })),
              h('button', { type: 'button', className: 'tp-undo-btn', onClick: applyUndo, disabled: busy }, tr('undo')))
          : null,
        drag
          ? h('div', {
              className: 'tp-dragghost',
              style: { transform: 'translate3d(' + drag.x + 'px,' + (drag.y + 16) + 'px,0) translateX(-50%)' },
            },
              h('span', { className: 'tp-dragcard' },
                h('span', { className: 'tp-dragdot' }),
                h('span', { className: 'tp-dragtitle' }, drag.title),
                dragTag ? h('span', { className: dragTagClass }, dragTag, nestBar) : null))
          : null,
        drag && invalidParent
          ? h('div', {
              className: 'tp-dragwarn',
              style: { transform: 'translate3d(' + drag.x + 'px,' + (drag.y + 52) + 'px,0) translateX(-50%)' },
            }, tr('drag.warn', { max: MAX_DEPTH }))
          : null,
        drag ? h('div', { className: 'tp-dropline', ref: lineElRef }) : null)
    }

    return {
      inject: ['betterSidebar'],
      apply(ctx) {
        ctx.effect(() => ctx.betterSidebar.registerTab({
          id: 'task-pad',
          title: () => translate(currentLanguage, 'title'),
          description: () => translate(currentLanguage, 'tab.description'),
          order: 120,
          single: true,
          component: TaskPad,
        }))
      },
    }
  },
})
