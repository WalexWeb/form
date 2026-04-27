import "./App.css";
import { useForm } from "react-hook-form";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import { useEffect, useState } from "react";
import { useAtom } from "jotai";
import { adminAccessAtom, adminAccessWriteAtom } from "./atoms";
import appIcon from "../public/app-icon.png";
import type { UserFormData } from "./types/user";
import {
  normalizePassportNumber,
  prepareUserPayload,
} from "./utils/userFormatting";

interface FeedbackModalState {
  title: string;
  message: string;
  tone: "success" | "error";
}

const API_URL = import.meta.env.VITE_API_URL;

function App() {
  const [adminAccess, setAdminAccess] = useAtom(adminAccessAtom);
  const setAdminAccessStorage = useAtom(adminAccessWriteAtom)[1];
  const [showAdminModal, setShowAdminModal] = useState(false);
  const [adminPassword, setAdminPassword] = useState("");
  const [adminError, setAdminError] = useState("");
  const [feedbackModal, setFeedbackModal] = useState<FeedbackModalState | null>(
    null,
  );
  const [showConsentModal, setShowConsentModal] = useState(false);
  const [showAuthorModal, setShowAuthorModal] = useState(false);
  const navigate = useNavigate();

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
    reset,
  } = useForm<UserFormData>();

  useEffect(() => {
    if (!feedbackModal) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" || event.key === "Enter") {
        setFeedbackModal(null);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [feedbackModal]);

  const onSubmit = async (data: UserFormData) => {
    try {
      const cleanedData = prepareUserPayload(data);
      console.log("Отправляемые данные:", cleanedData);
      await axios.post(`${API_URL}/user/register`, cleanedData);
      setFeedbackModal({
        title: "Форма успешно отправлена",
        message: "Карточка сохранена в системе.",
        tone: "success",
      });
      reset();
    } catch (error) {
      console.error("Ошибка при отправке:", error);
      setFeedbackModal({
        title: "Ошибка при отправке",
        message:
          "Не удалось сохранить карточку. Проверьте данные и попробуйте снова.",
        tone: "error",
      });
    }
  };

  const handleAdminLogin = () => {
    if (adminPassword === "#Echinos007!") {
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

  const handleLinkClick = (
    e: React.MouseEvent,
    setter: React.Dispatch<React.SetStateAction<boolean>>,
  ) => {
    e.preventDefault();
    setter(true);
  };

  return (
    <main className="page-shell">
      <section className="hero-panel">
        <div className="hero-header">
          <h1>Карточка автора, редактора</h1>
          <p className="hero-sub">Заполните поля формы и нажмите «Сохранить»</p>
          <button
            onClick={() => {
              if (adminAccess) navigate("/admin");
              else setShowAdminModal(true);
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
                      value: /^\d{4}\s\d{6}$/,
                      message: "Формат: 1234 567890",
                    },
                    onChange: (event) => {
                      event.target.value = normalizePassportNumber(
                        event.target.value,
                      );
                    },
                  })}
                  type="text"
                  placeholder="1234 567890"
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

          {/* Блок согласий */}
          <div className="consents-wrapper">
            <label className="checkbox-label">
              <input type="checkbox" required />
              <span>
                <a
                  href="#"
                  onClick={(e) => handleLinkClick(e, setShowConsentModal)}
                >
                  Подтверждаю согласие на обработку моих персональных данных
                </a>
              </span>
            </label>

            <label className="checkbox-label">
              <input type="checkbox" required />
              <span>
                <a
                  href="#"
                  onClick={(e) => handleLinkClick(e, setShowAuthorModal)}
                >
                  Согласен на указание сведений об авторе в публикуемой работе
                </a>
              </span>
            </label>
          </div>

          <button
            type="submit"
            className="submit-button"
            disabled={isSubmitting}
          >
            {isSubmitting ? "Отправка..." : "Сохранить карточку"}
          </button>
        </form>
      </section>

      {/* Модальное окно: согласие на обработку ПД */}
      {showConsentModal && (
        <div
          className="overlay-backdrop"
          onClick={() => setShowConsentModal(false)}
        >
          <div
            className="dialog-card consent-dialog"
            onClick={(e) => e.stopPropagation()}
          >
            <h3>Согласие на обработку персональных данных</h3>
            <div className="consent-dialog__scroll">
              <p>
                Подтверждаю согласие на обработку моих персональных данных,
                предусмотренную частью 3 статьи 3 Федерального закона от 27 июля
                2006 г. № 152‑ФЗ «О персональных данных», в целях предоставления
                Федеральной службой по интеллектуальной собственности
                государственной услуги в соответствии с Федеральным законом от
                27 июля 2010 г. № 210‑ФЗ «Об организации предоставления
                государственных и муниципальных услуг».
              </p>
              <p>
                Мне известно, что в случае отзыва согласия на обработку
                персональных данных Федеральная служба по интеллектуальной
                собственности вправе продолжить обработку персональных данных
                без моего согласия в соответствии с частью 2 статьи 9, пунктом 4
                части 1 статьи 6 Федерального закона от 27 июля 2006 г. № 152‑ФЗ
                «О персональных данных».
              </p>
            </div>
            <button
              onClick={() => setShowConsentModal(false)}
              className="submit-button"
              style={{ marginTop: "20px" }}
            >
              Закрыть
            </button>
          </div>
        </div>
      )}

      {/* Модальное окно: согласие на указание сведений об авторе */}
      {showAuthorModal && (
        <div
          className="overlay-backdrop"
          onClick={() => setShowAuthorModal(false)}
        >
          <div
            className="dialog-card consent-dialog"
            onClick={(e) => e.stopPropagation()}
          >
            <h3>
              Согласие на указание сведений об авторе в публикуемой работе
            </h3>
            <div className="consent-dialog__scroll">
              <p>
                Автор согласен с обработкой указанных персональных данных,
                необходимой для исполнения полномочий федеральных органов
                исполнительной власти, участвующих в предоставлении
                государственных услуг, предусмотренных Федеральным законом от 27
                июля 2010 года № 210‑ФЗ «Об организации предоставления
                государственных и муниципальных услуг», включая регистрацию
                субъекта персональных данных на едином портале государственных и
                муниципальных услуг и (или) региональных порталах
                государственных и муниципальных услуг и в течение срока действия
                исключительного права на регистрируемый объект.
              </p>
            </div>
            <button
              onClick={() => setShowAuthorModal(false)}
              className="submit-button"
              style={{ marginTop: "20px" }}
            >
              Закрыть
            </button>
          </div>
        </div>
      )}

      {/* Модальное окно входа для администратора */}
      {showAdminModal && (
        <div
          className="overlay-backdrop"
          onClick={() => setShowAdminModal(false)}
        >
          <div className="dialog-card" onClick={(e) => e.stopPropagation()}>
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
                style={{ padding: "8px 16px", background: "var(--muted)" }}
              >
                Отмена
              </button>
              <button
                onClick={handleAdminLogin}
                className="submit-button"
                style={{ padding: "8px 16px", fontWeight: "600" }}
              >
                Войти
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Модальное окно обратной связи */}
      {feedbackModal && (
        <div
          className="overlay-backdrop"
          onClick={() => setFeedbackModal(null)}
        >
          <div
            className={`dialog-card feedback-dialog feedback-dialog--${feedbackModal.tone}`}
            onClick={(e) => e.stopPropagation()}
          >
            <img
              src={appIcon}
              alt="Иконка приложения"
              className="feedback-dialog__icon"
            />
            <h3 className="feedback-dialog__title">{feedbackModal.title}</h3>
            <p className="feedback-dialog__message">{feedbackModal.message}</p>
            <button
              onClick={() => setFeedbackModal(null)}
              className="submit-button feedback-dialog__button"
            >
              Понятно
            </button>
          </div>
        </div>
      )}
    </main>
  );
}

export default App;
