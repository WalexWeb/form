import "./App.css";
import { useForm } from "react-hook-form";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import { useState } from "react";
import { useAtom } from "jotai";
import { adminAccessAtom, adminAccessWriteAtom } from "./atoms";

interface FormData {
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
}

const API_URL = import.meta.env.VITE_API_URL;

function App() {
  const [adminAccess, setAdminAccess] = useAtom(adminAccessAtom);
  const setAdminAccessStorage = useAtom(adminAccessWriteAtom)[1];
  const [showAdminModal, setShowAdminModal] = useState(false);
  const [adminPassword, setAdminPassword] = useState("");
  const [adminError, setAdminError] = useState("");
  const navigate = useNavigate();

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
    reset,
  } = useForm<FormData>();

  const onSubmit = async (data: FormData) => {
    try {
      // Список опциональных полей из DTO
      const optionalFields = [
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

      // Преобразуем пустые строки в undefined ТОЛЬКО для опциональных полей
      const cleanedData = Object.entries(data).reduce(
        (acc, [key, value]) => {
          acc[key as keyof FormData] =
            optionalFields.includes(key) && value === "" ? undefined : value;
          return acc;
        },
        {} as Record<keyof FormData, string | undefined>,
      );

      console.log("Отправляемые данные:", cleanedData);

      await axios.post(`${API_URL}/user/register`, cleanedData);
      alert("Форма успешно отправлена!");
      reset();
    } catch (error) {
      console.error("Ошибка при отправке:", error);
      if (axios.isAxiosError(error) && error.response?.data) {
        console.error("Детали ошибки сервера:", error.response.data);
      }
      alert("Ошибка при отправке. Посмотрите консоль для деталей.");
    }
  };

  const handleAdminLogin = () => {
    if (adminPassword === "KarenAvetisyan") {
      setAdminAccessStorage(true);
      setAdminAccess(true);
      setShowAdminModal(false);
      setAdminPassword("");
      setAdminError("");
      navigate("/admin");
    } else {
      setAdminError("Неверный пароль");
    }
  };

  return (
    <main className="page-shell">
      <section className="hero-panel">
        <div className="hero-header">
          <h1>Карточка автора, редактора</h1>
          <p className="hero-sub">Заполните поля формы и нажмите «Сохранить»</p>
          <button
            onClick={() => {
              if (adminAccess) {
                navigate("/admin");
              } else {
                setShowAdminModal(true);
              }
            }}
            className="submit-button"
            style={{
              padding: "8px 16px",
              marginTop: "20px",
              fontWeight: "600",
            }}
          >
            Управление пользователями
          </button>
        </div>
      </section>

      <section className="form-panel">
        <form className="profile-form" onSubmit={handleSubmit(onSubmit)}>
          <div className="form-grid">
            <label>
              ФИО *
              <input
                {...register("fullname", { required: "ФИО обязательно" })}
                type="text"
                placeholder="Иванов Иван Иванович"
              />
              {errors.fullname && (
                <span className="error">{errors.fullname.message}</span>
              )}
            </label>

            <label>
              Дата рождения *
              <input
                {...register("birthday", {
                  required: "Дата рождения обязательна",
                })}
                type="date"
              />
              {errors.birthday && (
                <span className="error">{errors.birthday.message}</span>
              )}
            </label>

            <label>
              Образование
              <input
                {...register("education")}
                type="text"
                placeholder="Высшее техническое"
              />
            </label>

            <label>
              Специальность
              <input
                {...register("profession")}
                type="text"
                placeholder="Инженер-конструктор"
              />
            </label>

            <label>
              Ученая степень
              <input
                {...register("academicDegree")}
                type="text"
                placeholder="Кандидат наук"
              />
            </label>

            <label>
              Ученое звание
              <input
                {...register("academicTitle")}
                type="text"
                placeholder="Доцент"
              />
            </label>

            <label>
              Место работы
              <input
                {...register("workplace")}
                type="text"
                placeholder="Научно-исследовательский институт"
              />
            </label>

            <label>
              Домашний адрес
              <input
                {...register("address")}
                type="text"
                placeholder="г. Москва, ул. Ленина, 10"
              />
            </label>

            <label>
              Телефон *
              <input
                {...register("phone", {
                  required: "Телефон обязателен",
                  pattern: {
                    value: /^[\d\s+\-()]{10,}$/,
                    message: "Неверный формат телефона",
                  },
                })}
                type="tel"
                placeholder="8 (900) 123-45-67"
              />
              {errors.phone && (
                <span className="error">{errors.phone.message}</span>
              )}
            </label>

            <label>
              Email *
              <input
                {...register("email", {
                  required: "Email обязателен",
                  pattern: {
                    value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
                    message: "Неверный формат email",
                  },
                })}
                type="email"
                placeholder="ivanov@example.com"
              />
              {errors.email && (
                <span className="error">{errors.email.message}</span>
              )}
            </label>
          </div>

          <fieldset className="passport-fieldset">
            <legend>Паспорт</legend>
            <div className="passport-grid">
              <label>
                Серия и номер *
                <input
                  {...register("passportNumber", {
                    required: "Серия и номер обязательны",
                    pattern: {
                      value: /^\d{2}\s\d{2}\s\d{6}$/,
                      message: "Формат: 00 00 000000",
                    },
                  })}
                  type="text"
                  placeholder="00 00 000000"
                />
                {errors.passportNumber && (
                  <span className="error">{errors.passportNumber.message}</span>
                )}
              </label>

              <label>
                Кем выдан
                <input
                  {...register("passportIssuer")}
                  type="text"
                  placeholder="ОВД Пресненского района"
                />
              </label>

              <label>
                Дата выдачи
                <input {...register("passportIssueDate")} type="date" />
              </label>
            </div>
          </fieldset>

          <div className="form-grid">
            <label>
              ИНН
              <input
                {...register("inn", {
                  pattern: {
                    value: /^\d{12}$/,
                    message: "ИНН должен содержать 12 цифр",
                  },
                })}
                type="text"
                placeholder="123456789012"
              />
              {errors.inn && (
                <span className="error">{errors.inn.message}</span>
              )}
            </label>

            <label>
              СНИЛС
              <input
                {...register("snils", {
                  pattern: {
                    value: /^\d{3}-\d{3}-\d{3}\s\d{2}$/,
                    message: "Формат: 123-456-789 00",
                  },
                })}
                type="text"
                placeholder="123-456-789 00"
              />
              {errors.snils && (
                <span className="error">{errors.snils.message}</span>
              )}
            </label>

            <label>
              СПС
              <input
                {...register("sps")}
                type="text"
                placeholder="0000-0000-0000"
              />
            </label>

            <label>
              Иные сведения
              <input
                {...register("category")}
                type="text"
                placeholder="Введите дополнительные сведения..."
              />
            </label>
          </div>

          <label className="wide-field">
            Примечание
            <textarea
              {...register("note")}
              rows={4}
              placeholder="Введите дополнительную информацию о профиле..."
            />
          </label>

          <button
            type="submit"
            className="submit-button"
            disabled={isSubmitting}
          >
            {isSubmitting ? "Отправка..." : "Сохранить карточку"}
          </button>
        </form>
      </section>

      {showAdminModal && (
        <div
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: "rgba(0, 0, 0, 0.5)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 1000,
          }}
          onClick={() => setShowAdminModal(false)}
        >
          <div
            style={{
              background: "white",
              padding: "24px",
              borderRadius: "12px",
              boxShadow: "0 20px 40px rgba(0, 0, 0, 0.15)",
              minWidth: "300px",
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <h3 style={{ margin: "0 0 16px 0", color: "var(--text)" }}>
              Вход для администратора
            </h3>
            <input
              type="password"
              placeholder="Введите пароль"
              value={adminPassword}
              onChange={(e) => setAdminPassword(e.target.value)}
              style={{
                width: "100%",
                padding: "12px",
                border: "1px solid var(--border)",
                borderRadius: "8px",
                marginBottom: "12px",
                boxSizing: "border-box",
              }}
            />
            {adminError && (
              <p style={{ color: "#c22b2b", margin: "0 0 12px 0" }}>
                {adminError}
              </p>
            )}
            <div
              style={{
                display: "flex",
                gap: "8px",
                justifyContent: "flex-end",
              }}
            >
              <button
                onClick={() => setShowAdminModal(false)}
                className="submit-button"
                style={{
                  padding: "8px 16px",
                  background: "var(--muted)",
                }}
              >
                Отмена
              </button>
              <button
                onClick={handleAdminLogin}
                className="submit-button"
                style={{
                  padding: "8px 16px",
                  fontWeight: "600",
                }}
              >
                Войти
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}

export default App;
