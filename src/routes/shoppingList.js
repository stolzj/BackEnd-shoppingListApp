const express = require("express");
const mongoose = require("mongoose");
const { z } = require("zod");
const auth = require("../middlewares/auth");
const ShoppingList = require("../models/ShoppingList");
const { ok, fail, ApiError } = require("../utils/api");
const { validate } = require("../utils/validate");

const router = express.Router();

function toDtoOut(listDoc) {
  const obj = listDoc.toObject({ virtuals: false });
  return {
    id: String(obj._id),
    title: obj.title,
    ownerId: obj.ownerId,
    archived: obj.archived,
    members: obj.members,
    items: (obj.items || []).map((it) => ({ ...it, id: String(it._id) })),
    createdAt: obj.createdAt?.toISOString?.() ?? obj.createdAt,
    updatedAt: obj.updatedAt?.toISOString?.() ?? obj.updatedAt
  };
}

function assertObjectId(id) {
  if (!id || !mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError("shoppingList/common/invalidId", "Invalid id", 400);
  }
}

async function getListForUserOrThrow(listId, userId) {
  const list = await ShoppingList.findById(listId);
  if (!list) {
    throw new ApiError(
      "shoppingList/common/notFound",
      "Shopping list not found",
      404
    );
  }
  const isMember =
    list.ownerId === userId ||
    (list.members || []).some((m) => m.userId === userId);
  if (!isMember) {
    throw new ApiError("shoppingList/common/forbidden", "Forbidden", 403);
  }
  return list;
}

const CreateDtoInSchema = z.object({
  title: z.string().trim().min(1)
});

const GetDtoInSchema = z.object({
  id: z.string().min(1)
});

const ListDtoInSchema = z
  .object({
    pageIndex: z.coerce.number().int().min(0).default(0),
    pageSize: z.coerce.number().int().min(1).max(100).default(20),
    archived: z
      .enum(["true", "false"])
      .optional()
      .transform((v) => (v === undefined ? undefined : v === "true")),
    search: z.string().trim().min(1).optional(),
    onlyOwned: z.enum(["true", "false"]).optional(),
    onlyShared: z.enum(["true", "false"]).optional(),
    updatedAfter: z.string().datetime().optional(),
    updatedBefore: z.string().datetime().optional()
  })
  .superRefine((val, ctx) => {
    if (val.onlyOwned && val.onlyShared) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "onlyOwned and onlyShared cannot be used together",
        path: ["onlyOwned"]
      });
    }
  });

const UpdateDtoInSchema = z
  .object({
    id: z.string().min(1),
    title: z.string().trim().min(1).optional(),
    archived: z.boolean().optional()
  })
  .refine((v) => v.title !== undefined || v.archived !== undefined, {
    message: "At least one field (title/archived) must be provided"
  });

const DeleteDtoInSchema = z.object({
  id: z.string().min(1)
});

const AddItemDtoInSchema = z.object({
  listId: z.string().min(1),
  productId: z.string().trim().min(1).optional().nullable(),
  productName: z.string().trim().min(1),
  quantity: z.coerce.number().finite().nonnegative().optional().nullable(),
  unit: z.string().trim().min(1).optional().nullable(),
  notes: z.string().trim().min(1).optional().nullable(),
  tags: z.array(z.string().trim().min(1)).optional()
});

// shoppingList/create (HTTP POST)
router.post("/create", auth(["Users", "Authorities"]), async (req, res) => {
  try {
    const dtoIn = validate(CreateDtoInSchema, req.body, "shoppingList/create");

    const userId = req.user.id;
    const list = await ShoppingList.create({
      title: dtoIn.title,
      ownerId: userId,
      archived: false,
      members: [{ userId, role: "owner" }],
      items: []
    });

    return ok(res, toDtoOut(list));
  } catch (e) {
    return fail(res, e);
  }
});

// shoppingList/get (HTTP GET)
router.get("/get", auth(["Users", "Authorities"]), async (req, res) => {
  try {
    const dtoIn = validate(GetDtoInSchema, req.query, "shoppingList/get");
    assertObjectId(dtoIn.id);

    const list = await getListForUserOrThrow(dtoIn.id, req.user.id);
    return ok(res, toDtoOut(list));
  } catch (e) {
    return fail(res, e);
  }
});

// shoppingList/list (HTTP GET)
router.get("/list", auth(["Users", "Authorities"]), async (req, res) => {
  try {
    const userId = req.user.id;
    const dtoIn = validate(ListDtoInSchema, req.query, "shoppingList/list");
    const { pageIndex, pageSize, archived } = dtoIn;

    // Teacher note: more filter criteria
    const filter = {};
    if (dtoIn.onlyOwned === "true") {
      filter.ownerId = userId;
    } else if (dtoIn.onlyShared === "true") {
      filter.ownerId = { $ne: userId };
      filter["members.userId"] = userId;
    } else {
      filter.$or = [{ ownerId: userId }, { "members.userId": userId }];
    }
    if (archived !== undefined) filter.archived = archived;
    if (dtoIn.search) {
      // Case-insensitive substring match on title.
      filter.title = { $regex: dtoIn.search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), $options: "i" };
    }
    if (dtoIn.updatedAfter) filter.updatedAt = { ...(filter.updatedAt || {}), $gte: new Date(dtoIn.updatedAfter) };
    if (dtoIn.updatedBefore) filter.updatedAt = { ...(filter.updatedAt || {}), $lte: new Date(dtoIn.updatedBefore) };

    const total = await ShoppingList.countDocuments(filter);
    const lists = await ShoppingList.find(filter)
      .sort({ updatedAt: -1 })
      .skip(pageIndex * pageSize)
      .limit(pageSize);

    return ok(res, {
      itemList: lists.map((l) => {
        const dto = toDtoOut(l);
        return {
          id: dto.id,
          title: dto.title,
          ownerId: dto.ownerId,
          archived: dto.archived,
          updatedAt: dto.updatedAt
        };
      }),
      pageInfo: { pageIndex, pageSize, total }
    });
  } catch (e) {
    return fail(res, e);
  }
});

// shoppingList/update (HTTP POST)
router.post("/update", auth(["Users", "Authorities"]), async (req, res) => {
  try {
    const dtoIn = validate(UpdateDtoInSchema, req.body, "shoppingList/update");
    assertObjectId(dtoIn.id);

    const list = await getListForUserOrThrow(dtoIn.id, req.user.id);

    if (list.ownerId !== req.user.id) {
      throw new ApiError(
        "shoppingList/update/forbidden",
        "Only owner can update the list",
        403
      );
    }

    if (dtoIn.title !== undefined) {
      list.title = dtoIn.title;
    }
    if (dtoIn.archived !== undefined) {
      list.archived = dtoIn.archived;
    }

    await list.save();
    return ok(res, toDtoOut(list));
  } catch (e) {
    return fail(res, e);
  }
});

// shoppingList/delete (HTTP POST)
router.post("/delete", auth(["Users", "Authorities"]), async (req, res) => {
  try {
    const dtoIn = validate(DeleteDtoInSchema, req.body, "shoppingList/delete");
    assertObjectId(dtoIn.id);

    const list = await getListForUserOrThrow(dtoIn.id, req.user.id);
    if (list.ownerId !== req.user.id) {
      throw new ApiError(
        "shoppingList/delete/forbidden",
        "Only owner can delete the list",
        403
      );
    }

    await ShoppingList.deleteOne({ _id: dtoIn.id });
    return ok(res, { id: dtoIn.id });
  } catch (e) {
    return fail(res, e);
  }
});

// shoppingList/addItem (HTTP POST)
router.post("/addItem", auth(["Users", "Authorities"]), async (req, res) => {
  try {
    const dtoIn = validate(AddItemDtoInSchema, req.body, "shoppingList/addItem");
    assertObjectId(dtoIn.listId);

    const list = await getListForUserOrThrow(dtoIn.listId, req.user.id);

    const item = {
      productId: dtoIn.productId ?? null,
      productName: dtoIn.productName,
      quantity: dtoIn.quantity ?? null,
      unit: dtoIn.unit ?? null,
      notes: dtoIn.notes ?? null,
      tags: Array.isArray(dtoIn.tags) ? dtoIn.tags : [],
      isCompleted: false,
      addedBy: req.user.id,
      completedBy: null
    };

    list.items.push(item);
    await list.save();

    const last = list.items[list.items.length - 1];
    return ok(res, {
      listId: String(list._id),
      item: {
        ...last.toObject(),
        id: String(last._id),
        createdAt: last.createdAt,
        updatedAt: last.updatedAt
      }
    });
  } catch (e) {
    return fail(res, e);
  }
});

module.exports = router;
