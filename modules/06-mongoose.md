# 06 — Mongoose

Mongoose is an object-document mapper (ODM) for MongoDB. It adds schemas, modeling, validation, middleware and query helpers to application code. The native MongoDB driver communicates directly with the database.

## Connection and model

```bash
npm install mongoose
```

```js
import mongoose from 'mongoose';

await mongoose.connect(process.env.MONGO_URI);

const taskSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true, maxlength: 150 },
  status: { type: String, enum: ['todo', 'doing', 'done'], default: 'todo' },
  owner: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  dueDate: Date
}, { timestamps: true });

taskSchema.index({ owner: 1, createdAt: -1 });

export const Task = mongoose.model('Task', taskSchema);
```

A schema describes fields and rules. A model exposes database operations. A document is an individual model instance. timestamps adds createdAt and updatedAt.

Wait for connection before listening for requests. Handle connection startup errors and close resources during graceful shutdown.

## CRUD

```js
const task = await Task.create({ title: 'Revise MongoDB', owner: userId });
const list = await Task.find({ owner: userId }).sort({ createdAt: -1 });
const one = await Task.findOne({ _id: taskId, owner: userId });
const updated = await Task.findOneAndUpdate(
  { _id: taskId, owner: userId },
  { $set: { status: 'done' } },
  { new: true, runValidators: true }
);
const deleted = await Task.findOneAndDelete({ _id: taskId, owner: userId });
```

find returns an array; findOne/findById return a document or null. Update options matter: new/returnDocument controls which version returns; runValidators enables update validators (which have limitations compared with document validation). Restrict every user-owned resource query to its actual owner.

## Validation and unique indexes

```js
const userSchema = new mongoose.Schema({
  email: { type: String, required: true, trim: true, lowercase: true, unique: true },
  passwordHash: { type: String, required: true, select: false }
});
```

unique creates an index declaration, not a validation rule. Handle duplicate-key error code 11000. A pre-check alone cannot prevent parallel duplicate inserts. Ensure indexes are actually created in the database. Request validation is still necessary to give useful errors and protect database operations.

## References and populate

```js
const tasks = await Task.find({ owner: userId })
  .populate('owner', 'email')
  .lean();
```

A reference stores a document ID. populate fetches referenced documents and replaces the selected fields. A missing reference may populate as null. Use projections to limit fields; never expose password hashes. lean returns plain objects rather than hydrated Mongoose documents, so document methods, change tracking and ordinary getters/virtuals are unavailable unless explicitly configured.

## Middleware and hooks

```js
taskSchema.pre('save', function () {
  if (this.isModified('title')) this.title = this.title.trim();
});
```

Register hooks before creating the model. Document middleware and query middleware are different: a save hook does not automatically run on findOneAndUpdate. Use normal functions when Mongoose provides this.

## Transactions

```js
await mongoose.connection.transaction(async (session) => {
  await Order.create([{ user: userId, items }], { session });
  const result = await Product.updateOne(
    { _id: productId, stock: { $gte: 1 } },
    { $inc: { stock: -1 } },
    { session }
  );
  if (result.modifiedCount !== 1) throw new Error('Insufficient stock');
});
```

This is an illustrative one-product order. A real order must check every requested quantity, keep a unique idempotency key and handle retries. Transactions require compatible MongoDB deployment configuration.

## Interview recall

1. Model vs schema? Schema defines shape; model provides persistence operations.
2. What is an ODM? A layer mapping JS objects to stored documents.
3. Why populate? Resolve referenced IDs when related data is required.
4. Why lean? Faster read-only plain results without document hydration overhead.
5. Does unique validate before saving? No, the database index enforces uniqueness.
6. Does pre-save middleware run on findOneAndUpdate? No; use appropriate query middleware or explicit service logic.

## Practice

- Model a User and Task with owner references.
- Add an index for owner + createdAt, and validate status with enum.
- Query tasks by owner and return only title/status.
- Test missing required fields, invalid ObjectIds, duplicate email and nonexistent tasks.
