import { Body, Controller, Get, Inject, Param, Post, Query } from "@nestjs/common";
import { CurrentUser } from "../auth/current-user.decorator";
import { Public } from "../auth/public.decorator";
import { Roles } from "../auth/roles.decorator";
import type { AuthUser } from "../users/users.repository";
import {
  OrdersService,
  type ApproveRefundInput,
  type CreateOrderInput,
  type CreateRefundInput,
  type CreateReviewInput,
  type ListAdminOrdersQuery,
  type ListRefundsQuery,
  type RejectRefundInput
} from "./orders.service";

@Controller()
export class OrdersController {
  constructor(@Inject(OrdersService) private readonly ordersService: OrdersService) {}

  @Roles("student")
  @Post("orders")
  createOrder(@CurrentUser() user: AuthUser, @Body() body: CreateOrderInput) {
    return this.ordersService.createOrder(user, body);
  }

  @Roles("student")
  @Get("orders")
  listStudentOrders(@CurrentUser() user: AuthUser) {
    return this.ordersService.listStudentOrders(user);
  }

  @Roles("student")
  @Get("orders/:id")
  getStudentOrder(@CurrentUser() user: AuthUser, @Param("id") id: string) {
    return this.ordersService.getStudentOrder(user, id);
  }

  @Roles("student")
  @Post("orders/:id/mock-pay")
  mockPayOrder(@CurrentUser() user: AuthUser, @Param("id") id: string) {
    return this.ordersService.mockPayOrder(user, id);
  }

  @Roles("student")
  @Post("orders/:id/refunds")
  createRefund(@CurrentUser() user: AuthUser, @Param("id") id: string, @Body() body: CreateRefundInput) {
    return this.ordersService.createRefund(user, id, body);
  }

  @Roles("student")
  @Post("orders/:id/reviews")
  createReview(@CurrentUser() user: AuthUser, @Param("id") id: string, @Body() body: CreateReviewInput) {
    return this.ordersService.createReview(user, id, body);
  }

  @Public()
  @Get("coaches/:id/reviews")
  listCoachReviews(@Param("id") id: string) {
    return this.ordersService.listCoachReviews(id);
  }

  @Roles("coach")
  @Get("coach/orders")
  listCoachOrders(@CurrentUser() user: AuthUser) {
    return this.ordersService.listCoachOrders(user);
  }

  @Roles("coach")
  @Get("coach/orders/:id")
  getCoachOrder(@CurrentUser() user: AuthUser, @Param("id") id: string) {
    return this.ordersService.getCoachOrder(user, id);
  }

  @Roles("coach")
  @Post("coach/orders/:id/accept")
  acceptOrder(@CurrentUser() user: AuthUser, @Param("id") id: string) {
    return this.ordersService.acceptOrder(user, id);
  }

  @Roles("coach")
  @Post("coach/orders/:id/reject")
  rejectOrder(@CurrentUser() user: AuthUser, @Param("id") id: string) {
    return this.ordersService.rejectOrder(user, id);
  }

  @Roles("coach")
  @Post("coach/orders/:id/complete")
  completeOrder(@CurrentUser() user: AuthUser, @Param("id") id: string) {
    return this.ordersService.completeOrder(user, id);
  }

  @Roles("admin")
  @Get("admin/dashboard")
  getDashboard(@CurrentUser() user: AuthUser) {
    return this.ordersService.getAdminDashboard(user);
  }

  @Roles("admin")
  @Get("admin/dashboard/summary")
  getDashboardSummary(@CurrentUser() user: AuthUser) {
    return this.ordersService.getAdminDashboard(user);
  }

  @Roles("admin")
  @Get("admin/orders")
  listAdminOrders(@CurrentUser() user: AuthUser, @Query() query: ListAdminOrdersQuery) {
    return this.ordersService.listAdminOrders(user, query);
  }

  @Roles("admin")
  @Get("admin/orders/:id")
  getAdminOrder(@CurrentUser() user: AuthUser, @Param("id") id: string) {
    return this.ordersService.getAdminOrder(user, id);
  }

  @Roles("admin")
  @Get("admin/refunds")
  listRefunds(@CurrentUser() user: AuthUser, @Query() query: ListRefundsQuery) {
    return this.ordersService.listRefunds(user, query);
  }

  @Roles("admin")
  @Get("admin/refunds/:id")
  getRefund(@CurrentUser() user: AuthUser, @Param("id") id: string) {
    return this.ordersService.getRefund(user, id);
  }

  @Roles("admin")
  @Post("admin/refunds/:id/approve")
  approveRefund(@CurrentUser() user: AuthUser, @Param("id") id: string, @Body() body: ApproveRefundInput) {
    return this.ordersService.approveRefund(user, id, body);
  }

  @Roles("admin")
  @Post("admin/refunds/:id/reject")
  rejectRefund(@CurrentUser() user: AuthUser, @Param("id") id: string, @Body() body: RejectRefundInput) {
    return this.ordersService.rejectRefund(user, id, body);
  }
}
