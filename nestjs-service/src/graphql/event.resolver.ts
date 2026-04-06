// Öğrenci: Eylül - 2021XXX
import {
  Resolver,
  Mutation,
  Args,
  Int,
  Query,
  ResolveField,
  Parent,
} from '@nestjs/graphql';
import { UseGuards } from '@nestjs/common';
import {
  BadRequestException,
  NotFoundException,
  ConflictException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { EventType, JoinEventResponse } from './event.type';
import { GqlAuthGuard } from './gql-auth.guard';
import { CurrentUser } from './current-user.decorator';
import * as DataLoader from 'dataloader';

@Resolver(() => EventType)
export class EventResolver {
  // DataLoader for batch loading participants (N+1 prevention)
  private participantLoader: DataLoader<number, any[]>;

  constructor(private prisma: PrismaService) {
    this.participantLoader = new DataLoader<number, any[]>(
      async (eventIds: readonly number[]) => {
        const participants = await this.prisma.eventParticipant.findMany({
          where: { eventId: { in: [...eventIds] } },
          include: {
            user: {
              select: { id: true, email: true, name: true, role: true },
            },
          },
        });

        // Group participants by eventId
        const participantMap = new Map<number, any[]>();
        for (const id of eventIds) {
          participantMap.set(id, []);
        }
        for (const p of participants) {
          const list = participantMap.get(p.eventId) || [];
          list.push(p);
          participantMap.set(p.eventId, list);
        }

        return eventIds.map((id) => participantMap.get(id) || []);
      },
    );
  }

  @Query(() => [EventType], { name: 'events' })
  async getEvents() {
    const events = await this.prisma.event.findMany({
      include: {
        organizer: {
          select: { id: true, email: true, name: true, role: true },
        },
        _count: { select: { participants: true } },
      },
    });

    return events.map((e) => ({
      ...e,
      participantCount: e._count.participants,
    }));
  }

  @Query(() => EventType, { name: 'event' })
  async getEvent(@Args('id', { type: () => Int }) id: number) {
    const event = await this.prisma.event.findUnique({
      where: { id },
      include: {
        organizer: {
          select: { id: true, email: true, name: true, role: true },
        },
        participants: {
          include: {
            user: {
              select: { id: true, email: true, name: true, role: true },
            },
          },
        },
        _count: { select: { participants: true } },
      },
    });

    if (!event) {
      throw new NotFoundException(`Event #${id} bulunamadı`);
    }

    return {
      ...event,
      participantCount: event._count.participants,
    };
  }

  @ResolveField('participants')
  async resolveParticipants(@Parent() event: EventType) {
    return this.participantLoader.load(event.id);
  }

  @Mutation(() => JoinEventResponse)
  @UseGuards(GqlAuthGuard)
  async joinEvent(
    @Args('eventId', { type: () => Int }) eventId: number,
    @CurrentUser() user: any,
  ) {
    // Check if event exists
    const event = await this.prisma.event.findUnique({
      where: { id: eventId },
      include: {
        _count: { select: { participants: true } },
        organizer: {
          select: { id: true, email: true, name: true, role: true },
        },
      },
    });

    if (!event) {
      throw new NotFoundException(`Event #${eventId} bulunamadı`);
    }

    // Check max participants
    if (event._count.participants >= event.maxParticipants) {
      throw new BadRequestException(
        'Bu etkinlik maksimum katılımcı sayısına ulaştı',
      );
    }

    // Check if already joined
    const existing = await this.prisma.eventParticipant.findUnique({
      where: {
        userId_eventId: { userId: user.id, eventId },
      },
    });

    if (existing) {
      throw new ConflictException('Bu etkinliğe zaten katıldınız');
    }

    // Join event
    await this.prisma.eventParticipant.create({
      data: { userId: user.id, eventId },
    });

    // Fetch updated event
    const updatedEvent = await this.prisma.event.findUnique({
      where: { id: eventId },
      include: {
        organizer: {
          select: { id: true, email: true, name: true, role: true },
        },
        participants: {
          include: {
            user: {
              select: { id: true, email: true, name: true, role: true },
            },
          },
        },
        _count: { select: { participants: true } },
      },
    });

    return {
      message: 'Etkinliğe başarıyla katıldınız',
      event: {
        ...updatedEvent,
        participantCount: updatedEvent._count.participants,
      },
    };
  }

  @Mutation(() => JoinEventResponse)
  @UseGuards(GqlAuthGuard)
  async leaveEvent(
    @Args('eventId', { type: () => Int }) eventId: number,
    @CurrentUser() user: any,
  ) {
    // Check if event exists
    const event = await this.prisma.event.findUnique({
      where: { id: eventId },
    });

    if (!event) {
      throw new NotFoundException(`Event #${eventId} bulunamadı`);
    }

    // Check if user is a participant
    const existing = await this.prisma.eventParticipant.findUnique({
      where: {
        userId_eventId: { userId: user.id, eventId },
      },
    });

    if (!existing) {
      throw new BadRequestException('Bu etkinliğe katılmamışsınız');
    }

    // Leave event
    await this.prisma.eventParticipant.delete({
      where: {
        userId_eventId: { userId: user.id, eventId },
      },
    });

    // Fetch updated event
    const updatedEvent = await this.prisma.event.findUnique({
      where: { id: eventId },
      include: {
        organizer: {
          select: { id: true, email: true, name: true, role: true },
        },
        participants: {
          include: {
            user: {
              select: { id: true, email: true, name: true, role: true },
            },
          },
        },
        _count: { select: { participants: true } },
      },
    });

    return {
      message: 'Etkinlikten başarıyla ayrıldınız',
      event: {
        ...updatedEvent,
        participantCount: updatedEvent._count.participants,
      },
    };
  }
}
