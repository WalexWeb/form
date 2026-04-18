import { useState, useEffect } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import { useAtom } from "jotai";
import { adminAccessAtom } from "./atoms";
import "./App.css";

const API_URL = import.meta.env.VITE_API_URL;

interface User {
  id: string;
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
  createdAt: string;
}

function AdminPage() {
  const [adminAccess, setAdminAccess] = useAtom(adminAccessAtom);
  const navigate = useNavigate();
  const [users, setUsers] = useState<User[]>([]);
  const [searchForm, setSearchForm] = useState({
    fullname: "",
    birthday: "",
    phone: "",
    passportNumber: "",
    inn: "",
    snils: "",
    sps: "",
    email: "",
  });
  const [fieldErrors, setFieldErrors] = useState<
    Partial<Record<keyof typeof searchForm, string>>
  >({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!adminAccess) {
      navigate("/");
    }
  }, [adminAccess, navigate]);

  const fetchAllUsers = async () => {
    setLoading(true);
    setError("");
    setFieldErrors({});
    try {
      const response = await axios.get(`${API_URL}/user/all`);
      setUsers(response.data);
    } catch (err) {
      setError("Ошибка при получении пользователей");
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const validateSearchForm = (form: typeof searchForm) => {
    const nextErrors: Partial<Record<keyof typeof form, string>> = {};

    if (form.phone.trim()) {
      if (!/^[\d\s+\-()]{10,}$/.test(form.phone.trim())) {
        nextErrors.phone = "Неверный формат телефона";
      }
    }

    if (form.email.trim()) {
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
        nextErrors.email = "Неверный формат email";
      }
    }

    if (form.passportNumber.trim()) {
      if (!/^\d{2}\s\d{2}\s\d{6}$/.test(form.passportNumber.trim())) {
        nextErrors.passportNumber = "Формат: 00 00 000000";
      }
    }

    if (form.inn.trim()) {
      if (!/^\d{12}$/.test(form.inn.trim())) {
        nextErrors.inn = "ИНН должен содержать 12 цифр";
      }
    }

    if (form.snils.trim()) {
      if (!/^\d{3}-\d{3}-\d{3}\s\d{2}$/.test(form.snils.trim())) {
        nextErrors.snils = "Формат: 123-456-789 00";
      }
    }

    return nextErrors;
  };

  const searchUser = async () => {
    const nextErrors = validateSearchForm(searchForm);
    setFieldErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    const params = Object.fromEntries(
      Object.entries(searchForm)
        .map(([k, v]) => [k, v.trim()] as const)
        .filter(([, v]) => Boolean(v)),
    );

    if (Object.keys(params).length === 0) {
      setError("Заполните хотя бы одно поле для поиска");
      return;
    }
    setLoading(true);
    setError("");
    try {
      const response = await axios.get(`${API_URL}/user/search`, {
        params,
      });
      setUsers(
        Array.isArray(response.data)
          ? response.data
          : response.data
            ? [response.data]
            : [],
      );
    } catch (err) {
      setError("Пользователь не найден или ошибка поиска");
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
    setSearchForm({
      fullname: "",
      birthday: "",
      phone: "",
      passportNumber: "",
      inn: "",
      snils: "",
      sps: "",
      email: "",
    });
    setFieldErrors({});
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
      const s = String(value ?? "");
      const needsQuotes = /[",\n\r;]/.test(s);
      const escaped = s.replace(/"/g, '""');
      return needsQuotes ? `"${escaped}"` : escaped;
    };

    // Excel-friendly: UTF-8 BOM + semicolon delimiter (common RU locale).
    const header = columns.map((c) => escapeCsv(c.label)).join(";");
    const rows = users.map((u) =>
      columns
        .map((c) => {
          if (c.key === "createdAt") {
            const raw = u.createdAt;
            return escapeCsv(raw ? new Date(raw).toLocaleString() : "");
          }
          return escapeCsv(u[c.key]);
        })
        .join(";"),
    );

    const content = ["\uFEFF" + header, ...rows].join("\n");
    const blob = new Blob([content], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);

    const a = document.createElement("a");
    const stamp = new Date().toISOString().slice(0, 19).replace(/[:T]/g, "-");
    a.href = url;
    a.download = `search-results-${stamp}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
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
                  <label>
                    ФИО
                    <input
                      type="text"
                      placeholder="Иванов Иван Иванович"
                      value={searchForm.fullname}
                      onChange={(e) =>
                        setSearchForm((p) => ({
                          ...p,
                          fullname: e.target.value,
                        }))
                      }
                    />
                    {fieldErrors.fullname && (
                      <span className="error">{fieldErrors.fullname}</span>
                    )}
                  </label>
                  <label>
                    Дата рождения
                    <input
                      type="date"
                      value={searchForm.birthday}
                      onChange={(e) =>
                        setSearchForm((p) => ({
                          ...p,
                          birthday: e.target.value,
                        }))
                      }
                    />
                    {fieldErrors.birthday && (
                      <span className="error">{fieldErrors.birthday}</span>
                    )}
                  </label>
                  <label>
                    Телефон
                    <input
                      type="text"
                      placeholder="+7..."
                      value={searchForm.phone}
                      onChange={(e) =>
                        setSearchForm((p) => ({ ...p, phone: e.target.value }))
                      }
                    />
                    {fieldErrors.phone && (
                      <span className="error">{fieldErrors.phone}</span>
                    )}
                  </label>
                  <label>
                    Паспорт (номер)
                    <input
                      type="text"
                      placeholder="1234 567890"
                      value={searchForm.passportNumber}
                      onChange={(e) =>
                        setSearchForm((p) => ({
                          ...p,
                          passportNumber: e.target.value,
                        }))
                      }
                    />
                    {fieldErrors.passportNumber && (
                      <span className="error">
                        {fieldErrors.passportNumber}
                      </span>
                    )}
                  </label>
                  <label>
                    ИНН
                    <input
                      type="text"
                      placeholder="..."
                      value={searchForm.inn}
                      onChange={(e) =>
                        setSearchForm((p) => ({ ...p, inn: e.target.value }))
                      }
                    />
                    {fieldErrors.inn && (
                      <span className="error">{fieldErrors.inn}</span>
                    )}
                  </label>
                  <label>
                    СНИЛС
                    <input
                      type="text"
                      placeholder="..."
                      value={searchForm.snils}
                      onChange={(e) =>
                        setSearchForm((p) => ({ ...p, snils: e.target.value }))
                      }
                    />
                    {fieldErrors.snils && (
                      <span className="error">{fieldErrors.snils}</span>
                    )}
                  </label>
                  <label>
                    СПС
                    <input
                      type="text"
                      placeholder="..."
                      value={searchForm.sps}
                      onChange={(e) =>
                        setSearchForm((p) => ({ ...p, sps: e.target.value }))
                      }
                    />
                    {fieldErrors.sps && (
                      <span className="error">{fieldErrors.sps}</span>
                    )}
                  </label>
                  <label>
                    Email
                    <input
                      type="text"
                      placeholder="mail@example.com"
                      value={searchForm.email}
                      onChange={(e) =>
                        setSearchForm((p) => ({ ...p, email: e.target.value }))
                      }
                    />
                    {fieldErrors.email && (
                      <span className="error">{fieldErrors.email}</span>
                    )}
                  </label>
                </div>

                <div
                  style={{ display: "flex", gap: "12px", alignItems: "end" }}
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
                    disabled={loading || users.length === 0}
                    className="submit-button"
                    style={{
                      cursor:
                        loading || users.length === 0
                          ? "not-allowed"
                          : "pointer",
                      opacity: loading || users.length === 0 ? 0.6 : 1,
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
          </div>

          <div className="grid-section">
            <h2>Результаты</h2>
            {users.length === 0 ? (
              <p style={{ color: "var(--muted)", margin: 0 }}>
                Нет данных для отображения
              </p>
            ) : (
              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: "12px",
                }}
              >
                {users.map((user) => (
                  <div
                    key={user.id}
                    className="passport-fieldset"
                    style={{ margin: 0 }}
                  >
                    <h3
                      style={{
                        margin: "0 0 12px 0",
                        color: "var(--text)",
                        fontSize: "1.1rem",
                      }}
                    >
                      {user.fullname}
                    </h3>
                    <div className="passport-grid">
                      <div>
                        <strong>Email:</strong> {user.email}
                      </div>
                      <div>
                        <strong>Телефон:</strong> {user.phone}
                      </div>
                      <div>
                        <strong>Дата рождения:</strong> {user.birthday}
                      </div>
                      <div>
                        <strong>Паспорт:</strong> {user.passportNumber}
                      </div>
                      {user.inn && (
                        <div>
                          <strong>ИНН:</strong> {user.inn}
                        </div>
                      )}
                      {user.snils && (
                        <div>
                          <strong>СНИЛС:</strong> {user.snils}
                        </div>
                      )}
                      {user.createdAt && (
                        <div
                          className="wide-field"
                          style={{ color: "var(--muted)", fontSize: "0.85rem" }}
                        >
                          <strong>Создан:</strong>{" "}
                          {new Date(user.createdAt).toLocaleString()}
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>
    </main>
  );
}

export default AdminPage;
