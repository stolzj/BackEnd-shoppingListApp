const request = require("supertest");
const mongoose = require("mongoose");
const { MongoMemoryServer } = require("mongodb-memory-server");

const { connectDb } = require("../../src/db");
const ShoppingList = require("../../src/models/ShoppingList");
const { createTestApp } = require("./createTestApp");

let mongo;
let app;

beforeAll(async () => {
  mongo = await MongoMemoryServer.create();
  process.env.MONGO_URI = mongo.getUri();
  await connectDb();
  app = createTestApp();
});

afterAll(async () => {
  await mongoose.disconnect();
  if (mongo) await mongo.stop();
});

beforeEach(async () => {
  const collections = await mongoose.connection.db.collections();
  for (const c of collections) {
    await c.deleteMany({});
  }
});

describe("shoppingList/create (POST /shoppingList/create)", () => {
  test("happy day: creates list owned by caller", async () => {
    const res = await request(app)
      .post("/shoppingList/create")
      .set("x-user-id", "u1")
      .send({ title: "Groceries" });

    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty("id");
    expect(res.body.title).toBe("Groceries");
    expect(res.body.ownerId).toBe("u1");
    expect(res.body.archived).toBe(false);
    expect(Array.isArray(res.body.members)).toBe(true);
    expect(res.body.members[0]).toMatchObject({ userId: "u1", role: "owner" });
    expect(res.body).toHaveProperty("uuAppErrorMap");
  });

  test("alternative: invalid dtoIn (missing title) -> 400 invalidDtoIn", async () => {
    const res = await request(app)
      .post("/shoppingList/create")
      .set("x-user-id", "u1")
      .send({});

    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty("uuAppErrorMap");
    expect(res.body.uuAppErrorMap).toHaveProperty("shoppingList/create/invalidDtoIn");
  });
});

describe("shoppingList/get (GET /shoppingList/get)", () => {
  test("happy day: member can read shopping list detail", async () => {
    const list = await ShoppingList.create({
      title: "Detail list",
      ownerId: "u2",
      archived: false,
      members: [
        { userId: "u2", role: "owner" },
        { userId: "u1", role: "viewer" }
      ],
      items: []
    });

    const res = await request(app)
      .get("/shoppingList/get")
      .set("x-user-id", "u1")
      .query({ id: String(list._id) });

    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty("id", String(list._id));
    expect(res.body).toMatchObject({ title: "Detail list", ownerId: "u2", archived: false });
    expect(Array.isArray(res.body.members)).toBe(true);
    expect(res.body.members.some((m) => m.userId === "u1")).toBe(true);
    expect(res.body).toHaveProperty("uuAppErrorMap");
  });

  test("alternative: invalid dtoIn (missing id) -> 400 invalidDtoIn", async () => {
    const res = await request(app)
      .get("/shoppingList/get")
      .set("x-user-id", "u1")
      .query({});

    expect(res.status).toBe(400);
    expect(res.body.uuAppErrorMap).toHaveProperty("shoppingList/get/invalidDtoIn");
  });

  test("alternative: invalid id -> 400 common/invalidId", async () => {
    const res = await request(app)
      .get("/shoppingList/get")
      .set("x-user-id", "u1")
      .query({ id: "not-an-objectid" });

    expect(res.status).toBe(400);
    expect(res.body.uuAppErrorMap).toHaveProperty("shoppingList/common/invalidId");
  });

  test("alternative: not member -> 403 common/forbidden", async () => {
    const list = await ShoppingList.create({
      title: "Private",
      ownerId: "u2",
      archived: false,
      members: [{ userId: "u2", role: "owner" }],
      items: []
    });

    const res = await request(app)
      .get("/shoppingList/get")
      .set("x-user-id", "u1")
      .query({ id: String(list._id) });

    expect(res.status).toBe(403);
    expect(res.body.uuAppErrorMap).toHaveProperty("shoppingList/common/forbidden");
  });

  test("alternative: not found -> 404 common/notFound", async () => {
    const missingId = new mongoose.Types.ObjectId().toString();

    const res = await request(app)
      .get("/shoppingList/get")
      .set("x-user-id", "u1")
      .query({ id: missingId });

    expect(res.status).toBe(404);
    expect(res.body.uuAppErrorMap).toHaveProperty("shoppingList/common/notFound");
  });
});

describe("shoppingList/list (GET /shoppingList/list)", () => {
  test("happy day: lists owned + shared lists for user, with paging info", async () => {
    await ShoppingList.create({
      title: "Owned list",
      ownerId: "u1",
      archived: false,
      members: [{ userId: "u1", role: "owner" }],
      items: []
    });

    await ShoppingList.create({
      title: "Shared list",
      ownerId: "u2",
      archived: false,
      members: [{ userId: "u1", role: "viewer" }],
      items: []
    });

    await ShoppingList.create({
      title: "Hidden list",
      ownerId: "u3",
      archived: false,
      members: [{ userId: "u3", role: "owner" }],
      items: []
    });

    const res = await request(app)
      .get("/shoppingList/list")
      .set("x-user-id", "u1")
      .query({ pageIndex: 0, pageSize: 20 });

    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty("itemList");
    expect(res.body.itemList.map((x) => x.title).sort()).toEqual(["Owned list", "Shared list"].sort());
    expect(res.body).toHaveProperty("pageInfo");
    expect(res.body.pageInfo).toMatchObject({ pageIndex: 0, pageSize: 20, total: 2 });
  });

  test("alternative: invalid dtoIn (pageSize 0) -> 400 invalidDtoIn", async () => {
    const res = await request(app)
      .get("/shoppingList/list")
      .set("x-user-id", "u1")
      .query({ pageIndex: 0, pageSize: 0 });

    expect(res.status).toBe(400);
    expect(res.body.uuAppErrorMap).toHaveProperty("shoppingList/list/invalidDtoIn");
  });

  test("happy day: onlyOwned=true returns only owned lists", async () => {
    await ShoppingList.create({
      title: "Owned list",
      ownerId: "u1",
      archived: false,
      members: [{ userId: "u1", role: "owner" }],
      items: []
    });

    await ShoppingList.create({
      title: "Shared list",
      ownerId: "u2",
      archived: false,
      members: [{ userId: "u1", role: "viewer" }],
      items: []
    });

    const res = await request(app)
      .get("/shoppingList/list")
      .set("x-user-id", "u1")
      .query({ onlyOwned: "true" });

    expect(res.status).toBe(200);
    expect(res.body.itemList).toHaveLength(1);
    expect(res.body.itemList[0]).toMatchObject({ title: "Owned list", ownerId: "u1" });
  });
});

describe("shoppingList/update (POST /shoppingList/update)", () => {
  test("happy day: owner updates title", async () => {
    const list = await ShoppingList.create({
      title: "Old",
      ownerId: "u1",
      archived: false,
      members: [{ userId: "u1", role: "owner" }],
      items: []
    });

    const res = await request(app)
      .post("/shoppingList/update")
      .set("x-user-id", "u1")
      .send({ id: String(list._id), title: "New" });

    expect(res.status).toBe(200);
    expect(res.body.title).toBe("New");
    expect(res.body.ownerId).toBe("u1");
  });

  test("alternative: member (not owner) cannot update -> 403 update/forbidden", async () => {
    const list = await ShoppingList.create({
      title: "List",
      ownerId: "u2",
      archived: false,
      members: [{ userId: "u1", role: "viewer" }],
      items: []
    });

    const res = await request(app)
      .post("/shoppingList/update")
      .set("x-user-id", "u1")
      .send({ id: String(list._id), title: "Hacked" });

    expect(res.status).toBe(403);
    expect(res.body.uuAppErrorMap).toHaveProperty("shoppingList/update/forbidden");
  });

  test("alternative: invalid dtoIn (no fields) -> 400 invalidDtoIn", async () => {
    const list = await ShoppingList.create({
      title: "List",
      ownerId: "u1",
      archived: false,
      members: [{ userId: "u1", role: "owner" }],
      items: []
    });

    const res = await request(app)
      .post("/shoppingList/update")
      .set("x-user-id", "u1")
      .send({ id: String(list._id) });

    expect(res.status).toBe(400);
    expect(res.body.uuAppErrorMap).toHaveProperty("shoppingList/update/invalidDtoIn");
  });
});

describe("shoppingList/delete (POST /shoppingList/delete)", () => {
  test("happy day: owner deletes list", async () => {
    const list = await ShoppingList.create({
      title: "To delete",
      ownerId: "u1",
      archived: false,
      members: [{ userId: "u1", role: "owner" }],
      items: []
    });

    const res = await request(app)
      .post("/shoppingList/delete")
      .set("x-user-id", "u1")
      .send({ id: String(list._id) });

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ id: String(list._id) });
  });

  test("alternative: invalid id -> 400 common/invalidId", async () => {
    const res = await request(app)
      .post("/shoppingList/delete")
      .set("x-user-id", "u1")
      .send({ id: "not-an-objectid" });

    expect(res.status).toBe(400);
    expect(res.body.uuAppErrorMap).toHaveProperty("shoppingList/common/invalidId");
  });

  test("alternative: member (not owner) cannot delete -> 403 delete/forbidden", async () => {
    const list = await ShoppingList.create({
      title: "List",
      ownerId: "u2",
      archived: false,
      members: [{ userId: "u1", role: "viewer" }],
      items: []
    });

    const res = await request(app)
      .post("/shoppingList/delete")
      .set("x-user-id", "u1")
      .send({ id: String(list._id) });

    expect(res.status).toBe(403);
    expect(res.body.uuAppErrorMap).toHaveProperty("shoppingList/delete/forbidden");
  });
});
