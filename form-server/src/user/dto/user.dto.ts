import {
  IsEmail,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
} from 'class-validator';

export class UserDto {
  @IsString({ message: 'Имя должно быть строкой' })
  @IsNotEmpty({ message: 'Имя обязательно для заполнения' })
  @MaxLength(50, { message: 'Имя не должно превышать 50 символов' })
  fullname!: string;

  @IsString({ message: 'Дата рождения должна быть строкой' })
  @IsNotEmpty({ message: 'Дата рождения обязательна для заполнения' })
  birthday!: string;

  @IsOptional()
  @IsString({ message: 'Профессия должна быть строкой' })
  @MaxLength(100, { message: 'Профессия не должна превышать 100 символов' })
  profession?: string;

  @IsOptional()
  @IsString({ message: 'Учебное заведение должно быть строкой' })
  @MaxLength(100, {
    message: 'Учебное заведение не должно превышать 100 символов',
  })
  education?: string;

  @IsOptional()
  @IsString({ message: 'Учёное звание должно быть строкой' })
  @MaxLength(100, { message: 'Учёное звание не должно превышать 100 символов' })
  academicTitle?: string;

  @IsOptional()
  @IsString({ message: 'Учёная степень должна быть строкой' })
  @MaxLength(100, {
    message: 'Учёная степень не должна превышать 100 символов',
  })
  academicDegree?: string;

  @IsOptional()
  @IsString({ message: 'Место работы должно быть строкой' })
  @MaxLength(100, { message: 'Место работы не должно превышать 100 символов' })
  workplace?: string;

  @IsString({ message: 'Телефон должен быть строкой' })
  @IsNotEmpty({ message: 'Телефон обязателен для заполнения' })
  @MaxLength(20, { message: 'Телефон не должен превышать 20 символов' })
  phone!: string;

  @IsOptional()
  @IsString({ message: 'Адрес должен быть строкой' })
  @MaxLength(200, { message: 'Адрес не должен превышать 200 символов' })
  address?: string;

  @IsOptional()
  @IsString({ message: 'Категория должна быть строкой' })
  @MaxLength(50, { message: 'Категория не должна превышать 50 символов' })
  category?: string;

  @IsString({ message: 'Номер паспорта должен быть строкой' })
  @IsNotEmpty({ message: 'Номер паспорта обязателен для заполнения' })
  @MaxLength(20, { message: 'Номер паспорта не должен превышать 20 символов' })
  passportNumber!: string;

  @IsOptional()
  @IsString({ message: 'Кем выдан паспорт должен быть строкой' })
  @MaxLength(100, {
    message: 'Кем выдан паспорт не должен превышать 100 символов',
  })
  passportIssuer?: string;

  @IsOptional()
  @IsString({ message: 'Дата выдачи паспорта должна быть строкой' })
  passportIssueDate?: string;

  @IsOptional()
  @IsString({ message: 'ИНН должен быть строкой' })
  @MaxLength(12, { message: 'ИНН не должен превышать 12 символов' })
  inn?: string;

  @IsOptional()
  @IsString({ message: 'СНИЛС должен быть строкой' })
  @MaxLength(14, { message: 'СНИЛС не должен превышать 11 символов' })
  snils?: string;

  @IsOptional()
  @IsString({ message: 'СПС должен быть строкой' })
  sps?: string;

  @IsOptional()
  @IsString({ message: 'Примечание должно быть строкой' })
  @MaxLength(500, { message: 'Примечание не должно превышать 500 символов' })
  note?: string;

  @IsString({ message: 'Почта должно быть строкой' })
  @IsNotEmpty({ message: 'Почта обязательно для заполнения' })
  @IsEmail({}, { message: 'Некорректный формат почты' })
  email!: string;
}
