## 1. 架构设计

```mermaid
flowchart TB
    subgraph "前端层"
        A["React + TypeScript"]
        B["Zustand 状态管理"]
        C["React Router 路由"]
        D["Tailwind CSS 样式"]
    end
    subgraph "数据层"
        E["localStorage 持久化"]
        F["Mock 数据种子"]
    end
    subgraph "功能模块"
        G["扫码模块 (html5-qrcode)"]
        H["图片模块 (FileReader API)"]
        I["通知模块 (Notification API)"]
        J["导出模块 (CSV 生成)"]
    end
    A --> B
    A --> C
    A --> D
    B --> E
    B --> F
    A --> G
    A --> H
    A --> I
    A --> J
```

## 2. 技术说明

- 前端：React@18 + TypeScript + Tailwind CSS@3 + Vite
- 初始化工具：vite-init
- 后端：无（纯前端，数据存储在 localStorage）
- 数据库：无（使用 localStorage + Zustand persist 中间件）

## 3. 路由定义

| 路由 | 用途 |
|------|------|
| / | 首页提醒 - 红黄绿三色状态概览和材料列表 |
| /scan | 扫码录入 - 扫描条码建档和信息填写 |
| /album | 证照相册 - 证照图片浏览和管理 |
| /todo | 今日待办 - 当天到期事项处理 |
| /messages | 消息记录 - 通知历史和月末导出 |

## 4. API定义

无后端API，所有数据通过 Zustand store 在前端管理。

## 5. 服务端架构

不适用（纯前端项目）

## 6. 数据模型

### 6.1 数据模型定义

```mermaid
erDiagram
    Material ||--o{ Certificate : has
    Material ||--o{ OperationLog : has
    Material {
        string id PK
        string name
        string barcode
        string category
        string registrationNo
        string authLetterNo
        string inspectionReportNo
        date expireDate
        string batchNo
        number remainingStock
        string department
        string status
        datetime createdAt
        datetime updatedAt
    }
    Certificate {
        string id PK
        string materialId FK
        string type
        string imageUrl
        datetime uploadedAt
    }
    OperationLog {
        string id PK
        string materialId FK
        string action
        string operator
        datetime operatedAt
        string detail
    }
    Notification {
        string id PK
        string title
        string content
        string materialId FK
        boolean read
        datetime createdAt
    }
```

### 6.2 数据定义

- **Material.status**: pending（待处理）| renewing（续证中）| replaced（已换证）| stop_purchase（停止采购）| scrapped（报废）
- **Material.category**: injection（注射类）| device_dressing（械字号敷料）| disposable（一次性耗材）
- **Certificate.type**: registration（注册证）| authorization（授权书）| inspection（检测报告）
- **OperationLog.action**: create（创建）| update（更新）| renew（续证）| replace（换证）| stop（停止采购）| scrap（报废）| photo_upload（上传证照）
- **到期状态计算**: 红色（≤3天）、黄色（4-14天）、绿色（>14天）
- **库存预警阈值**: 到期≤14天 且 剩余库存≥10件时触发预警
