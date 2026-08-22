import os
import json
import asyncio
import uuid
from typing import Optional, List
from contextlib import asynccontextmanager
from fastapi import FastAPI, HTTPException
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel

from aiogram import Bot, Dispatcher, F, types
from aiogram.types import InlineKeyboardMarkup, InlineKeyboardButton
from aiogram.enums import ParseMode

# ================= CONFIG =================
BOT_TOKEN = os.getenv("BOT_TOKEN", "8761371284:AAFEl51JNWrcXNJtDB53v2SCVCuLSwTIaKA")
USERS_FILE = "subscribers.json"
LEADS_FILE = "active_leads.json"

bot = Bot(token=BOT_TOKEN)
dp = Dispatcher()

# --- Вспомогательные функции для работы с JSON ---

def load_subscribers() -> set:
    if os.path.exists(USERS_FILE):
        try:
            with open(USERS_FILE, "r", encoding="utf-8") as f:
                return set(json.load(f))
        except Exception:
            return set()
    return set()

def save_subscribers(subscribers: set):
    with open(USERS_FILE, "w", encoding="utf-8") as f:
        json.dump(list(subscribers), f)

def load_active_leads() -> dict:
    if os.path.exists(LEADS_FILE):
        try:
            with open(LEADS_FILE, "r", encoding="utf-8") as f:
                return json.load(f)
        except Exception:
            return {}
    return {}

def save_active_leads(leads: dict):
    with open(LEADS_FILE, "w", encoding="utf-8") as f:
        json.dump(leads, f, ensure_ascii=False, indent=2)

subscribers = load_subscribers()
active_leads = load_active_leads()

# ================= TELEGRAM HANDLERS =================

# 1. Подписка менеджера
@dp.message(F.text == "/start")
async def cmd_start(message: types.Message):
    subscribers.add(message.chat.id)
    save_subscribers(subscribers)
    await message.answer("👋 Вы успешно подписались на получение новых заявок ПВЗ!")

# 2. Отписка менеджера
@dp.message(F.text == "/stop")
async def cmd_stop(message: types.Message):
    if message.chat.id in subscribers:
        subscribers.remove(message.chat.id)
        save_subscribers(subscribers)
        await message.answer("🛑 Вы успешно отписались от получения новых заявок.")
    else:
        await message.answer("ℹ️ Вы не были подписаны на получение заявок.")

# 3. Обработка кнопки "Взять заявку"
@dp.callback_query(F.data.startswith("take_lead:"))
async def process_take_lead(callback: types.CallbackQuery):
    lead_id = callback.data.split(":")[1]
    user = callback.from_user
    username = f"@{user.username}" if user.username else f"{user.first_name}"

    current_leads = load_active_leads()
    sent_messages = current_leads.get(lead_id)

    if not sent_messages:
        await callback.answer("⚠️ Эту заявку уже кто-то взял или она устарела!", show_alert=True)
        return

    # Удаляем заявку из активных
    del current_leads[lead_id]
    save_active_leads(current_leads)

    original_text = callback.message.html_text
    updated_text = f"{original_text}\n\n✅ <b>Данную заявку взял: {username}</b>"

    # Обновляем сообщение у всех менеджеров
    for item in sent_messages:
        chat_id = item["chat_id"]
        msg_id = item["message_id"]
        try:
            await bot.edit_message_text(
                chat_id=chat_id,
                message_id=msg_id,
                text=updated_text,
                parse_mode=ParseMode.HTML,
                reply_markup=None
            )
        except Exception as e:
            print(f"Ошибка обновления сообщения для {chat_id}: {e}")

    await callback.answer("Вы успешно взяли заявку!")

# ================= FASTAPI APP =================

@asynccontextmanager
async def lifespan(app: FastAPI):
    polling_task = asyncio.create_task(dp.start_polling(bot))
    yield
    polling_task.cancel()
    await bot.session.close()

app = FastAPI(lifespan=lifespan)

class ApplicationForm(BaseModel):
    name: Optional[str] = None
    phone: str
    city_area: Optional[str] = None
    source: Optional[str] = None
    services: Optional[List[str]] = None  # Список опций из конфигуратора

@app.post("/api/lead")
async def submit_form(data: ApplicationForm):
    current_subscribers = load_subscribers()

    if not current_subscribers:
        raise HTTPException(status_code=400, detail="Нет активных менеджеров в боте. Нажмите /start!")

    lead_id = str(uuid.uuid4())[:8]

    # Формирование текста карточки заявки
    text = "📥 <b>Новая заявка ПВЗ!</b>\n\n"
    text += f"👤 <b>Имя / Источник:</b> {data.name or 'Не указано'}\n"
    text += f"📞 <b>Телефон:</b> +{data.phone}\n"

    if data.city_area:
        text += f"🏙 <b>Детали / Тариф:</b> {data.city_area}\n"
    if data.source:
        text += f"🏷 <b>Форма:</b> {data.source}\n"

    # Если в заявке есть услуги из конфигуратора — выводим их списком
    if data.services and len(data.services) > 0:
        text += f"\n📋 <b>Выбранные услуги ({len(data.services)} шт.):</b>\n"
        for service in data.services:
            text += f" • {service}\n"

    keyboard = InlineKeyboardMarkup(
        inline_keyboard=[
            [InlineKeyboardButton(text="📌 Взять заявку", callback_data=f"take_lead:{lead_id}")]
        ]
    )

    sent_messages = []
    for chat_id in list(current_subscribers):
        try:
            msg = await bot.send_message(
                chat_id=chat_id,
                text=text,
                parse_mode=ParseMode.HTML,
                reply_markup=keyboard
            )
            sent_messages.append({"chat_id": chat_id, "message_id": msg.message_id})
        except Exception as e:
            print(f"Менеджер {chat_id} недоступен. Удаляем из подписок...")
            if chat_id in subscribers:
                subscribers.remove(chat_id)
                save_subscribers(subscribers)

    current_leads = load_active_leads()
    current_leads[lead_id] = sent_messages
    save_active_leads(current_leads)

    return {"status": "success"}

# Раздача фронтенда из папки static (если index.html, style.css, script.js лежат в static/)
app.mount("/", StaticFiles(directory="static", html=True), name="static")