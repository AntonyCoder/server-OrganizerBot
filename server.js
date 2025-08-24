'use strict'
import Koa from 'koa';
import Router from '@koa/router';
import cors from '@koa/cors';
import { koaBody } from 'koa-body';
import { faker } from '@faker-js/faker';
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
  ctx.body = messages;
})

//Добавить новое сообщение
router.post('/messages', (ctx) => {
  const { type, messageTime } = ctx.request.body;
  const time = dayjs(messageTime).format('HH:mm');

  //Создаем новое сообщение
  let newMessage;
  
  //Если текстовое сообщение
  if (type === 'text') {
    const { messageContent } = ctx.request.body;

    if (!type || !messageContent) {
      ctx.status = 400;
      ctx.body = { error: 'Неверный формат сообщения!' }
      return;
    }

    newMessage = {
      id: faker.string.uuid(),
      type,
      messageContent,
      time,
    }
  } else {
    //Если другие виды сообщения, например файлы или изображения
    const file = ctx.request.files?.file;
    const name = file.originalFilename;
    
    if (!file) {
      ctx.status = 400;
      ctx.body = { error: 'Файл не загружен' }
      return;
    }

    const fileName = file.newFilename;
    const fileUrl = `/uploads/${fileName}`;

    newMessage = {
      id: faker.string.uuid(),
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


