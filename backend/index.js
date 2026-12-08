import "dotenv/config";
import express from "express";
import mongoose from "mongoose";
import path from "node:path";
import { fileURLToPath } from "node:url";

const app = express();
const port = Number(process.env.PORT || 3000);
const mongoUri = process.env.MONGO_URI || "mongodb://127.0.0.1:27017/shopping";
const currentDir = path.dirname(fileURLToPath(import.meta.url));
const frontendDist = path.resolve(currentDir, "../frontend/dist");

const productSchema = new mongoose.Schema({
  name: { type: String, required: true },
  description: { type: String, required: true },
  category: { type: String, required: true },
  price: { type: Number, required: true, min: 0 },
  icon: { type: String, required: true }
});

const orderSchema = new mongoose.Schema({
  items: [{
    product: { type: mongoose.Schema.Types.ObjectId, ref: "Product", required: true },
    name: { type: String, required: true },
    quantity: { type: Number, required: true, min: 1 },
    unitPrice: { type: Number, required: true, min: 0 }
  }],
  total: { type: Number, required: true, min: 0 },
  createdAt: { type: Date, default: Date.now }
});

const Product = mongoose.model("Product", productSchema);
const Order = mongoose.model("Order", orderSchema);

const sampleProducts = [
  { name: "Everyday Backpack", description: "A lightweight carry-all for work and weekends.", category: "Accessories", price: 54.99, icon: "🎒" },
  { name: "Ceramic Coffee Set", description: "Two hand-finished cups for a slower morning.", category: "Home", price: 32.5, icon: "☕" },
  { name: "Wireless Headphones", description: "Comfortable, clear sound for wherever you go.", category: "Electronics", price: 89, icon: "🎧" },
  { name: "Desk Plant", description: "A little low-maintenance green for your workspace.", category: "Home", price: 18.75, icon: "🪴" },
  { name: "Classic Watch", description: "A clean, timeless design with a soft band.", category: "Accessories", price: 72, icon: "⌚" },
  { name: "Notebook Set", description: "Three recycled-paper notebooks for big ideas.", category: "Stationery", price: 15.99, icon: "📓" }
];

app.use(express.json({ limit: "32kb" }));

app.get("/api/health", (_request, response) => {
  response.status(mongoose.connection.readyState === 1 ? 200 : 503).json({
    status: mongoose.connection.readyState === 1 ? "ok" : "database-unavailable"
  });
});

app.get("/api/products", async (_request, response, next) => {
  try {
    const products = await Product.find().sort({ name: 1 }).lean();
    response.json(products);
  } catch (error) {
    next(error);
  }
});

app.post("/api/orders", async (request, response, next) => {
  try {
    const requestedItems = request.body?.items;
    if (!Array.isArray(requestedItems) || requestedItems.length === 0) {
      return response.status(400).json({ error: "Add at least one product to your order." });
    }

    const quantities = new Map();
    for (const item of requestedItems) {
      if (!mongoose.isValidObjectId(item?.productId) || !Number.isInteger(item.quantity) || item.quantity < 1 || item.quantity > 99) {
        return response.status(400).json({ error: "Each order item needs a valid product and quantity." });
      }
      quantities.set(item.productId, (quantities.get(item.productId) || 0) + item.quantity);
    }

    const products = await Product.find({ _id: { $in: [...quantities.keys()] } }).lean();
    if (products.length !== quantities.size) {
      return response.status(400).json({ error: "One or more products are no longer available." });
    }

    const items = products.map((product) => ({
      product: product._id,
      name: product.name,
      quantity: quantities.get(product._id.toString()),
      unitPrice: product.price
    }));
    const total = Number(items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0).toFixed(2));
    const order = await Order.create({ items, total });
    response.status(201).json({ orderId: order._id, total: order.total });
  } catch (error) {
    next(error);
  }
});

app.use(express.static(frontendDist));
app.get("*", (_request, response) => {
  response.sendFile(path.join(frontendDist, "index.html"));
});

app.use((error, _request, response, _next) => {
  console.error(error);
  response.status(500).json({ error: "An unexpected server error occurred." });
});

async function start() {
  let lastError;
  for (let attempt = 1; attempt <= 30; attempt += 1) {
    try {
      await mongoose.connect(mongoUri, { serverSelectionTimeoutMS: 2000 });
      lastError = undefined;
      break;
    } catch (error) {
      lastError = error;
      console.error(`MongoDB connection attempt ${attempt}/30 failed: ${error.message}`);
      await new Promise((resolve) => setTimeout(resolve, 2000));
    }
  }
  if (lastError) {
    throw lastError;
  }

  if (await Product.countDocuments() === 0) {
    await Product.insertMany(sampleProducts);
  }

  const server = app.listen(port, "0.0.0.0", () => {
    console.log(`Shopping app listening on port ${port}`);
  });

  const shutdown = async () => {
    server.close();
    await mongoose.disconnect();
  };
  process.on("SIGTERM", shutdown);
  process.on("SIGINT", shutdown);
}

start().catch((error) => {
  console.error("Failed to start shopping app:", error);
  process.exitCode = 1;
});
