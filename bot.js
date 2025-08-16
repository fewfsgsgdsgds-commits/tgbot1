const TelegramBot = require('node-telegram-bot-api');

const TOKEN = "7563403330:AAHqC1ayoNFJ2KgMixbVPwA_rd8DoTxCVrs";
const ADMIN_ID = 8096995294;

const bot = new TelegramBot(TOKEN, { polling: true });

// Хранение временных медиа для каждого пользователя
const tempMedia = {};

// Обработчик /start через кнопку
bot.onText(/\/start/, (msg) => {
  const chatId = msg.chat.id;

  const welcomeText = `
👋 Привет!  
Это **анонимный бот-предложка** ✨  

📸 Можешь отправлять:
- фото 🖼️  
- видео 🎥  
- кружки 🎬  
- текстовые сообщения 💬  

👉 С подписью или без — всё попадёт админу и может быть опубликовано в канале 🚀  
  `;

  const opts = {
    reply_markup: {
      inline_keyboard: [
        [{ text: "Начать 🚀", callback_data: "start_button" }]
      ]
    }
  };

  bot.sendPhoto(chatId, "https://i.imgur.com/t6s4W9A.png", { caption: welcomeText });
  bot.sendMessage(chatId, "Нажмите кнопку ниже, чтобы начать:", opts);
});

// Обработчик нажатия кнопки «Начать»
bot.on('callback_query', async (query) => {
  if (query.data === "start_button") {
    await bot.sendMessage(query.message.chat.id, "✅ Вы начали использование бота! Можете отправлять свои сообщения.");
  }
});

// Обработчик сообщений
bot.on('message', async (msg) => {
  const chatId = msg.chat.id;

  if (msg.text && msg.text.startsWith('/start')) return;

  if (!tempMedia[chatId]) tempMedia[chatId] = [];

  try {
    if (msg.photo) {
      const fileId = msg.photo[msg.photo.length - 1].file_id;
      const caption = msg.caption || "";
      tempMedia[chatId].push({ type: 'photo', media: fileId, caption });
    }
    else if (msg.video) {
      const fileId = msg.video.file_id;
      const caption = msg.caption || "";
      tempMedia[chatId].push({ type: 'video', media: fileId, caption });
    }
    else if (msg.video_note) {
      const fileId = msg.video_note.file_id;
      tempMedia[chatId].push({ type: 'video_note', media: fileId });
    }
    else if (msg.text) {
      tempMedia[chatId].push({ type: 'text', text: msg.text });
    }

    if (msg.text && (msg.text.toLowerCase() === '/send' || msg.text.toLowerCase() === 'готово')) {
      const mediaGroup = tempMedia[chatId]
        .filter(m => m.type === 'photo' || m.type === 'video')
        .map((m, index) => {
          return {
            type: m.type,
            media: m.media,
            caption: index === 0 ? m.caption : undefined
          };
        });

      if (mediaGroup.length > 0) {
        await bot.sendMediaGroup(ADMIN_ID, mediaGroup);
      }

      for (const m of tempMedia[chatId]) {
        if (m.type === 'text') await bot.sendMessage(ADMIN_ID, m.text);
        if (m.type === 'video_note') await bot.sendVideoNote(ADMIN_ID, m.media);
      }

      await bot.sendMessage(chatId, "✅ Ваши медиа отправлены админу!");
      tempMedia[chatId] = [];
    } else {
      await bot.sendMessage(chatId, "⏳ Можете отправить ещё фото или видео, затем напишите 'готово' или /send.");
    }

  } catch (err) {
    console.error("Ошибка отправки админу:", err.message);
    await bot.sendMessage(chatId, "⚠️ Произошла ошибка, попробуйте ещё раз.");
  }
});
