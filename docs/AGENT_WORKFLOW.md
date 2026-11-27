# Agent Workflow

## Looping

1. 读取现有代码，输出现状诊断和迁移计划。
2. 创建目标目录结构和基础配置。
3. 重构后端 schema、config、errors。
4. 实现 NetEase client。
5. 实现 service 和 engine。
6. 实现 API routes。
7. 补测试。
8. 实现前端工程。
9. 打通前后端。
10. 实现导出、历史、缓存、诊断。
11. 补文档和脚本。
12. 运行测试、lint、格式化，修复问题。
13. 输出最终变更摘要和 macOS App 计划。

## Multi-Version Upgrade Loops

A. 更新产品文档，明确多版本混搭和 macOS 菜单栏模式。  
B. 更新 schema，加入 `SongVersionCandidate`、`VersionGroups`、`VersionedComment`、`MixedCommentsResponse`。  
C. 实现歌手标准化和版本分组逻辑。  
D. 实现 `MultiVersionCommentEngine`。  
E. 实现 `/api/comments/mixed`。  
F. 补充后端测试。  
G. 前端增加多版本选择 UI。  
H. 前端增加混合评论池和来源标签。  
I. 增加设置页和默认设置。  
J. 增加 macOS 菜单栏 compact view。  
K. 初始化 Tauri desktop 目录。  
L. 补文档、脚本、验收清单。

每轮记录：

- 修改文件。
- 修改原因。
- 运行检查。
- 下一步计划。

## Agents

Product Agent：定义“无需登录公开评论聚合器”的边界，不允许 Cookie、验证码绕过、代理池和私密数据访问；维护 same_artist / overlap_artist / different_artist 的默认选择规则。

Architecture Agent：维护前后端解耦、后端分层、统一错误、缓存策略和多版本评论池数据流。

Backend Agent：实现客户端、服务层、单曲/多版本 engine、API、缓存、历史、导出和测试。

Frontend Agent：实现搜索、版本分组、多选、混合评论池、来源标签、设置、菜单栏 compact view 和响应式 UI。

Desktop Agent：维护 Tauri 菜单栏窗口、完整窗口、sidecar、本地数据目录和打包方案。

QA Agent：覆盖解析、缓存、导出、API、前端构建和手动验收。

Docs Agent：保持 README 和 docs 与代码同步。
