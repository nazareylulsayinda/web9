// Öğrenci: Eylül - 2021XXX
import {
  Injectable,
  NotFoundException,
  ForbiddenException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { WebhookService } from '../webhook/webhook.service';
import { CreateEventDto } from './dto/create-event.dto';
import { UpdateEventDto } from './dto/update-event.dto';
import { QueryEventDto } from './dto/query-event.dto';

@Injectable()
export class EventService {
  constructor(
    private prisma: PrismaService,
    private webhookService: WebhookService,
  ) {}

  async create(dto: CreateEventDto, userId: number) {
    const event = await this.prisma.event.create({
      data: {
        title: dto.title,
        description: dto.description,
        category: dto.category,
        city: dto.city,
        date: new Date(dto.date),
        maxParticipants: dto.maxParticipants,
        organizerId: userId,
      },
      include: {
        organizer: {
          select: { id: true, email: true, name: true },
        },
        _count: { select: { participants: true } },
      },
    });

    // Send webhook to Go service
    try {
      await this.webhookService.sendEventCreated(event);
    } catch (error) {
      console.warn('⚠️ Webhook gönderilemedi:', error.message);
    }

    return event;
  }

  async findAll(query: QueryEventDto) {
    const {
      page = 1,
      limit = 10,
      category,
      city,
      sort = 'createdAt',
      order = 'desc',
    } = query;

    const skip = (page - 1) * limit;

    // Build where clause for filtering
    const where: any = {};
    if (category) {
      where.category = category;
    }
    if (city) {
      where.city = { contains: city, mode: 'insensitive' };
    }

    // Build orderBy
    const orderBy: any = {};
    orderBy[sort] = order;

    const [events, total] = await Promise.all([
      this.prisma.event.findMany({
        where,
        skip,
        take: limit,
        orderBy,
        include: {
          organizer: {
            select: { id: true, email: true, name: true },
          },
          _count: { select: { participants: true } },
        },
      }),
      this.prisma.event.count({ where }),
    ]);

    return {
      data: events,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async findOne(id: number) {
    const event = await this.prisma.event.findUnique({
      where: { id },
      include: {
        organizer: {
          select: { id: true, email: true, name: true },
        },
        participants: {
          include: {
            user: {
              select: { id: true, email: true, name: true },
            },
          },
        },
        _count: { select: { participants: true } },
      },
    });

    if (!event) {
      throw new NotFoundException(`Event #${id} bulunamadı`);
    }

    return event;
  }

  async update(id: number, dto: UpdateEventDto, userId: number) {
    const event = await this.prisma.event.findUnique({ where: { id } });

    if (!event) {
      throw new NotFoundException(`Event #${id} bulunamadı`);
    }

    if (event.organizerId !== userId) {
      throw new ForbiddenException('Bu etkinliği düzenleme yetkiniz yok');
    }

    return this.prisma.event.update({
      where: { id },
      data: {
        ...dto,
        date: dto.date ? new Date(dto.date) : undefined,
      },
      include: {
        organizer: {
          select: { id: true, email: true, name: true },
        },
        _count: { select: { participants: true } },
      },
    });
  }

  async remove(id: number, userId: number) {
    const event = await this.prisma.event.findUnique({ where: { id } });

    if (!event) {
      throw new NotFoundException(`Event #${id} bulunamadı`);
    }

    if (event.organizerId !== userId) {
      throw new ForbiddenException('Bu etkinliği silme yetkiniz yok');
    }

    await this.prisma.event.delete({ where: { id } });

    return { message: `Event #${id} başarıyla silindi` };
  }
}
