export interface UserFormData {
  fullname: string;
  birthday: string;
  education?: string;
  profession?: string;
  academicTitle?: string;
  academicDegree?: string;
  workplace?: string;
  phone: string;
  address?: string;
  email: string;
  category?: string;
  passportNumber: string;
  passportIssuer?: string;
  passportIssueDate?: string;
  inn?: string;
  snils?: string;
  sps?: string;
  note?: string;
  consentPersonalData?: boolean;
  consentAuthorInfo?: boolean;
}

export interface User extends UserFormData {
  id: string;
  createdAt: string;
  updatedAt?: string;
}

export const userOptionalFields: Array<keyof UserFormData> = [
  "education",
  "profession",
  "academicTitle",
  "academicDegree",
  "workplace",
  "address",
  "category",
  "passportIssuer",
  "passportIssueDate",
  "inn",
  "snils",
  "sps",
  "note",
];
