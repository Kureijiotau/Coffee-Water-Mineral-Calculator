import express, { type Express } from "express";
import cors from "cors";
import pinoHttp from "pino-http";
import { clerkMiddleware } from "@clerk/express";
import { publishableKeyFromHost } from "@clerk/shared/keys";
import router from "./routes";
import { isClerkConfigured } from "./lib/clerk";
import { logger } from "./lib/logger";
import {
  CLERK_PROXY_PATH,
  clerkProxyMiddleware,
  getClerkProxyHost,
} from "./middlewares/clerkProxyMiddleware";

const app: Express = express();

app.use(
  pinoHttp({
    logger,
    serializers: {
      req(req) {
        return {
          id: req.id,
          method: req.method,
          url: req.url?.split("?")[0],
        };
      },
      res(res) {
        return {
          statusCode: res.statusCode,
        };
      },
    },
  }),
);
app.use(CLERK_PROXY_PATH, clerkProxyMiddleware());

const allowedOrigins = new Set(
  [
    "https://www.watermancer.quest",
    "https://watermancer.quest",
    process.env.FRONTEND_ORIGIN,
    "http://localhost:3000",
    "http://localhost:5173",
  ].filter((origin): origin is string => Boolean(origin)),
);

app.use(cors({
  credentials: true,
  origin(origin, callback) {
    // Non-browser clients and same-origin requests do not send Origin.
    if (!origin || allowedOrigins.has(origin)) {
      callback(null, true);
      return;
    }
    callback(new Error("Origin is not allowed"));
  },
}));
app.post("/api/taste-feedback", express.json({ limit: "48kb" }));
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true, limit: "10mb" }));

if (isClerkConfigured()) {
  app.use(clerkMiddleware(req => ({
    publishableKey: publishableKeyFromHost(
      getClerkProxyHost(req)?.replace(/^www\./i, "") ?? "",
      process.env.CLERK_PUBLISHABLE_KEY,
    ),
  })));
}

app.use("/api", router);

export default app;
