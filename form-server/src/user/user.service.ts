import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { UserDto } from './dto/user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import {
  UserSearchField,
  allowedSearchFields,
  matchesUserSearch,
  toCreateUserData,
  toUpdateUserData,
} from './user-normalization';

@Injectable()
export class UserService {
  constructor(private prisma: PrismaService) {}

  async register(dto: UserDto) {
    const data = toCreateUserData(dto);

    const existingUser = await this.prisma.user.findUnique({
      where: {
        email: data.email,
      },
    });

    if (existingUser) {
      throw new ConflictException(
        'Пользователь с указанной почтой уже существует',
      );
    }

    const user = await this.prisma.user.create({
      data,
    });

    return user;
  }

  async update(id: string, dto: UpdateUserDto) {
    const existingUser = await this.prisma.user.findUnique({
      where: { id },
    });

    if (!existingUser) {
      throw new NotFoundException('Пользователь не найден');
    }

    const data = toUpdateUserData(dto);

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

    const users = await this.findAll();

    return users.filter((user) =>
      Object.entries(where).every(([field, value]) =>
        matchesUserSearch(
          user,
          field as UserSearchField,
          value,
        ),
      ),
    );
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

    const users = await this.findAll();

    return (
      users.find((user) =>
        matchesUserSearch(user, field as UserSearchField, value),
      ) ?? null
    );
  }
}
