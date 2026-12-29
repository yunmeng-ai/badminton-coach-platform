# 数据库设计

## 1. 数据库

- 推荐 PostgreSQL。
- ORM 使用 Prisma。
- 第一版只存羽毛球数据，但字段保留 `sport_type`，默认值为 `badminton`。
- 金额字段统一以分为单位存储，例如 19900 表示 199 元。
- 时间字段统一使用数据库时间戳，业务展示时再格式化。
- Prisma model 使用 PascalCase，例如 `User`、`CoachProfile`。
- Prisma 字段使用 camelCase，例如 `orderNo`、`studentId`、`createdAt`。
- 软删除字段统一为 `deletedAt`。
- 当前使用 Prisma 7 配置方式，数据库连接 URL 放在 `packages/database/prisma.config.ts`，不写在 `schema.prisma` 的 datasource 中。

## 1.1 Prisma Enum 清单

当前 `packages/database/prisma/schema.prisma` 已实现以下 enum：

- `UserRole`: `student` / `coach` / `admin`
- `UserStatus`: `active` / `disabled`
- `SportType`: `badminton`
- `CoachLevel`: `L1` / `L2` / `L3` / `L4` / `L5`
- `CoachVerificationStatus`: `pending` / `approved` / `rejected` / `need_more_info`
- `CoachStatus`: `draft` / `online` / `offline` / `suspended`
- `CertificationType`: `certificate` / `award` / `experience` / `other`
- `CertificationStatus`: `pending` / `approved` / `rejected`
- `VenueStatus`: `active` / `inactive`
- `CoachVenueStatus`: `active` / `inactive`
- `CourseType`: `private_1v1`
- `PricingStatus`: `active` / `inactive`
- `MessageType`: `text` / `image` / `order_card`
- `OrderStatus`: `pending_coach_confirm` / `pending_payment` / `scheduled` / `completed` / `cancelled` / `refunding` / `refunded` / `dispute`
- `OrderPaymentStatus`: `unpaid` / `mock_paid` / `refunded` / `partial_refunded`
- `PaymentChannel`: `mock`
- `PaymentRecordStatus`: `pending` / `success` / `failed` / `refunded`
- `RefundStatus`: `pending` / `approved` / `rejected` / `completed`
- `DisputeStatus`: `pending` / `processing` / `resolved` / `rejected`

## 2. 核心表

### users

- id
- phone
- password_hash
- role: student / coach / admin
- nickname
- avatar_url
- status: active / disabled
- created_at
- updated_at

### student_profiles

- id
- user_id
- city
- preferred_location
- created_at
- updated_at

### coach_profiles

- id
- user_id
- real_name
- display_name
- city
- bio
- teaching_years
- sport_type
- skill_tags
- level: L1 / L2 / L3 / L4 / L5
- verification_status: pending / approved / rejected / need_more_info
- verification_remark
- rating_score
- rating_count
- status: draft / online / offline / suspended
- created_at
- updated_at

### coach_certifications

- id
- coach_id
- cert_type: certificate / award / experience / other
- title
- description
- file_url
- status
- created_at

### venues

- id
- name
- city
- district
- address
- latitude
- longitude
- phone
- opening_hours
- price_reference
- description
- images
- status: active / inactive
- created_at
- updated_at

### coach_venues

- id
- coach_id
- venue_id
- custom_price
- include_venue_fee
- venue_fee_description
- is_recommended
- status
- created_at
- updated_at

### coach_pricing

- id
- coach_id
- course_type: private_1v1
- duration_minutes
- price
- include_venue_fee
- description
- status
- created_at
- updated_at

### chat_sessions

- id
- student_id
- coach_id
- last_message
- last_message_at
- created_at
- updated_at

### chat_messages

- id
- session_id
- sender_id
- message_type: text / image / order_card
- content
- related_order_id
- created_at

### orders

- id
- order_no
- student_id
- coach_id
- venue_id
- sport_type
- course_date
- start_time
- end_time
- duration_minutes
- coach_fee
- venue_fee
- include_venue_fee
- platform_fee
- total_amount
- coach_income
- status: pending_coach_confirm / pending_payment / scheduled / completed / cancelled / refunding / refunded / dispute
- payment_status: unpaid / mock_paid / refunded / partial_refunded
- created_at
- updated_at

### payments

- id
- order_id
- payment_no
- payment_channel: mock
- amount
- status: pending / success / failed / refunded
- paid_at
- created_at

### refunds

- id
- order_id
- applicant_id
- reason
- description
- evidence_urls
- requested_amount
- approved_amount
- status: pending / approved / rejected / completed
- admin_id
- admin_remark
- created_at
- updated_at

### disputes

- id
- order_id
- applicant_id
- respondent_id
- reason
- description
- evidence_urls
- status: pending / processing / resolved / rejected
- admin_id
- result
- created_at
- updated_at

### admin_logs

- id
- admin_id
- action_type
- target_type
- target_id
- before_data
- after_data
- remark
- created_at

## 3. 重要关系

- 一个用户可以是学员、教练或管理员。
- 一个教练可以关联多个场地。
- 一个场地可以关联多个教练。
- 教练和场地通过 `CoachVenue` 多对多关联。
- 教练价格通过 `CoachPricing` 单独维护。
- 一个学员和一个教练可以有一个或多个聊天会话。
- 一个订单关联一个学员、一个教练和一个场地。
- 一个订单可以有支付记录、退款记录、评价记录和纠纷记录。

## 3.1 Prisma Model 清单

当前 `schema.prisma` 已实现以下模型：

- `User`
- `StudentProfile`
- `CoachProfile`
- `CoachCertification`
- `Venue`
- `CoachVenue`
- `CoachPricing`
- `ChatSession`
- `ChatMessage`
- `Order`
- `Payment`
- `Refund`
- `Dispute`
- `Review`
- `AdminLog`

字段命名以 `schema.prisma` 为准。文档中的旧式 snake_case 名称只作为数据库概念说明，实际 Prisma 字段使用 camelCase。

## 4. 关键约束

- `users.phone` 应唯一。
- `coach_profiles.user_id` 应唯一。
- `student_profiles.user_id` 应唯一。
- `orders.order_no` 应唯一。
- `payments.payment_no` 应唯一。
- `reviews.order_id` 应唯一。
- `coach_venues.coach_id + venue_id` 应唯一。
- 教练只有 `verification_status=approved` 且 `status=online` 才能被学员看到。
- 删除场地不做物理删除，使用 `status=inactive` 下架。
- 删除教练授课地点不做物理删除，使用 `status=inactive`。
- 所有主要模型保留 `deletedAt`，用于软删除或归档。
- 管理员敏感操作必须写入 `admin_logs`。

## 5. 建议索引

- `users.phone`
- `users.role`
- `coach_profiles.city`
- `coach_profiles.verification_status`
- `coach_profiles.status`
- `venues.city`
- `venues.district`
- `venues.status`
- `coach_venues.coach_id`
- `coach_venues.venue_id`
- `orders.student_id`
- `orders.coach_id`
- `orders.status`
- `orders.created_at`
- `chat_sessions.student_id`
- `chat_sessions.coach_id`
- `payments.order_id`
- `payments.status`
- `refunds.order_id`
- `refunds.applicant_id`
- `refunds.admin_id`
- `refunds.status`
- `reviews.order_id`
- `reviews.student_id`
- `reviews.coach_id`
- `disputes.order_id`
- `disputes.applicant_id`
- `disputes.respondent_id`
- `disputes.admin_id`
- `disputes.status`
- `admin_logs.admin_id`
- `admin_logs.target_type + target_id`

## 6. 初始化种子数据

项目初始化后应准备 seed 数据，方便前端和后台联调：

- 管理员账号 1 个。
- 深圳场地 10 个左右。
- 已审核教练 10 个左右。
- 待审核教练 3 个左右。
- 学员账号 3 个左右。
- 示例聊天会话和订单若干。
- 示例订单覆盖 `pending_coach_confirm`、`pending_payment`、`scheduled`、`completed`、`refunding` 状态。
