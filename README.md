# 梦笔生花 · 羽毛球教练预约平台

学员可以比较教练、沟通需求、选择场地和时段。教练确认后，学员完成模拟支付。管理员在独立后台审核教练申请、处理退款并查看订单。

**Next.js · TypeScript · NestJS · PostgreSQL · Prisma**

## 一笔预约如何流转

```mermaid
stateDiagram-v2
    [*] --> pending_coach_confirm: 学员提交
    pending_coach_confirm --> cancelled: 教练拒绝
    pending_coach_confirm --> pending_payment: 教练确认
    pending_payment --> scheduled: 模拟支付
    scheduled --> completed: 课程完成
    scheduled --> refunding: 申请退款
    refunding --> scheduled: 部分退款或驳回
    refunding --> refunded: 全额退款
```

- [订单服务](apps/api/src/orders/orders.service.ts)检查操作身份、订单归属、允许的状态和退款金额。重复支付已成功的订单时复用原支付记录。
- [持久层](apps/api/src/orders/prisma-orders.repository.ts)用 Prisma 事务协调订单、支付和退款记录。[数据库模型](packages/database/prisma/schema.prisma)中还包含教练资质、场地、聊天和评价等 15 个模型。
- [单元与接口测试](apps/api/src/orders/orders.spec.ts)覆盖跨账号操作、重复支付、部分退款和重复评价。测试使用内存仓储，可以先验证业务规则，再配置本地数据库。

## 快速验证

测试环境使用 Node.js 24.22.3 和 pnpm 10.0.0。在支持 Corepack 的终端运行以下命令。已安装对应版本 pnpm 时可以省略 `corepack` 前缀。

```bash
corepack pnpm install --frozen-lockfile
corepack pnpm db:generate
corepack pnpm --filter @mengbi/api test
corepack pnpm -r --if-present typecheck
```

5 个测试套件共 42 项，覆盖登录与角色权限、场地、教练、聊天和订单。Windows 上若测试工作进程异常退出，优先核对 Node 版本和单工作线程设置。

## 启动演示环境

1. 创建独立的空 PostgreSQL 开发库。复制根目录的 [.env.example](.env.example) 为 `.env`，根据本机环境填写 `DATABASE_URL`。不要指向已有业务库。
2. 运行以下命令应用仓库内的迁移、写入演示数据并启动应用。

```bash
corepack pnpm db:migrate:deploy
corepack pnpm db:seed
corepack pnpm dev
```

| 服务 | 地址 | 入口 |
| --- | --- | --- |
| 学员及教练端 | [localhost:3000](http://localhost:3000) | [apps/web](apps/web/) |
| 管理后台 | [localhost:3001](http://localhost:3001) | [apps/admin](apps/admin/) |
| 业务 API | [localhost:4000/api](http://localhost:4000/api) | [apps/api](apps/api/) |

演示账号见 [seed.ts](packages/database/prisma/seed.ts)。用不同浏览器会话分别登录学员和教练，先下单，再确认和模拟支付，最后在后台查看订单。登录验证码和支付均为本地模拟，场地信息用于约课，不会锁定真实场馆。未配置 `JWT_SECRET` 时使用进程内临时密钥，服务重启后需重新登录。请勿将这套演示配置直接部署到公网。

更多细节见[业务范围](docs/mvp-scope.md)、[用户流程](docs/user-flow.md)、[管理流程](docs/admin-flow.md)和 [API 设计](docs/api-design.md)。
