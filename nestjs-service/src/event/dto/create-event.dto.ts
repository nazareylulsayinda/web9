// Öğrenci: Eylül - 2021XXX
import {
  IsString,
  IsNotEmpty,
  IsEnum,
  IsInt,
  IsDateString,
  Min,
} from 'class-validator';
import { EventCategory } from '@prisma/client';

export class CreateEventDto {
  @IsString()
  @IsNotEmpty({ message: 'Başlık zorunludur' })
  title: string;

  @IsString()
  @IsNotEmpty({ message: 'Açıklama zorunludur' })
  description: string;

  @IsEnum(EventCategory, { message: 'Geçersiz kategori' })
  category: EventCategory;

  @IsString()
  @IsNotEmpty({ message: 'Şehir zorunludur' })
  city: string;

  @IsDateString({}, { message: 'Geçerli bir tarih girin' })
  date: string;

  @IsInt()
  @Min(1, { message: 'Katılımcı sayısı en az 1 olmalıdır' })
  maxParticipants: number;
}
