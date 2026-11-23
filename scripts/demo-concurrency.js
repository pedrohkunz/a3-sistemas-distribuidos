import axios from "axios";
import { randomUUID } from "node:crypto";
import { prisma } from "../src/config/prisma.js";
import { Role } from "../src/enums/role.js";
import { Token } from "../src/utils/token.js";

const api = axios.create({
  baseURL: process.env.DEMO_API_URL || "http://localhost:3000",
  validateStatus: () => true,
});

const suffix = randomUUID();
const organizerEmail = `demo-organizer-${suffix}@example.com`;
const customerCount = 12;
const initialStock = 5;
const createdUserIds = [];
let eventId;
let ticketTypeId;
let orderIds = [];

const headers = (token, extra = {}) => ({
  Authorization: `Bearer ${token}`,
  ...extra,
});

const asJson = (value) => JSON.stringify(value, null, 2);

const assertStatus = (response, expectedStatus) => {
  if (response.status !== expectedStatus) {
    throw new Error(`HTTP ${response.status}: ${asJson(response.data)}`);
  }
};

const createDemoUser = async ({ name, email, role }) => {
  const user = await prisma.user.create({
    data: {
      firebaseUid: `demo-${role.toLowerCase()}-${suffix}-${randomUUID()}`,
      email,
      name,
      role,
    },
  });
  createdUserIds.push(user.id);
  return { user, token: await Token.sign({ sub: user.id, role: user.role }) };
};

const cleanup = async () => {
  if (eventId) {
    await prisma.order.deleteMany({ where: { id: { in: orderIds } } });
    await prisma.ticketType.deleteMany({ where: { eventId } });
    await prisma.event.deleteMany({ where: { id: eventId } });
  }
  if (createdUserIds.length > 0) {
    await prisma.user.deleteMany({ where: { id: { in: createdUserIds } } });
  }
};

try {
  const organizer = await createDemoUser({
    name: "Organizador da demonstração",
    email: organizerEmail,
    role: Role.ORGANIZER,
  });

  const startsAt = new Date(Date.now() + 24 * 60 * 60 * 1000);
  const endsAt = new Date(startsAt.getTime() + 2 * 60 * 60 * 1000);
  const eventResponse = await api.post("/events", {
    title: `Evento concorrência ${suffix.slice(0, 8)}`,
    description: "Demonstracao de baixa concorrente de estoque",
    venue: "Auditório central",
    city: "Porto Alegre",
    startsAt: startsAt.toISOString(),
    endsAt: endsAt.toISOString(),
  }, { headers: headers(organizer.token) });
  assertStatus(eventResponse, 201);
  eventId = eventResponse.data.id;

  const ticketResponse = await api.post(`/events/${eventId}/ticket-types`, {
    name: "Pista",
    priceCents: 10000,
    totalQuantity: initialStock,
  }, { headers: headers(organizer.token) });
  assertStatus(ticketResponse, 201);
  ticketTypeId = ticketResponse.data.id;
  const eventVersion = eventResponse.data.version;

  const publishResponse = await api.post(
    `/events/${eventId}/publish`,
    undefined,
    { headers: headers(organizer.token, { "If-Match": `"${eventVersion}"` }) },
  );
  assertStatus(publishResponse, 200);

  const customers = await Promise.all(
    Array.from({ length: customerCount }, (_, index) => createDemoUser({
      name: `Cliente concorrente ${index + 1}`,
      email: `demo-customer-${suffix}-${index}@example.com`,
      role: Role.CUSTOMER,
    })),
  );

  const purchaseRequests = customers.map((customer, index) => api.post("/orders", {
    items: [{ ticketTypeId, quantity: 1 }],
  }, {
    headers: headers(customer.token, { "Idempotency-Key": `demo-${suffix}-${index}` }),
  }));

  const purchaseResponses = await Promise.all(purchaseRequests);
  const confirmed = purchaseResponses.filter(({ status }) => status === 201);
  const soldOut = purchaseResponses.filter(({ status }) => status === 422);
  orderIds = confirmed.map(({ data }) => data.id);

  const firstSuccessful = purchaseResponses.find(({ status }) => status === 201);
  let replay;
  if (firstSuccessful) {
    const customerIndex = purchaseResponses.indexOf(firstSuccessful);
    replay = await api.post("/orders", {
      items: [{ ticketTypeId, quantity: 1 }],
    }, {
      headers: headers(customers[customerIndex].token, { "Idempotency-Key": `demo-${suffix}-${customerIndex}` }),
    });
  }

  const ticketTypesResponse = await api.get(`/events/${eventId}/ticket-types`);
  assertStatus(ticketTypesResponse, 200);
  const remainingTicketType = ticketTypesResponse.data.data.find(({ id }) => id === ticketTypeId);

  console.log(asJson({
    initialStock,
    confirmedCount: confirmed.length,
    soldOutCount: soldOut.length,
    finalAvailableQuantity: remainingTicketType?.availableQuantity,
    replayStatus: replay?.status,
    replayHeader: replay?.headers?.["idempotent-replayed"],
    replayOrderId: replay?.data?.id,
  }));

  if (confirmed.length !== initialStock) throw new Error("A concorrência não vendeu exatamente o estoque disponível");
  if (remainingTicketType?.availableQuantity !== 0) throw new Error("O estoque final não ficou em zero");
  if (replay?.status !== 201 || replay.headers?.["idempotent-replayed"] !== "true") {
    throw new Error("A repetição da chave não devolveu o pedido original");
  }
} finally {
  await cleanup();
  await prisma.$disconnect();
}
