import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';
import { UserDto } from './dto/user.dto';
import { UpdateUserDto } from './dto/update-user.dto';

type UserSearchField =
  | 'fullname'
  | 'birthday'
  | 'phone'
  | 'passportNumber'
  | 'inn'
  | 'snils'
  | 'sps'
  | 'email';

const allowedSearchFields: UserSearchField[] = [
  'fullname',
  'birthday',
  'phone',
  'passportNumber',
  'inn',
  'snils',
  'sps',
  'email',
];

@Injectable()
export class UserService {
  constructor(private prisma: PrismaService) {}

  async register(dto: UserDto) {
    const data = dto;

    // Проверяем, существует ли пользователь с такими данными
    const exitUser = await this.prisma.user.findUnique({
      where: {
        email: data.email,
        phone: data.phone,
        passportNumber: data.passportNumber,
      },
    });

    if (exitUser) {
      throw new ConflictException(
        'Пользователь с указанной почтой уже существует',
      );
    }

    const user = await this.prisma.user.create({
      data,
    });

    return user;
  }

  async findAll() {
    return await this.prisma.user.findMany({
      orderBy: { createdAt: 'desc' },
    });
  }

  async search(query: Record<string, unknown>) {
    const legacyField = typeof query.field === 'string' ? query.field : '';
    const legacyValue = typeof query.value === 'string' ? query.value : '';

    // Backward compatibility: ?field=...&value=...
    if (legacyField || legacyValue) {
      if (!legacyField || !legacyValue) {
        throw new BadRequestException('Параметры field и value обязательны');
      }

      return await this.findByField(legacyField, legacyValue);
    }

    const where: Record<string, string> = {};

    for (const field of allowedSearchFields) {
      const raw = query[field];
      if (typeof raw !== 'string') continue;
      const value = raw.trim();
      if (!value) continue;
      where[field] = value;
    }

    if (Object.keys(where).length === 0) {
      throw new BadRequestException(
        `Укажите хотя бы один параметр для поиска: ${allowedSearchFields.join(', ')}`,
      );
    }

    return await this.prisma.user.findMany({
      where,
      orderBy: { createdAt: 'desc' },
    });
  }

  async findByField(field: string, value: string) {
    if (!field || !value) {
      throw new BadRequestException('Параметры field и value обязательны');
    }

    if (!allowedSearchFields.includes(field as UserSearchField)) {
      throw new BadRequestException(
        `Поле для поиска должно быть одним из: ${allowedSearchFields.join(', ')}`,
      );
    }

    return await this.prisma.user.findFirst({
      where: {
        [field]: value,
      },
    });
  }

  async update(id: string, dto: UpdateUserDto) {
    const existingUser = await this.prisma.user.findUnique({
      where: { id },
    });

    if (!existingUser) {
      throw new NotFoundException('Пользователь не найден');
    }

    const data = dto;

    if (typeof data.email === 'string' && data.email !== existingUser.email) {
      const duplicateByEmail = await this.prisma.user.findUnique({
        where: { email: data.email },
      });

      if (duplicateByEmail) {
        throw new ConflictException(
          'Пользователь с указанной почтой уже существует',
        );
      }
    }

    return await this.prisma.user.update({
      where: { id },
      data,
    });
  }

  async remove(id: string) {
    const existingUser = await this.prisma.user.findUnique({
      where: { id },
    });

    if (!existingUser) {
      throw new NotFoundException('Пользователь не найден');
    }

    await this.prisma.user.delete({
      where: { id },
    });

    return {
      deleted: true,
      id,
    };
  }
}
