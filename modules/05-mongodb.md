# 05 — MongoDB

MongoDB is a document-oriented database. A database contains collections; a collection contains BSON documents with field-value pairs. BSON supports types beyond JSON, including ObjectId and Date. Each document has a unique _id.

## SQL vs NoSQL

| Relational | MongoDB |
|---|---|
| Tables and rows | Collections and documents |
| Typically normalized relations | Embedding or references |
| SQL queries | Query and aggregation operators |
| Defined database schema | Flexible document shape; validation available |

Choose based on access patterns, consistency requirements and relationships, not hype. MongoDB supports transactions and indexes; relational databases can store JSON as well.

## CRUD in mongosh

```js
use backend_revision

db.tasks.insertOne({ title: "Study Node", status: "todo", priority: 2 })
db.tasks.find({ status: "todo" })
db.tasks.findOne({ title: "Study Node" })
db.tasks.updateOne({ title: "Study Node" }, { $set: { status: "done" } })
db.tasks.deleteOne({ title: "Study Node" })
```

find returns a cursor; findOne returns one document or null. Update operators change fields without replacing everything. A deleteMany or updateMany with an empty filter matches all documents; be cautious.

## Queries and operators

```js
db.tasks.find({
  status: { $in: ["todo", "doing"] },
  priority: { $gte: 2 }
}, { title: 1, priority: 1, _id: 0 })

db.tasks.find({ $or: [{ priority: 1 }, { status: "done" }] })
db.tasks.updateOne({ _id: ObjectId("507f1f77bcf86cd799439011") },
  { $inc: { attempts: 1 }, $set: { updatedAt: new Date() } })
db.tasks.find().sort({ priority: -1 }).limit(10)
```

Operators include $eq, $gt, $gte, $lt, $lte, $in, $and, $or, $set, $unset, $inc, $push and $addToSet. Prefer allowlisted filters over spreading raw client input into a query.

## Embedding vs referencing

Embed when child data is bounded, read with parent and has the same lifecycle. Reference when independently queried, shared, large or unbounded.

For a bookstore order, embed a price/title snapshot so a later price change does not change historical orders. Reference the user and product identity as needed. Avoid arrays that grow indefinitely.

## Indexes

```js
db.tasks.createIndex({ owner: 1, status: 1, createdAt: -1 })
db.users.createIndex({ email: 1 }, { unique: true })
db.tasks.find({ owner: "u1", status: "done" })
  .sort({ createdAt: -1 }).explain("executionStats")
```

Indexes reduce scanning and can support sorting but use disk and memory and add write overhead. Compound index order matters; consider equality filters, sort and range fields and measure query plans. A unique index enforces uniqueness at database level. Do not assume a query is efficient just because an index exists.

## Aggregation pipeline

```js
db.tasks.aggregate([
  { $match: { priority: { $gte: 1 } } },
  { $group: { _id: "$status", count: { $sum: 1 } } },
  { $sort: { count: -1 } },
  { $project: { _id: 0, status: "$_id", count: 1 } }
])
```

Each stage transforms the preceding results. $match filters, $group aggregates, $project reshapes, $lookup joins collections, $unwind expands arrays. Filter early when practical.

## Consistency and transactions

Single-document writes are atomic. Multi-document transactions can group operations across collections where supported; use them for invariants that cannot be modeled as a single atomic document update. Transactions have overhead. Replication improves availability; sharding distributes data across machines.

## Interview recall

1. What is BSON? MongoDB's typed binary document representation.
2. Why use a compound index? To support recurring multi-field queries and sorting.
3. When to embed? Bounded tightly related data commonly read together.
4. What is aggregation? Sequential pipeline of data transformation stages.
5. Is MongoDB schemaless? It has flexible schema; validation and application models are valuable.
6. Is findOneAndUpdate atomic? A single-document update is atomic, with caveats such as unindexed upserts.

## Practice

- Insert five tasks with different priorities/statuses; list high-priority incomplete tasks.
- Group tasks by status and count them.
- Create an index for owner + date and compare explain output.
- Sketch a BookMart order document preserving historical price.
