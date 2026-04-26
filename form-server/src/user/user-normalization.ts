import { User, Prisma } from '@prisma/client';
import { UserDto } from './dto/user.dto';

export type UserSearchField =
  | 'fullname'
  | 'birthday'
  | 'phone'
  | 'passportNumber'
  | 'inn'
  | 'snils'
  | 'sps'
  | 'email';

const optionalUserFields = [
  'education',
  'profession',
  'academicTitle',
  'academicDegree',
  'workplace',
  'address',
  'category',
  'passportIssuer',
  'passportIssueDate',
  'inn',
  'snils',
  'sps',
  'note',
] as const;

const flexibleDigitFields = new Set<UserSearchField | 'passportIssueDate'>([
  'passportNumber',
  'inn',
  'snils',
  'sps',
]);

export const allowedSearchFields: UserSearchField[] = [
  'fullname',
  'birthday',
  'phone',
  'passportNumber',
  'inn',
  'snils',
  'sps',
  'email',
];

type OptionalUserField = (typeof optionalUserFields)[number];
type NormalizedUserPayload = {
  [Key in keyof UserDto]?: Key extends OptionalUserField ? string | null : string;
};

function normalizeText(value: string) {
  return value.trim().toLocaleLowerCase('ru-RU');
}

function getDigitsOnly(value: string) {
  return value.replace(/\D/g, '');
}

export function normalizePassportNumber(value: string) {
  const digits = getDigitsOnly(value).slice(0, 10);

  if (digits.length <= 4) {
    return digits;
  }

  return `${digits.slice(0, 4)} ${digits.slice(4)}`;
}

function formatIsoDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return value;
  }

  const [year, month, day] = value.split('-');
  return `${day}.${month}.${year}`;
}

function createPhoneSearchTokens(value: string) {
  const digits = getDigitsOnly(value);
  if (!digits) {
    return [];
  }

  const variants = new Set<string>([digits]);

  if (digits.length > 1 && (digits.startsWith('7') || digits.startsWith('8'))) {
    variants.add(`${digits.startsWith('7') ? '8' : '7'}${digits.slice(1)}`);
  }

  const localNumber = digits.length === 11 ? digits.slice(1) : digits;
  if (localNumber.length === 10) {
    variants.add(localNumber);
    variants.add(`7${localNumber}`);
    variants.add(`8${localNumber}`);
  }

  return [...variants];
}

function matchesByText(targetValue: string, searchValue: string) {
  return normalizeText(targetValue).includes(normalizeText(searchValue));
}

function matchesByDigits(targetValue: string, searchValue: string) {
  const targetDigits = getDigitsOnly(targetValue);
  const searchDigits = getDigitsOnly(searchValue);

  if (!searchDigits) {
    return false;
  }

  return targetDigits.includes(searchDigits);
}

function matchesPhone(targetValue: string, searchValue: string) {
  const targetTokens = createPhoneSearchTokens(targetValue);
  const searchTokens = createPhoneSearchTokens(searchValue);

  return searchTokens.some((searchToken) =>
    targetTokens.some((targetToken) => targetToken.includes(searchToken)),
  );
}

export function matchesUserSearch(
  user: Pick<User, UserSearchField>,
  field: UserSearchField,
  searchValue: string,
) {
  const rawValue = user[field];
  if (!rawValue) {
    return false;
  }

  if (field === 'phone') {
    return matchesPhone(rawValue, searchValue);
  }

  if (field === 'birthday') {
    return (
      matchesByText(rawValue, searchValue) ||
      matchesByText(formatIsoDate(rawValue), searchValue)
    );
  }

  if (flexibleDigitFields.has(field)) {
    return (
      matchesByText(rawValue, searchValue) ||
      matchesByDigits(rawValue, searchValue)
    );
  }

  return matchesByText(rawValue, searchValue);
}

export function normalizeUserPayload(
  payload: Partial<UserDto>,
): NormalizedUserPayload {
  const normalized: NormalizedUserPayload = {};
  const mutableNormalized = normalized as Record<
    keyof UserDto,
    string | null | undefined
  >;

  for (const [key, rawValue] of Object.entries(payload)) {
    if (typeof rawValue !== 'string') {
      continue;
    }

    const value = rawValue.trim();
    const typedKey = key as keyof UserDto;

    if (typedKey === 'passportNumber') {
      normalized.passportNumber = normalizePassportNumber(value);
      continue;
    }

    if (optionalUserFields.includes(typedKey as OptionalUserField)) {
      mutableNormalized[typedKey] = value === '' ? null : value;
      continue;
    }

    mutableNormalized[typedKey] = value;
  }

  return normalized;
}

export function toCreateUserData(
  payload: Partial<UserDto>,
): Prisma.UserCreateInput {
  return normalizeUserPayload(payload) as Prisma.UserCreateInput;
}

export function toUpdateUserData(
  payload: Partial<UserDto>,
): Prisma.UserUpdateInput {
  return normalizeUserPayload(payload) as Prisma.UserUpdateInput;
}
