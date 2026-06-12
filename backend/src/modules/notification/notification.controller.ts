import { Controller, Get, Param, Patch, Req, UseGuards } from '@nestjs/common';
import { Request } from 'express';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { NotificationService } from './notification.service';

@Controller('notifications')
export class NotificationController {
  constructor(private readonly notificationService: NotificationService) {}

  @Get()
  @UseGuards(JwtAuthGuard)
  findMine(@Req() req: Request & { user: { sub: string } }) {
    return this.notificationService.findByRecipient(req.user.sub);
  }

  @Get('unread-count')
  @UseGuards(JwtAuthGuard)
  getUnreadCount(@Req() req: Request & { user: { sub: string } }) {
    return this.notificationService.getUnreadCount(req.user.sub);
  }

  @Patch(':id/read')
  @UseGuards(JwtAuthGuard)
  markAsRead(
    @Req() req: Request & { user: { sub: string } },
    @Param('id') id: string
  ) {
    return this.notificationService.markAsRead(id, req.user.sub);
  }

  @Patch('read-all')
  @UseGuards(JwtAuthGuard)
  markAllAsRead(@Req() req: Request & { user: { sub: string } }) {
    return this.notificationService.markAllAsRead(req.user.sub);
  }
}
