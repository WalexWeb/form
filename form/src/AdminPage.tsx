import { useEffect, useMemo, useState } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import { useAtom } from "jotai";
import { adminAccessAtom } from "./atoms";
import "./App.css";
import type { User, UserFormData } from "./types/user";
import {
  formatDateForDisplay,
  formatDateTimeForDisplay,
  normalizePassportNumber,
  prepareUserPayload,
  toEditableUserForm,
} from "./utils/userFormatting";

const API_URL = import.meta.env.VITE_API_URL;

type SearchFormState = {
  fullname: string;
  birthday: string;
  phone: string;
  passportNumber: string;
  inn: string;
  snils: string;
  sps: string;
  email: string;
};

const emptySearchForm: SearchFormState = {
  fullname: "",
  birthday: "",
  phone: "",
  passportNumber: "",
  inn: "",
  snils: "",
  sps: "",
  email: "",
};

const searchFieldConfig: Array<{
  key: keyof SearchFormState;
  label: string;
  type?: "text" | "email";
  placeholder: string;
}> = [
  {
    key: "fullname",
    label: "ФИО",
    placeholder: "Фамилия, имя или часть ФИО",
  },
  {
    key: "birthday",
    label: "Дата рождения",
    placeholder: "дд.мм.гггг или часть даты",
  },
  {
    key: "phone",
    label: "Телефон",
    placeholder: "8, +7 или часть номера",
  },
  {
    key: "passportNumber",
    label: "Паспорт",
    placeholder: "1234 567890 или часть номера",
  },
  {
    key: "inn",
    label: "ИНН",
    placeholder: "Часть или полный ИНН",
  },
  {
    key: "snils",
    label: "СНИЛС",
    placeholder: "Часть или полный СНИЛС",
  },
  {
    key: "sps",
    label: "СПС",
    placeholder: "Часть или полный СПС",
  },
  {
    key: "email",
    label: "Email",
    type: "email",
    placeholder: "mail@example.com или часть адреса",
  },
];

const editableFieldConfig: Array<{
  key: keyof UserFormData;
  label: string;
  type?: "text" | "email" | "tel" | "date" | "textarea";
  placeholder?: string;
  required?: boolean;
  wide?: boolean;
}> = [
  {
    key: "fullname",
    label: "ФИО",
    placeholder: "Иванов Иван Иванович",
    required: true,
  },
  { key: "birthday", label: "Дата рождения", type: "date", required: true },
  { key: "education", label: "Образование", placeholder: "Высшее техническое" },
  {
    key: "profession",
    label: "Специальность",
    placeholder: "Инженер-конструктор",
  },
  {
    key: "academicDegree",
    label: "Ученая степень",
    placeholder: "Кандидат наук",
  },
  { key: "academicTitle", label: "Ученое звание", placeholder: "Доцент" },
  {
    key: "workplace",
    label: "Место работы",
    placeholder: "Научно-исследовательский институт",
  },
  {
    key: "address",
    label: "Домашний адрес",
    placeholder: "г. Москва, ул. Ленина, 10",
  },
  {
    key: "phone",
    label: "Телефон",
    type: "tel",
    placeholder: "8 (900) 123-45-67",
    required: true,
  },
  {
    key: "email",
    label: "Email",
    type: "email",
    placeholder: "ivanov@example.com",
    required: true,
  },
  {
    key: "passportNumber",
    label: "Паспорт",
    placeholder: "1234 567890",
    required: true,
  },
  {
    key: "passportIssuer",
    label: "Кем выдан паспорт",
    placeholder: "ОВД Пресненского района",
  },
  { key: "passportIssueDate", label: "Дата выдачи паспорта", type: "date" },
  { key: "inn", label: "ИНН", placeholder: "123456789012" },
  { key: "snils", label: "СНИЛС", placeholder: "123-456-789 00" },
  { key: "sps", label: "СПС", placeholder: "0000-0000-0000" },
  {
    key: "category",
    label: "Иные сведения",
    placeholder: "Введите дополнительные сведения...",
  },
  {
    key: "note",
    label: "Примечание",
    type: "textarea",
    placeholder: "Введите дополнительную информацию о профиле...",
    wide: true,
  },
];

const cardFieldConfig: Array<{
  key: keyof User;
  label: string;
  formatter?: (value?: string | null) => string;
}> = [
  { key: "fullname", label: "ФИО" },
  { key: "birthday", label: "Дата рождения", formatter: formatDateForDisplay },
  { key: "email", label: "Email" },
  { key: "phone", label: "Телефон" },
  {
    key: "passportNumber",
    label: "Паспорт",
    formatter: normalizePassportNumber,
  },
  { key: "passportIssuer", label: "Кем выдан паспорт" },
  {
    key: "passportIssueDate",
    label: "Дата выдачи паспорта",
    formatter: formatDateForDisplay,
  },
  { key: "education", label: "Образование" },
  { key: "profession", label: "Специальность" },
  { key: "academicDegree", label: "Ученая степень" },
  { key: "academicTitle", label: "Ученое звание" },
  { key: "workplace", label: "Место работы" },
  { key: "address", label: "Домашний адрес" },
  { key: "category", label: "Иные сведения" },
  { key: "inn", label: "ИНН" },
  { key: "snils", label: "СНИЛС" },
  { key: "sps", label: "СПС" },
  { key: "note", label: "Примечание" },
  { key: "createdAt", label: "Создан", formatter: formatDateTimeForDisplay },
];

function AdminPage() {
  const [adminAccess, setAdminAccess] = useAtom(adminAccessAtom);
  const navigate = useNavigate();
  const [users, setUsers] = useState<User[]>([]);
  const [searchForm, setSearchForm] =
    useState<SearchFormState>(emptySearchForm);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [statusMessage, setStatusMessage] = useState("");
  const [editingUserId, setEditingUserId] = useState<string | null>(null);
  const [editingForm, setEditingForm] = useState<UserFormData | null>(null);
  const [savingUserId, setSavingUserId] = useState<string | null>(null);
  const [deletingUserId, setDeletingUserId] = useState<string | null>(null);

  useEffect(() => {
    if (!adminAccess) {
      navigate("/");
    }
  }, [adminAccess, navigate]);

  const hasUsers = users.length > 0;

  const selectedUser = useMemo(
    () => users.find((user) => user.id === editingUserId) ?? null,
    [users, editingUserId],
  );

  const setSearchField = (key: keyof SearchFormState, value: string) => {
    setSearchForm((previous) => ({
      ...previous,
      [key]: key === "passportNumber" ? normalizePassportNumber(value) : value,
    }));
  };

  const setEditingField = (key: keyof UserFormData, value: string) => {
    setEditingForm((previous) => {
      if (!previous) {
        return previous;
      }

      return {
        ...previous,
        [key]:
          key === "passportNumber" ? normalizePassportNumber(value) : value,
      };
    });
  };

  const fetchAllUsers = async () => {
    setLoading(true);
    setError("");
    setStatusMessage("");
    try {
      const response = await axios.get<User[]>(`${API_URL}/user/all`);
      setUsers(response.data);
      setEditingUserId(null);
      setEditingForm(null);
    } catch (err) {
      setError("Ошибка при получении пользователей");
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const searchUser = async () => {
    const params = Object.fromEntries(
      Object.entries(searchForm)
        .map(([key, value]) => [key, value.trim()] as const)
        .filter(([, value]) => Boolean(value)),
    );

    if (Object.keys(params).length === 0) {
      setError("Заполните хотя бы одно поле для поиска");
      return;
    }

    setLoading(true);
    setError("");
    setStatusMessage("");

    try {
      const response = await axios.get<User[]>(`${API_URL}/user/search`, {
        params,
      });
      setUsers(Array.isArray(response.data) ? response.data : []);
      setEditingUserId(null);
      setEditingForm(null);
    } catch (err) {
      setError("Пользователь не найден или произошла ошибка поиска");
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    setAdminAccess(false);
    navigate("/");
  };

  const resetSearchForm = () => {
    setSearchForm(emptySearchForm);
    setError("");
    setStatusMessage("");
  };

  const startEditingUser = (user: User) => {
    setEditingUserId(user.id);
    setEditingForm(toEditableUserForm(user));
    setError("");
    setStatusMessage("");
  };

  const cancelEditingUser = () => {
    setEditingUserId(null);
    setEditingForm(null);
    setError("");
    setStatusMessage("");
  };

  const saveUserChanges = async () => {
    if (!editingUserId || !editingForm) {
      return;
    }

    const payload = prepareUserPayload(editingForm);
    if (
      !payload.fullname ||
      !payload.birthday ||
      !payload.phone ||
      !payload.email ||
      !payload.passportNumber
    ) {
      setError(
        "Заполните все обязательные поля: ФИО, дата рождения, телефон, email и паспорт",
      );
      return;
    }

    setSavingUserId(editingUserId);
    setError("");
    setStatusMessage("");

    try {
      const response = await axios.patch<User>(
        `${API_URL}/user/${editingUserId}`,
        payload,
      );

      setUsers((previous) =>
        previous.map((user) =>
          user.id === editingUserId ? response.data : user,
        ),
      );
      setStatusMessage("Изменения сохранены");
      setEditingUserId(null);
      setEditingForm(null);
    } catch (err) {
      setError("Не удалось сохранить изменения");
      console.error(err);
    } finally {
      setSavingUserId(null);
    }
  };

  const deleteUser = async (user: User) => {
    const confirmed = window.confirm(
      `Удалить карточку пользователя «${user.fullname}»?`,
    );

    if (!confirmed) {
      return;
    }

    setDeletingUserId(user.id);
    setError("");
    setStatusMessage("");

    try {
      await axios.delete(`${API_URL}/user/${user.id}`);
      setUsers((previous) => previous.filter((item) => item.id !== user.id));

      if (editingUserId === user.id) {
        setEditingUserId(null);
        setEditingForm(null);
      }

      setStatusMessage("Карточка пользователя удалена");
    } catch (err) {
      setError("Не удалось удалить карточку пользователя");
      console.error(err);
    } finally {
      setDeletingUserId(null);
    }
  };

  const exportSearchResultsToCsv = () => {
    if (users.length === 0) {
      setError("Нет данных для выгрузки");
      return;
    }

    const columns: Array<{ key: keyof User; label: string }> = [
      { key: "id", label: "ID" },
      { key: "fullname", label: "ФИО" },
      { key: "birthday", label: "Дата рождения" },
      { key: "education", label: "Образование" },
      { key: "profession", label: "Специальность" },
      { key: "academicDegree", label: "Ученая степень" },
      { key: "academicTitle", label: "Ученое звание" },
      { key: "workplace", label: "Место работы" },
      { key: "address", label: "Домашний адрес" },
      { key: "phone", label: "Телефон" },
      { key: "email", label: "Email" },
      { key: "category", label: "Иные сведения" },
      { key: "passportNumber", label: "Паспорт (серия и номер)" },
      { key: "passportIssuer", label: "Паспорт (кем выдан)" },
      { key: "passportIssueDate", label: "Паспорт (дата выдачи)" },
      { key: "inn", label: "ИНН" },
      { key: "snils", label: "СНИЛС" },
      { key: "sps", label: "СПС" },
      { key: "note", label: "Примечание" },
      { key: "createdAt", label: "Создан" },
    ];

    const escapeCsv = (value: unknown) => {
      const text = String(value ?? "");
      const needsQuotes = /[",\n\r;]/.test(text);
      const escaped = text.replace(/"/g, '""');
      return needsQuotes ? `"${escaped}"` : escaped;
    };

    const header = columns.map((column) => escapeCsv(column.label)).join(";");
    const rows = users.map((user) =>
      columns
        .map((column) => {
          if (column.key === "createdAt") {
            return escapeCsv(formatDateTimeForDisplay(user.createdAt));
          }

          if (column.key === "birthday" || column.key === "passportIssueDate") {
            return escapeCsv(
              formatDateForDisplay(user[column.key] as string | undefined),
            );
          }

          if (column.key === "passportNumber") {
            return escapeCsv(normalizePassportNumber(user.passportNumber));
          }

          return escapeCsv(user[column.key]);
        })
        .join(";"),
    );

    const content = ["\uFEFF" + header, ...rows].join("\n");
    const blob = new Blob([content], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    const stamp = new Date().toISOString().slice(0, 19).replace(/[:T]/g, "-");

    link.href = url;
    link.download = `search-results-${stamp}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <main className="page-shell">
      <section className="hero-panel">
        <div className="hero-header">
          <h1>Панель администратора</h1>
          <p className="hero-sub">Управление пользователями системы</p>
          <button
            onClick={handleLogout}
            className="submit-button"
            style={{
              padding: "8px 16px",
              fontWeight: "600",
              marginTop: "20px",
            }}
          >
            Выйти
          </button>
        </div>
      </section>

      <section className="form-panel">
        <div className="profile-form">
          <div className="grid-section">
            <h2>Действия</h2>
            <div
              style={{ display: "flex", flexDirection: "column", gap: "18px" }}
            >
              <button
                onClick={fetchAllUsers}
                disabled={loading}
                className="submit-button"
                style={{
                  cursor: loading ? "not-allowed" : "pointer",
                  opacity: loading ? 0.6 : 1,
                  width: "fit-content",
                }}
              >
                {loading ? "Загрузка..." : "Получить всех пользователей"}
              </button>

              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: "12px",
                }}
              >
                <div className="passport-grid">
                  {searchFieldConfig.map((field) => (
                    <label key={field.key}>
                      {field.label}
                      <input
                        type={field.type ?? "text"}
                        placeholder={field.placeholder}
                        value={searchForm[field.key]}
                        onChange={(event) =>
                          setSearchField(field.key, event.target.value)
                        }
                      />
                    </label>
                  ))}
                </div>

                <div
                  style={{
                    display: "flex",
                    gap: "12px",
                    alignItems: "end",
                    flexWrap: "wrap",
                  }}
                >
                  <button
                    onClick={searchUser}
                    disabled={loading}
                    className="submit-button"
                    style={{
                      cursor: loading ? "not-allowed" : "pointer",
                      opacity: loading ? 0.6 : 1,
                      padding: "14px 22px",
                      minHeight: "48px",
                      width: "fit-content",
                    }}
                  >
                    {loading ? "Поиск..." : "Найти"}
                  </button>
                  <button
                    type="button"
                    onClick={exportSearchResultsToCsv}
                    disabled={loading || !hasUsers}
                    className="submit-button"
                    style={{
                      cursor: loading || !hasUsers ? "not-allowed" : "pointer",
                      opacity: loading || !hasUsers ? 0.6 : 1,
                      padding: "14px 22px",
                      minHeight: "48px",
                      background: "transparent",
                      border: "1px solid var(--border)",
                      color: "var(--text)",
                      width: "fit-content",
                    }}
                  >
                    Выгрузить CSV
                  </button>
                  <button
                    type="button"
                    onClick={resetSearchForm}
                    disabled={loading}
                    className="submit-button"
                    style={{
                      cursor: loading ? "not-allowed" : "pointer",
                      opacity: loading ? 0.6 : 1,
                      padding: "14px 22px",
                      minHeight: "48px",
                      background: "transparent",
                      border: "1px solid var(--border)",
                      color: "var(--text)",
                      width: "fit-content",
                    }}
                  >
                    Очистить
                  </button>
                </div>
              </div>
            </div>

            {error && (
              <p className="field-error" style={{ marginTop: "12px" }}>
                {error}
              </p>
            )}
            {statusMessage && (
              <p className="field-success" style={{ marginTop: "12px" }}>
                {statusMessage}
              </p>
            )}
          </div>

          <div className="grid-section">
            <h2>Результаты</h2>
            {!hasUsers ? (
              <p style={{ color: "var(--muted)", margin: 0 }}>
                Нет данных для отображения
              </p>
            ) : (
              <div className="user-card-list">
                {users.map((user) => {
                  const isEditing = editingUserId === user.id && editingForm;
                  const isSaving = savingUserId === user.id;
                  const isDeleting = deletingUserId === user.id;

                  return (
                    <div
                      key={user.id}
                      className="passport-fieldset user-card"
                      style={{ margin: 0 }}
                    >
                      <div className="user-card__header">
                        <div>
                          <h3 className="user-card__title">{user.fullname}</h3>
                          <p className="user-card__meta">
                            Создано: {formatDateTimeForDisplay(user.createdAt)}
                          </p>
                        </div>
                        <div className="user-card__actions">
                          {isEditing ? (
                            <>
                              <button
                                type="button"
                                onClick={saveUserChanges}
                                disabled={isSaving || isDeleting}
                                className="submit-button user-card__action"
                              >
                                {isSaving ? "Сохранение..." : "Сохранить"}
                              </button>
                              <button
                                type="button"
                                onClick={cancelEditingUser}
                                disabled={isSaving || isDeleting}
                                className="submit-button user-card__action user-card__action--secondary"
                              >
                                Отмена
                              </button>
                            </>
                          ) : (
                            <button
                              type="button"
                              onClick={() => startEditingUser(user)}
                              disabled={Boolean(editingUserId) || isDeleting}
                              className="submit-button user-card__action user-card__action--secondary"
                            >
                              Редактировать
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => deleteUser(user)}
                            disabled={isSaving || isDeleting}
                            className="submit-button user-card__action user-card__action--danger"
                          >
                            {isDeleting ? "Удаление..." : "Удалить"}
                          </button>
                        </div>
                      </div>

                      {isEditing &&
                      selectedUser?.id === user.id &&
                      editingForm ? (
                        <div className="user-edit-grid">
                          {editableFieldConfig.map((field) => {
                            const rawValue = editingForm[field.key];
                            const value =
                              rawValue != null ? String(rawValue) : "";
                            return (
                              <label
                                key={field.key}
                                className={
                                  field.wide ? "wide-field" : undefined
                                }
                              >
                                {field.label}
                                {field.type === "textarea" ? (
                                  <textarea
                                    rows={4}
                                    placeholder={field.placeholder}
                                    value={value}
                                    onChange={(event) =>
                                      setEditingField(
                                        field.key,
                                        event.target.value,
                                      )
                                    }
                                  />
                                ) : (
                                  <input
                                    type={field.type ?? "text"}
                                    placeholder={field.placeholder}
                                    value={value}
                                    required={field.required}
                                    onChange={(event) =>
                                      setEditingField(
                                        field.key,
                                        event.target.value,
                                      )
                                    }
                                  />
                                )}
                              </label>
                            );
                          })}
                        </div>
                      ) : (
                        <div className="user-card__grid">
                          {cardFieldConfig.map((field) => {
                            const rawValue = user[field.key];
                            const value =
                              typeof rawValue === "string"
                                ? field.formatter
                                  ? field.formatter(rawValue)
                                  : rawValue
                                : "";

                            if (!value) {
                              return null;
                            }

                            return (
                              <div
                                key={`${user.id}-${field.key}`}
                                className={
                                  field.key === "note"
                                    ? "wide-field user-card__field"
                                    : "user-card__field"
                                }
                              >
                                <strong>{field.label}:</strong> {value}
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </section>
    </main>
  );
}

export default AdminPage;
