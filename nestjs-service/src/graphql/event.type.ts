// Öğrenci: Eylül - 2021XXX
import { ObjectType, Field, Int } from '@nestjs/graphql';
import { UserType } from './user.type';

@ObjectType()
export class ParticipantType {
  @Field(() => UserType)
  user: UserType;

  @Field()
  joinedAt: Date;
}

@ObjectType()
export class EventType {
  @Field(() => Int)
  id: number;

  @Field()
  title: string;

  @Field()
  description: string;

  @Field()
  category: string;

  @Field()
  city: string;

  @Field()
  date: Date;

  @Field(() => Int)
  maxParticipants: number;

  @Field(() => Int)
  organizerId: number;

  @Field(() => UserType, { nullable: true })
  organizer?: UserType;

  @Field(() => [ParticipantType], { nullable: true })
  participants?: ParticipantType[];

  @Field(() => Int, { nullable: true })
  participantCount?: number;

  @Field()
  createdAt: Date;
}

@ObjectType()
export class JoinEventResponse {
  @Field()
  message: string;

  @Field(() => EventType)
  event: EventType;
}
