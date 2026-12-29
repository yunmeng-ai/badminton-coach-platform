# API 设计

## 1. 通用约定

- API 前缀: `/api`
- 返回格式统一为 JSON。
- 鉴权方式第一版可使用 JWT 或 Session。
- 所有需要登录的接口必须校验当前用户。
- 管理后台接口必须校验管理员角色。
- 业务错误返回明确错误码和中文错误信息。
- 列表接口默认支持分页参数 `page` 和 `pageSize`。
- 涉及金额的字段以分为单位存储和传输，避免小数误差。

## 2. 认证接口

```text
POST /api/auth/mock-code
POST /api/auth/login
POST /api/auth/logout
GET  /api/auth/me
```

第一版使用手机号 + Mock 验证码，不接真实短信服务，不做密码登录、微信登录。

前端登录体验：

- 学员/教练端通过 `http://localhost:3000/login` 登录，支持选择 `student` 或 `coach`。
- 管理后台通过 `http://localhost:3001/login` 登录，角色固定为 `admin`。
- 登录成功后，客户端保存 `accessToken` 和用户信息到 localStorage。
- 学员/教练端 localStorage key 为 `mengbi.web.auth`，管理后台 key 为 `mengbi.admin.auth`。
- 后续需要登录的页面会自动附带 `Authorization: Bearer <accessToken>` 请求接口。
- 退出登录只清除本地登录态，不做服务端 token 黑名单。

### POST /api/auth/mock-code

请求：

```json
{
  "phone": "18800000002"
}
```

返回：

```json
{
  "phone": "18800000002",
  "code": "000000",
  "expiresInSeconds": 300
}
```

### POST /api/auth/login

请求：

```json
{
  "phone": "18800000002",
  "code": "000000",
  "role": "student"
}
```

说明：

- `role` 可为 `student` / `coach` / `admin`。
- 新手机号会创建基础用户，但不允许通过公开登录接口创建 `admin`。
- 已存在手机号会直接登录，不修改原角色。
- 管理员账号只能通过 seed 或后台初始化创建。

返回：

```json
{
  "accessToken": "jwt-token",
  "user": {
    "id": "user-id",
    "phone": "18800000002",
    "role": "student",
    "status": "active"
  }
}
```

### GET /api/auth/me

需要 `Authorization: Bearer <accessToken>`，返回当前用户。

### POST /api/auth/logout

第一版 JWT 不做服务端 token 黑名单，接口先返回 `{ "success": true }`，由客户端删除本地 token。

### 权限守卫

当前后端已实现：

- 无 token 访问受保护接口返回 401。
- 非 admin 访问 `/api/admin/*` 受保护接口返回 403。
- 非 coach 访问 `/api/coach/*` 受保护接口返回 403。
- 非 student 访问 `/api/student/*` 受保护接口返回 403。

当前用于验证守卫的探测接口：

```text
GET /api/protected
GET /api/admin/protected
GET /api/coach/protected
GET /api/student/protected
```

## 3. 学员接口

```text
GET  /api/venues
GET  /api/venues/:id
GET  /api/venues/:id/coaches

GET  /api/coaches
GET  /api/coaches/:id
GET  /api/coaches/:id/reviews

POST /api/orders
GET  /api/orders
GET  /api/orders/:id
POST /api/orders/:id/mock-pay
POST /api/orders/:id/refunds
POST /api/orders/:id/reviews
```

权限要求：

- 公开场地和教练列表可以未登录访问。
- `GET /api/venues` 只返回 `active` 状态场地。
- `GET /api/venues/:id` 只返回 `active` 状态场地，下架场地返回 404。
- 场地列表支持 `city`、`district`、`keyword`、`latitude`、`longitude`、`page`、`pageSize` 查询参数。
- 提供 `latitude` 和 `longitude` 时，场地列表按简单球面距离排序并返回 `distanceMeters`。
- 创建订单必须是学员本人。
- 学员只能查看自己的订单。

## 4. 教练接口

```text
POST /api/coach/applications
GET  /api/coach/application
PUT  /api/coach/profile

GET  /api/coach/venues
POST /api/coach/venues
PUT  /api/coach/venues/:id
DELETE /api/coach/venues/:id

GET  /api/coach/pricing
POST /api/coach/pricing
PUT  /api/coach/pricing/:id

GET  /api/coach/orders
POST /api/coach/orders/:id/accept
POST /api/coach/orders/:id/reject
POST /api/coach/orders/:id/complete
```

权限要求：

- 只有教练角色可以访问 `/api/coach/*`。
- 教练只能修改自己的资料、授课地点、价格和订单。
- 未审核通过的教练不能接单。

## 5. 聊天接口

```text
GET  /api/chats
POST /api/chats
GET  /api/chats/:id/messages
POST /api/chats/:id/messages
```

第一版聊天使用普通 HTTP 请求，不做 WebSocket、不做语音、不做已读状态、不做消息撤回、不做管理员查看聊天。

权限要求：

- 学员和教练只能访问自己参与的会话。
- 只有学员可以主动创建和教练的会话。
- 学员只能和 `approved` 且 `online` 的教练创建会话。
- 如果双方已有会话，`POST /api/chats` 返回已有会话，不重复创建。
- 教练不能主动创建新会话，第一版只能回复已有会话。
- 双方只能发送 `text` 消息。
- 消息内容不能为空。
- 聊天记录保留，不提供物理删除接口。
- 管理员不参与普通聊天发送，也不能查看聊天。

### POST /api/chats

学员主动创建与教练的聊天会话。

请求字段：

- `coachId`: 公开教练 ID，必填。

返回：

- 若双方没有会话，创建并返回新会话。
- 若双方已有会话，返回已有会话。

### GET /api/chats

学员或教练查看自己参与的会话列表。

### GET /api/chats/:id/messages

学员或教练查看自己参与的会话消息。

无关用户访问返回 403。

### POST /api/chats/:id/messages

学员或教练在自己参与的会话中发送文字消息。

请求字段：

- `content`: 文字内容，不能为空。

系统固定写入：

- `messageType = text`。

## 6. 管理后台接口

```text
GET  /api/admin/dashboard
GET  /api/admin/dashboard/summary

GET  /api/admin/coaches/applications
GET  /api/admin/coaches/applications/:id
POST /api/admin/coaches/applications/:id/approve
POST /api/admin/coaches/applications/:id/reject
POST /api/admin/coaches/applications/:id/request-more-info

GET  /api/admin/coaches
PUT  /api/admin/coaches/:id

GET  /api/admin/students
PUT  /api/admin/students/:id

GET  /api/admin/venues
POST /api/admin/venues
PUT  /api/admin/venues/:id
POST /api/admin/venues/:id/inactivate

GET  /api/admin/orders
GET  /api/admin/orders/:id

GET  /api/admin/refunds
GET  /api/admin/refunds/:id
POST /api/admin/refunds/:id/approve
POST /api/admin/refunds/:id/reject

GET  /api/admin/disputes
POST /api/admin/disputes/:id/resolve
```

## 7. 权限原则

- 学员只能查看和操作自己的订单、聊天和退款。
- 教练只能操作自己的资料、地点、价格和订单。
- 管理员可以查看和处理平台数据。
- 管理员敏感操作需要写入操作日志。
- 管理员订单后台当前只读，不提供订单状态、金额、支付、退款或评价修改接口。
- 只有管理员可以新增、编辑、下架场地。
- 普通用户只能查看 active 场地列表和详情。

## 7.1 场地接口

### GET /api/venues

公开接口，返回 active 场地。

查询参数：

- `city`: 城市，第一版默认深圳。
- `district`: 区域，例如南山区、福田区。
- `keyword`: 名称、地址、区域关键词。
- `latitude`: 可选纬度。
- `longitude`: 可选经度。
- `page`: 页码，默认 1。
- `pageSize`: 每页数量，默认 20。

### GET /api/venues/:id

公开接口，只返回 active 场地详情。下架场地返回 404。

### GET /api/admin/venues

管理员接口，返回全部场地，包含 inactive。

### POST /api/admin/venues

管理员新增场地。

请求字段：

- `name`
- `city`
- `district`
- `address`
- `latitude`
- `longitude`
- `openingHours`
- `priceReference`

### PUT /api/admin/venues/:id

管理员编辑场地。

### POST /api/admin/venues/:id/inactivate

管理员下架场地，将 `status` 更新为 `inactive`。

## 7.2 教练入驻和审核接口

当前已实现教练入驻申请、基础资料、认证材料和管理员审核。真实文件上传和实名认证暂不实现。

### POST /api/coach/applications

教练提交或重新提交入驻申请。仅 `coach` 角色可访问。

请求字段：

- `realName`: 真实姓名，必填。
- `displayName`: 展示名称，必填。
- `city`: 城市，默认深圳。
- `teachingYears`: 教学年限，非负整数。
- `bio`: 个人简介。
- `certificateDescription`: 证书说明。
- `certificateFileUrl`: 证书 mock URL，可选。
- `awardDescription`: 奖项说明。
- `awardFileUrl`: 奖项 mock URL，可选。
- `experienceDescription`: 教学经历说明。
- `experienceFileUrl`: 教学经历 mock URL，可选。

说明：

- 证书、奖项、教学经历至少填写一项说明或 URL。
- 提交后 `verificationStatus` 为 `pending`。
- 提交后 `status` 为 `draft`。
- 重新提交会替换当前认证材料，并重新进入 `pending`。

### GET /api/coach/application

教练查看自己的入驻申请和审核状态。仅 `coach` 角色可访问。

### PUT /api/coach/profile

教练更新自己的基础资料。仅 `coach` 角色可访问。

可更新字段：

- `realName`
- `displayName`
- `city`
- `teachingYears`
- `bio`
- `skillTags`

该接口不更新认证材料，也不改变审核状态。

### GET /api/admin/coaches/applications

管理员查看教练申请列表。仅 `admin` 角色可访问。

查询参数：

- `status`: `pending` / `approved` / `rejected` / `need_more_info`。
- `keyword`: 姓名、展示名称、城市或手机号关键词。
- `page`: 页码，默认 1。
- `pageSize`: 每页数量，默认 20。

### GET /api/admin/coaches/applications/:id

管理员查看教练申请详情，包含基础资料、用户手机号和认证材料。

### POST /api/admin/coaches/applications/:id/approve

管理员审核通过教练申请。

请求字段：

- `level`: 初始教练等级，`L1` / `L2` / `L3` / `L4` / `L5`，默认 `L1`。
- `remark`: 审核备注，可选。

通过后：

- `verificationStatus` 变为 `approved`。
- `level` 设置为管理员提交的等级。
- `status` 变为 `offline`，后续等授课地点和价格模块完成后再决定是否上线展示。
- 写入 `AdminLog`，`actionType` 为 `coach_application_approved`。

### POST /api/admin/coaches/applications/:id/reject

管理员驳回教练申请。

请求字段：

- `reason`: 驳回原因，必填。

驳回后：

- `verificationStatus` 变为 `rejected`。
- `verificationRemark` 保存驳回原因。
- `status` 保持 `draft`。
- 写入 `AdminLog`，`actionType` 为 `coach_application_rejected`。

### POST /api/admin/coaches/applications/:id/request-more-info

管理员要求教练补充材料。

请求字段：

- `reason`: 补充材料说明，必填。

要求补充后：

- `verificationStatus` 变为 `need_more_info`。
- `verificationRemark` 保存补充材料说明。
- `status` 保持 `draft`。
- 写入 `AdminLog`，`actionType` 为 `coach_application_more_info_requested`。

## 7.3 教练授课地点、课程价格和公开教练接口

当前已实现：

- 教练绑定授课场地。
- 教练设置课程价格。
- 学员在场地详情页看到可授课教练。
- 学员查看公开教练列表和教练详情。

订单、聊天、支付、退款和评价在后续章节说明。地图 SDK 和场地预订暂不实现。

### 教练可见性规则

公开教练列表只展示同时满足以下条件的教练：

- `verificationStatus = approved`。
- `status = online`。
- 至少有一个 `active` 授课场地，且场地本身为 `active`。
- 至少有一个 `active` 课程价格。
- 未审核、驳回、要求补充材料、暂停、草稿状态教练不公开展示。

审核通过后的教练初始为 `offline`。当教练配置 active 授课场地和 active 课程价格后，系统会自动刷新为 `online`；如果授课场地或价格被全部设为 inactive，会回到 `offline`。

### GET /api/coach/venues

教练查看自己的授课地点。仅 `coach` 角色可访问，且必须审核通过。

### POST /api/coach/venues

教练绑定授课场地。仅允许绑定 active 场地。

请求字段：

- `venueId`: 场地 ID，必填。
- `isRecommended`: 是否推荐该场地。
- `includeVenueFee`: 是否包含场地费。
- `venueFeeDescription`: 场地费说明。
- `status`: `active` / `inactive`。

同一教练重复提交同一 `venueId` 时会更新原绑定，不创建重复记录。

### PUT /api/coach/venues/:id

教练编辑自己的授课地点设置。不能编辑其他教练的授课地点。

### DELETE /api/coach/venues/:id

软删除语义：将授课地点 `status` 改为 `inactive`，不物理删除。

### GET /api/coach/pricing

教练查看自己的课程价格。仅 `coach` 角色可访问，且必须审核通过。

### POST /api/coach/pricing

教练新增课程价格。

请求字段：

- `courseType`: 第一版只支持 `private_1v1`。
- `durationMinutes`: 课程时长，正整数。
- `price`: 价格，正整数，单位为分。
- `includeVenueFee`: 是否包含场地费。
- `description`: 价格说明。
- `status`: `active` / `inactive`。

### PUT /api/coach/pricing/:id

教练编辑自己的课程价格。不能编辑其他教练的价格。

### DELETE /api/coach/pricing/:id

软删除语义：将课程价格 `status` 改为 `inactive`，不物理删除。

### GET /api/venues/:id/coaches

公开接口，返回该 active 场地可授课的公开教练。

### GET /api/coaches

公开接口，返回符合公开规则的教练列表。

查询参数：

- `city`: 城市。
- `district`: 场地区域。
- `keyword`: 展示名称、简介、城市、手机号关键词。
- `page`: 页码，默认 1。
- `pageSize`: 每页数量，默认 20。

### GET /api/coaches/:id

公开接口，返回公开教练详情，包含：

- 基础资料。
- 审核通过状态。
- active 授课地点。
- active 课程价格。
- 评分 `ratingScore` 和评价数量 `ratingCount`。

### GET /api/coaches/:id/reviews

公开接口，返回该教练的评价列表。

返回内容包括：

- `rating`: 总评分，1 到 5。
- `professionalismScore`: 专业度评分，可选。
- `communicationScore`: 沟通评分，可选。
- `punctualityScore`: 守时评分，可选。
- `content`: 文字评价，可选。
- `student`: 评价学员基础信息。
- `createdAt`: 评价时间。

## 8. 订单状态相关接口约束

- `POST /api/orders` 创建后状态为 `pending_coach_confirm`。
- `POST /api/coach/orders/:id/accept` 将状态改为 `pending_payment`。
- `POST /api/coach/orders/:id/reject` 将状态改为 `cancelled`。
- `POST /api/orders/:id/mock-pay` 只允许在 `pending_payment` 状态调用，成功后进入 `scheduled`。
- `POST /api/coach/orders/:id/complete` 只允许在 `scheduled` 状态调用，成功后进入 `completed`。
- 当前已实现 Mock 支付、退款申请、管理员退款处理和课程完成后评价。
- 当前不实现真实支付、真实退款、纠纷处理、提现、评价审核或教练回复评价。

### POST /api/orders

学员创建预约订单。仅 `student` 角色可访问。

请求字段：

- `coachId`: 教练 ID。
- `venueId`: 场地 ID。
- `pricingId`: 课程价格 ID。
- `courseDate`: 课程日期。
- `startTime`: 开始时间。
- `endTime`: 结束时间。
- `note`: 备注，可选。

业务校验：

- 只能预约 `approved` 且 `online` 的教练。
- 只能选择该教练 active 的授课场地。
- 只能选择该教练 active 的课程价格。
- 订单金额从 `CoachPricing.price` 读取，不能由前端传入。
- 开始时间必须早于结束时间。

金额计算：

- `coachFee = pricing.price`。
- `venueFee = 0`，第一版不计算真实场地费。
- `platformFee = 0`，第一版不抽佣。
- `totalAmount = coachFee + venueFee`。
- `coachIncome = coachFee`。

创建成功：

- `status = pending_coach_confirm`。
- `paymentStatus = unpaid`。

### GET /api/orders

学员查看自己的订单列表。

### GET /api/orders/:id

学员查看自己的订单详情。非本人订单返回 403。

### POST /api/orders/:id/mock-pay

学员对自己的订单执行 Mock 支付。

限制：

- 只有订单所属学员可以支付。
- 教练不能支付订单。
- 管理员不能代替学员支付。
- 支付金额从订单 `totalAmount` 读取，前端不能传金额。
- 只允许 `pending_payment` 状态订单发起首次支付。
- `cancelled`、`completed` 等状态不能支付。

支付成功后：

- 创建 `Payment` 记录。
- `paymentChannel = mock`。
- `amount = order.totalAmount`。
- `status = success`。
- `paidAt` 写入当前时间。
- 订单 `status` 变为 `scheduled`。
- 订单 `paymentStatus` 变为 `mock_paid`。

幂等规则：

- 如果订单已经因为 Mock 支付进入 `scheduled`，且已存在 `success` Payment，重复调用会返回已有成功支付记录。
- 重复调用不会重复生成成功 Payment。

### GET /api/coach/orders

教练查看自己的订单列表。

### GET /api/coach/orders/:id

教练查看自己的订单详情。非本人订单返回 403。

### POST /api/coach/orders/:id/accept

教练确认自己的待确认订单。

状态要求：

- 当前状态必须是 `pending_coach_confirm`。
- 成功后进入 `pending_payment`。

### POST /api/coach/orders/:id/reject

教练拒绝自己的待确认订单。

状态要求：

- 当前状态必须是 `pending_coach_confirm`。
- 成功后进入 `cancelled`。

### POST /api/coach/orders/:id/complete

教练确认课程完成。仅订单所属教练可以操作。

权限要求：

- 只有 `coach` 角色可以访问。
- 只有订单所属教练可以确认完成。
- 学员、其他教练、管理员不能确认完成该订单。

状态要求：

- 当前状态必须是 `scheduled`。
- `pending_payment`、`cancelled`、`completed` 等非 `scheduled` 状态不能确认完成。
- Mock 支付成功后订单会进入 `scheduled`，此时教练可以确认课程完成。
- 成功后订单 `status` 变为 `completed`。

### GET /api/admin/dashboard

管理员查看基础数据看板。仅 `admin` 角色可访问，非管理员返回 403。

别名：

- `GET /api/admin/dashboard/summary`

返回指标：

- `registeredStudentCount`: 注册学员数。
- `registeredCoachCount`: 注册教练数。
- `approvedCoachCount`: 已审核教练数。
- `pendingCoachCount`: 待审核教练数。
- `activeVenueCount`: active 场地数。
- `totalOrderCount`: 订单总数。
- `pendingCoachConfirmOrderCount`: 待教练确认订单数。
- `pendingPaymentOrderCount`: 待支付订单数。
- `scheduledOrderCount`: 已预约订单数。
- `completedOrderCount`: 已完成订单数。
- `refundingOrderCount`: 退款中订单数。
- `refundedOrderCount`: 已退款订单数。
- `gmv`: 已支付订单 GMV，单位分。
- `mockPaidAmount`: Mock 支付累计金额，单位分。
- `averageCoachRating`: 平均教练评分，范围 0 到 5。

### GET /api/admin/orders

管理员查看全平台订单列表。仅 `admin` 角色可访问，非管理员返回 403。

查询参数：

- `status`: 可选，订单状态。
- `paymentStatus`: 可选，支付状态。
- `keyword`: 可选，匹配订单号、学员手机号、学员昵称、教练真实姓名、教练展示名和场地名称。
- `dateFrom`: 可选，按订单创建时间筛选开始日期。
- `dateTo`: 可选，按订单创建时间筛选结束日期。
- `page`: 页码，默认 1。
- `pageSize`: 每页数量，默认 20，最大 100。

返回：

- `items`: 订单列表，包含订单基本信息、学员、教练和场地信息。
- `total`: 符合条件的总数。
- `page`: 当前页码。
- `pageSize`: 每页数量。
- `totalPages`: 总页数。

### GET /api/admin/orders/:id

管理员查看订单详情。仅 `admin` 角色可访问，非管理员返回 403。

返回内容包括：

- 订单基本信息。
- 学员信息。
- 教练信息。
- 场地信息。
- 价格信息。
- `payments`: 支付记录。
- `refunds`: 退款记录。
- `reviews`: 评价记录。

该接口只读，不允许管理员修改订单状态、金额、支付、退款或评价。

### POST /api/orders/:id/refunds

学员对自己的订单申请退款。仅 `student` 角色可访问。

请求字段：

- `reason`: 退款原因，必填。
- `description`: 退款说明，可选。
- `requestedAmount`: 申请退款金额，单位为分，可选；不传时默认订单 `totalAmount`。

业务规则：

- 只有订单所属学员可以申请退款。
- 教练和管理员不能代替学员申请退款。
- 只有 `scheduled` 状态订单可以申请退款。
- `completed`、`cancelled`、`pending_payment`、`pending_coach_confirm` 不能申请退款。
- 同一订单不能重复创建多个 `pending` 退款。
- 退款金额不能超过订单实付金额。

申请成功后：

- 创建 `Refund` 记录，`status = pending`。
- 订单 `status` 变为 `refunding`。
- Mock 支付阶段不调用真实支付渠道。

### GET /api/admin/refunds

管理员查看退款列表。仅 `admin` 角色可访问。

查询参数：

- `status`: 可选，`pending` / `completed` / `rejected`。

### GET /api/admin/refunds/:id

管理员查看退款详情。仅 `admin` 角色可访问。

### POST /api/admin/refunds/:id/approve

管理员同意退款。仅 `admin` 角色可访问。

请求字段：

- `approvedAmount`: 批准退款金额，单位为分，可选；不传时默认申请退款金额。
- `remark`: 管理员备注，可选。

处理规则：

- 只能处理 `pending` 退款。
- 批准金额不能超过订单实付金额，也不能超过申请退款金额。
- 全额退款后：`refund.status = completed`，`order.status = refunded`，`order.paymentStatus = refunded`。
- 部分退款后：`refund.status = completed`，订单保留预约，`order.status = scheduled`，`order.paymentStatus = partial_refunded`。
- 写入 `AdminLog`，全额退款 `actionType = refund_approved_full`，部分退款 `actionType = refund_approved_partial`。

### POST /api/admin/refunds/:id/reject

管理员拒绝退款。仅 `admin` 角色可访问。

请求字段：

- `remark`: 管理员备注，可选。

处理规则：

- 只能处理 `pending` 退款。
- 拒绝后：`refund.status = rejected`，`order.status = scheduled`。
- 写入 `AdminLog`，`actionType = refund_rejected`。

### POST /api/orders/:id/reviews

学员对已完成课程提交评价。仅 `student` 角色可访问。

请求字段：

- `rating`: 总评分，1 到 5，必填。
- `professionalismScore`: 专业度评分，1 到 5，可选。
- `communicationScore`: 沟通评分，1 到 5，可选。
- `punctualityScore`: 守时评分，1 到 5，可选。
- `content`: 文字评价，可选。

业务规则：

- 只有订单所属学员可以评价。
- 教练不能评价自己，管理员不能代替学员评价。
- 只有 `completed` 状态订单可以评价。
- `refunded`、`refunding`、`scheduled`、`pending_payment`、`cancelled` 等状态不能评价。
- 每个订单只能评价一次。
- 所有评分字段必须在 1 到 5 之间。

提交成功后：

- 创建 `Review` 记录。
- 重新计算该教练所有评价的平均 `rating`。
- `CoachProfile.ratingScore` 存储平均分乘以 100 后的整数，例如 4.8 分存为 `480`。
- `CoachProfile.ratingCount` 更新为评价数量。
