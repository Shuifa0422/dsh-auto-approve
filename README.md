# dsh-auto-approve（自动审批）

为 DeepSeek Harness 增加一个**仅当前会话生效**的第四档权限模式：**自动审批**。

## 行为

- 权限选择器（输入框旁的访问模式）从三档变为四档：仅可查看、工作区内修改、完全权限、**自动审批**。
- 默认权限仍是**工作区内修改**，没有改变。
- **自动审批**保留工作区内沙箱，但会自动批准本会话中的所有审批请求（包括沙箱越权升级），因此不会出现确认弹窗。
- 切换到自动审批**不弹确认框**，立即生效。
- 权限选择器中「自动审批」前面带有与其它三档相同风格的盾牌图标（`client.js` 通过 DOM 注入原生 `AutoReviewArtwork` 实现，因为客户端图标表是按内置机器值硬编码的，自定义预设默认无图标）。
- 该模式是会话级覆盖：只对手动切换到的那个会话生效，新建会话仍回到工作区内修改；切回其它档即恢复正常审批。

## 使用

在会话开始时或中途，点击输入框旁的访问模式选择器，选择 **自动审批** 即可。需要停止时切回 **工作区内修改**。

## 安全说明

自动审批会代替你批准工具调用与沙箱升级请求。请仅在信任当前任务时启用，用完及时切回。

## 实现要点

- `cordis.patch.yml` 覆盖 `permission` 行的 `presets` 表，追加 `auto-approve`（`sandbox=workspace-write`, `approval=ask`）。因为 patch 是整表替换，三个内置预设原样重述；自定义机器名不会触发选择器内置的确认门。
- `index.js` 以 `{ prepend: true }` 监听 `approval/request`，仅当 `permissionPresets.current(session) === 'auto-approve'` 时返回 `allowed-once`，先于转发到网页 UI 的 answerer 拦截请求，因此不会弹出确认面板；其它会话/模式调用 `next()` 原样放行。
- `client.js` 是客户端半部分（`dsh.client.platform: web`，由 `./client` 导出自动发现）。它监听 DOM 变化，给标签为「自动审批」的菜单项（`button[role="menuitem"]`）和触发器（`aria-label` 含该标签）注入与内置 `AutoReviewArtwork` 相同的盾牌对勾 SVG，注入幂等且会在 React 重渲染后重新应用。
