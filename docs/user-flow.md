# 用户流程

## 1. 学员按场地找教练

```text
进入首页
-> 选择按场地找教练
-> 查看深圳场地列表
-> 进入场地详情
-> 查看该场地可授课教练
-> 进入教练详情
-> 发起私聊
-> 确认时间、地点和费用
-> 创建预约订单
-> 等待教练确认
-> Mock 支付
-> 上课
-> 订单完成
```

## 2. 学员按附近教练找教练

```text
进入首页
-> 选择附近教练
-> 查看教练列表
-> 按区域、价格、等级筛选
-> 进入教练详情
-> 发起私聊
-> 确认授课场地、时间和费用
-> 创建预约订单
-> 等待教练确认
-> Mock 支付
-> 上课
-> 订单完成
```

## 3. 教练入驻

```text
注册登录
-> 选择申请成为教练
-> 填写基本资料
-> 上传头像、证书、奖项或教学经历
-> 设置城市和可授课区域
-> 提交审核
-> 等待管理员审核
-> 审核通过后编辑主页
-> 设置授课地点和课程价格
-> 开始接收咨询和订单
```

## 4. 预约订单

```text
学员创建预约
-> 订单状态 pending_coach_confirm
-> 教练确认
-> 订单状态 pending_payment
-> 学员 Mock 支付
-> 订单状态 scheduled
-> 教练确认完成
-> 订单状态 completed
```

### 订单状态机

| 当前状态 | 触发动作 | 下一个状态 | 操作人 |
| --- | --- | --- | --- |
| pending_coach_confirm | 教练确认 | pending_payment | 教练 |
| pending_coach_confirm | 教练拒绝 | cancelled | 教练 |
| pending_coach_confirm | 学员取消 | cancelled | 学员 |
| pending_payment | 学员 Mock 支付成功 | scheduled | 学员 |
| pending_payment | 学员取消 | cancelled | 学员 |
| scheduled | 教练确认完成 | completed | 教练 |
| scheduled | 学员申请退款 | refunding | 学员 |
| completed | 学员申请退款 | refunding | 学员 |
| refunding | 管理员同意退款 | refunded | 管理员 |
| refunding | 管理员拒绝退款 | scheduled / completed | 管理员 |
| refunding | 管理员转纠纷 | dispute | 管理员 |
| dispute | 管理员处理完成 | refunded / completed / cancelled | 管理员 |

### 状态规则

- `pending_coach_confirm` 不能直接 Mock 支付。
- `pending_payment` 必须由教练确认后进入。
- `scheduled` 表示学员已 Mock 支付，课程待履约。
- `completed` 表示课程完成。
- `refunding` 和 `dispute` 期间，普通用户不能继续修改订单核心金额。
- 管理员人工修改状态必须记录操作日志。

## 5. 退款

```text
学员在订单详情申请退款
-> 填写原因和说明
-> 订单状态 refunding
-> 管理员查看订单、聊天和退款原因
-> 管理员同意或拒绝
-> 同意后订单状态 refunded
-> 拒绝后订单恢复原状态或进入 dispute
```

## 6. 异常流程

- 教练拒绝预约：订单进入 `cancelled`，学员可重新选择教练。
- 学员未支付：订单停留在 `pending_payment`，后续可加入自动取消任务。
- 学员或教练线下沟通产生争议：管理员通过纠纷流程处理。
- Mock 支付失败：订单仍停留在 `pending_payment`。
