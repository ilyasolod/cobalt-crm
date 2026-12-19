import { OrderStatus, PaymentStatus, PrismaClient, UserRole } from '@prisma/client'
import * as bcrypt from 'bcrypt'
import { validatePasswordStrength } from '../src/common/validators/password-policy'

const prisma = new PrismaClient()

function isoDate(offsetDays = 0): string {
  const d = new Date()
  d.setDate(d.getDate() + offsetDays)
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

async function main() {
  const slug = process.env.SEED_STUDIO_SLUG || 'cobalt-studio'
  const studioName = process.env.SEED_STUDIO_NAME || 'Cobalt Studio'
  const username = process.env.SEED_ADMIN_USERNAME || 'Admin'
  const isProduction = process.env.NODE_ENV === 'production'
  const password = process.env.SEED_ADMIN_PASSWORD || (isProduction ? '' : '12345678')

  if (isProduction) {
    const weakReason = validatePasswordStrength(password, { username })
    if (weakReason) {
      throw new Error(
        `Refusing to seed admin in production: ${weakReason}. Set a strong SEED_ADMIN_PASSWORD (12+ chars).`,
      )
    }
  } else if (!process.env.SEED_ADMIN_PASSWORD) {
    console.warn('Seed: using the local demo password "12345678" (development only). Set SEED_ADMIN_PASSWORD in production.')
  }

  const studio = await prisma.studio.upsert({
    where: { slug },
    update: {},
    create: {
      slug,
      name: studioName,
      address: 'г. Алматы, ул. Абая 150/23',
      whatsapp: '77777777777',
      ownerEmail: 'owner@cobalt-studio.kz',
      openTime: '09:00',
      closeTime: '20:00',
      boxesCount: 3,
      slotStepMin: 30,
      maxDaysAhead: 30,
      monthlyGoal: 1500000,
    },
  })

  const passwordHash = await bcrypt.hash(password, 12)
  await prisma.user.upsert({
    where: { username },
    update: { passwordHash, isActive: true, failedLoginAttempts: 0, lockedUntil: null },
    create: {
      studioId: studio.id,
      username,
      email: 'owner@cobalt-studio.kz',
      displayName: 'Администратор студии',
      passwordHash,
      role: UserRole.OWNER,
    },
  })

  const existingServices = await prisma.service.count({ where: { studioId: studio.id } })
  if (existingServices === 0) {
    await prisma.service.createMany({
      data: [
        {
          studioId: studio.id,
          name: 'Комплексный детейлинг',
          price: 45000,
          durationMin: 180,
          description: 'Трехфазная мойка, очистка кузова от битума, легкая полировка и гидрофоб',
          sortOrder: 1,
        },
        {
          studioId: studio.id,
          name: 'Химчистка салона',
          price: 35000,
          durationMin: 180,
          description: 'Глубокая очистка кожи, алькантары, пола и потолка с сушкой и озонацией',
          sortOrder: 2,
        },
        {
          studioId: studio.id,
          name: 'Полировка кузова',
          price: 65000,
          durationMin: 240,
          description: 'Восстановительная многоступенчатая полировка с удалением 90% рисок',
          sortOrder: 3,
        },
        {
          studioId: studio.id,
          name: 'Керамическое покрытие 9H',
          price: 90000,
          durationMin: 240,
          description: 'Нанесение керамики в 2 слоя + антидождь на переднюю полусферу',
          sortOrder: 4,
        },
        {
          studioId: studio.id,
          name: 'Оклейка зон риска PPF',
          price: 160000,
          durationMin: 360,
          description: 'Антигравийная полиуретановая пленка на капот, бампер, крылья, фары и зеркала',
          sortOrder: 5,
        },
        {
          studioId: studio.id,
          name: 'Полировка оптики + бронь',
          price: 25000,
          durationMin: 90,
          description: 'Восстановление прозрачности фар и оклейка защитным полиуретаном',
          sortOrder: 6,
        },
      ],
    })
  }

  const today = isoDate(0)
  const tomorrow = isoDate(1)
  const yesterday = isoDate(-1)
  const twoDaysAgo = isoDate(-2)
  const inTwoDays = isoDate(2)

  const existingOrders = await prisma.order.count({ where: { studioId: studio.id } })
  if (existingOrders === 0) {
    await prisma.order.createMany({
      data: [
        {
          studioId: studio.id,
          orderCode: 'DT-1048',
          date: today,
          time: '10:00',
          endTime: '14:00',
          clientName: 'Арман Сулейменов',
          clientPhone: '77015123489',
          car: 'Zeekr 001 (белый)',
          services: ['Полировка кузова', 'Керамическое покрытие 9H'],
          totalPrice: 155000,
          status: OrderStatus.IN_PROGRESS,
          paymentStatus: PaymentStatus.PREPAID,
          master: 'Тимур',
          comment: 'Просил обратить внимание на правую переднюю дверь',
          note: 'Бокс 1, первый слой керамики нанесен',
        },
        {
          studioId: studio.id,
          orderCode: 'DT-1049',
          date: today,
          time: '11:00',
          endTime: '14:00',
          clientName: 'Динара Касымова',
          clientPhone: '77772348811',
          car: 'Lexus RX 350',
          services: ['Химчистка салона'],
          totalPrice: 35000,
          status: OrderStatus.IN_PROGRESS,
          paymentStatus: PaymentStatus.UNPAID,
          master: 'Данияр',
          comment: 'Светлый кожаный салон, пятно от кофе',
          note: 'Сушка до 13:45',
        },
        {
          studioId: studio.id,
          orderCode: 'DT-1050',
          date: today,
          time: '14:30',
          endTime: '17:30',
          clientName: 'Ерлан Нурпеисов',
          clientPhone: '77058901234',
          car: 'Toyota Land Cruiser 300',
          services: ['Комплексный детейлинг'],
          totalPrice: 63000,
          status: OrderStatus.NEW,
          paymentStatus: PaymentStatus.UNPAID,
          master: '',
          comment: 'Заявка с сайта, внедорожник',
          note: '',
        },
        {
          studioId: studio.id,
          orderCode: 'DT-1051',
          date: today,
          time: '15:00',
          endTime: '16:30',
          clientName: 'Максим Волков',
          clientPhone: '77714567890',
          car: 'BMW X5 G05',
          services: ['Полировка оптики + бронь'],
          totalPrice: 25000,
          status: OrderStatus.CONFIRMED,
          paymentStatus: PaymentStatus.UNPAID,
          master: 'Алишер',
          comment: 'Подтвердил в WhatsApp',
          note: 'Пленка Stek Dynoshield',
        },
        {
          studioId: studio.id,
          orderCode: 'DT-1047',
          date: today,
          time: '09:00',
          endTime: '12:00',
          clientName: 'Талгат Ибрагимов',
          clientPhone: '77023339944',
          car: 'Li L9 Max',
          services: ['Оклейка зон риска PPF'],
          totalPrice: 192000,
          status: OrderStatus.READY,
          paymentStatus: PaymentStatus.PREPAID,
          master: 'Алишер',
          comment: 'Новый авто из салона',
          note: 'Авто готово, можно писать на выдачу',
        },
        {
          studioId: studio.id,
          orderCode: 'DT-1052',
          date: tomorrow,
          time: '10:00',
          endTime: '14:00',
          clientName: 'Айгерим Бектурова',
          clientPhone: '77476661122',
          car: 'Porsche Cayenne',
          services: ['Керамическое покрытие 9H'],
          totalPrice: 108000,
          status: OrderStatus.CONFIRMED,
          paymentStatus: PaymentStatus.UNPAID,
          master: 'Тимур',
          comment: 'Записалась через Instagram',
          note: '',
        },
        {
          studioId: studio.id,
          orderCode: 'DT-1053',
          date: tomorrow,
          time: '12:00',
          endTime: '15:00',
          clientName: 'Санжар Омаров',
          clientPhone: '77075554433',
          car: 'Mercedes-Benz GLE 450',
          services: ['Комплексный детейлинг', 'Полировка оптики + бронь'],
          totalPrice: 79000,
          status: OrderStatus.NEW,
          paymentStatus: PaymentStatus.UNPAID,
          master: '',
          comment: 'Уточнить по полировке хрома',
          note: '',
        },
        {
          studioId: studio.id,
          orderCode: 'DT-1045',
          date: yesterday,
          time: '10:00',
          endTime: '14:00',
          clientName: 'Арман Сулейменов',
          clientPhone: '77015123489',
          car: 'Zeekr 001 (белый)',
          services: ['Химчистка салона'],
          totalPrice: 35000,
          status: OrderStatus.COMPLETED,
          paymentStatus: PaymentStatus.PAID,
          master: 'Данияр',
          comment: 'Постоянный клиент',
          note: 'Оплатил Kaspi QR',
        },
        {
          studioId: studio.id,
          orderCode: 'DT-1044',
          date: yesterday,
          time: '13:00',
          endTime: '17:00',
          clientName: 'Руслан Ахметов',
          clientPhone: '77019876543',
          car: 'Hyundai Palisade',
          services: ['Полировка кузова'],
          totalPrice: 78000,
          status: OrderStatus.COMPLETED,
          paymentStatus: PaymentStatus.PAID,
          master: 'Тимур',
          comment: '',
          note: 'Выдан в 17:10',
        },
        {
          studioId: studio.id,
          orderCode: 'DT-1043',
          date: twoDaysAgo,
          time: '10:00',
          endTime: '16:00',
          clientName: 'Нурлан Жумабаев',
          clientPhone: '77751112233',
          car: 'Lexus LX 600',
          services: ['Оклейка зон риска PPF', 'Керамическое покрытие 9H'],
          totalPrice: 280000,
          status: OrderStatus.COMPLETED,
          paymentStatus: PaymentStatus.PAID,
          master: 'Алишер',
          comment: 'VIP-заказ',
          note: 'Гарантия 5 лет на пленку',
        },
        {
          studioId: studio.id,
          orderCode: 'DT-1042',
          date: twoDaysAgo,
          time: '15:00',
          endTime: '18:00',
          clientName: 'Кирилл Морозов',
          clientPhone: '77081239876',
          car: 'Audi Q8',
          services: ['Комплексный детейлинг'],
          totalPrice: 54000,
          status: OrderStatus.COMPLETED,
          paymentStatus: PaymentStatus.PAID,
          master: 'Данияр',
          comment: '',
          note: '',
        },
      ],
    })
  }

  const existingBlocks = await prisma.scheduleBlock.count({ where: { studioId: studio.id } })
  if (existingBlocks === 0) {
    await prisma.scheduleBlock.create({
      data: {
        studioId: studio.id,
        date: inTwoDays,
        startTime: '09:00',
        endTime: '12:00',
        reason: 'Обслуживание компрессора (бокс 2)',
      },
    })
  }

  console.log(`Seed complete: studio="${studio.name}" (${studio.slug}), admin="${username}"`)
}

main()
  .catch((err) => {
    console.error(err)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
