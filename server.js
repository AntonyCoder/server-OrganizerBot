'use strict'
import Koa from 'koa';
import Router from '@koa/router';
import cors from '@koa/cors';
import { koaBody } from 'koa-body';
import mount from 'koa-mount';
import serve from 'koa-static';
import path from 'path';
import dayjs from 'dayjs'

const app = new Koa();
const router = new Router();

app.use(koaBody({
  multipart: true,
  formidable: {
    uploadDir: path.join(process.cwd(), 'uploads'),
    keepExtensions: true,
  }
}))

app.use(mount('/uploads', serve('./uploads')));

let messages = []; // Хранилище сообщений

//Получить все сообщения
router.get('/messages', (ctx) => {

  let { offset = 0, limit = 10 } = ctx.query;

  offset = parseInt(offset, 10);
  limit = parseInt(limit, 10);

  const start = Math.max(messages.length - offset - limit, 0);
  const end = messages.length - offset;

  const portion = messages.slice(start, end);
  ctx.body = portion;
})

//Добавить новое сообщение
router.post('/messages', (ctx) => {
  const messageData = ctx.request.body;
  const {id, type, messageContent, time, name} = messageData;

  //Создаем новое сообщение
  let newMessage;

  //Если текстовое сообщение
  if (type === 'text' || type === 'location') {

    if (!type || !messageContent) {
      ctx.status = 400;
      ctx.body = { error: 'Неверный формат сообщения!' }
      return;
    }

    newMessage = {
      id,
      type,
      messageContent,
      time,
    }
  } else {
    //Если другие виды сообщения, например файлы или изображения
    const file = ctx.request.files?.file;
    
    if (!file) {
      ctx.status = 400;
      ctx.body = { error: 'Файл не загружен' }
      return;
    }

    const fileName = file.newFilename;
    const fileUrl = `/uploads/${fileName}`;

    newMessage = {
      id,
      type,
      messageContent: fileUrl,
      time,
      name,
    }
  }

  messages.push(newMessage);
  ctx.body = newMessage;
})

//Включаем CORS
app.use(cors());

app
  .use(router.routes())
  .use(router.allowedMethods())

const PORT = process.env.PORT || 3000;
app.listen(PORT);


