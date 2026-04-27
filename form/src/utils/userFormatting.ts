import {
  userOptionalFields,
  type User,
  type UserFormData,
} from "../types/user";

function getDigitsOnly(value: string) {
  return value.replace(/\D/g, "");
}

export function normalizePassportNumber(value?: string | null) {
  const digits = getDigitsOnly(value ?? "").slice(0, 10);

  if (digits.length <= 4) {
    return digits;
  }

  return `${digits.slice(0, 4)} ${digits.slice(4)}`;
}

export function formatDateForDisplay(value?: string | null) {
  if (!value) {
    return "";
  }

  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    const [year, month, day] = value.split("-");
    return `${day}.${month}.${year}`;
  }

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return date.toLocaleDateString("ru-RU");
}

export function formatDateTimeForDisplay(value?: string | null) {
  if (!value) {
    return "";
  }

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return date.toLocaleString("ru-RU");
}

export function toEditableUserForm(user: User): UserFormData {
  return {
    fullname: user.fullname ?? "",
    birthday: user.birthday ?? "",
    education: user.education ?? "",
    profession: user.profession ?? "",
    academicTitle: user.academicTitle ?? "",
    academicDegree: user.academicDegree ?? "",
    workplace: user.workplace ?? "",
    phone: user.phone ?? "",
    address: user.address ?? "",
    email: user.email ?? "",
    category: user.category ?? "",
    passportNumber: normalizePassportNumber(user.passportNumber ?? ""),
    passportIssuer: user.passportIssuer ?? "",
    passportIssueDate: user.passportIssueDate ?? "",
    inn: user.inn ?? "",
    snils: user.snils ?? "",
    sps: user.sps ?? "",
    note: user.note ?? "",
  };
}

// Поля, используемые только на клиенте и не отправляемые на сервер
const frontendOnlyFields: (keyof UserFormData)[] = [
  "consentPersonalData",
  "consentAuthorInfo",
];

export function prepareUserPayload(data: UserFormData) {
  const entries = Object.entries(data)
    .filter(([key]) => !frontendOnlyFields.includes(key as keyof UserFormData))
    .map(([key, rawValue]) => {
      const value = (rawValue ?? "").trim();

      if (key === "passportNumber") {
        return [key, normalizePassportNumber(value)];
      }

      if (userOptionalFields.includes(key as keyof UserFormData)) {
        return [key, value];
      }

      return [key, value];
    });

  return Object.fromEntries(entries) as Record<keyof UserFormData, string>;
}
