// apps/backend_service/src/config/env.ts
import dotenv from "dotenv";
import path from "node:path";
import fs from "node:fs";
import { fileURLToPath } from "node:url";
var __filename = fileURLToPath(import.meta.url);
var __dirname = path.dirname(__filename);
var rootEnvPath = path.resolve(process.cwd(), ".env");
var localEnvPath = path.resolve(__dirname, "../../.env");
if (fs.existsSync(rootEnvPath)) {
  dotenv.config({ path: rootEnvPath });
} else if (fs.existsSync(localEnvPath)) {
  dotenv.config({ path: localEnvPath });
} else {
  dotenv.config();
}
var currentServiceName = process.env.SERVICE_NAME || "backend_service";
var backendServicePort = parseInt(
  process.env.BACKEND_SERVICE_PORT || process.env.PORT || "3001",
  10
);
function parseBucketCredentials() {
  const raw = process.env.BUCKET_CREDENTIALS || process.env.GCP_CREDENTIALS || process.env.GOOGLE_APPLICATION_CREDENTIALS_JSON;
  if (raw) {
    try {
      return typeof raw === "string" ? JSON.parse(raw) : raw;
    } catch (e) {
      console.error("Failed to parse BUCKET_CREDENTIALS from env:", e);
    }
  }
  return void 0;
}
var GlobalEnv = {
  SERVICE_NAME: currentServiceName,
  PORT: backendServicePort,
  // Common configurations (outside)
  DB_CONNECTION_STRING: process.env.DB_CONNECTION_STRING || "mongodb+srv://oct_admin:transcell@oct.dmlydcw.mongodb.net/oct",
  JWT_SECRET: process.env.JWT_SECRET || "yNVrBBM+oAOWOEcXPFjJuvXXpUq/4XR1KuSGX/i+slF+oE/geu2uW25PXjfWS9pwjmTry3WXn7q0DH7I+vNSjw==1111",
  EXPIRY_TIME: process.env.EXPIRY_TIME || "3d",
  SSO_ENCRYPTION_KEY: process.env.SSO_ENCRYPTION_KEY || "0123456789abcdxy0123456789abcdxy",
  OTP_EXPIRY_MINUTES: parseInt(process.env.OTP_EXPIRY_MINUTES || "10", 10),
  DEFAULT_OTP: process.env.DEFAULT_OTP || "888999",
  B2_ENDPOINT: process.env.B2_ENDPOINT || "https://s3.us-east-005.backblazeb2.com",
  B2_KEY_ID: process.env.B2_KEY_ID || process.env.B2_ACCESS_KEY_ID || "0055e2e57684ed60000000001",
  B2_APPLICATION_KEY: process.env.B2_APPLICATION_KEY || process.env.B2_SECRET_ACCESS_KEY || "K005GRuQEdbOc6gpS1jD3BLZoCF8leQ",
  B2_REGION: process.env.B2_REGION || "us-east-005",
  B2_BUCKET: process.env.B2_BUCKET || "transcell",
  ENV_API_URL: process.env.ENV_API_URL || "",
  BUCKET_NAME: process.env.BUCKET_NAME || "transcell-mlr-bucket",
  BUCKET_ACCESS_URL: process.env.BUCKET_ACCESS_URL || "https://storage.googleapis.com/transcell-mlr-bucket/",
  BUCKET_CREDENTIALS: parseBucketCredentials(),
  // Object for each microservice with its own port
  SERVICES: {
    backend_service: {
      PORT: backendServicePort,
      SERVICE_NAME: "backend_service"
    }
  }
};
function setEnv(env_data) {
  const mergedServices = {
    ...GlobalEnv.SERVICES,
    ...env_data.SERVICES || {}
  };
  const serviceName = env_data.SERVICE_NAME || GlobalEnv.SERVICE_NAME || "backend_service";
  const serviceConfig = mergedServices[serviceName];
  const resolvedPort = serviceConfig?.PORT || env_data.PORT || GlobalEnv.PORT;
  GlobalEnv = {
    ...GlobalEnv,
    ...env_data,
    PORT: resolvedPort,
    SERVICES: mergedServices
  };
}
var env_default = GlobalEnv;

// apps/backend_service/src/main.ts
import express17 from "express";
import cookieParser from "cookie-parser";
import cors from "cors";
import logger from "morgan";
import axios2 from "axios";

// apps/backend_service/src/router.ts
import express16 from "express";

// apps/backend_service/src/controllers/project/router.ts
import express from "express";

// libs/shared-utils/src/lib/db_connectors/mongo_connector.ts
import mongoose from "mongoose";
var mongooseOptions = {
  serverSelectionTimeoutMS: 2e4,
  // Increased timeout
  socketTimeoutMS: 45e3,
  family: 4
  // Use IPv4, skip trying IPv6
};
var connectWithRetry = async (MONGODB_URI) => {
  if (mongoose.connection.readyState >= 1) {
    return;
  }
  console.log("MONGODB_URI", MONGODB_URI);
  if (!MONGODB_URI) {
    console.error("MONGODB_URI is not defined.");
    return;
  }
  try {
    await mongoose.connect(MONGODB_URI, mongooseOptions);
    console.log("Successfully connected to MongoDB.");
  } catch (err) {
    console.error("MongoDB connection error:", err);
    console.log("Retrying connection in 5 seconds...");
    setTimeout(() => connectWithRetry(MONGODB_URI), 5e3);
  }
};

// libs/shared-utils/src/lib/helpers/generate_random_alphanumeric.ts
async function generateRandomAlphanumeric(max_digits) {
  console.log("Generating random alphanumeric string1111111111");
  const characters = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
  let result = "";
  for (let i = 0; i < max_digits; i++) {
    const randomIndex = Math.floor(Math.random() * characters.length);
    result += characters.charAt(randomIndex);
  }
  return result;
}

// libs/shared-utils/src/lib/helpers/notification_middleware.ts
import axios from "axios";

// libs/shared-utils/src/lib/helpers/email_service.ts
import nodemailer from "nodemailer";

// libs/shared-utils/src/lib/helpers/b2_storage.ts
import {
  S3Client,
  PutObjectCommand,
  GetObjectCommand,
  DeleteObjectCommand,
  HeadObjectCommand
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import path2 from "node:path";
import crypto from "node:crypto";
var B2StorageService = class {
  client = null;
  config;
  constructor(config = {}) {
    this.config = { ...config };
  }
  /**
   * Resolve environment config dynamically with fallbacks
   */
  resolveConfig() {
    const endpoint = this.config.endpoint || process.env.B2_ENDPOINT || "https://s3.us-east-005.backblazeb2.com";
    const keyId = this.config.keyId || process.env.B2_KEY_ID || process.env.B2_ACCESS_KEY_ID || process.env.B2_APPLICATION_KEY_ID || "";
    const applicationKey = this.config.applicationKey || process.env.B2_APPLICATION_KEY || process.env.B2_SECRET_ACCESS_KEY || process.env.B2_SECRET_KEY || "";
    const region = this.config.region || process.env.B2_REGION || "us-east-005";
    const bucket = this.config.bucket || process.env.B2_BUCKET || process.env.B2_BUCKET_NAME || "";
    const forcePathStyle = typeof this.config.forcePathStyle === "boolean" ? this.config.forcePathStyle : true;
    return {
      endpoint,
      keyId,
      applicationKey,
      region,
      bucket,
      forcePathStyle
    };
  }
  /**
   * Lazily get or initialize the S3Client configured for Backblaze B2
   */
  getClient() {
    if (!this.client) {
      const resolved = this.resolveConfig();
      const clientConfig = {
        endpoint: resolved.endpoint,
        region: resolved.region,
        credentials: {
          accessKeyId: resolved.keyId,
          secretAccessKey: resolved.applicationKey
        },
        forcePathStyle: resolved.forcePathStyle
      };
      this.client = new S3Client(clientConfig);
    }
    return this.client;
  }
  /**
   * Get default or target bucket name
   */
  getBucket(overrideBucket) {
    const bucket = overrideBucket || this.resolveConfig().bucket;
    if (!bucket) {
      throw new Error(
        "B2 Bucket name is not configured. Please set B2_BUCKET environment variable or pass bucket option."
      );
    }
    return bucket;
  }
  /**
   * Upload base64 encoded data to Backblaze B2 and return a presigned download URL
   * Matches the behavior and response format of the Python implementation.
   */
  async uploadBase64(options) {
    try {
      let { fileBase64, filename, mimeType, folder = "uploads", expiresIn = 3600, bucket, metadata } = options;
      if (!fileBase64 || typeof fileBase64 !== "string") {
        throw new Error("file_base64 must be a non-empty string");
      }
      if (!filename || typeof filename !== "string") {
        throw new Error("filename must be a valid string");
      }
      let cleanBase64 = fileBase64;
      let detectedMime = mimeType;
      if (cleanBase64.includes(",") && cleanBase64.startsWith("data:")) {
        const parts = cleanBase64.split(",", 2);
        const metaPart = parts[0];
        cleanBase64 = parts[1];
        if (!detectedMime) {
          const match = metaPart.match(/data:([^;]+)/);
          if (match && match[1]) {
            detectedMime = match[1];
          }
        }
      }
      cleanBase64 = cleanBase64.replace(/\s/g, "");
      const fileData = Buffer.from(cleanBase64, "base64");
      const extension = path2.extname(filename);
      const uniqueId = crypto.randomUUID();
      const cleanFolder = folder.replace(/^\/+|\/+$/g, "");
      const objectKey = cleanFolder ? `${cleanFolder}/${uniqueId}${extension}` : `${uniqueId}${extension}`;
      const targetBucket = this.getBucket(bucket);
      const client = this.getClient();
      const putCommand = new PutObjectCommand({
        Bucket: targetBucket,
        Key: objectKey,
        Body: fileData,
        ContentType: detectedMime || "application/octet-stream",
        ...metadata ? { Metadata: metadata } : {}
      });
      await client.send(putCommand);
      const getCommand = new GetObjectCommand({
        Bucket: targetBucket,
        Key: objectKey
      });
      const fileUrl = await getSignedUrl(client, getCommand, { expiresIn });
      return {
        success: true,
        filename,
        object_key: objectKey,
        file_url: fileUrl,
        expires_in: expiresIn,
        size: fileData.length,
        content_type: detectedMime || "application/octet-stream"
      };
    } catch (e) {
      return {
        success: false,
        error: e?.message || String(e)
      };
    }
  }
  /**
   * Upload binary buffer to Backblaze B2 and return a presigned download URL
   */
  async uploadBuffer(options) {
    try {
      const { buffer, filename, mimeType, folder = "uploads", expiresIn = 3600, bucket, metadata } = options;
      if (!buffer) {
        throw new Error("buffer must be provided");
      }
      if (!filename || typeof filename !== "string") {
        throw new Error("filename must be a valid string");
      }
      const extension = path2.extname(filename);
      const uniqueId = crypto.randomUUID();
      const cleanFolder = folder.replace(/^\/+|\/+$/g, "");
      const objectKey = cleanFolder ? `${cleanFolder}/${uniqueId}${extension}` : `${uniqueId}${extension}`;
      const targetBucket = this.getBucket(bucket);
      const client = this.getClient();
      const putCommand = new PutObjectCommand({
        Bucket: targetBucket,
        Key: objectKey,
        Body: buffer,
        ContentType: mimeType || "application/octet-stream",
        ...metadata ? { Metadata: metadata } : {}
      });
      await client.send(putCommand);
      const getCommand = new GetObjectCommand({
        Bucket: targetBucket,
        Key: objectKey
      });
      const fileUrl = await getSignedUrl(client, getCommand, { expiresIn });
      return {
        success: true,
        filename,
        object_key: objectKey,
        file_url: fileUrl,
        expires_in: expiresIn,
        size: buffer.length,
        content_type: mimeType || "application/octet-stream"
      };
    } catch (e) {
      return {
        success: false,
        error: e?.message || String(e)
      };
    }
  }
  /**
   * Clamp expiration time to valid S3 SigV4 limits (1 second to 7 days = 604800s)
   */
  clampExpiresIn(expiresIn) {
    return Math.min(Math.max(1, Math.floor(expiresIn)), 604800);
  }
  /**
   * Generate a presigned download URL for an existing object
   */
  async getPresignedDownloadUrl(objectKey, expiresIn = 3600, bucket) {
    const targetBucket = this.getBucket(bucket);
    const client = this.getClient();
    const safeExpiresIn = this.clampExpiresIn(expiresIn);
    const getCommand = new GetObjectCommand({
      Bucket: targetBucket,
      Key: objectKey
    });
    return await getSignedUrl(client, getCommand, { expiresIn: safeExpiresIn });
  }
  /**
   * Generate a fresh signed URL for an object key whenever required.
   * Clamps expiresIn up to the maximum 7 days (604800s).
   */
  async getFreshUrl(objectKey, expiresIn = 3600, bucket) {
    try {
      if (!objectKey || typeof objectKey !== "string") {
        throw new Error("object_key must be a valid string");
      }
      const safeExpiresIn = this.clampExpiresIn(expiresIn);
      const fileUrl = await this.getPresignedDownloadUrl(objectKey, safeExpiresIn, bucket);
      return {
        success: true,
        object_key: objectKey,
        file_url: fileUrl,
        expires_in: safeExpiresIn
      };
    } catch (e) {
      return {
        success: false,
        object_key: objectKey,
        error: e?.message || String(e)
      };
    }
  }
  /**
   * Generate fresh signed URLs for multiple object keys in batch.
   */
  async getFreshUrls(objectKeys, expiresIn = 3600, bucket) {
    if (!Array.isArray(objectKeys)) {
      return [];
    }
    const safeExpiresIn = this.clampExpiresIn(expiresIn);
    return await Promise.all(
      objectKeys.map(async (key) => {
        return await this.getFreshUrl(key, safeExpiresIn, bucket);
      })
    );
  }
  /**
   * Generate a presigned PUT URL for client-direct uploads to B2
   */
  async getPresignedUploadUrl(options) {
    const { filename, mimeType, folder = "uploads", expiresIn = 3600, bucket } = options;
    const extension = path2.extname(filename);
    const uniqueId = crypto.randomUUID();
    const cleanFolder = folder.replace(/^\/+|\/+$/g, "");
    const objectKey = cleanFolder ? `${cleanFolder}/${uniqueId}${extension}` : `${uniqueId}${extension}`;
    const targetBucket = this.getBucket(bucket);
    const client = this.getClient();
    const putCommand = new PutObjectCommand({
      Bucket: targetBucket,
      Key: objectKey,
      ContentType: mimeType || "application/octet-stream"
    });
    const uploadUrl = await getSignedUrl(client, putCommand, { expiresIn });
    return {
      object_key: objectKey,
      upload_url: uploadUrl,
      expires_in: expiresIn
    };
  }
  /**
   * Delete an object from Backblaze B2
   */
  async deleteObject(objectKey, bucket) {
    try {
      const targetBucket = this.getBucket(bucket);
      const client = this.getClient();
      const deleteCommand = new DeleteObjectCommand({
        Bucket: targetBucket,
        Key: objectKey
      });
      await client.send(deleteCommand);
      return { success: true };
    } catch (e) {
      return { success: false, error: e?.message || String(e) };
    }
  }
  /**
   * Retrieve metadata / header of an object
   */
  async getObjectMetadata(objectKey, bucket) {
    const targetBucket = this.getBucket(bucket);
    const client = this.getClient();
    const headCommand = new HeadObjectCommand({
      Bucket: targetBucket,
      Key: objectKey
    });
    return await client.send(headCommand);
  }
};
var b2Storage = new B2StorageService();

// libs/shared-utils/src/lib/middleware/api_response_format.ts
var ApiResponseFormat = class {
  dataArr;
  data;
  constructor() {
    this.dataArr = [];
    this.data = {};
  }
  SUCCESS_RESP(data, message) {
    return {
      meta: {
        status: true,
        message: message || ""
      },
      data: data || this.data
    };
  }
  FAILURE_RESP(data, error_details, message) {
    return {
      meta: {
        status: false,
        message: message || ""
      },
      error: error_details || {
        name: "",
        message: ""
      }
    };
  }
  SUCCESS_RESP_WITH_PAGINATION(pagination, data, message) {
    return {
      meta: {
        status: true,
        message: message || "",
        pagination: pagination || {
          per_page: 0,
          page_no: 0,
          total_rows: 0,
          total_pages: 0
        }
      },
      data: data || this.dataArr
    };
  }
  SUCCESS_RESP_WITH_PAGINATION_AND_SUMMARY(pagination, data, summary, message) {
    return {
      meta: {
        status: true,
        message: message || "",
        pagination: pagination || {
          per_page: 0,
          page_no: 0,
          total_rows: 0,
          total_pages: 0
        },
        summary: summary || {
          total: 0,
          paymentPending: 0,
          reportGenerated: 0,
          completed: 0
        }
      },
      data: data || this.dataArr
    };
  }
};
var apiResponse = new ApiResponseFormat();

// libs/shared-utils/src/lib/middleware/jwt_token.ts
import jwt from "jsonwebtoken";
var getJwtSecret = () => process.env.JWT_SECRET || "yNVrBBM+oAOWOEcXPFjJuvXXpUq/4XR1KuSGX/i+slF+oE/geu2uW25PXjfWS9pwjmTry3WXn7q0DH7I+vNSjw==1111";
var JsonWebToken = class {
  sign(token) {
    return new Promise((resolve, reject) => {
      const options = { expiresIn: token.exp };
      jwt.sign(token.payload, getJwtSecret(), options, (err, encodedToken) => {
        if (err) {
          reject(err);
        } else {
          resolve(encodedToken);
        }
      });
    });
  }
  verify(jwtToken) {
    return new Promise((resolve, reject) => {
      jwt.verify(jwtToken, getJwtSecret(), (err, decoded) => {
        if (err) {
          resolve(false);
        } else {
          resolve(decoded);
        }
      });
    });
  }
  async checkExpiry(jwtToken) {
    const decodedToken = jwt.decode(jwtToken, { complete: true });
    if (!decodedToken?.payload?.exp) {
      return true;
    }
    const expirationTime = decodedToken.payload.exp;
    const currentTime = Math.floor(Date.now() / 1e3);
    return currentTime > expirationTime;
  }
};

// libs/shared-utils/src/lib/middleware/authentication.ts
var jwt_token = new JsonWebToken();
async function authentication(req, res, next) {
  const authToken = req.headers.authorization;
  try {
    if (!authToken) {
      return res.status(500).json(apiResponse.FAILURE_RESP({}, {
        name: "Invalid Authorization",
        message: "Invalid Authorization"
      }, "No authorization provided"));
    }
    const tokenArr = authToken.split(" ");
    if (tokenArr.length !== 2) {
      return res.status(500).json(apiResponse.FAILURE_RESP({}, {
        name: "Invalid Authorization",
        message: "Invalid Authorization"
      }, "No authorization provided"));
    }
    const token = tokenArr[1];
    const isExpired = await jwt_token.checkExpiry(token);
    if (isExpired) {
      return res.status(500).json(apiResponse.FAILURE_RESP({}, {
        name: "Token expired or not available",
        message: "Token expired or not available"
      }, "Token expired or not available"));
    }
    await jwt_token.verify(token);
    next();
  } catch (err) {
    console.log("Error ====>>>> ", err);
    next(err);
  }
}

// libs/shared-utils/src/lib/database/mongo_db/models/user.ts
import mongoose2 from "mongoose";
import mongoosePaginate from "mongoose-paginate-v2";
var userSchemas = new mongoose2.Schema(
  {
    id: { type: Number, unique: true },
    first_name: { type: String, default: "" },
    last_name: { type: String, default: "" },
    user_name: { type: String, unique: true, sparse: true },
    password: { type: String, default: "" },
    email: { type: String, default: "" },
    mobile_number: { type: String, default: "" },
    role: { type: Object, default: {} },
    profile_image: { type: String, default: "" },
    created_by_id: { type: Number },
    is_active: { type: Boolean, default: true }
  },
  { _id: true, timestamps: true }
);
userSchemas.pre("save", async function() {
  if (this.isNew && this.id == null) {
    const latestDocument = await this.constructor.findOne({}, {}, { sort: { id: -1 } });
    this.id = latestDocument ? latestDocument.id + 1 : 1;
  }
});
userSchemas.index({ id: 1, createdAt: -1 });
userSchemas.plugin(mongoosePaginate);
var User = mongoose2.model("users", userSchemas, "users");

// libs/shared-utils/src/lib/database/mongo_db/models/project.ts
import mongoose3 from "mongoose";
var projectSchema = new mongoose3.Schema(
  {
    id: { type: Number, unique: true },
    project_name: { type: String },
    project_unique_id: { type: String },
    batch_no: { type: String },
    experimental_model: { type: String },
    test_drug: { type: String },
    reference_drug: { type: String },
    description: { type: String },
    module: { type: mongoose3.Schema.Types.Mixed },
    submodule: { type: mongoose3.Schema.Types.Mixed },
    modules: [{ type: mongoose3.Schema.Types.Mixed }],
    assigned_modules: [{ type: mongoose3.Schema.Types.Mixed }],
    status: { type: String, default: "new" },
    is_active: { type: Boolean, default: true }
  },
  { timestamps: true, strict: false }
);
projectSchema.pre("save", async function() {
  if (this.isNew && this.id == null) {
    const latestDocument = await this.constructor.findOne({}, {}, { sort: { id: -1 } });
    this.id = latestDocument ? latestDocument.id + 1 : 1;
  }
});
var Project = mongoose3.model("project", projectSchema);

// libs/shared-utils/src/lib/database/mongo_db/models/growth_factor_quantification.ts
import mongoose4 from "mongoose";
import mongoosePaginate2 from "mongoose-paginate-v2";
var replicatesSchema = new mongoose4.Schema(
  {
    target_images: { type: Number, default: 1 },
    loading_control_images: { type: Number, default: 1 },
    error_bars: { type: mongoose4.Schema.Types.Mixed, default: null }
  },
  { _id: false }
);
var laneResultSchema = new mongoose4.Schema(
  {
    lane_no: { type: Number },
    lane_name: { type: String },
    target_intensity: { type: Number },
    loading_control_intensity: { type: Number },
    fold_change: { type: Number },
    fold_change_sd: { type: Number, default: null },
    rank: { type: Number },
    target_detected: { type: Boolean },
    loading_control_detected: { type: Boolean }
  },
  { _id: false }
);
var imageSchema = new mongoose4.Schema(
  {
    mime_type: { type: String },
    source: { type: String },
    link: { type: String },
    image_base64: { type: mongoose4.Schema.Types.Mixed, default: null }
  },
  { _id: false }
);
var imagesSchema = new mongoose4.Schema(
  {
    fold_change: imageSchema,
    target_lane_detection: imageSchema,
    loading_control_lane_detection: imageSchema
  },
  { _id: false }
);
var inputImagesSchema = new mongoose4.Schema(
  {
    target_images: [{ type: String }],
    loading_control_images: [{ type: String }]
  },
  { _id: false }
);
var growthFactorResultsSchema = new mongoose4.Schema(
  {
    VEGF: [laneResultSchema],
    "TGF-\u03B21": [laneResultSchema],
    EGF: [laneResultSchema],
    KGF: [laneResultSchema]
  },
  { _id: false }
);
var growthFactorResultSchema = new mongoose4.Schema(
  {
    calculation_method: { type: String },
    target_name: { type: String },
    number_of_lanes: { type: Number },
    lane_names: [{ type: String }],
    selected_lanes: [{ type: Number }],
    replicates: replicatesSchema,
    intensity_unit: { type: String },
    results: growthFactorResultsSchema,
    images: imagesSchema,
    input_images: inputImagesSchema,
    lane_detection_note: { type: String },
    warnings: [{ type: String }]
  },
  { _id: false }
);
var growthFactorQuantificationSchema = new mongoose4.Schema(
  {
    id: { type: Number, unique: true },
    project_id: { type: Number },
    VEGF: growthFactorResultSchema,
    "TGF-\u03B21": growthFactorResultSchema,
    EGF: growthFactorResultSchema,
    KGF: growthFactorResultSchema,
    status: { type: String, default: "completed" },
    is_active: { type: Boolean, default: true },
    created_by_id: { type: Number },
    updated_by_id: { type: Number }
  },
  { timestamps: true }
);
growthFactorQuantificationSchema.pre("save", async function() {
  if (this.isNew && this.id == null) {
    const latestDocument = await this.constructor.findOne({}, {}, { sort: { id: -1 } });
    this.id = latestDocument ? latestDocument.id + 1 : 1;
  }
});
growthFactorQuantificationSchema.index({ id: 1, createdAt: -1, project_id: 1 });
growthFactorQuantificationSchema.plugin(mongoosePaginate2);
var GrowthFactorQuantification = mongoose4.model(
  "growth_factor_quantification",
  growthFactorQuantificationSchema,
  "growth_factor_quantifications"
);

// libs/shared-utils/src/lib/database/mongo_db/models/nociception_assay.ts
import mongoose5 from "mongoose";
import mongoosePaginate3 from "mongoose-paginate-v2";
var nociceptionAssaySchema = new mongoose5.Schema(
  {
    id: { type: Number, unique: true },
    project_id: { type: Number },
    assay_name: { type: String },
    category: { type: String, default: "mechanistic_analysis" },
    calculation_method: { type: String, default: "2^(-\u0394\u0394Ct)" },
    calibrator: { type: String },
    markers: [{ type: String }],
    samples: [{ type: mongoose5.Schema.Types.Mixed }],
    results: [{ type: mongoose5.Schema.Types.Mixed }],
    graphs: { type: mongoose5.Schema.Types.Mixed, default: {} },
    images: { type: mongoose5.Schema.Types.Mixed, default: {} },
    file: { type: mongoose5.Schema.Types.Mixed, default: {} },
    file_url: { type: String },
    link: { type: String },
    status: { type: String, default: "completed" },
    is_active: { type: Boolean, default: true },
    created_by_id: { type: Number },
    updated_by_id: { type: Number }
  },
  { timestamps: true }
);
nociceptionAssaySchema.pre("save", async function() {
  if (this.isNew && this.id == null) {
    const latestDocument = await this.constructor.findOne({}, {}, { sort: { id: -1 } });
    this.id = latestDocument ? latestDocument.id + 1 : 1;
  }
});
nociceptionAssaySchema.index({ id: 1, createdAt: -1, project_id: 1, category: 1 });
nociceptionAssaySchema.plugin(mongoosePaginate3);
var NociceptionAssay = mongoose5.model(
  "nociception_assay",
  nociceptionAssaySchema,
  "nociception_assays"
);

// libs/shared-utils/src/lib/database/mongo_db/models/adventitious_agents.ts
import mongoose6 from "mongoose";
import mongoosePaginate4 from "mongoose-paginate-v2";
var targetItemSchema = new mongoose6.Schema(
  {
    target: { type: String },
    sample_ct: [{ type: mongoose6.Schema.Types.Mixed }],
    positive_control_ct: [{ type: mongoose6.Schema.Types.Mixed }],
    negative_control_ct: [{ type: mongoose6.Schema.Types.Mixed }],
    internal_control_ct: { type: mongoose6.Schema.Types.Mixed, default: null },
    replicate_results: [{ type: String }],
    target_result: { type: String }
  },
  { _id: false, strict: false }
);
var adventitiousAgentsSchema = new mongoose6.Schema(
  {
    id: { type: Number, unique: true },
    project_id: { type: Number },
    category: { type: String, default: "safety_assessment" },
    sample_id: { type: String },
    sample_type: { type: String },
    extraction_method: { type: String },
    assay: { type: String, default: "qPCR" },
    cutoff: { type: mongoose6.Schema.Types.Mixed, default: 35 },
    result: { type: String },
    detected_targets: [{ type: mongoose6.Schema.Types.Mixed }],
    invalid_targets: [{ type: mongoose6.Schema.Types.Mixed }],
    targets: [targetItemSchema],
    status: { type: String, default: "completed" },
    is_active: { type: Boolean, default: true },
    created_by_id: { type: Number },
    updated_by_id: { type: Number }
  },
  { timestamps: true }
);
adventitiousAgentsSchema.pre("save", async function() {
  if (this.isNew && this.id == null) {
    const latestDocument = await this.constructor.findOne({}, {}, { sort: { id: -1 } });
    this.id = latestDocument ? latestDocument.id + 1 : 1;
  }
});
adventitiousAgentsSchema.index({ id: 1, createdAt: -1, project_id: 1, category: 1 });
adventitiousAgentsSchema.plugin(mongoosePaginate4);
var AdventitiousAgents = mongoose6.model(
  "adventitious_agents",
  adventitiousAgentsSchema,
  "adventitious_agents"
);

// libs/shared-utils/src/lib/database/mongo_db/models/wound_healing.ts
import mongoose7 from "mongoose";
import mongoosePaginate5 from "mongoose-paginate-v2";
var imageItemSchema = new mongoose7.Schema(
  {
    image_id: { type: String },
    filename: { type: String },
    sample_group: { type: String },
    time_hours: [{ type: Number }],
    image_urls: [{ type: String }],
    width: { type: Number },
    height: { type: Number },
    detected_format: { type: String }
  },
  { _id: false }
);
var woundHealingSchema = new mongoose7.Schema(
  {
    id: { type: Number, unique: true },
    project_id: { type: Number },
    category: { type: String, default: "efficacy_assessment" },
    analysis_type: { type: String, default: "microscopy_image_batch" },
    patient_id: { type: String },
    calculation_method: { type: mongoose7.Schema.Types.Mixed, default: {} },
    app_inputs: { type: mongoose7.Schema.Types.Mixed, default: {} },
    image_count: { type: Number },
    images: [imageItemSchema],
    results: { type: mongoose7.Schema.Types.Mixed, default: {} },
    graphs: { type: mongoose7.Schema.Types.Mixed, default: {} },
    detected_wound_images: { type: mongoose7.Schema.Types.Mixed, default: {} },
    output_images: [{ type: mongoose7.Schema.Types.Mixed }],
    status: { type: String, default: "completed" },
    is_active: { type: Boolean, default: true },
    created_by_id: { type: Number },
    updated_by_id: { type: Number }
  },
  { timestamps: true }
);
woundHealingSchema.pre("save", async function() {
  if (this.isNew && this.id == null) {
    const latestDocument = await this.constructor.findOne({}, {}, { sort: { id: -1 } });
    this.id = latestDocument ? latestDocument.id + 1 : 1;
  }
});
woundHealingSchema.index({ id: 1, createdAt: -1, project_id: 1, category: 1 });
woundHealingSchema.plugin(mongoosePaginate5);
var WoundHealing = mongoose7.model(
  "wound_healing",
  woundHealingSchema,
  "wound_healings"
);

// libs/shared-utils/src/lib/database/mongo_db/models/hypersensitivity.ts
import mongoose8 from "mongoose";
import mongoosePaginate6 from "mongoose-paginate-v2";
var hypersensitivitySchema = new mongoose8.Schema(
  {
    id: { type: Number, unique: true },
    project_id: { type: Number },
    category: { type: String, default: "hypersensitivity" },
    drug_name: { type: String },
    batch_no: { type: String },
    analysis_types: [{ type: String }],
    input_images_received: { type: Number, default: 0 },
    results: { type: mongoose8.Schema.Types.Mixed, default: {} },
    errors: { type: mongoose8.Schema.Types.Mixed, default: null },
    graphs: { type: mongoose8.Schema.Types.Mixed, default: {} },
    cd25_file: { type: String },
    ifngamma_file: { type: String },
    status: { type: String, default: "completed" },
    is_active: { type: Boolean, default: true },
    created_by_id: { type: Number },
    updated_by_id: { type: Number }
  },
  { timestamps: true }
);
hypersensitivitySchema.pre("save", async function() {
  if (this.isNew && this.id == null) {
    const latestDocument = await this.constructor.findOne({}, {}, { sort: { id: -1 } });
    this.id = latestDocument ? latestDocument.id + 1 : 1;
  }
});
hypersensitivitySchema.index({ id: 1, createdAt: -1, project_id: 1, category: 1 });
hypersensitivitySchema.plugin(mongoosePaginate6);
var Hypersensitivity = mongoose8.model(
  "hypersensitivity",
  hypersensitivitySchema,
  "hypersensitivities"
);

// libs/shared-utils/src/lib/database/mongo_db/models/induced_inflammation.ts
import mongoose9 from "mongoose";
import mongoosePaginate7 from "mongoose-paginate-v2";
var inducedInflammationSchema = new mongoose9.Schema(
  {
    id: { type: Number, unique: true },
    project_id: { type: Number },
    category: { type: String, default: "safety_assessment" },
    drug_name: { type: String },
    batch_no: { type: String },
    marker: { type: String },
    dilution_factor: { type: Number, default: 1 },
    subtract_blank: { type: Boolean, default: false },
    method: { type: String },
    test_drug_group: { type: String },
    reference_drug_group: { type: String },
    available_sample_groups: [{ type: String }],
    warnings: [{ type: mongoose9.Schema.Types.Mixed }],
    blank: { type: Number },
    n_blank: { type: Number },
    relative_potency: {
      value: { type: Number },
      unit: { type: String },
      method: { type: String }
    },
    standard_curve: {
      parameters: { type: mongoose9.Schema.Types.Mixed },
      table: [{ type: mongoose9.Schema.Types.Mixed }]
    },
    potency_curve: {
      parameters: { type: mongoose9.Schema.Types.Mixed },
      table: [{ type: mongoose9.Schema.Types.Mixed }]
    },
    samples: [{ type: mongoose9.Schema.Types.Mixed }],
    graphs: { type: mongoose9.Schema.Types.Mixed, default: {} },
    exports: { type: mongoose9.Schema.Types.Mixed, default: {} },
    uploaded_file: { type: mongoose9.Schema.Types.Mixed },
    message: { type: String },
    success: { type: Boolean },
    status: { type: String, default: "completed" },
    is_active: { type: Boolean, default: true },
    created_by_id: { type: Number },
    updated_by_id: { type: Number }
  },
  { timestamps: true }
);
inducedInflammationSchema.pre("save", async function() {
  if (this.isNew && this.id == null) {
    const latestDocument = await this.constructor.findOne({}, {}, { sort: { id: -1 } });
    this.id = latestDocument ? latestDocument.id + 1 : 1;
  }
});
inducedInflammationSchema.index({ id: 1, createdAt: -1, project_id: 1, category: 1 });
inducedInflammationSchema.plugin(mongoosePaginate7);
var InducedInflammation = mongoose9.model(
  "induced_inflammation",
  inducedInflammationSchema,
  "induced_inflammations"
);

// libs/shared-utils/src/lib/database/mongo_db/models/mycoplasma_testing.ts
import mongoose10 from "mongoose";
import mongoosePaginate8 from "mongoose-paginate-v2";
var replicateItemSchema = new mongoose10.Schema(
  {
    replicate: { type: String },
    target_ct: { type: mongoose10.Schema.Types.Mixed },
    positive_control_ct: { type: mongoose10.Schema.Types.Mixed },
    negative_control_ct: { type: mongoose10.Schema.Types.Mixed },
    result: { type: String }
  },
  { _id: false, strict: false }
);
var mycoplasmaTestingSchema = new mongoose10.Schema(
  {
    id: { type: Number, unique: true },
    project_id: { type: Number },
    category: { type: String, default: "safety_assessment" },
    sample_id: { type: String },
    result: { type: String },
    replicates: [replicateItemSchema],
    internal_control_ct: { type: mongoose10.Schema.Types.Mixed, default: null },
    extraction_blank: { type: String },
    warnings: [{ type: mongoose10.Schema.Types.Mixed }],
    status: { type: String, default: "completed" },
    is_active: { type: Boolean, default: true },
    created_by_id: { type: Number },
    updated_by_id: { type: Number }
  },
  { timestamps: true }
);
mycoplasmaTestingSchema.pre("save", async function() {
  if (this.isNew && this.id == null) {
    const latestDocument = await this.constructor.findOne({}, {}, { sort: { id: -1 } });
    this.id = latestDocument ? latestDocument.id + 1 : 1;
  }
});
mycoplasmaTestingSchema.index({ id: 1, createdAt: -1, project_id: 1, category: 1 });
mycoplasmaTestingSchema.plugin(mongoosePaginate8);
var MycoplasmaTesting = mongoose10.model(
  "mycoplasma_testing",
  mycoplasmaTestingSchema,
  "mycoplasma_testings"
);

// libs/shared-utils/src/lib/database/mongo_db/models/barrier_integrity.ts
import mongoose11 from "mongoose";
import mongoosePaginate9 from "mongoose-paginate-v2";
var blankResistanceSchema = new mongoose11.Schema(
  {
    values: [{ type: Number }],
    mean: { type: Number }
  },
  { _id: false }
);
var barrierResultItemSchema = new mongoose11.Schema(
  {
    sample_name: { type: String },
    type: { type: String },
    avg: { type: Number },
    std: { type: Number },
    sem: { type: Number },
    n: { type: Number }
  },
  { _id: false }
);
var barrierIntegritySchema = new mongoose11.Schema(
  {
    id: { type: Number, unique: true },
    project_id: { type: Number },
    category: { type: String, default: "efficacy_assessment" },
    input_payload: { type: mongoose11.Schema.Types.Mixed, default: {} },
    calculation_method: { type: String, default: "TEER = (R_sample - R_blank) x membrane_area" },
    membrane_area: { type: Number },
    blank_resistance: blankResistanceSchema,
    groups: [{ type: String }],
    group_types: { type: mongoose11.Schema.Types.Mixed, default: {} },
    raw_resistance: { type: mongoose11.Schema.Types.Mixed, default: {} },
    sample_minus_blank: { type: mongoose11.Schema.Types.Mixed, default: {} },
    teer_values: { type: mongoose11.Schema.Types.Mixed, default: {} },
    results: [barrierResultItemSchema],
    graphs: { type: mongoose11.Schema.Types.Mixed, default: {} },
    status: { type: String, default: "completed" },
    is_active: { type: Boolean, default: true },
    created_by_id: { type: Number },
    updated_by_id: { type: Number }
  },
  { timestamps: true }
);
barrierIntegritySchema.pre("save", async function() {
  if (this.isNew && this.id == null) {
    const latestDocument = await this.constructor.findOne({}, {}, { sort: { id: -1 } });
    this.id = latestDocument ? latestDocument.id + 1 : 1;
  }
});
barrierIntegritySchema.index({ id: 1, createdAt: -1, project_id: 1, category: 1 });
barrierIntegritySchema.plugin(mongoosePaginate9);
var BarrierIntegrity = mongoose11.model(
  "barrier_integrity",
  barrierIntegritySchema,
  "barrier_integrities"
);

// libs/shared-utils/src/lib/database/mongo_db/models/file_upload.ts
import mongoose12 from "mongoose";
import mongoosePaginate10 from "mongoose-paginate-v2";
var fileUploadSchema = new mongoose12.Schema(
  {
    id: { type: Number, unique: true },
    project_id: { type: Number },
    category: { type: String, default: "general" },
    sub_category: { type: String },
    filename: { type: String, required: true },
    file_type: { type: String },
    mime_type: { type: String },
    object_key: { type: String, required: true },
    file_url: { type: String, required: true },
    expires_in: { type: Number, default: 2592e3 },
    size: { type: Number },
    created_at: { type: Date, default: Date.now },
    expires_at: { type: Date },
    status: { type: String, default: "active" },
    is_active: { type: Boolean, default: true },
    metadata: { type: mongoose12.Schema.Types.Mixed, default: {} },
    created_by_id: { type: Number },
    updated_by_id: { type: Number }
  },
  { timestamps: true, strict: false }
);
function detectFileType(filename, mimeType) {
  if (mimeType) {
    if (mimeType.startsWith("image/")) return "image";
    if (mimeType.startsWith("video/")) return "video";
    if (mimeType.startsWith("audio/")) return "audio";
    if (mimeType.includes("pdf")) return "pdf";
    if (mimeType.includes("spreadsheet") || mimeType.includes("excel") || mimeType.includes("csv")) return "spreadsheet";
  }
  if (filename) {
    const ext = filename.toLowerCase().slice(filename.lastIndexOf("."));
    if ([".png", ".jpg", ".jpeg", ".webp", ".gif", ".svg", ".bmp", ".tif", ".tiff", ".ico"].includes(ext)) {
      return "image";
    }
    if ([".mp4", ".mov", ".avi", ".mkv", ".webm"].includes(ext)) return "video";
    if ([".mp3", ".wav", ".ogg", ".m4a"].includes(ext)) return "audio";
    if (ext === ".pdf") return "pdf";
    if ([".xlsx", ".xls", ".csv"].includes(ext)) return "spreadsheet";
    if ([".doc", ".docx", ".txt", ".rtf"].includes(ext)) return "document";
  }
  return "file";
}
fileUploadSchema.pre("save", async function() {
  if (this.isNew && this.id == null) {
    const latestDocument = await this.constructor.findOne({}, {}, { sort: { id: -1 } });
    this.id = latestDocument ? latestDocument.id + 1 : 1;
  }
  if (!this.created_at) {
    this.created_at = /* @__PURE__ */ new Date();
  }
  if (!this.file_type) {
    this.file_type = detectFileType(this.filename, this.mime_type);
  }
  if (!this.expires_at && this.expires_in) {
    this.expires_at = new Date(this.created_at.getTime() + this.expires_in * 1e3);
  }
});
fileUploadSchema.index({ id: 1, createdAt: -1, project_id: 1, category: 1, sub_category: 1, object_key: 1, expires_at: 1 });
fileUploadSchema.plugin(mongoosePaginate10);
var FileUpload = mongoose12.model(
  "file_upload",
  fileUploadSchema,
  "file_upload"
);

// libs/shared-utils/src/lib/database/mongo_db/repository/common_repository.ts
var createDocument = async (model, data) => {
  return await model.create(data);
};
var updateDocument = async (model, query, data) => {
  return await model.findOneAndUpdate(query, { $set: data }, { new: true });
};
var deleteDocument = async (model, query) => {
  return await model.deleteOne(query);
};
var getOne = async (model, query, projection) => {
  return await model.findOne(query).select(projection || {}).lean();
};
var listDocuments = async (model, query, perPage, pageNo, sort, projection) => {
  if (perPage === -1) {
    return await model.find(query).select(projection || {}).sort(sort).lean();
  }
  return await model.find(query).select(projection || {}).sort(sort).skip((pageNo - 1) * perPage).limit(perPage).lean();
};
var getPagination = async (model, query, perPage, pageNo) => {
  if (perPage === -1) {
    const totalRecord2 = await model.countDocuments(query);
    return {
      per_page: perPage,
      page_no: pageNo,
      total_rows: totalRecord2,
      total_pages: 1
    };
  }
  const totalRecord = await model.countDocuments(query);
  const totalPages = Math.ceil(totalRecord / perPage);
  return {
    per_page: perPage,
    page_no: pageNo,
    total_rows: totalRecord,
    total_pages: totalPages
  };
};
var upsertDocument = async (model, query, data) => {
  return await model.findOneAndUpdate(query, { $set: data }, { upsert: true, new: true });
};

// libs/shared-utils/src/lib/database/mongo_db/repository/growth_factor_quantification.ts
var buildGrowthFactorAggregationPipeline = (query, sort, skip, limit) => {
  const projectCollection = Project.collection.collectionName;
  const normalizedQuery = { ...query };
  if (normalizedQuery.id !== void 0 && !isNaN(Number(normalizedQuery.id))) {
    normalizedQuery.id = Number(normalizedQuery.id);
  }
  if (normalizedQuery.project_id !== void 0 && !isNaN(Number(normalizedQuery.project_id))) {
    normalizedQuery.project_id = Number(normalizedQuery.project_id);
  }
  if (Array.isArray(normalizedQuery.$or)) {
    normalizedQuery.$or = normalizedQuery.$or.map((condition) => {
      const cond = { ...condition };
      if (cond.id !== void 0 && !isNaN(Number(cond.id))) {
        cond.id = Number(cond.id);
      }
      if (cond.project_id !== void 0 && !isNaN(Number(cond.project_id))) {
        cond.project_id = Number(cond.project_id);
      }
      return cond;
    });
  }
  const pipeline = [
    { $match: normalizedQuery },
    {
      $lookup: {
        from: projectCollection,
        localField: "project_id",
        foreignField: "id",
        as: "project_details"
      }
    },
    {
      $unwind: {
        path: "$project_details",
        preserveNullAndEmptyArrays: true
      }
    },
    {
      $project: {
        _id: 0,
        id: "$id",
        project_id: "$project_id",
        VEGF: "$VEGF",
        "TGF-\u03B21": "$TGF-\u03B21",
        EGF: "$EGF",
        KGF: "$KGF",
        status: "$status",
        is_active: "$is_active",
        created_by_id: "$created_by_id",
        updated_by_id: "$updated_by_id",
        createdAt: "$createdAt",
        updatedAt: "$updatedAt",
        project: {
          $cond: {
            if: { $ifNull: ["$project_details", false] },
            then: {
              id: "$project_details.id",
              project_name: "$project_details.project_name",
              project_unique_id: "$project_details.project_unique_id",
              batch_no: "$project_details.batch_no",
              experimental_model: "$project_details.experimental_model",
              test_drug: "$project_details.test_drug",
              reference_drug: "$project_details.reference_drug",
              status: "$project_details.status",
              is_active: "$project_details.is_active"
            },
            else: null
          }
        }
      }
    }
  ];
  if (sort && Object.keys(sort).length) {
    pipeline.push({ $sort: sort });
  }
  if (typeof skip === "number") {
    pipeline.push({ $skip: skip });
  }
  if (typeof limit === "number") {
    pipeline.push({ $limit: limit });
  }
  return pipeline;
};
var GetGrowthFactorQuantification = async (query) => {
  const data = await GrowthFactorQuantification.aggregate(
    buildGrowthFactorAggregationPipeline(query, { createdAt: -1 }, 0, 1)
  ).exec();
  return data && data.length > 0 ? data[0] : null;
};
var ListGrowthFactorQuantification = async (query, per_page, page_no, sort) => {
  const normalizedQuery = { ...query };
  if (normalizedQuery.id !== void 0 && !isNaN(Number(normalizedQuery.id))) {
    normalizedQuery.id = Number(normalizedQuery.id);
  }
  if (normalizedQuery.project_id !== void 0 && !isNaN(Number(normalizedQuery.project_id))) {
    normalizedQuery.project_id = Number(normalizedQuery.project_id);
  }
  if (Array.isArray(normalizedQuery.$or)) {
    normalizedQuery.$or = normalizedQuery.$or.map((condition) => {
      const cond = { ...condition };
      if (cond.id !== void 0 && !isNaN(Number(cond.id))) {
        cond.id = Number(cond.id);
      }
      if (cond.project_id !== void 0 && !isNaN(Number(cond.project_id))) {
        cond.project_id = Number(cond.project_id);
      }
      return cond;
    });
  }
  if (normalizedQuery.batch_no !== void 0) {
    const rawBatchNo = String(normalizedQuery.batch_no).trim();
    delete normalizedQuery.batch_no;
    if (rawBatchNo) {
      const escapedBatchNo = rawBatchNo.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const matchingProjects = await Project.find(
        { batch_no: { $regex: escapedBatchNo, $options: "i" } },
        { id: 1 }
      ).lean();
      const matchingProjectIds = matchingProjects.map((p) => p.id).filter((id) => id !== void 0 && id !== null);
      if (normalizedQuery.project_id !== void 0) {
        const requestedId = Number(normalizedQuery.project_id);
        if (!matchingProjectIds.includes(requestedId)) {
          normalizedQuery.project_id = { $in: [] };
        }
      } else {
        normalizedQuery.project_id = { $in: matchingProjectIds };
      }
    }
  }
  const total_record = await GrowthFactorQuantification.countDocuments(normalizedQuery);
  if (per_page === -1) {
    const resp2 = await GrowthFactorQuantification.aggregate(
      buildGrowthFactorAggregationPipeline(normalizedQuery, sort)
    ).exec();
    const pagination2 = {
      per_page: total_record,
      page_no: 1,
      total_rows: total_record,
      total_pages: 1
    };
    return { resp: resp2, pagination: pagination2 };
  }
  const skip_record = (page_no - 1) * per_page;
  const resp = await GrowthFactorQuantification.aggregate(
    buildGrowthFactorAggregationPipeline(normalizedQuery, sort, skip_record, per_page)
  ).exec();
  const total_pages = Math.ceil(total_record / per_page);
  const pagination = {
    per_page,
    page_no,
    total_rows: total_record,
    total_pages
  };
  return { resp, pagination };
};
var UpsertGrowthFactorQuantification = async (query, data) => {
  const normalizedQuery = { ...query };
  if (normalizedQuery.id !== void 0 && !isNaN(Number(normalizedQuery.id))) {
    normalizedQuery.id = Number(normalizedQuery.id);
  }
  if (normalizedQuery.project_id !== void 0 && !isNaN(Number(normalizedQuery.project_id))) {
    normalizedQuery.project_id = Number(normalizedQuery.project_id);
  }
  if (Array.isArray(normalizedQuery.$or)) {
    normalizedQuery.$or = normalizedQuery.$or.map((condition) => {
      const cond = { ...condition };
      if (cond.id !== void 0 && !isNaN(Number(cond.id))) {
        cond.id = Number(cond.id);
      }
      if (cond.project_id !== void 0 && !isNaN(Number(cond.project_id))) {
        cond.project_id = Number(cond.project_id);
      }
      return cond;
    });
  }
  const existing = await GrowthFactorQuantification.findOne(normalizedQuery);
  if (!existing && (data.id == null || data.id === void 0)) {
    const latestDocument = await GrowthFactorQuantification.findOne({}, {}, { sort: { id: -1 } });
    data.id = latestDocument ? latestDocument.id + 1 : 1;
  }
  return await GrowthFactorQuantification.findOneAndUpdate(normalizedQuery, { $set: data }, { upsert: true, new: true });
};

// libs/shared-utils/src/lib/database/mongo_db/repository/nociception_assay.ts
var buildNociceptionAssayAggregationPipeline = (query, sort, skip, limit, isList = false) => {
  const projectCollection = Project.collection.collectionName;
  const normalizedQuery = { ...query };
  if (normalizedQuery.id !== void 0 && !isNaN(Number(normalizedQuery.id))) {
    normalizedQuery.id = Number(normalizedQuery.id);
  }
  if (normalizedQuery.project_id !== void 0 && !isNaN(Number(normalizedQuery.project_id))) {
    normalizedQuery.project_id = Number(normalizedQuery.project_id);
  }
  if (Array.isArray(normalizedQuery.$or)) {
    normalizedQuery.$or = normalizedQuery.$or.map((condition) => {
      const cond = { ...condition };
      if (cond.id !== void 0 && !isNaN(Number(cond.id))) {
        cond.id = Number(cond.id);
      }
      if (cond.project_id !== void 0 && !isNaN(Number(cond.project_id))) {
        cond.project_id = Number(cond.project_id);
      }
      return cond;
    });
  }
  const projectStage = {
    _id: 0,
    id: "$id",
    project_id: "$project_id",
    category: "$category",
    markers: "$markers",
    status: "$status",
    is_active: "$is_active",
    created_by_id: "$created_by_id",
    updated_by_id: "$updated_by_id",
    createdAt: "$createdAt",
    updatedAt: "$updatedAt",
    project: {
      $cond: {
        if: { $ifNull: ["$project_details", false] },
        then: {
          id: "$project_details.id",
          project_name: "$project_details.project_name",
          project_unique_id: "$project_details.project_unique_id",
          batch_no: "$project_details.batch_no",
          experimental_model: "$project_details.experimental_model",
          test_drug: "$project_details.test_drug",
          reference_drug: "$project_details.reference_drug",
          status: "$project_details.status",
          is_active: "$project_details.is_active"
        },
        else: null
      }
    }
  };
  if (!isList) {
    projectStage.assay_name = "$assay_name";
    projectStage.calculation_method = "$calculation_method";
    projectStage.calibrator = "$calibrator";
    projectStage.samples = "$samples";
    projectStage.results = "$results";
    projectStage.graphs = "$graphs";
    projectStage.images = "$images";
    projectStage.file = "$file";
    projectStage.file_url = "$file_url";
    projectStage.link = "$link";
  }
  const pipeline = [
    { $match: normalizedQuery },
    {
      $lookup: {
        from: projectCollection,
        localField: "project_id",
        foreignField: "id",
        as: "project_details"
      }
    },
    {
      $unwind: {
        path: "$project_details",
        preserveNullAndEmptyArrays: true
      }
    },
    {
      $project: projectStage
    }
  ];
  if (sort && Object.keys(sort).length) {
    pipeline.push({ $sort: sort });
  }
  if (typeof skip === "number") {
    pipeline.push({ $skip: skip });
  }
  if (typeof limit === "number") {
    pipeline.push({ $limit: limit });
  }
  return pipeline;
};
var GetNociceptionAssay = async (query) => {
  const data = await NociceptionAssay.aggregate(
    buildNociceptionAssayAggregationPipeline(query, { createdAt: -1 }, 0, 1)
  ).exec();
  return data && data.length > 0 ? data[0] : null;
};
var ListNociceptionAssay = async (query, per_page, page_no, sort) => {
  const normalizedQuery = { ...query };
  if (normalizedQuery.id !== void 0 && !isNaN(Number(normalizedQuery.id))) {
    normalizedQuery.id = Number(normalizedQuery.id);
  }
  if (normalizedQuery.project_id !== void 0 && !isNaN(Number(normalizedQuery.project_id))) {
    normalizedQuery.project_id = Number(normalizedQuery.project_id);
  }
  if (Array.isArray(normalizedQuery.$or)) {
    normalizedQuery.$or = normalizedQuery.$or.map((condition) => {
      const cond = { ...condition };
      if (cond.id !== void 0 && !isNaN(Number(cond.id))) {
        cond.id = Number(cond.id);
      }
      if (cond.project_id !== void 0 && !isNaN(Number(cond.project_id))) {
        cond.project_id = Number(cond.project_id);
      }
      return cond;
    });
  }
  const total_record = await NociceptionAssay.countDocuments(normalizedQuery);
  if (per_page === -1) {
    const resp2 = await NociceptionAssay.aggregate(
      buildNociceptionAssayAggregationPipeline(query, sort, void 0, void 0, true)
    ).exec();
    const pagination2 = {
      per_page: total_record,
      page_no: 1,
      total_rows: total_record,
      total_pages: 1
    };
    return { resp: resp2, pagination: pagination2 };
  }
  const skip_record = (page_no - 1) * per_page;
  const resp = await NociceptionAssay.aggregate(
    buildNociceptionAssayAggregationPipeline(query, sort, skip_record, per_page, true)
  ).exec();
  const total_pages = Math.ceil(total_record / per_page);
  const pagination = {
    per_page,
    page_no,
    total_rows: total_record,
    total_pages
  };
  return { resp, pagination };
};
var UpsertNociceptionAssay = async (query, data) => {
  const normalizedQuery = { ...query };
  if (normalizedQuery.id !== void 0 && !isNaN(Number(normalizedQuery.id))) {
    normalizedQuery.id = Number(normalizedQuery.id);
  }
  if (normalizedQuery.project_id !== void 0 && !isNaN(Number(normalizedQuery.project_id))) {
    normalizedQuery.project_id = Number(normalizedQuery.project_id);
  }
  if (Array.isArray(normalizedQuery.$or)) {
    normalizedQuery.$or = normalizedQuery.$or.map((condition) => {
      const cond = { ...condition };
      if (cond.id !== void 0 && !isNaN(Number(cond.id))) {
        cond.id = Number(cond.id);
      }
      if (cond.project_id !== void 0 && !isNaN(Number(cond.project_id))) {
        cond.project_id = Number(cond.project_id);
      }
      return cond;
    });
  }
  const existing = await NociceptionAssay.findOne(normalizedQuery);
  if (!existing && (data.id == null || data.id === void 0)) {
    const latestDocument = await NociceptionAssay.findOne({}, {}, { sort: { id: -1 } });
    data.id = latestDocument ? latestDocument.id + 1 : 1;
  }
  return await NociceptionAssay.findOneAndUpdate(normalizedQuery, { $set: data }, { upsert: true, new: true });
};

// libs/shared-utils/src/lib/database/mongo_db/repository/adventitious_agents.ts
var buildAdventitiousAgentsAggregationPipeline = (query, sort, skip, limit, isList = false) => {
  const projectCollection = Project.collection.collectionName;
  const normalizedQuery = { ...query };
  if (normalizedQuery.id !== void 0 && !isNaN(Number(normalizedQuery.id))) {
    normalizedQuery.id = Number(normalizedQuery.id);
  }
  if (normalizedQuery.project_id !== void 0 && !isNaN(Number(normalizedQuery.project_id))) {
    normalizedQuery.project_id = Number(normalizedQuery.project_id);
  }
  const projectStage = {
    _id: 0,
    id: "$id",
    project_id: "$project_id",
    category: "$category",
    sample_id: "$sample_id",
    sample_type: "$sample_type",
    extraction_method: "$extraction_method",
    assay: "$assay",
    cutoff: "$cutoff",
    result: "$result",
    detected_targets: "$detected_targets",
    invalid_targets: "$invalid_targets",
    status: "$status",
    is_active: "$is_active",
    created_by_id: "$created_by_id",
    updated_by_id: "$updated_by_id",
    createdAt: "$createdAt",
    updatedAt: "$updatedAt",
    project: {
      $cond: {
        if: { $ifNull: ["$project_details", false] },
        then: {
          id: "$project_details.id",
          project_name: "$project_details.project_name",
          project_unique_id: "$project_details.project_unique_id",
          batch_no: "$project_details.batch_no",
          experimental_model: "$project_details.experimental_model",
          test_drug: "$project_details.test_drug",
          reference_drug: "$project_details.reference_drug",
          status: "$project_details.status",
          is_active: "$project_details.is_active"
        },
        else: null
      }
    }
  };
  if (!isList) {
    projectStage.targets = "$targets";
  }
  const pipeline = [
    { $match: normalizedQuery },
    {
      $lookup: {
        from: projectCollection,
        localField: "project_id",
        foreignField: "id",
        as: "project_details"
      }
    },
    {
      $unwind: {
        path: "$project_details",
        preserveNullAndEmptyArrays: true
      }
    },
    {
      $project: projectStage
    }
  ];
  if (sort && Object.keys(sort).length) {
    pipeline.push({ $sort: sort });
  }
  if (typeof skip === "number") {
    pipeline.push({ $skip: skip });
  }
  if (typeof limit === "number") {
    pipeline.push({ $limit: limit });
  }
  return pipeline;
};
var GetAdventitiousAgents = async (query) => {
  const data = await AdventitiousAgents.aggregate(
    buildAdventitiousAgentsAggregationPipeline(query, { createdAt: -1 }, 0, 1)
  ).exec();
  return data && data.length > 0 ? data[0] : null;
};
var ListAdventitiousAgents = async (query, per_page, page_no, sort) => {
  const normalizedQuery = { ...query };
  if (normalizedQuery.id !== void 0 && !isNaN(Number(normalizedQuery.id))) {
    normalizedQuery.id = Number(normalizedQuery.id);
  }
  if (normalizedQuery.project_id !== void 0 && !isNaN(Number(normalizedQuery.project_id))) {
    normalizedQuery.project_id = Number(normalizedQuery.project_id);
  }
  const total_record = await AdventitiousAgents.countDocuments(normalizedQuery);
  if (per_page === -1) {
    const resp2 = await AdventitiousAgents.aggregate(
      buildAdventitiousAgentsAggregationPipeline(query, sort, void 0, void 0, true)
    ).exec();
    const pagination2 = {
      per_page: total_record,
      page_no: 1,
      total_rows: total_record,
      total_pages: 1
    };
    return { resp: resp2, pagination: pagination2 };
  }
  const skip_record = (page_no - 1) * per_page;
  const resp = await AdventitiousAgents.aggregate(
    buildAdventitiousAgentsAggregationPipeline(query, sort, skip_record, per_page, true)
  ).exec();
  const total_pages = Math.ceil(total_record / per_page);
  const pagination = {
    per_page,
    page_no,
    total_rows: total_record,
    total_pages
  };
  return { resp, pagination };
};

// libs/shared-utils/src/lib/database/mongo_db/repository/wound_healing.ts
var normalizeQuery = (query) => {
  const normalized = { ...query };
  if (normalized.id !== void 0 && !isNaN(Number(normalized.id))) {
    normalized.id = Number(normalized.id);
  }
  if (normalized.project_id !== void 0 && !isNaN(Number(normalized.project_id))) {
    normalized.project_id = Number(normalized.project_id);
  }
  if (Array.isArray(normalized.$or)) {
    normalized.$or = normalized.$or.map((cond) => {
      const c = { ...cond };
      if (c.id !== void 0 && !isNaN(Number(c.id))) {
        c.id = Number(c.id);
      }
      if (c.project_id !== void 0 && !isNaN(Number(c.project_id))) {
        c.project_id = Number(c.project_id);
      }
      return c;
    });
  }
  if (Array.isArray(normalized.$and)) {
    normalized.$and = normalized.$and.map((cond) => {
      const c = { ...cond };
      if (c.id !== void 0 && !isNaN(Number(c.id))) {
        c.id = Number(c.id);
      }
      if (c.project_id !== void 0 && !isNaN(Number(c.project_id))) {
        c.project_id = Number(c.project_id);
      }
      return c;
    });
  }
  return normalized;
};
var buildWoundHealingAggregationPipeline = (query, sort, skip, limit, excludeHeavyFields = false) => {
  const projectCollection = Project.collection.collectionName;
  const normalizedQuery = normalizeQuery(query);
  const projectStage = {
    _id: 0,
    id: "$id",
    project_id: "$project_id",
    category: "$category",
    analysis_type: "$analysis_type",
    patient_id: "$patient_id",
    app_inputs: "$app_inputs",
    image_count: "$image_count",
    status: "$status",
    is_active: "$is_active",
    created_by_id: "$created_by_id",
    updated_by_id: "$updated_by_id",
    createdAt: "$createdAt",
    updatedAt: "$updatedAt",
    project: {
      $cond: {
        if: { $ifNull: ["$project_details", false] },
        then: {
          id: "$project_details.id",
          project_name: "$project_details.project_name",
          project_unique_id: "$project_details.project_unique_id",
          batch_no: "$project_details.batch_no",
          experimental_model: "$project_details.experimental_model",
          test_drug: "$project_details.test_drug",
          reference_drug: "$project_details.reference_drug",
          status: "$project_details.status",
          is_active: "$project_details.is_active"
        },
        else: null
      }
    }
  };
  if (!excludeHeavyFields) {
    projectStage.calculation_method = "$calculation_method";
    projectStage.images = "$images";
    projectStage.results = "$results";
    projectStage.graphs = "$graphs";
    projectStage.detected_wound_images = "$detected_wound_images";
    projectStage.output_images = "$output_images";
  }
  const pipeline = [
    { $match: normalizedQuery },
    {
      $lookup: {
        from: projectCollection,
        localField: "project_id",
        foreignField: "id",
        as: "project_details"
      }
    },
    {
      $unwind: {
        path: "$project_details",
        preserveNullAndEmptyArrays: true
      }
    },
    {
      $project: projectStage
    }
  ];
  if (sort && Object.keys(sort).length) {
    pipeline.push({ $sort: sort });
  }
  if (typeof skip === "number" && skip > 0) {
    pipeline.push({ $skip: skip });
  }
  if (typeof limit === "number" && limit > 0) {
    pipeline.push({ $limit: limit });
  }
  return pipeline;
};
var GetWoundHealing = async (query) => {
  const data = await WoundHealing.aggregate(
    buildWoundHealingAggregationPipeline(query, { createdAt: -1 }, 0, 1)
  ).exec();
  return data && data.length > 0 ? data[0] : null;
};
var ListWoundHealing = async (query, per_page, page_no, sort) => {
  const normalizedQuery = normalizeQuery(query);
  const total_record = await WoundHealing.countDocuments(normalizedQuery);
  if (per_page === -1) {
    const resp2 = await WoundHealing.aggregate(
      buildWoundHealingAggregationPipeline(query, sort, void 0, void 0, true)
    ).exec();
    const pagination2 = {
      per_page: total_record,
      page_no: 1,
      total_rows: total_record,
      total_pages: 1
    };
    return { resp: resp2, pagination: pagination2 };
  }
  const skip_record = (page_no - 1) * per_page;
  const resp = await WoundHealing.aggregate(
    buildWoundHealingAggregationPipeline(query, sort, skip_record, per_page, true)
  ).exec();
  const total_pages = Math.ceil(total_record / per_page);
  const pagination = {
    per_page,
    page_no,
    total_rows: total_record,
    total_pages
  };
  return { resp, pagination };
};
var UpsertWoundHealing = async (query, data) => {
  const normalizedQuery = normalizeQuery(query);
  const existing = await WoundHealing.findOne(normalizedQuery);
  if (!existing && data.id == null) {
    const latestDoc = await WoundHealing.findOne({}, {}, { sort: { id: -1 } });
    data.id = latestDoc?.id ? latestDoc.id + 1 : 1;
  }
  return await WoundHealing.findOneAndUpdate(normalizedQuery, data, {
    upsert: true,
    new: true,
    setDefaultsOnInsert: true
  });
};

// libs/shared-utils/src/lib/database/mongo_db/repository/hypersensitivity.ts
var normalizeQuery2 = (query) => {
  const normalized = { ...query };
  if (normalized.id !== void 0 && !isNaN(Number(normalized.id))) {
    normalized.id = Number(normalized.id);
  }
  if (normalized.project_id !== void 0 && !isNaN(Number(normalized.project_id))) {
    normalized.project_id = Number(normalized.project_id);
  }
  if (Array.isArray(normalized.$or)) {
    normalized.$or = normalized.$or.map((cond) => {
      const normalizedCond = { ...cond };
      if (normalizedCond.id !== void 0 && !isNaN(Number(normalizedCond.id))) {
        normalizedCond.id = Number(normalizedCond.id);
      }
      if (normalizedCond.project_id !== void 0 && !isNaN(Number(normalizedCond.project_id))) {
        normalizedCond.project_id = Number(normalizedCond.project_id);
      }
      return normalizedCond;
    });
  }
  if (Array.isArray(normalized.$and)) {
    normalized.$and = normalized.$and.map((cond) => {
      const normalizedCond = { ...cond };
      if (normalizedCond.id !== void 0 && !isNaN(Number(normalizedCond.id))) {
        normalizedCond.id = Number(normalizedCond.id);
      }
      if (normalizedCond.project_id !== void 0 && !isNaN(Number(normalizedCond.project_id))) {
        normalizedCond.project_id = Number(normalizedCond.project_id);
      }
      return normalizedCond;
    });
  }
  return normalized;
};
var buildHypersensitivityAggregationPipeline = (query, sort, skip, limit, excludeHeavyFields = false) => {
  const projectCollection = Project.collection.collectionName;
  const normalizedQuery = normalizeQuery2(query);
  const projectStage = {
    _id: 0,
    id: "$id",
    project_id: "$project_id",
    category: "$category",
    drug_name: "$drug_name",
    batch_no: "$batch_no",
    analysis_types: "$analysis_types",
    input_images_received: "$input_images_received",
    errors: "$errors",
    cd25_file: "$cd25_file",
    ifngamma_file: "$ifngamma_file",
    status: "$status",
    is_active: "$is_active",
    created_by_id: "$created_by_id",
    updated_by_id: "$updated_by_id",
    createdAt: "$createdAt",
    updatedAt: "$updatedAt",
    project: {
      $cond: {
        if: { $ifNull: ["$project_details", false] },
        then: {
          id: "$project_details.id",
          project_name: "$project_details.project_name",
          project_unique_id: "$project_details.project_unique_id",
          batch_no: "$project_details.batch_no",
          experimental_model: "$project_details.experimental_model",
          test_drug: "$project_details.test_drug",
          reference_drug: "$project_details.reference_drug",
          status: "$project_details.status",
          is_active: "$project_details.is_active"
        },
        else: null
      }
    }
  };
  if (!excludeHeavyFields) {
    projectStage.results = "$results";
    projectStage.graphs = "$graphs";
  }
  const pipeline = [
    { $match: normalizedQuery },
    {
      $lookup: {
        from: projectCollection,
        localField: "project_id",
        foreignField: "id",
        as: "project_details"
      }
    },
    {
      $unwind: {
        path: "$project_details",
        preserveNullAndEmptyArrays: true
      }
    },
    {
      $project: projectStage
    }
  ];
  if (sort && Object.keys(sort).length) {
    pipeline.push({ $sort: sort });
  }
  if (typeof skip === "number") {
    pipeline.push({ $skip: skip });
  }
  if (typeof limit === "number") {
    pipeline.push({ $limit: limit });
  }
  return pipeline;
};
var GetHypersensitivity = async (query) => {
  const data = await Hypersensitivity.aggregate(
    buildHypersensitivityAggregationPipeline(query, { createdAt: -1 }, 0, 1)
  ).exec();
  return data && data.length > 0 ? data[0] : null;
};
var ListHypersensitivity = async (query, per_page, page_no, sort) => {
  const normalizedQuery = normalizeQuery2(query);
  const total_record = await Hypersensitivity.countDocuments(normalizedQuery);
  if (per_page === -1) {
    const resp2 = await Hypersensitivity.aggregate(
      buildHypersensitivityAggregationPipeline(query, sort, void 0, void 0, true)
    ).exec();
    const pagination2 = {
      per_page: total_record,
      page_no: 1,
      total_rows: total_record,
      total_pages: 1
    };
    return { resp: resp2, pagination: pagination2 };
  }
  const skip_record = (page_no - 1) * per_page;
  const resp = await Hypersensitivity.aggregate(
    buildHypersensitivityAggregationPipeline(query, sort, skip_record, per_page, true)
  ).exec();
  const total_pages = Math.ceil(total_record / per_page);
  const pagination = {
    per_page,
    page_no,
    total_rows: total_record,
    total_pages
  };
  return { resp, pagination };
};
var UpsertHypersensitivity = async (query, data) => {
  const normalizedQuery = normalizeQuery2(query);
  let existing = await Hypersensitivity.findOne(normalizedQuery);
  if (!existing) {
    if (data.id == null) {
      const latestDoc = await Hypersensitivity.findOne({}, {}, { sort: { id: -1 } });
      data.id = latestDoc?.id ? latestDoc.id + 1 : 1;
    }
  }
  return await Hypersensitivity.findOneAndUpdate(normalizedQuery, data, {
    upsert: true,
    new: true,
    setDefaultsOnInsert: true
  });
};

// libs/shared-utils/src/lib/database/mongo_db/repository/induced_inflammation.ts
var buildInducedInflammationAggregationPipeline = (query, sort, skip, limit) => {
  const projectCollection = Project.collection.collectionName;
  const normalizedQuery = { ...query };
  if (normalizedQuery.id !== void 0 && !isNaN(Number(normalizedQuery.id))) {
    normalizedQuery.id = Number(normalizedQuery.id);
  }
  if (normalizedQuery.project_id !== void 0 && !isNaN(Number(normalizedQuery.project_id))) {
    normalizedQuery.project_id = Number(normalizedQuery.project_id);
  }
  const pipeline = [
    { $match: normalizedQuery },
    {
      $lookup: {
        from: projectCollection,
        localField: "project_id",
        foreignField: "id",
        as: "project_details"
      }
    },
    {
      $unwind: {
        path: "$project_details",
        preserveNullAndEmptyArrays: true
      }
    },
    {
      $project: {
        _id: 0,
        id: "$id",
        project_id: "$project_id",
        category: "$category",
        drug_name: "$drug_name",
        batch_no: "$batch_no",
        marker: "$marker",
        dilution_factor: "$dilution_factor",
        subtract_blank: "$subtract_blank",
        method: "$method",
        test_drug_group: "$test_drug_group",
        reference_drug_group: "$reference_drug_group",
        available_sample_groups: "$available_sample_groups",
        warnings: "$warnings",
        blank: "$blank",
        n_blank: "$n_blank",
        relative_potency: "$relative_potency",
        standard_curve: "$standard_curve",
        potency_curve: "$potency_curve",
        samples: "$samples",
        graphs: "$graphs",
        exports: "$exports",
        uploaded_file: "$uploaded_file",
        meta: "$meta",
        message: "$message",
        success: "$success",
        status: "$status",
        is_active: "$is_active",
        created_by_id: "$created_by_id",
        updated_by_id: "$updated_by_id",
        createdAt: "$createdAt",
        updatedAt: "$updatedAt",
        project: {
          $cond: {
            if: { $ifNull: ["$project_details", false] },
            then: {
              id: "$project_details.id",
              project_name: "$project_details.project_name",
              project_unique_id: "$project_details.project_unique_id",
              batch_no: "$project_details.batch_no",
              experimental_model: "$project_details.experimental_model",
              test_drug: "$project_details.test_drug",
              reference_drug: "$project_details.reference_drug",
              status: "$project_details.status",
              is_active: "$project_details.is_active"
            },
            else: null
          }
        }
      }
    }
  ];
  if (sort && Object.keys(sort).length) {
    pipeline.push({ $sort: sort });
  }
  if (typeof skip === "number") {
    pipeline.push({ $skip: skip });
  }
  if (typeof limit === "number") {
    pipeline.push({ $limit: limit });
  }
  return pipeline;
};
var GetInducedInflammation = async (query) => {
  const data = await InducedInflammation.aggregate(
    buildInducedInflammationAggregationPipeline(query, { createdAt: -1 }, 0, 1)
  ).exec();
  return data && data.length > 0 ? data[0] : null;
};
var ListInducedInflammation = async (query, per_page, page_no, sort) => {
  const normalizedQuery = { ...query };
  if (normalizedQuery.id !== void 0 && !isNaN(Number(normalizedQuery.id))) {
    normalizedQuery.id = Number(normalizedQuery.id);
  }
  if (normalizedQuery.project_id !== void 0 && !isNaN(Number(normalizedQuery.project_id))) {
    normalizedQuery.project_id = Number(normalizedQuery.project_id);
  }
  const total_record = await InducedInflammation.countDocuments(normalizedQuery);
  if (per_page === -1) {
    const resp2 = await InducedInflammation.aggregate(
      buildInducedInflammationAggregationPipeline(query, sort)
    ).exec();
    const pagination2 = {
      per_page: total_record,
      page_no: 1,
      total_rows: total_record,
      total_pages: 1
    };
    return { resp: resp2, pagination: pagination2 };
  }
  const skip_record = (page_no - 1) * per_page;
  const resp = await InducedInflammation.aggregate(
    buildInducedInflammationAggregationPipeline(query, sort, skip_record, per_page)
  ).exec();
  const total_pages = Math.ceil(total_record / per_page);
  const pagination = {
    per_page,
    page_no,
    total_rows: total_record,
    total_pages
  };
  return { resp, pagination };
};

// libs/shared-utils/src/lib/database/mongo_db/repository/mycoplasma_testing.ts
var buildMycoplasmaTestingAggregationPipeline = (query, sort, skip, limit, isList = false) => {
  const projectCollection = Project.collection.collectionName;
  const normalizedQuery = { ...query };
  if (normalizedQuery.id !== void 0 && !isNaN(Number(normalizedQuery.id))) {
    normalizedQuery.id = Number(normalizedQuery.id);
  }
  if (normalizedQuery.project_id !== void 0 && !isNaN(Number(normalizedQuery.project_id))) {
    normalizedQuery.project_id = Number(normalizedQuery.project_id);
  }
  const projectStage = {
    _id: 0,
    id: "$id",
    project_id: "$project_id",
    category: "$category",
    sample_id: "$sample_id",
    result: "$result",
    internal_control_ct: "$internal_control_ct",
    extraction_blank: "$extraction_blank",
    warnings: "$warnings",
    status: "$status",
    is_active: "$is_active",
    created_by_id: "$created_by_id",
    updated_by_id: "$updated_by_id",
    createdAt: "$createdAt",
    updatedAt: "$updatedAt",
    project: {
      $cond: {
        if: { $ifNull: ["$project_details", false] },
        then: {
          id: "$project_details.id",
          project_name: "$project_details.project_name",
          project_unique_id: "$project_details.project_unique_id",
          batch_no: "$project_details.batch_no",
          experimental_model: "$project_details.experimental_model",
          test_drug: "$project_details.test_drug",
          reference_drug: "$project_details.reference_drug",
          status: "$project_details.status",
          is_active: "$project_details.is_active"
        },
        else: null
      }
    }
  };
  if (!isList) {
    projectStage.replicates = "$replicates";
  }
  const pipeline = [
    { $match: normalizedQuery },
    {
      $lookup: {
        from: projectCollection,
        localField: "project_id",
        foreignField: "id",
        as: "project_details"
      }
    },
    {
      $unwind: {
        path: "$project_details",
        preserveNullAndEmptyArrays: true
      }
    },
    {
      $project: projectStage
    }
  ];
  if (sort && Object.keys(sort).length) {
    pipeline.push({ $sort: sort });
  }
  if (typeof skip === "number") {
    pipeline.push({ $skip: skip });
  }
  if (typeof limit === "number") {
    pipeline.push({ $limit: limit });
  }
  return pipeline;
};
var GetMycoplasmaTesting = async (query) => {
  const data = await MycoplasmaTesting.aggregate(
    buildMycoplasmaTestingAggregationPipeline(query, { createdAt: -1 }, 0, 1)
  ).exec();
  return data && data.length > 0 ? data[0] : null;
};
var ListMycoplasmaTesting = async (query, per_page, page_no, sort) => {
  const normalizedQuery = { ...query };
  if (normalizedQuery.id !== void 0 && !isNaN(Number(normalizedQuery.id))) {
    normalizedQuery.id = Number(normalizedQuery.id);
  }
  if (normalizedQuery.project_id !== void 0 && !isNaN(Number(normalizedQuery.project_id))) {
    normalizedQuery.project_id = Number(normalizedQuery.project_id);
  }
  const total_record = await MycoplasmaTesting.countDocuments(normalizedQuery);
  if (per_page === -1) {
    const resp2 = await MycoplasmaTesting.aggregate(
      buildMycoplasmaTestingAggregationPipeline(query, sort, void 0, void 0, true)
    ).exec();
    const pagination2 = {
      per_page: total_record,
      page_no: 1,
      total_rows: total_record,
      total_pages: 1
    };
    return { resp: resp2, pagination: pagination2 };
  }
  const skip_record = (page_no - 1) * per_page;
  const resp = await MycoplasmaTesting.aggregate(
    buildMycoplasmaTestingAggregationPipeline(query, sort, skip_record, per_page, true)
  ).exec();
  const total_pages = Math.ceil(total_record / per_page);
  const pagination = {
    per_page,
    page_no,
    total_rows: total_record,
    total_pages
  };
  return { resp, pagination };
};

// libs/shared-utils/src/lib/database/mongo_db/repository/barrier_integrity.ts
var buildBarrierIntegrityAggregationPipeline = (query, sort, skip, limit, isList = false) => {
  const projectCollection = Project.collection.collectionName;
  const normalizedQuery = { ...query };
  if (normalizedQuery.id !== void 0 && !isNaN(Number(normalizedQuery.id))) {
    normalizedQuery.id = Number(normalizedQuery.id);
  }
  if (normalizedQuery.project_id !== void 0 && !isNaN(Number(normalizedQuery.project_id))) {
    normalizedQuery.project_id = Number(normalizedQuery.project_id);
  }
  if (Array.isArray(normalizedQuery.$or)) {
    normalizedQuery.$or = normalizedQuery.$or.map((condition) => {
      const cond = { ...condition };
      if (cond.id !== void 0 && !isNaN(Number(cond.id))) {
        cond.id = Number(cond.id);
      }
      if (cond.project_id !== void 0 && !isNaN(Number(cond.project_id))) {
        cond.project_id = Number(cond.project_id);
      }
      return cond;
    });
  }
  const projectStage = {
    _id: 0,
    id: "$id",
    project_id: "$project_id",
    category: "$category",
    groups: "$groups",
    status: "$status",
    is_active: "$is_active",
    created_by_id: "$created_by_id",
    updated_by_id: "$updated_by_id",
    createdAt: "$createdAt",
    updatedAt: "$updatedAt",
    project: {
      $cond: {
        if: { $ifNull: ["$project_details", false] },
        then: {
          id: "$project_details.id",
          project_name: "$project_details.project_name",
          project_unique_id: "$project_details.project_unique_id",
          batch_no: "$project_details.batch_no",
          experimental_model: "$project_details.experimental_model",
          test_drug: "$project_details.test_drug",
          reference_drug: "$project_details.reference_drug",
          status: "$project_details.status",
          is_active: "$project_details.is_active"
        },
        else: null
      }
    }
  };
  if (!isList) {
    projectStage.input_payload = "$input_payload";
    projectStage.calculation_method = "$calculation_method";
    projectStage.membrane_area = "$membrane_area";
    projectStage.blank_resistance = "$blank_resistance";
    projectStage.group_types = "$group_types";
    projectStage.raw_resistance = "$raw_resistance";
    projectStage.sample_minus_blank = "$sample_minus_blank";
    projectStage.teer_values = "$teer_values";
    projectStage.results = "$results";
    projectStage.graphs = "$graphs";
  }
  const pipeline = [
    { $match: normalizedQuery },
    {
      $lookup: {
        from: projectCollection,
        localField: "project_id",
        foreignField: "id",
        as: "project_details"
      }
    },
    {
      $unwind: {
        path: "$project_details",
        preserveNullAndEmptyArrays: true
      }
    },
    {
      $project: projectStage
    }
  ];
  if (sort && Object.keys(sort).length > 0) {
    pipeline.push({ $sort: sort });
  }
  if (typeof skip === "number" && skip > 0) {
    pipeline.push({ $skip: skip });
  }
  if (typeof limit === "number" && limit > 0) {
    pipeline.push({ $limit: limit });
  }
  return pipeline;
};
var GetBarrierIntegrity = async (query) => {
  const pipeline = buildBarrierIntegrityAggregationPipeline(query, { createdAt: -1 }, 0, 1);
  const results = await BarrierIntegrity.aggregate(pipeline).exec();
  return results && results.length > 0 ? results[0] : null;
};
var ListBarrierIntegrity = async (query, per_page, page_no, sort) => {
  const normalizedQuery = { ...query };
  if (normalizedQuery.id !== void 0 && !isNaN(Number(normalizedQuery.id))) {
    normalizedQuery.id = Number(normalizedQuery.id);
  }
  if (normalizedQuery.project_id !== void 0 && !isNaN(Number(normalizedQuery.project_id))) {
    normalizedQuery.project_id = Number(normalizedQuery.project_id);
  }
  if (Array.isArray(normalizedQuery.$or)) {
    normalizedQuery.$or = normalizedQuery.$or.map((condition) => {
      const cond = { ...condition };
      if (cond.id !== void 0 && !isNaN(Number(cond.id))) {
        cond.id = Number(cond.id);
      }
      if (cond.project_id !== void 0 && !isNaN(Number(cond.project_id))) {
        cond.project_id = Number(cond.project_id);
      }
      return cond;
    });
  }
  const total_record = await BarrierIntegrity.countDocuments(normalizedQuery);
  if (per_page === -1) {
    const resp2 = await BarrierIntegrity.aggregate(
      buildBarrierIntegrityAggregationPipeline(query, sort, void 0, void 0, true)
    ).exec();
    const pagination2 = {
      per_page: total_record,
      page_no: 1,
      total_rows: total_record,
      total_pages: 1
    };
    return { resp: resp2, pagination: pagination2 };
  }
  const skip_record = (page_no - 1) * per_page;
  const resp = await BarrierIntegrity.aggregate(
    buildBarrierIntegrityAggregationPipeline(query, sort, skip_record, per_page, true)
  ).exec();
  const total_pages = Math.ceil(total_record / per_page);
  const pagination = {
    per_page,
    page_no,
    total_rows: total_record,
    total_pages
  };
  return { resp, pagination };
};
var UpsertBarrierIntegrity = async (query, data) => {
  const normalizedQuery = { ...query };
  if (normalizedQuery.id !== void 0 && !isNaN(Number(normalizedQuery.id))) {
    normalizedQuery.id = Number(normalizedQuery.id);
  }
  if (normalizedQuery.project_id !== void 0 && !isNaN(Number(normalizedQuery.project_id))) {
    normalizedQuery.project_id = Number(normalizedQuery.project_id);
  }
  if (Array.isArray(normalizedQuery.$or)) {
    normalizedQuery.$or = normalizedQuery.$or.map((condition) => {
      const cond = { ...condition };
      if (cond.id !== void 0 && !isNaN(Number(cond.id))) {
        cond.id = Number(cond.id);
      }
      if (cond.project_id !== void 0 && !isNaN(Number(cond.project_id))) {
        cond.project_id = Number(cond.project_id);
      }
      return cond;
    });
  }
  const existing = await BarrierIntegrity.findOne(normalizedQuery);
  if (!existing && (data.id == null || data.id === void 0)) {
    const latestDocument = await BarrierIntegrity.findOne({}, {}, { sort: { id: -1 } });
    data.id = latestDocument ? latestDocument.id + 1 : 1;
  }
  return await BarrierIntegrity.findOneAndUpdate(normalizedQuery, { $set: data }, { upsert: true, new: true });
};

// libs/shared-utils/src/lib/database/mongo_db/repository/file_upload.ts
var buildFileUploadAggregationPipeline = (query, sort, skip, limit) => {
  const projectCollection = Project.collection.collectionName;
  const normalizedQuery = { ...query };
  if (normalizedQuery.id !== void 0 && !isNaN(Number(normalizedQuery.id))) {
    normalizedQuery.id = Number(normalizedQuery.id);
  }
  if (normalizedQuery.project_id !== void 0 && !isNaN(Number(normalizedQuery.project_id))) {
    normalizedQuery.project_id = Number(normalizedQuery.project_id);
  }
  if (Array.isArray(normalizedQuery.$or)) {
    normalizedQuery.$or = normalizedQuery.$or.map((condition) => {
      const cond = { ...condition };
      if (cond.id !== void 0 && !isNaN(Number(cond.id))) cond.id = Number(cond.id);
      if (cond.project_id !== void 0 && !isNaN(Number(cond.project_id))) cond.project_id = Number(cond.project_id);
      return cond;
    });
  }
  const pipeline = [
    { $match: normalizedQuery },
    {
      $lookup: {
        from: projectCollection,
        localField: "project_id",
        foreignField: "id",
        as: "project_details"
      }
    },
    {
      $unwind: {
        path: "$project_details",
        preserveNullAndEmptyArrays: true
      }
    },
    {
      $project: {
        _id: 0,
        id: "$id",
        project_id: "$project_id",
        category: "$category",
        sub_category: "$sub_category",
        filename: "$filename",
        file_type: "$file_type",
        mime_type: "$mime_type",
        object_key: "$object_key",
        file_url: "$file_url",
        expires_in: "$expires_in",
        size: "$size",
        created_at: "$created_at",
        expires_at: "$expires_at",
        status: "$status",
        is_active: "$is_active",
        metadata: "$metadata",
        created_by_id: "$created_by_id",
        updated_by_id: "$updated_by_id",
        createdAt: "$createdAt",
        updatedAt: "$updatedAt",
        project: {
          $cond: {
            if: { $ifNull: ["$project_details", false] },
            then: {
              id: "$project_details.id",
              project_name: "$project_details.project_name",
              project_unique_id: "$project_details.project_unique_id",
              batch_no: "$project_details.batch_no",
              experimental_model: "$project_details.experimental_model",
              test_drug: "$project_details.test_drug",
              reference_drug: "$project_details.reference_drug",
              status: "$project_details.status",
              is_active: "$project_details.is_active"
            },
            else: null
          }
        }
      }
    }
  ];
  if (sort && Object.keys(sort).length) {
    pipeline.push({ $sort: sort });
  }
  if (typeof skip === "number") {
    pipeline.push({ $skip: skip });
  }
  if (typeof limit === "number") {
    pipeline.push({ $limit: limit });
  }
  return pipeline;
};
var CreateFileUpload = async (data) => {
  if (!data.id) {
    const latestDocument = await FileUpload.findOne({}, {}, { sort: { id: -1 } });
    data.id = latestDocument && latestDocument.id ? latestDocument.id + 1 : 1;
  }
  if (!data.created_at) {
    data.created_at = /* @__PURE__ */ new Date();
  } else if (typeof data.created_at === "string" || typeof data.created_at === "number") {
    data.created_at = new Date(data.created_at);
  }
  if (!data.file_type) {
    data.file_type = detectFileType(data.filename, data.mime_type);
  }
  const expiresInSeconds = data.expires_in !== void 0 && !isNaN(Number(data.expires_in)) ? Number(data.expires_in) : 2592e3;
  data.expires_in = expiresInSeconds;
  if (!data.expires_at) {
    data.expires_at = new Date(data.created_at.getTime() + expiresInSeconds * 1e3);
  } else if (typeof data.expires_at === "string" || typeof data.expires_at === "number") {
    data.expires_at = new Date(data.expires_at);
  }
  if (data.project_id !== void 0 && !isNaN(Number(data.project_id))) {
    data.project_id = Number(data.project_id);
  }
  if (!data.category) {
    data.category = "general";
  }
  return await FileUpload.create(data);
};
var BulkCreateFileUpload = async (dataArray) => {
  if (!Array.isArray(dataArray) || dataArray.length === 0) {
    return [];
  }
  const latestDocument = await FileUpload.findOne({}, {}, { sort: { id: -1 } });
  let startId = latestDocument && latestDocument.id ? latestDocument.id + 1 : 1;
  const docsToInsert = dataArray.map((item) => {
    const doc = { ...item };
    if (doc.id == null || isNaN(Number(doc.id))) {
      doc.id = startId++;
    }
    if (!doc.created_at) {
      doc.created_at = /* @__PURE__ */ new Date();
    } else if (typeof doc.created_at === "string" || typeof doc.created_at === "number") {
      doc.created_at = new Date(doc.created_at);
    }
    if (!doc.file_type) {
      doc.file_type = detectFileType(doc.filename, doc.mime_type);
    }
    const expiresInSeconds = doc.expires_in !== void 0 && !isNaN(Number(doc.expires_in)) ? Number(doc.expires_in) : 2592e3;
    doc.expires_in = expiresInSeconds;
    if (!doc.expires_at) {
      doc.expires_at = new Date(doc.created_at.getTime() + expiresInSeconds * 1e3);
    } else if (typeof doc.expires_at === "string" || typeof doc.expires_at === "number") {
      doc.expires_at = new Date(doc.expires_at);
    }
    if (doc.project_id !== void 0 && !isNaN(Number(doc.project_id))) {
      doc.project_id = Number(doc.project_id);
    }
    if (!doc.category) {
      doc.category = "general";
    }
    doc.is_active = doc.is_active !== void 0 ? doc.is_active : true;
    doc.status = doc.status || "active";
    return doc;
  });
  return await FileUpload.insertMany(docsToInsert);
};
var UpdateFileUpload = async (query, data) => {
  const updateData = { ...data };
  if (updateData.expires_in !== void 0 && updateData.created_at && !updateData.expires_at) {
    const createdAtDate = new Date(updateData.created_at);
    updateData.expires_at = new Date(createdAtDate.getTime() + Number(updateData.expires_in) * 1e3);
  }
  return await FileUpload.findOneAndUpdate(query, updateData, { new: true });
};
var DeleteFileUpload = async (query) => {
  return await FileUpload.deleteOne(query);
};
var GetFileUpload = async (query) => {
  const data = await FileUpload.aggregate(
    buildFileUploadAggregationPipeline(query, { createdAt: -1 }, 0, 1)
  ).exec();
  return data && data.length > 0 ? data[0] : null;
};
var ListFileUpload = async (query, per_page, page_no, sort) => {
  const normalizedQuery = { ...query };
  if (normalizedQuery.id !== void 0 && !isNaN(Number(normalizedQuery.id))) {
    normalizedQuery.id = Number(normalizedQuery.id);
  }
  if (normalizedQuery.project_id !== void 0 && !isNaN(Number(normalizedQuery.project_id))) {
    normalizedQuery.project_id = Number(normalizedQuery.project_id);
  }
  if (Array.isArray(normalizedQuery.$or)) {
    normalizedQuery.$or = normalizedQuery.$or.map((condition) => {
      const cond = { ...condition };
      if (cond.id !== void 0 && !isNaN(Number(cond.id))) cond.id = Number(cond.id);
      if (cond.project_id !== void 0 && !isNaN(Number(cond.project_id))) cond.project_id = Number(cond.project_id);
      return cond;
    });
  }
  const total_record = await FileUpload.countDocuments(normalizedQuery);
  if (per_page === -1) {
    const resp2 = await FileUpload.aggregate(
      buildFileUploadAggregationPipeline(normalizedQuery, sort)
    ).exec();
    const pagination2 = {
      per_page: total_record,
      page_no: 1,
      total_rows: total_record,
      total_pages: 1
    };
    return { resp: resp2, pagination: pagination2 };
  }
  const skip_record = (page_no - 1) * per_page;
  const resp = await FileUpload.aggregate(
    buildFileUploadAggregationPipeline(normalizedQuery, sort, skip_record, per_page)
  ).exec();
  const total_pages = Math.ceil(total_record / per_page);
  const pagination = {
    per_page,
    page_no,
    total_rows: total_record,
    total_pages
  };
  return { resp, pagination };
};
var UpsertFileUpload = async (query, data) => {
  const normalizedQuery = { ...query };
  if (normalizedQuery.id !== void 0 && !isNaN(Number(normalizedQuery.id))) {
    normalizedQuery.id = Number(normalizedQuery.id);
  }
  if (normalizedQuery.project_id !== void 0 && !isNaN(Number(normalizedQuery.project_id))) {
    normalizedQuery.project_id = Number(normalizedQuery.project_id);
  }
  const existing = await FileUpload.findOne(normalizedQuery);
  if (!existing && (data.id == null || data.id === void 0)) {
    const latestDocument = await FileUpload.findOne({}, {}, { sort: { id: -1 } });
    data.id = latestDocument && latestDocument.id ? latestDocument.id + 1 : 1;
  }
  if (!data.created_at) {
    data.created_at = existing?.created_at || /* @__PURE__ */ new Date();
  }
  if (!data.file_type) {
    data.file_type = detectFileType(data.filename, data.mime_type);
  }
  const expiresInSeconds = data.expires_in !== void 0 ? Number(data.expires_in) : existing?.expires_in || 2592e3;
  if (!data.expires_at) {
    data.expires_at = new Date(new Date(data.created_at).getTime() + expiresInSeconds * 1e3);
  }
  return await FileUpload.findOneAndUpdate(normalizedQuery, { $set: data }, { upsert: true, new: true });
};

// libs/shared-utils/src/lib/database/mongo_db/repository/user.ts
var CreateUser = async (data) => {
  if (!data.id) {
    const latestDocument = await User.findOne({}, {}, { sort: { id: -1 } });
    data.id = latestDocument && latestDocument.id ? latestDocument.id + 1 : 1;
  }
  if (data.is_active === void 0) {
    data.is_active = true;
  }
  return await createDocument(User, data);
};
var UpdateUser = async (query, data) => {
  const updateData = { ...data };
  delete updateData.id;
  delete updateData._id;
  return await updateDocument(User, query, updateData);
};
var DeleteUser = async (query) => {
  return await deleteDocument(User, query);
};
var GetUser = async (query, projection) => {
  return await getOne(User, query, projection);
};
var ListUsers = async (query, perPage = 20, pageNo = 1, sort = { createdAt: -1 }, projection) => {
  const resp = await listDocuments(User, query, perPage, pageNo, sort, projection);
  const pagination = await getPagination(User, query, perPage, pageNo);
  return { resp, pagination };
};
var GetPaginationForUser = async (query, perPage = 20, pageNo = 1) => {
  return await getPagination(User, query, perPage, pageNo);
};
var UpsertUser = async (query, data) => {
  const updateData = { ...data };
  if (!updateData.id) {
    const existing = await User.findOne(query);
    if (!existing) {
      const latestDocument = await User.findOne({}, {}, { sort: { id: -1 } });
      updateData.id = latestDocument && latestDocument.id ? latestDocument.id + 1 : 1;
    }
  }
  return await upsertDocument(User, query, updateData);
};

// apps/backend_service/src/controllers/project/service.ts
var ProjectService = class {
  async create(data) {
    try {
      return await createDocument(Project, data);
    } catch (err) {
      console.log("Error ====>>>", err);
      throw err;
    }
  }
  async upsert(query, data) {
    try {
      return await upsertDocument(Project, query, data);
    } catch (err) {
      console.log("Error ====>>>", err);
      throw err;
    }
  }
  async update(query, data) {
    try {
      return await updateDocument(Project, query, data);
    } catch (err) {
      console.log("Error ====>>>", err);
      throw err;
    }
  }
  async delete(query) {
    try {
      return await deleteDocument(Project, query);
    } catch (err) {
      console.log("Error ====>>>", err);
      throw err;
    }
  }
  async get(query) {
    try {
      return await getOne(Project, query);
    } catch (err) {
      console.log("Error ====>>>", err);
      throw err;
    }
  }
  async list(query, per_page, page_no, sort) {
    try {
      let pagination = await getPagination(Project, query, per_page, page_no);
      let projection = "-__v -_id";
      let resp = await listDocuments(Project, query, per_page, page_no, sort, projection);
      return { resp, pagination };
    } catch (err) {
      console.log("Error ====>>>", err);
      throw err;
    }
  }
  async assign(query, data) {
    try {
      await updateDocument(Project, query, data);
      return await getOne(Project, query);
    } catch (err) {
      console.log("Error ====>>>", err);
      throw err;
    }
  }
  async createNociceptionAssay(data) {
    try {
      const existing = await getOne(NociceptionAssay, { project_id: data.project_id });
      if (!existing) {
        return await createDocument(NociceptionAssay, data);
      }
      await updateDocument(NociceptionAssay, { project_id: data.project_id }, { is_active: true, updatedAt: /* @__PURE__ */ new Date() });
      return existing;
    } catch (err) {
      console.log("Error createNociceptionAssay ====>>>", err);
      throw err;
    }
  }
  async createGrowthFactorQuantification(data) {
    try {
      const existing = await getOne(GrowthFactorQuantification, { project_id: data.project_id });
      if (!existing) {
        return await createDocument(GrowthFactorQuantification, data);
      }
      await updateDocument(GrowthFactorQuantification, { project_id: data.project_id }, { is_active: true, updatedAt: /* @__PURE__ */ new Date() });
      return existing;
    } catch (err) {
      console.log("Error createGrowthFactorQuantification ====>>>", err);
      throw err;
    }
  }
  async createAdventitiousAgents(data) {
    try {
      const existing = await getOne(AdventitiousAgents, { project_id: data.project_id });
      if (!existing) {
        return await createDocument(AdventitiousAgents, data);
      }
      await updateDocument(AdventitiousAgents, { project_id: data.project_id }, { is_active: true, updatedAt: /* @__PURE__ */ new Date() });
      return existing;
    } catch (err) {
      console.log("Error createAdventitiousAgents ====>>>", err);
      throw err;
    }
  }
  async createInducedInflammation(data) {
    try {
      const existing = await getOne(InducedInflammation, { project_id: data.project_id });
      if (!existing) {
        return await createDocument(InducedInflammation, data);
      }
      await updateDocument(InducedInflammation, { project_id: data.project_id }, { is_active: true, updatedAt: /* @__PURE__ */ new Date() });
      return existing;
    } catch (err) {
      console.log("Error createInducedInflammation ====>>>", err);
      throw err;
    }
  }
  async createHypersensitivity(data) {
    try {
      const existing = await getOne(Hypersensitivity, { project_id: data.project_id });
      if (!existing) {
        return await createDocument(Hypersensitivity, data);
      }
      await updateDocument(Hypersensitivity, { project_id: data.project_id }, { is_active: true, updatedAt: /* @__PURE__ */ new Date() });
      return existing;
    } catch (err) {
      console.log("Error createHypersensitivity ====>>>", err);
      throw err;
    }
  }
  async createMycoplasmaTesting(data) {
    try {
      const existing = await getOne(MycoplasmaTesting, { project_id: data.project_id });
      if (!existing) {
        return await createDocument(MycoplasmaTesting, data);
      }
      await updateDocument(MycoplasmaTesting, { project_id: data.project_id }, { is_active: true, updatedAt: /* @__PURE__ */ new Date() });
      return existing;
    } catch (err) {
      console.log("Error createMycoplasmaTesting ====>>>", err);
      throw err;
    }
  }
  async createWoundHealing(data) {
    try {
      const existing = await getOne(WoundHealing, { project_id: data.project_id });
      if (!existing) {
        return await createDocument(WoundHealing, data);
      }
      await updateDocument(WoundHealing, { project_id: data.project_id }, { is_active: true, updatedAt: /* @__PURE__ */ new Date() });
      return existing;
    } catch (err) {
      console.log("Error createWoundHealing ====>>>", err);
      throw err;
    }
  }
  async createBarrierIntegrity(data) {
    try {
      const existing = await getOne(BarrierIntegrity, { project_id: data.project_id });
      if (!existing) {
        return await createDocument(BarrierIntegrity, data);
      }
      await updateDocument(BarrierIntegrity, { project_id: data.project_id }, { is_active: true, updatedAt: /* @__PURE__ */ new Date() });
      return existing;
    } catch (err) {
      console.log("Error createBarrierIntegrity ====>>>", err);
      throw err;
    }
  }
};
var service_default = ProjectService;

// apps/backend_service/src/controllers/project/handler.ts
var newService = new service_default();
var jsonWebToken = new JsonWebToken();
var normalizeStr = (val) => typeof val === "string" ? val.toLowerCase().replace(/[\s-_]+/g, "_").trim() : "";
var isMechanisticModule = (mod) => {
  const n = normalizeStr(mod);
  return n === "mechanistic_analysis" || n === "mechanistic" || n === "mech";
};
var isNociceptionSubmodule = (sub) => {
  const n = normalizeStr(sub);
  return n.includes("nociception") || n === "noci";
};
var isGrowthFactorSubmodule = (sub) => {
  const n = normalizeStr(sub);
  return n.includes("growth_factor") || n.includes("growth") || n.includes("vegf");
};
var isSafetyModule = (mod) => {
  const n = normalizeStr(mod);
  return n === "safety_assessment" || n === "safety" || n === "safe";
};
var isAdventitiousSubmodule = (sub) => {
  const n = normalizeStr(sub);
  return n.includes("adventitious") || n.includes("viral");
};
var isInducedInflammationSubmodule = (sub) => {
  const n = normalizeStr(sub);
  return n.includes("induced_inflammation") || n.includes("inflammation") || n.includes("inflam");
};
var isHypersensitivitySubmodule = (sub) => {
  const n = normalizeStr(sub);
  return n.includes("hypersensitivity") || n.includes("hyper");
};
var isMycoplasmaSubmodule = (sub) => {
  const n = normalizeStr(sub);
  return n.includes("mycoplasma") || n.includes("myco");
};
var isEfficacyModule = (mod) => {
  const n = normalizeStr(mod);
  return n === "efficacy_assessment" || n === "efficacy" || n === "eff";
};
var isWoundHealingSubmodule = (sub) => {
  const n = normalizeStr(sub);
  return n.includes("wound") || n.includes("healing") || n.includes("scratch");
};
var isBarrierIntegritySubmodule = (sub) => {
  const n = normalizeStr(sub);
  return n.includes("barrier") || n.includes("teer") || n.includes("integrity");
};
var resolveModuleFlags = (body) => {
  const flags = {
    hasNociception: false,
    hasGrowthFactor: false,
    hasAdventitious: false,
    hasInducedInflammation: false,
    hasHypersensitivity: false,
    hasMycoplasma: false,
    hasWoundHealing: false,
    hasBarrierIntegrity: false
  };
  const processItem = (mod, sub) => {
    const subList = Array.isArray(sub) ? sub : sub !== void 0 && sub !== null && sub !== "" ? [sub] : [];
    if (isMechanisticModule(mod)) {
      if (subList.length === 0 || subList.some((s) => normalizeStr(s) === "all")) {
        flags.hasNociception = true;
        flags.hasGrowthFactor = true;
      } else {
        for (const s of subList) {
          if (isNociceptionSubmodule(s)) flags.hasNociception = true;
          if (isGrowthFactorSubmodule(s)) flags.hasGrowthFactor = true;
        }
      }
    } else {
      for (const s of subList) {
        if (isNociceptionSubmodule(s)) flags.hasNociception = true;
        if (isGrowthFactorSubmodule(s)) flags.hasGrowthFactor = true;
      }
    }
    if (isSafetyModule(mod)) {
      if (subList.length === 0 || subList.some((s) => normalizeStr(s) === "all")) {
        flags.hasAdventitious = true;
        flags.hasInducedInflammation = true;
        flags.hasHypersensitivity = true;
        flags.hasMycoplasma = true;
      } else {
        for (const s of subList) {
          if (isAdventitiousSubmodule(s)) flags.hasAdventitious = true;
          if (isInducedInflammationSubmodule(s)) flags.hasInducedInflammation = true;
          if (isHypersensitivitySubmodule(s)) flags.hasHypersensitivity = true;
          if (isMycoplasmaSubmodule(s)) flags.hasMycoplasma = true;
        }
      }
    } else {
      for (const s of subList) {
        if (isAdventitiousSubmodule(s)) flags.hasAdventitious = true;
        if (isInducedInflammationSubmodule(s)) flags.hasInducedInflammation = true;
        if (isHypersensitivitySubmodule(s)) flags.hasHypersensitivity = true;
        if (isMycoplasmaSubmodule(s)) flags.hasMycoplasma = true;
      }
    }
    if (isEfficacyModule(mod)) {
      if (subList.length === 0 || subList.some((s) => normalizeStr(s) === "all")) {
        flags.hasWoundHealing = true;
        flags.hasBarrierIntegrity = true;
      } else {
        for (const s of subList) {
          if (isWoundHealingSubmodule(s)) flags.hasWoundHealing = true;
          if (isBarrierIntegritySubmodule(s)) flags.hasBarrierIntegrity = true;
        }
      }
    } else {
      for (const s of subList) {
        if (isWoundHealingSubmodule(s)) flags.hasWoundHealing = true;
        if (isBarrierIntegritySubmodule(s)) flags.hasBarrierIntegrity = true;
      }
    }
  };
  if (body?.module !== void 0 || body?.submodule !== void 0) {
    processItem(body.module, body.submodule);
  }
  if (Array.isArray(body?.modules)) {
    for (const item of body.modules) {
      if (typeof item === "string") {
        processItem(item, void 0);
      } else if (item && typeof item === "object") {
        processItem(item.module, item.submodule || item.submodules);
      }
    }
  }
  return flags;
};
var initAssayRecords = async (projectId, body, userId) => {
  const flags = resolveModuleFlags(body);
  if (flags.hasNociception) {
    await newService.createNociceptionAssay({
      project_id: projectId,
      assay_name: body.assay_name || "Nociception Assay",
      category: "mechanistic_analysis",
      status: body.status || "new",
      is_active: true,
      created_by_id: userId,
      createdAt: /* @__PURE__ */ new Date()
    });
  }
  if (flags.hasGrowthFactor) {
    await newService.createGrowthFactorQuantification({
      project_id: projectId,
      category: body.category || "growth_factor_quantification",
      status: body.status || "new",
      is_active: true,
      created_by_id: userId,
      createdAt: /* @__PURE__ */ new Date()
    });
  }
  if (flags.hasAdventitious) {
    await newService.createAdventitiousAgents({
      project_id: projectId,
      category: "safety_assessment",
      assay_type: body.assay_type || "qPCR / RT-qPCR",
      calculation_method: body.calculation_method || "Ct cutoff-based screening",
      status: body.status || "new",
      is_active: true,
      created_by_id: userId,
      createdAt: /* @__PURE__ */ new Date()
    });
  }
  if (flags.hasInducedInflammation) {
    await newService.createInducedInflammation({
      project_id: projectId,
      category: "safety_assessment",
      drug_name: body.drug_name || "",
      batch_no: body.batch_no || "",
      marker: body.marker || "",
      method: body.method || "shared",
      status: body.status || "new",
      is_active: true,
      created_by_id: userId,
      createdAt: /* @__PURE__ */ new Date()
    });
  }
  if (flags.hasHypersensitivity) {
    await newService.createHypersensitivity({
      project_id: projectId,
      category: "hypersensitivity",
      drug_name: body.drug_name || "",
      batch_no: body.batch_no || "",
      status: body.status || "new",
      is_active: true,
      created_by_id: userId,
      createdAt: /* @__PURE__ */ new Date()
    });
  }
  if (flags.hasMycoplasma) {
    await newService.createMycoplasmaTesting({
      project_id: projectId,
      category: "safety_assessment",
      assay_type: body.assay_type || "Mycoplasma_qPCR",
      calculation_method: body.calculation_method || "Ct cutoff-based screening",
      status: body.status || "new",
      is_active: true,
      created_by_id: userId,
      createdAt: /* @__PURE__ */ new Date()
    });
  }
  if (flags.hasWoundHealing) {
    await newService.createWoundHealing({
      project_id: projectId,
      category: "efficacy_assessment",
      analysis_type: body.analysis_type || "microscopy_image_batch",
      status: body.status || "new",
      is_active: true,
      created_by_id: userId,
      createdAt: /* @__PURE__ */ new Date()
    });
  }
  if (flags.hasBarrierIntegrity) {
    await newService.createBarrierIntegrity({
      project_id: projectId,
      category: "efficacy_assessment",
      assay_type: body.assay_type || "Transepithelial Electrical Resistance (TEER)",
      status: body.status || "new",
      is_active: true,
      created_by_id: userId,
      createdAt: /* @__PURE__ */ new Date()
    });
  }
};
var Handler = class {
  async create(req, res, next) {
    try {
      let { body, headers } = req;
      let decoded = {};
      if (headers?.authorization) {
        try {
          decoded = await jsonWebToken.verify(headers.authorization.split(" ")[1]);
        } catch {
        }
      }
      body.is_active = true;
      if (decoded?.ID) {
        body.created_by_id = decoded.ID;
      }
      body.createdAt = /* @__PURE__ */ new Date();
      let resp = await newService.create(body);
      if (resp && resp.id && (body?.module || body?.submodule || body?.modules)) {
        await initAssayRecords(resp.id, body, decoded?.ID);
      }
      return res.status(200).json(apiResponse.SUCCESS_RESP(resp, "Project Created Successfully"));
    } catch (err) {
      next(err);
    }
  }
  async upsert(req, res, next) {
    try {
      let { body } = req;
      body.updatedAt = /* @__PURE__ */ new Date();
      let query = {
        "$or": [
          { "id": body?.id },
          { "project_unique_id": body?.project_unique_id }
        ]
      };
      let resp = await newService.upsert(query, body);
      return res.status(200).json(apiResponse.SUCCESS_RESP(resp, "Project Upserted Successfully"));
    } catch (err) {
      next(err);
    }
  }
  async update(req, res, next) {
    try {
      let { body, params } = req;
      body.updatedAt = /* @__PURE__ */ new Date();
      let query = {
        "id": params?.id
      };
      let resp = await newService.update(query, body);
      return res.status(200).json(apiResponse.SUCCESS_RESP(resp, "Project Updated Successfully"));
    } catch (err) {
      next(err);
    }
  }
  async delete(req, res, next) {
    try {
      let { params } = req;
      let query = {
        "id": params?.id
      };
      let resp = await newService.delete(query);
      return res.status(200).json(apiResponse.SUCCESS_RESP(resp, "Project Deleted Successfully"));
    } catch (err) {
      next(err);
    }
  }
  async get(req, res, next) {
    try {
      let { params } = req;
      let query = {
        "id": params?.id
      };
      let resp = await newService.get(query);
      if (resp) {
        return res.status(200).json(apiResponse.SUCCESS_RESP(resp, "Project Retrieved Successfully"));
      } else {
        return res.status(404).json(apiResponse.FAILURE_RESP({}, {
          name: "Record Not Found Error",
          message: `Record Not Found`
        }, "Record Not Found"));
      }
    } catch (err) {
      next(err);
    }
  }
  async list(req, res, next) {
    try {
      let { query } = req;
      let filterQuery = {};
      let and_conditions = [];
      if (!(typeof query?.is_active === "undefined")) {
        filterQuery.is_active = query?.is_active === "true" || query?.is_active === true;
      }
      if (!(typeof query?.project_name === "undefined")) {
        filterQuery.project_name = { $regex: query?.project_name, $options: "i" };
      }
      if (!(typeof query?.batch_no === "undefined")) {
        filterQuery.batch_no = query?.batch_no;
      }
      if (and_conditions.length > 0)
        filterQuery = { "$and": and_conditions };
      let sort = { "createdAt": -1 };
      let per_page = parseInt(query?.per_page) || -1;
      let page_no = 1;
      if (!(typeof query?.page_no === "undefined") && parseInt(query?.page_no) !== 0) {
        page_no = parseInt(query?.page_no);
      }
      let resp = await newService.list(filterQuery, per_page, page_no, sort);
      return res.status(200).json(apiResponse.SUCCESS_RESP_WITH_PAGINATION(resp?.pagination, resp?.resp, "Project retrieved Successfully"));
    } catch (err) {
      next(err);
    }
  }
  async assign(req, res, next) {
    try {
      let { body, query, params, headers } = req;
      const rawProjectId = query?.project_id || query?.id || query?.projectId || params?.id || body?.project_id || body?.id;
      if (!rawProjectId) {
        return res.status(400).json(apiResponse.FAILURE_RESP({}, {
          name: "Validation Error",
          message: "project_id is required in query"
        }, "project_id is required in query"));
      }
      const { module, submodule } = body || {};
      if (module === void 0 && submodule === void 0 && body?.modules === void 0) {
        return res.status(400).json(apiResponse.FAILURE_RESP({}, {
          name: "Validation Error",
          message: "module and submodule are required in payload"
        }, "Validation Failed"));
      }
      let decoded = {};
      if (headers?.authorization) {
        try {
          decoded = await jsonWebToken.verify(headers.authorization.split(" ")[1]);
        } catch {
        }
      }
      const userId = decoded?.ID;
      const numId = !isNaN(Number(rawProjectId)) ? Number(rawProjectId) : null;
      let projectQuery = numId !== null ? { "$or": [{ "id": numId }, { "project_unique_id": String(rawProjectId) }] } : { "project_unique_id": String(rawProjectId) };
      let existingProject = await newService.get(projectQuery);
      if (!existingProject) {
        return res.status(404).json(apiResponse.FAILURE_RESP({}, {
          name: "Record Not Found Error",
          message: `Project with ID ${rawProjectId} not found`
        }, "Project Not Found"));
      }
      let updateData = {
        updatedAt: /* @__PURE__ */ new Date()
      };
      if (module !== void 0) {
        updateData.module = module;
      }
      if (submodule !== void 0) {
        updateData.submodule = submodule;
      }
      let existingAssigned = Array.isArray(existingProject.assigned_modules) ? [...existingProject.assigned_modules] : [];
      if (module !== void 0 || submodule !== void 0) {
        const assignmentEntry = {
          module: module !== void 0 ? module : existingProject.module,
          submodule: submodule !== void 0 ? submodule : existingProject.submodule,
          assigned_at: /* @__PURE__ */ new Date()
        };
        const existingIdx = existingAssigned.findIndex((item) => item?.module === assignmentEntry.module);
        if (existingIdx >= 0) {
          existingAssigned[existingIdx] = assignmentEntry;
        } else {
          existingAssigned.push(assignmentEntry);
        }
        updateData.assigned_modules = existingAssigned;
        updateData.modules = existingAssigned;
      } else if (body?.modules && Array.isArray(body.modules)) {
        updateData.assigned_modules = body.modules;
        updateData.modules = body.modules;
      }
      await initAssayRecords(existingProject.id, body, userId);
      let resp = await newService.assign(projectQuery, updateData);
      return res.status(200).json(apiResponse.SUCCESS_RESP(resp, "Module and Submodule Assigned Successfully"));
    } catch (err) {
      next(err);
    }
  }
};
var handler_default = Handler;

// apps/backend_service/src/controllers/project/validation.ts
import { z } from "zod";
var ProjectSchema = z.object({
  project_name: z.string().optional(),
  project_unique_id: z.string().optional(),
  batch_no: z.string().optional(),
  experimental_model: z.string().optional(),
  test_drug: z.string().optional(),
  reference_drug: z.string().optional(),
  status: z.string().optional(),
  description: z.string().optional(),
  is_active: z.boolean().optional(),
  lookup_type: z.string().optional(),
  lookup_code: z.string().optional(),
  display_name: z.string().optional(),
  is_enabled: z.boolean().optional(),
  module: z.union([z.string(), z.record(z.string(), z.any()), z.array(z.any())]).optional(),
  submodule: z.union([z.string(), z.record(z.string(), z.any()), z.array(z.any())]).optional(),
  modules: z.array(z.any()).optional(),
  assigned_modules: z.array(z.any()).optional()
}).passthrough();
function projectLookupCode(req, res, next) {
  const result = ProjectSchema.safeParse(req.body);
  if (!result.success) {
    const issues = result?.error?.issues || [];
    return res.status(500).json(apiResponse.FAILURE_RESP({}, issues, "Validation Failed"));
  }
  return next();
}
var AssignModuleSchema = z.object({
  module: z.union([z.string(), z.record(z.string(), z.any()), z.array(z.any())]).optional(),
  submodule: z.union([z.string(), z.record(z.string(), z.any()), z.array(z.any())]).optional(),
  modules: z.array(z.any()).optional()
}).passthrough();
function validateAssign(req, res, next) {
  const rawProjectId = req.query?.project_id || req.query?.id || req.query?.projectId || req.params?.id || req.body?.project_id || req.body?.id;
  if (!rawProjectId) {
    return res.status(400).json(apiResponse.FAILURE_RESP({}, {
      name: "Validation Error",
      message: "project_id is required in query"
    }, "project_id is required in query"));
  }
  const result = AssignModuleSchema.safeParse(req.body);
  if (!result.success) {
    const issues = result?.error?.issues || [];
    return res.status(400).json(apiResponse.FAILURE_RESP({}, issues, "Validation Failed"));
  }
  return next();
}

// apps/backend_service/src/controllers/project/router.ts
var newHandler = new handler_default();
var router = express.Router();
router.post("/create", authentication, projectLookupCode, newHandler.create);
router.post("/assign", authentication, validateAssign, newHandler.assign);
router.post("/:id/assign", authentication, validateAssign, newHandler.assign);
router.post("/:id/update", authentication, projectLookupCode, newHandler.update);
router.post("/upsert", authentication, projectLookupCode, newHandler.upsert);
router.delete("/:id/delete", authentication, newHandler.delete);
router.get("/:id", authentication, newHandler.get);
router.get("", authentication, newHandler.list);
var router_default = router;

// apps/backend_service/src/controllers/mechanistic_analysis/growth_factor_quantification/router.ts
import express2 from "express";

// apps/backend_service/src/controllers/mechanistic_analysis/growth_factor_quantification/service.ts
var GrowthFactorQuantificationService = class {
  async create(data) {
    try {
      return await createDocument(GrowthFactorQuantification, data);
    } catch (err) {
      console.log("Error ====>>>", err);
      throw err;
    }
  }
  async upsert(query, data) {
    try {
      return await UpsertGrowthFactorQuantification(query, data);
    } catch (err) {
      console.log("Error ====>>>", err);
      throw err;
    }
  }
  async update(query, data) {
    try {
      return await updateDocument(GrowthFactorQuantification, query, data);
    } catch (err) {
      console.log("Error ====>>>", err);
      throw err;
    }
  }
  async delete(query) {
    try {
      return await deleteDocument(GrowthFactorQuantification, query);
    } catch (err) {
      console.log("Error ====>>>", err);
      throw err;
    }
  }
  async get(query) {
    try {
      return await GetGrowthFactorQuantification(query);
    } catch (err) {
      console.log("Error ====>>>", err);
      throw err;
    }
  }
  async list(query, per_page, page_no, sort) {
    try {
      return await ListGrowthFactorQuantification(query, per_page, page_no, sort);
    } catch (err) {
      console.log("Error ====>>>", err);
      throw err;
    }
  }
};
var service_default2 = GrowthFactorQuantificationService;

// apps/backend_service/src/controllers/mechanistic_analysis/growth_factor_quantification/handler.ts
var newService2 = new service_default2();
var jsonWebToken2 = new JsonWebToken();
var growthFactorNames = ["VEGF", "TGF-\u03B21", "EGF", "KGF"];
function normalizePayload(body, query) {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    body = {};
  }
  if (body.data && typeof body.data === "object" && !Array.isArray(body.data)) {
    const { data, ...commonFields } = body;
    body = {
      ...data,
      ...commonFields
    };
  }
  if ((body.project_id === void 0 || body.project_id === null || body.project_id === "") && query?.project_id) {
    body.project_id = isNaN(Number(query.project_id)) ? query.project_id : Number(query.project_id);
  }
  if (body.project_id !== void 0 && body.project_id !== null && !isNaN(Number(body.project_id))) {
    body.project_id = Number(body.project_id);
  }
  if (body.id !== void 0 && body.id !== null && !isNaN(Number(body.id))) {
    body.id = Number(body.id);
  }
  return body;
}
function getTargetFilter(target) {
  if (!target) {
    return void 0;
  }
  const matchedTarget = growthFactorNames.find((name) => name.toLowerCase() === String(target).toLowerCase());
  return { [matchedTarget || "__unknown_growth_factor__"]: { $exists: true } };
}
function addTargetFilter(query, target) {
  const targetFilter = getTargetFilter(target);
  return targetFilter ? { $and: [query, targetFilter] } : query;
}
var Handler2 = class {
  async create(req, res, next) {
    try {
      let { body, headers, query } = req;
      let decoded = {};
      if (headers?.authorization) {
        let token = headers.authorization.split(" ")[1];
        if (token) {
          try {
            decoded = await jsonWebToken2.verify(token);
          } catch {
          }
        }
      }
      body = normalizePayload(body, query);
      body.is_active = true;
      if (decoded?.ID) {
        body.created_by_id = decoded?.ID;
      }
      body.createdAt = /* @__PURE__ */ new Date();
      let resp = await newService2.create(body);
      return res.status(200).json(apiResponse.SUCCESS_RESP(resp, "GrowthFactorQuantification Created Successfully"));
    } catch (err) {
      next(err);
    }
  }
  async upsert(req, res, next) {
    try {
      let { body, headers, query: reqQuery } = req;
      let decoded = {};
      if (headers?.authorization) {
        let token = headers.authorization.split(" ")[1];
        if (token) {
          try {
            decoded = await jsonWebToken2.verify(token);
          } catch {
          }
        }
      }
      body = normalizePayload(body, reqQuery);
      body.updatedAt = /* @__PURE__ */ new Date();
      if (decoded?.ID) {
        body.updated_by_id = decoded?.ID;
      }
      let query = {};
      if (body?.id !== void 0 && !isNaN(Number(body.id))) {
        query = { id: Number(body.id) };
      } else if (body?.project_id !== void 0) {
        query = { project_id: Number(body.project_id) };
      } else {
        query = {};
      }
      if (body?.id === void 0) {
        query = addTargetFilter(query, reqQuery?.target_name || reqQuery?.category);
      }
      let resp = await newService2.upsert(query, body);
      return res.status(200).json(apiResponse.SUCCESS_RESP(resp, "GrowthFactorQuantification Upserted Successfully"));
    } catch (err) {
      next(err);
    }
  }
  async update(req, res, next) {
    try {
      let { body, params, query: reqQuery } = req;
      body = normalizePayload(body, reqQuery);
      body.updatedAt = /* @__PURE__ */ new Date();
      let idParam = params?.id;
      let query = {};
      if (idParam !== void 0 && !isNaN(Number(idParam))) {
        query = {
          $or: [
            { id: Number(idParam) },
            { project_id: Number(idParam) }
          ]
        };
      } else {
        query = { id: idParam };
      }
      let resp = await newService2.update(query, body);
      return res.status(200).json(apiResponse.SUCCESS_RESP(resp, "GrowthFactorQuantification Updated Successfully"));
    } catch (err) {
      next(err);
    }
  }
  async delete(req, res, next) {
    try {
      let { params } = req;
      let idParam = params?.id;
      let query = {};
      if (idParam !== void 0 && !isNaN(Number(idParam))) {
        query = {
          $or: [
            { id: Number(idParam) },
            { project_id: Number(idParam) }
          ]
        };
      } else {
        query = { id: idParam };
      }
      let resp = await newService2.delete(query);
      return res.status(200).json(apiResponse.SUCCESS_RESP(resp, "GrowthFactorQuantification Deleted Successfully"));
    } catch (err) {
      next(err);
    }
  }
  async get(req, res, next) {
    try {
      let { params, query: reqQuery } = req;
      let idParam = params?.id;
      let query = {};
      if (idParam !== void 0 && !isNaN(Number(idParam))) {
        query = {
          $or: [
            { id: Number(idParam) },
            { project_id: Number(idParam) }
          ]
        };
      } else {
        query = { id: idParam };
      }
      query = addTargetFilter(query, reqQuery?.target_name || reqQuery?.category);
      let resp = await newService2.get(query);
      if (resp) {
        return res.status(200).json(apiResponse.SUCCESS_RESP(resp, "GrowthFactorQuantification Retrieved Successfully"));
      } else {
        return res.status(404).json(apiResponse.FAILURE_RESP({}, {
          name: "Record Not Found Error",
          message: `Record Not Found`
        }, "Record Not Found"));
      }
    } catch (err) {
      next(err);
    }
  }
  async list(req, res, next) {
    try {
      let { query, headers } = req;
      let decoded = {};
      if (headers?.authorization) {
        let token = headers.authorization.split(" ")[1];
        if (token) {
          try {
            decoded = await jsonWebToken2.verify(token);
          } catch {
          }
        }
      }
      let filterQuery = {};
      let and_conditions = [];
      const roleCode = decoded?.role?.code;
      if (typeof roleCode === "string" && roleCode.toUpperCase() === "USER") {
        and_conditions.push({ status: { $ne: "new" } });
      }
      if (!(typeof query?.is_active === "undefined")) {
        filterQuery.is_active = query?.is_active === "true" || query?.is_active === true;
      }
      if (query?.category || query?.target_name) {
        and_conditions.push(getTargetFilter(query.target_name || query.category));
      }
      if (!(typeof query?.project_id === "undefined")) {
        filterQuery.project_id = isNaN(Number(query?.project_id)) ? query?.project_id : Number(query?.project_id);
      }
      if (query?.batch_no !== void 0 && String(query.batch_no).trim() !== "") {
        filterQuery.batch_no = String(query.batch_no).trim();
      }
      if (!(typeof query?.status === "undefined")) {
        filterQuery.status = query?.status;
      }
      let sort = { "createdAt": -1 };
      let per_page = parseInt(query?.per_page) || -1;
      let page_no = 1;
      if (!(typeof query?.page_no === "undefined") && parseInt(query?.page_no) !== 0) {
        page_no = parseInt(query?.page_no);
      }
      if (and_conditions.length > 0) {
        filterQuery = {
          ...filterQuery,
          "$and": and_conditions
        };
      }
      let resp = await newService2.list(filterQuery, per_page, page_no, sort);
      return res.status(200).json(apiResponse.SUCCESS_RESP_WITH_PAGINATION(resp?.pagination, resp?.resp, "GrowthFactorQuantification retrieved Successfully"));
    } catch (err) {
      next(err);
    }
  }
};
var handler_default2 = Handler2;

// apps/backend_service/src/controllers/mechanistic_analysis/growth_factor_quantification/validation.ts
import { z as z2 } from "zod";
var LaneResultSchema = z2.object({
  lane_no: z2.number(),
  lane_name: z2.string(),
  target_intensity: z2.number(),
  loading_control_intensity: z2.number(),
  fold_change: z2.number(),
  fold_change_sd: z2.number().nullable(),
  rank: z2.number(),
  target_detected: z2.boolean(),
  loading_control_detected: z2.boolean()
}).strict();
var ImageSchema = z2.object({
  mime_type: z2.string(),
  source: z2.string(),
  link: z2.string().nullable(),
  image_base64: z2.string().nullable()
}).strict();
var GrowthFactorSchema = z2.object({
  calculation_method: z2.string(),
  target_name: z2.string(),
  number_of_lanes: z2.number(),
  lane_names: z2.array(z2.string()),
  selected_lanes: z2.array(z2.number()),
  replicates: z2.object({
    target_images: z2.number(),
    loading_control_images: z2.number(),
    error_bars: z2.union([z2.number(), z2.string()]).nullable()
  }).strict(),
  intensity_unit: z2.string(),
  results: z2.record(z2.string(), z2.array(LaneResultSchema)),
  images: z2.object({
    fold_change: ImageSchema,
    target_lane_detection: ImageSchema,
    loading_control_lane_detection: ImageSchema
  }).strict(),
  input_images: z2.object({
    target_images: z2.array(z2.string()),
    loading_control_images: z2.array(z2.string())
  }).strict(),
  lane_detection_note: z2.string(),
  warnings: z2.array(z2.string())
}).strict();
var GrowthFactorQuantificationSchema = z2.object({
  id: z2.union([z2.number(), z2.string()]).optional(),
  project_id: z2.union([z2.number(), z2.string()]).optional(),
  VEGF: GrowthFactorSchema.optional(),
  "TGF-\u03B21": GrowthFactorSchema.optional(),
  EGF: GrowthFactorSchema.optional(),
  KGF: GrowthFactorSchema.optional(),
  status: z2.string().optional(),
  is_active: z2.boolean().optional(),
  created_by_id: z2.union([z2.number(), z2.string()]).optional(),
  updated_by_id: z2.union([z2.number(), z2.string()]).optional(),
  createdAt: z2.union([z2.string(), z2.date()]).optional(),
  updatedAt: z2.union([z2.string(), z2.date()]).optional()
}).strict();
function validateGrowthFactorQuantification(req, res, next) {
  let payloadToValidate = req.body;
  if (payloadToValidate?.data && typeof payloadToValidate.data === "object" && !Array.isArray(payloadToValidate.data)) {
    const { data, ...commonFields } = payloadToValidate;
    payloadToValidate = { ...data, ...commonFields };
  }
  if (!payloadToValidate || typeof payloadToValidate !== "object" || Array.isArray(payloadToValidate)) {
    payloadToValidate = {};
  }
  const result = GrowthFactorQuantificationSchema.safeParse(payloadToValidate);
  if (!result.success) {
    const issues = result.error.issues || [];
    return res.status(500).json(apiResponse.FAILURE_RESP({}, issues, "Validation Failed"));
  }
  return next();
}

// apps/backend_service/src/controllers/mechanistic_analysis/growth_factor_quantification/router.ts
var newHandler2 = new handler_default2();
var router2 = express2.Router();
router2.post("/create", authentication, validateGrowthFactorQuantification, newHandler2.create);
router2.post("/:id/update", authentication, validateGrowthFactorQuantification, newHandler2.update);
router2.post("/upsert", authentication, validateGrowthFactorQuantification, newHandler2.upsert);
router2.delete("/:id/delete", authentication, newHandler2.delete);
router2.get("/:id", authentication, newHandler2.get);
router2.get("", authentication, newHandler2.list);
var router_default2 = router2;

// apps/backend_service/src/controllers/mechanistic_analysis/router.ts
import express4 from "express";

// apps/backend_service/src/controllers/mechanistic_analysis/nociception_assay/router.ts
import express3 from "express";

// apps/backend_service/src/controllers/mechanistic_analysis/nociception_assay/service.ts
var NociceptionAssayService = class {
  async create(data) {
    try {
      return await createDocument(NociceptionAssay, data);
    } catch (err) {
      console.log("Error ====>>>", err);
      throw err;
    }
  }
  async upsert(query, data) {
    try {
      return await UpsertNociceptionAssay(query, data);
    } catch (err) {
      console.log("Error ====>>>", err);
      throw err;
    }
  }
  async update(query, data) {
    try {
      return await updateDocument(NociceptionAssay, query, data);
    } catch (err) {
      console.log("Error ====>>>", err);
      throw err;
    }
  }
  async delete(query) {
    try {
      return await deleteDocument(NociceptionAssay, query);
    } catch (err) {
      console.log("Error ====>>>", err);
      throw err;
    }
  }
  async get(query) {
    try {
      return await GetNociceptionAssay(query);
    } catch (err) {
      console.log("Error ====>>>", err);
      throw err;
    }
  }
  async list(query, per_page, page_no, sort) {
    try {
      return await ListNociceptionAssay(query, per_page, page_no, sort);
    } catch (err) {
      console.log("Error ====>>>", err);
      throw err;
    }
  }
};
var service_default3 = NociceptionAssayService;

// apps/backend_service/src/controllers/mechanistic_analysis/nociception_assay/handler.ts
var newService3 = new service_default3();
var jsonWebToken3 = new JsonWebToken();
function normalizePayload2(body, query) {
  if (!body || typeof body !== "object") {
    body = {};
  }
  if (body.data && typeof body.data === "object" && !Array.isArray(body.data)) {
    body = {
      ...body.data,
      ...body,
      data: body.data
    };
  }
  if ((body.project_id === void 0 || body.project_id === null || body.project_id === "") && query?.project_id) {
    body.project_id = query.project_id;
  }
  if (body.project_id !== void 0 && body.project_id !== null && !isNaN(Number(body.project_id))) {
    body.project_id = Number(body.project_id);
  }
  if (body.id !== void 0 && body.id !== null && !isNaN(Number(body.id))) {
    body.id = Number(body.id);
  }
  if (!body.category) {
    body.category = "mechanistic_analysis";
  }
  if (body.status === void 0) {
    body.status = "completed";
  }
  if (body.is_active === void 0) {
    body.is_active = true;
  }
  return body;
}
var Handler3 = class {
  async create(req, res, next) {
    try {
      let { body, headers, query } = req;
      let decoded = {};
      if (headers?.authorization) {
        try {
          decoded = await jsonWebToken3.verify(headers.authorization.split(" ")[1]);
        } catch {
        }
      }
      body = normalizePayload2(body, query);
      body.is_active = true;
      if (decoded?.ID) {
        body.created_by_id = decoded?.ID;
      }
      body.createdAt = /* @__PURE__ */ new Date();
      let resp = await newService3.create(body);
      return res.status(200).json(apiResponse.SUCCESS_RESP(resp, "NociceptionAssay Created Successfully"));
    } catch (err) {
      next(err);
    }
  }
  async upsert(req, res, next) {
    try {
      let { body, headers, query: reqQuery } = req;
      let decoded = {};
      if (headers?.authorization) {
        try {
          decoded = await jsonWebToken3.verify(headers.authorization.split(" ")[1]);
        } catch {
        }
      }
      body = normalizePayload2(body, reqQuery);
      body.updatedAt = /* @__PURE__ */ new Date();
      if (decoded?.ID) {
        body.updated_by_id = decoded?.ID;
      }
      const conditions = [];
      if (body?.id !== void 0 && !isNaN(Number(body.id))) {
        conditions.push({ id: Number(body.id) });
      }
      if (body?.project_id !== void 0 && !isNaN(Number(body.project_id))) {
        conditions.push({ project_id: Number(body.project_id) });
      }
      let query = {};
      if (conditions.length > 1) {
        query = { $or: conditions };
      } else if (conditions.length === 1) {
        query = conditions[0];
      } else {
        query = { id: 0 };
      }
      let resp = await newService3.upsert(query, body);
      return res.status(200).json(apiResponse.SUCCESS_RESP(resp, "NociceptionAssay Upserted Successfully"));
    } catch (err) {
      next(err);
    }
  }
  async update(req, res, next) {
    try {
      let { body, params, query: reqQuery } = req;
      body = normalizePayload2(body, reqQuery);
      body.updatedAt = /* @__PURE__ */ new Date();
      let idParam = params?.id;
      let query = {};
      if (idParam !== void 0 && !isNaN(Number(idParam))) {
        query = {
          $or: [
            { id: Number(idParam) },
            { project_id: Number(idParam) }
          ]
        };
      } else {
        query = { id: idParam };
      }
      let resp = await newService3.update(query, body);
      return res.status(200).json(apiResponse.SUCCESS_RESP(resp, "NociceptionAssay Updated Successfully"));
    } catch (err) {
      next(err);
    }
  }
  async delete(req, res, next) {
    try {
      let { params } = req;
      let idParam = params?.id;
      let query = {};
      if (idParam !== void 0 && !isNaN(Number(idParam))) {
        query = {
          $or: [
            { id: Number(idParam) },
            { project_id: Number(idParam) }
          ]
        };
      } else {
        query = { id: idParam };
      }
      let resp = await newService3.delete(query);
      return res.status(200).json(apiResponse.SUCCESS_RESP(resp, "NociceptionAssay Deleted Successfully"));
    } catch (err) {
      next(err);
    }
  }
  async get(req, res, next) {
    try {
      let { params } = req;
      let idParam = params?.id;
      let query = {};
      if (idParam !== void 0 && !isNaN(Number(idParam))) {
        query = {
          $or: [
            { id: Number(idParam) },
            { project_id: Number(idParam) }
          ]
        };
      } else {
        query = { id: idParam };
      }
      let resp = await newService3.get(query);
      if (resp) {
        return res.status(200).json(apiResponse.SUCCESS_RESP(resp, "NociceptionAssay Retrieved Successfully"));
      } else {
        return res.status(404).json(apiResponse.FAILURE_RESP({}, {
          name: "Record Not Found Error",
          message: `Record Not Found`
        }, "Record Not Found"));
      }
    } catch (err) {
      next(err);
    }
  }
  async list(req, res, next) {
    try {
      let { query, headers } = req;
      let decoded = {};
      if (headers?.authorization) {
        let token = headers.authorization.split(" ")[1];
        if (token) {
          try {
            decoded = await jsonWebToken3.verify(token);
          } catch {
          }
        }
      }
      let filterQuery = {};
      let and_conditions = [];
      const roleCode = decoded?.role?.code;
      if (typeof roleCode === "string" && roleCode.toUpperCase() === "USER") {
        and_conditions.push({ status: { $ne: "new" } });
      }
      if (!(typeof query?.is_active === "undefined")) {
        filterQuery.is_active = query?.is_active === "true" || query?.is_active === true;
      }
      if (!(typeof query?.category === "undefined")) {
        filterQuery.category = query?.category;
      }
      if (!(typeof query?.project_id === "undefined")) {
        filterQuery.project_id = isNaN(Number(query?.project_id)) ? query?.project_id : Number(query?.project_id);
      }
      if (!(typeof query?.calibrator === "undefined")) {
        filterQuery.calibrator = query?.calibrator;
      }
      if (!(typeof query?.assay_name === "undefined")) {
        filterQuery.assay_name = { $regex: query?.assay_name, $options: "i" };
      }
      if (!(typeof query?.status === "undefined")) {
        filterQuery.status = query?.status;
      }
      let sort = { "createdAt": -1 };
      let per_page = parseInt(query?.per_page) || -1;
      let page_no = 1;
      if (!(typeof query?.page_no === "undefined") && parseInt(query?.page_no) !== 0) {
        page_no = parseInt(query?.page_no);
      }
      if (and_conditions.length > 0) {
        filterQuery = {
          ...filterQuery,
          "$and": and_conditions
        };
      }
      let resp = await newService3.list(filterQuery, per_page, page_no, sort);
      return res.status(200).json(apiResponse.SUCCESS_RESP_WITH_PAGINATION(resp?.pagination, resp?.resp, "NociceptionAssay retrieved Successfully"));
    } catch (err) {
      next(err);
    }
  }
};
var handler_default3 = Handler3;

// apps/backend_service/src/controllers/mechanistic_analysis/nociception_assay/validation.ts
import { z as z3 } from "zod";
var NociceptionAssaySchema = z3.object({
  id: z3.union([z3.number(), z3.string()]).optional(),
  project_id: z3.union([z3.number(), z3.string()]).optional(),
  assay_name: z3.string().optional(),
  category: z3.string().optional().default("mechanistic_analysis"),
  calculation_method: z3.string().optional(),
  calibrator: z3.string().optional(),
  markers: z3.array(z3.string()).optional(),
  samples: z3.array(z3.any()).optional(),
  results: z3.any().optional(),
  graphs: z3.any().optional(),
  images: z3.any().optional(),
  file: z3.any().optional(),
  file_url: z3.string().optional(),
  link: z3.string().optional(),
  status: z3.string().optional(),
  is_active: z3.boolean().optional()
}).passthrough();
function validateNociceptionAssay(req, res, next) {
  let payloadToValidate = req.body?.data && typeof req.body.data === "object" && !Array.isArray(req.body.data) ? { ...req.body.data, ...req.body } : req.body;
  const result = NociceptionAssaySchema.safeParse(payloadToValidate);
  if (!result.success) {
    const issues = result?.error?.issues || [];
    return res.status(500).json(apiResponse.FAILURE_RESP({}, issues, "Validation Failed"));
  }
  return next();
}

// apps/backend_service/src/controllers/mechanistic_analysis/nociception_assay/router.ts
var newHandler3 = new handler_default3();
var router3 = express3.Router();
router3.post("/create", authentication, validateNociceptionAssay, newHandler3.create);
router3.post("/:id/update", authentication, validateNociceptionAssay, newHandler3.update);
router3.post("/upsert", authentication, validateNociceptionAssay, newHandler3.upsert);
router3.delete("/:id/delete", authentication, newHandler3.delete);
router3.get("/:id", authentication, newHandler3.get);
router3.get("", authentication, newHandler3.list);
var router_default3 = router3;

// apps/backend_service/src/controllers/mechanistic_analysis/router.ts
var router4 = express4.Router();
router4.use("/nociception-assay", router_default3);
router4.use("/nociception", router_default3);
router4.use("/", router_default3);
router4.use("/mechanistic-analysis", router_default2);
var router_default4 = router4;

// apps/backend_service/src/controllers/safety_assessment/adventitious_agents/router.ts
import express5 from "express";

// apps/backend_service/src/controllers/safety_assessment/adventitious_agents/service.ts
var AdventitiousAgentsService = class {
  async create(data) {
    try {
      return await createDocument(AdventitiousAgents, data);
    } catch (err) {
      console.log("Error ====>>>", err);
      throw err;
    }
  }
  async upsert(query, data) {
    try {
      return await upsertDocument(AdventitiousAgents, query, data);
    } catch (err) {
      console.log("Error ====>>>", err);
      throw err;
    }
  }
  async update(query, data) {
    try {
      return await updateDocument(AdventitiousAgents, query, data);
    } catch (err) {
      console.log("Error ====>>>", err);
      throw err;
    }
  }
  async delete(query) {
    try {
      return await deleteDocument(AdventitiousAgents, query);
    } catch (err) {
      console.log("Error ====>>>", err);
      throw err;
    }
  }
  async get(query) {
    try {
      return await GetAdventitiousAgents(query);
    } catch (err) {
      console.log("Error ====>>>", err);
      throw err;
    }
  }
  async list(query, per_page, page_no, sort) {
    try {
      return await ListAdventitiousAgents(query, per_page, page_no, sort);
    } catch (err) {
      console.log("Error ====>>>", err);
      throw err;
    }
  }
};
var service_default4 = AdventitiousAgentsService;

// apps/backend_service/src/controllers/safety_assessment/adventitious_agents/handler.ts
var newService4 = new service_default4();
var jsonWebToken4 = new JsonWebToken();
var normalizeAdventitiousAgentsPayload = (data, query) => {
  if (!data || typeof data !== "object") {
    data = {};
  }
  if (data.data && typeof data.data === "object" && !Array.isArray(data.data)) {
    data = {
      ...data.data,
      ...data
    };
    delete data.data;
  }
  if ((data.project_id === void 0 || data.project_id === null || data.project_id === "") && query?.project_id) {
    data.project_id = isNaN(Number(query.project_id)) ? query.project_id : Number(query.project_id);
  }
  if (data.project_id !== void 0 && data.project_id !== null && !isNaN(Number(data.project_id))) {
    data.project_id = Number(data.project_id);
  }
  if (!data.category && query?.category) {
    data.category = query.category;
  }
  if (!data.category) {
    data.category = "safety_assessment";
  }
  if (!data.assay) {
    data.assay = "qPCR";
  }
  if (data.cutoff === void 0 || data.cutoff === null) {
    data.cutoff = 35;
  }
  if (!data.detected_targets || !Array.isArray(data.detected_targets)) {
    data.detected_targets = [];
  }
  if (!data.invalid_targets || !Array.isArray(data.invalid_targets)) {
    data.invalid_targets = [];
  }
  if (data.targets && Array.isArray(data.targets)) {
    data.targets = data.targets.map((tgt) => ({
      target: tgt.target,
      sample_ct: Array.isArray(tgt.sample_ct) ? tgt.sample_ct : [],
      positive_control_ct: Array.isArray(tgt.positive_control_ct) ? tgt.positive_control_ct : [],
      negative_control_ct: Array.isArray(tgt.negative_control_ct) ? tgt.negative_control_ct : [],
      internal_control_ct: tgt.internal_control_ct !== void 0 ? tgt.internal_control_ct : null,
      replicate_results: Array.isArray(tgt.replicate_results) ? tgt.replicate_results : [],
      target_result: tgt.target_result || "Not detected"
    }));
  } else {
    data.targets = [];
  }
  if (!data.status) {
    data.status = "completed";
  }
  return data;
};
var Handler4 = class {
  async create(req, res, next) {
    try {
      let { body, headers, query } = req;
      body = normalizeAdventitiousAgentsPayload(body, query);
      if (headers?.authorization) {
        let token = headers.authorization.split(" ")[1];
        if (token) {
          try {
            let decoded = await jsonWebToken4.verify(token);
            body.created_by_id = decoded?.ID;
          } catch {
          }
        }
      }
      if (!body?.project_id && query?.project_id) {
        body.project_id = isNaN(Number(query.project_id)) ? query.project_id : Number(query.project_id);
      }
      if (!body?.category) {
        body.category = "safety_assessment";
      }
      body.is_active = true;
      body.createdAt = /* @__PURE__ */ new Date();
      let resp = await newService4.create(body);
      return res.status(200).json(apiResponse.SUCCESS_RESP(resp, "AdventitiousAgents Created Successfully"));
    } catch (err) {
      next(err);
    }
  }
  async upsert(req, res, next) {
    try {
      let { body, query } = req;
      body = normalizeAdventitiousAgentsPayload(body, query);
      body.updatedAt = /* @__PURE__ */ new Date();
      let filterQuery = {};
      if (body?.id) {
        filterQuery.id = !isNaN(Number(body.id)) ? Number(body.id) : body.id;
      } else if (body?.category && body?.project_id) {
        filterQuery = {
          "$and": [
            { "category": body?.category },
            { "project_id": body?.project_id }
          ]
        };
      } else if (body?.project_id) {
        filterQuery = {
          "$and": [
            { "category": body?.category || "safety_assessment" },
            { "project_id": body?.project_id }
          ]
        };
      } else {
        filterQuery = { "category": body?.category || "safety_assessment" };
      }
      let resp = await newService4.upsert(filterQuery, body);
      return res.status(200).json(apiResponse.SUCCESS_RESP(resp, "AdventitiousAgents Upserted Successfully"));
    } catch (err) {
      next(err);
    }
  }
  async update(req, res, next) {
    try {
      let { body, params, query } = req;
      body = normalizeAdventitiousAgentsPayload(body, query);
      body.updatedAt = /* @__PURE__ */ new Date();
      const targetId = params?.id !== void 0 ? !isNaN(Number(params.id)) ? Number(params.id) : params.id : body?.id !== void 0 ? !isNaN(Number(body.id)) ? Number(body.id) : body.id : void 0;
      let filterQuery = {
        "id": targetId
      };
      let resp = await newService4.update(filterQuery, body);
      return res.status(200).json(apiResponse.SUCCESS_RESP(resp, "AdventitiousAgents Updated Successfully"));
    } catch (err) {
      next(err);
    }
  }
  async delete(req, res, next) {
    try {
      let { params } = req;
      let query = {
        "id": !isNaN(Number(params?.id)) ? Number(params.id) : params?.id
      };
      let resp = await newService4.delete(query);
      return res.status(200).json(apiResponse.SUCCESS_RESP(resp, "AdventitiousAgents Deleted Successfully"));
    } catch (err) {
      next(err);
    }
  }
  async get(req, res, next) {
    try {
      let { params } = req;
      let query = {
        "id": !isNaN(Number(params?.id)) ? Number(params.id) : params?.id
      };
      let resp = await newService4.get(query);
      if (resp) {
        return res.status(200).json(apiResponse.SUCCESS_RESP(resp, "AdventitiousAgents Retrieved Successfully"));
      } else {
        return res.status(404).json(apiResponse.FAILURE_RESP({}, {
          name: "Record Not Found Error",
          message: `Record Not Found`
        }, "Record Not Found"));
      }
    } catch (err) {
      next(err);
    }
  }
  async list(req, res, next) {
    try {
      let { query, headers } = req;
      let decoded = {};
      if (headers?.authorization) {
        let token = headers.authorization.split(" ")[1];
        if (token) {
          try {
            decoded = await jsonWebToken4.verify(token);
          } catch {
          }
        }
      }
      let filterQuery = {};
      let and_conditions = [];
      const roleCode = decoded?.role?.code;
      if (typeof roleCode === "string" && roleCode.toUpperCase() === "USER") {
        and_conditions.push({ status: { $ne: "new" } });
      }
      if (!(typeof query?.is_active === "undefined")) {
        filterQuery.is_active = query?.is_active === "true" || query?.is_active === true;
      }
      if (!(typeof query?.category === "undefined")) {
        filterQuery.category = query?.category;
      }
      if (!(typeof query?.project_id === "undefined")) {
        filterQuery.project_id = isNaN(Number(query?.project_id)) ? query?.project_id : Number(query?.project_id);
      }
      if (!(typeof query?.status === "undefined")) {
        filterQuery.status = query?.status;
      }
      if (!(typeof query?.assay === "undefined")) {
        filterQuery.assay = { $regex: query?.assay, $options: "i" };
      }
      if (!(typeof query?.assay_type === "undefined")) {
        filterQuery.assay = { $regex: query?.assay_type, $options: "i" };
      }
      if (!(typeof query?.sample_id === "undefined")) {
        filterQuery.sample_id = query?.sample_id;
      }
      let sort = { "createdAt": -1 };
      let per_page = parseInt(query?.per_page) || -1;
      let page_no = 1;
      if (!(typeof query?.page_no === "undefined") && parseInt(query?.page_no) !== 0) {
        page_no = parseInt(query?.page_no);
      }
      if (and_conditions.length > 0) {
        filterQuery = {
          ...filterQuery,
          "$and": and_conditions
        };
      }
      let resp = await newService4.list(filterQuery, per_page, page_no, sort);
      return res.status(200).json(apiResponse.SUCCESS_RESP_WITH_PAGINATION(resp?.pagination, resp?.resp, "AdventitiousAgents retrieved Successfully"));
    } catch (err) {
      next(err);
    }
  }
};
var handler_default4 = Handler4;

// apps/backend_service/src/controllers/safety_assessment/adventitious_agents/validation.ts
import { z as z4 } from "zod";
var TargetItemSchema = z4.object({
  target: z4.string().optional(),
  sample_ct: z4.array(z4.union([z4.number(), z4.string(), z4.null()])).optional(),
  positive_control_ct: z4.array(z4.union([z4.number(), z4.string(), z4.null()])).optional(),
  negative_control_ct: z4.array(z4.union([z4.number(), z4.string(), z4.null()])).optional(),
  internal_control_ct: z4.union([
    z4.array(z4.union([z4.number(), z4.string(), z4.null()])),
    z4.null(),
    z4.string(),
    z4.number()
  ]).optional(),
  replicate_results: z4.array(z4.string()).optional(),
  target_result: z4.string().optional()
}).passthrough();
var AdventitiousAgentsSchema = z4.object({
  id: z4.union([z4.number(), z4.string()]).optional(),
  project_id: z4.union([z4.number(), z4.string()]).optional(),
  category: z4.string().optional(),
  sample_id: z4.string().optional(),
  sample_type: z4.string().optional(),
  extraction_method: z4.string().optional(),
  assay: z4.string().optional(),
  cutoff: z4.union([z4.number(), z4.string(), z4.null()]).optional(),
  result: z4.string().optional(),
  detected_targets: z4.array(z4.any()).optional(),
  invalid_targets: z4.array(z4.any()).optional(),
  targets: z4.array(TargetItemSchema).optional(),
  status: z4.string().optional(),
  is_active: z4.boolean().optional()
}).passthrough();
function validateAdventitiousAgents(req, res, next) {
  const result = AdventitiousAgentsSchema.safeParse(req.body);
  if (!result.success) {
    const issues = result?.error?.issues || [];
    return res.status(500).json(apiResponse.FAILURE_RESP({}, issues, "Validation Failed"));
  }
  return next();
}

// apps/backend_service/src/controllers/safety_assessment/adventitious_agents/router.ts
var newHandler4 = new handler_default4();
var router5 = express5.Router();
router5.post("/create", authentication, validateAdventitiousAgents, newHandler4.create);
router5.post("/:id/update", authentication, validateAdventitiousAgents, newHandler4.update);
router5.post("/upsert", authentication, validateAdventitiousAgents, newHandler4.upsert);
router5.delete("/:id/delete", authentication, newHandler4.delete);
router5.get("/:id", authentication, newHandler4.get);
router5.get("", authentication, newHandler4.list);
var router_default5 = router5;

// apps/backend_service/src/controllers/safety_assessment/router.ts
import express9 from "express";

// apps/backend_service/src/controllers/safety_assessment/induced_inflammation/router.ts
import express6 from "express";

// apps/backend_service/src/controllers/safety_assessment/induced_inflammation/service.ts
var InducedInflammationService = class {
  async create(data) {
    try {
      return await createDocument(InducedInflammation, data);
    } catch (err) {
      console.log("Error ====>>>", err);
      throw err;
    }
  }
  async upsert(query, data) {
    try {
      return await upsertDocument(InducedInflammation, query, data);
    } catch (err) {
      console.log("Error ====>>>", err);
      throw err;
    }
  }
  async update(query, data) {
    try {
      return await updateDocument(InducedInflammation, query, data);
    } catch (err) {
      console.log("Error ====>>>", err);
      throw err;
    }
  }
  async delete(query) {
    try {
      return await deleteDocument(InducedInflammation, query);
    } catch (err) {
      console.log("Error ====>>>", err);
      throw err;
    }
  }
  async get(query) {
    try {
      return await GetInducedInflammation(query);
    } catch (err) {
      console.log("Error ====>>>", err);
      throw err;
    }
  }
  async list(query, per_page, page_no, sort) {
    try {
      return await ListInducedInflammation(query, per_page, page_no, sort);
    } catch (err) {
      console.log("Error ====>>>", err);
      throw err;
    }
  }
};
var service_default5 = InducedInflammationService;

// apps/backend_service/src/controllers/safety_assessment/induced_inflammation/handler.ts
var newService5 = new service_default5();
var jsonWebToken5 = new JsonWebToken();
var Handler5 = class {
  async create(req, res, next) {
    try {
      let { body, headers, query } = req;
      if (headers?.authorization) {
        let token = headers.authorization.split(" ")[1];
        if (token) {
          try {
            let decoded = await jsonWebToken5.verify(token);
            body.created_by_id = decoded?.ID;
          } catch {
          }
        }
      }
      if (!body?.project_id && query?.project_id) {
        body.project_id = query.project_id;
      }
      if (!body?.category) {
        body.category = "safety_assessment";
      }
      body.is_active = true;
      body.createdAt = /* @__PURE__ */ new Date();
      let resp = await newService5.create(body);
      return res.status(200).json(apiResponse.SUCCESS_RESP(resp, "InducedInflammation Created Successfully"));
    } catch (err) {
      next(err);
    }
  }
  async upsert(req, res, next) {
    try {
      let { body } = req;
      body.updatedAt = /* @__PURE__ */ new Date();
      let query = {};
      if (body?.id) {
        query.id = body.id;
      } else if (body?.category && body?.project_id) {
        query = {
          "$and": [
            { "category": body?.category },
            { "project_id": body?.project_id }
          ]
        };
      } else if (body?.project_id) {
        query = {
          "$and": [
            { "category": body?.category || "safety_assessment" },
            { "project_id": body?.project_id }
          ]
        };
      } else {
        query = { "category": body?.category || "safety_assessment" };
      }
      let resp = await newService5.upsert(query, body);
      return res.status(200).json(apiResponse.SUCCESS_RESP(resp, "InducedInflammation Upserted Successfully"));
    } catch (err) {
      next(err);
    }
  }
  async update(req, res, next) {
    try {
      let { body, params } = req;
      body.updatedAt = /* @__PURE__ */ new Date();
      let query = {
        "id": params?.id
      };
      let resp = await newService5.update(query, body);
      return res.status(200).json(apiResponse.SUCCESS_RESP(resp, "InducedInflammation Updated Successfully"));
    } catch (err) {
      next(err);
    }
  }
  async delete(req, res, next) {
    try {
      let { params } = req;
      let query = {
        "id": params?.id
      };
      let resp = await newService5.delete(query);
      return res.status(200).json(apiResponse.SUCCESS_RESP(resp, "InducedInflammation Deleted Successfully"));
    } catch (err) {
      next(err);
    }
  }
  async get(req, res, next) {
    try {
      let { params } = req;
      let query = {
        "id": params?.id
      };
      let resp = await newService5.get(query);
      if (resp) {
        return res.status(200).json(apiResponse.SUCCESS_RESP(resp, "InducedInflammation Retrieved Successfully"));
      } else {
        return res.status(404).json(apiResponse.FAILURE_RESP({}, {
          name: "Record Not Found Error",
          message: `Record Not Found`
        }, "Record Not Found"));
      }
    } catch (err) {
      next(err);
    }
  }
  async list(req, res, next) {
    try {
      let { query, headers } = req;
      let decoded = {};
      if (headers?.authorization) {
        let token = headers.authorization.split(" ")[1];
        if (token) {
          try {
            decoded = await jsonWebToken5.verify(token);
          } catch {
          }
        }
      }
      let filterQuery = {};
      let and_conditions = [];
      const roleCode = decoded?.role?.code;
      if (typeof roleCode === "string" && roleCode.toUpperCase() === "USER") {
        and_conditions.push({ status: { $ne: "new" } });
      }
      if (!(typeof query?.is_active === "undefined")) {
        filterQuery.is_active = query?.is_active === "true" || query?.is_active === true;
      }
      if (!(typeof query?.category === "undefined")) {
        filterQuery.category = query?.category;
      }
      if (!(typeof query?.project_id === "undefined")) {
        filterQuery.project_id = isNaN(Number(query?.project_id)) ? query?.project_id : Number(query?.project_id);
      }
      if (!(typeof query?.status === "undefined")) {
        filterQuery.status = query?.status;
      }
      if (!(typeof query?.drug_name === "undefined")) {
        filterQuery.drug_name = { $regex: query?.drug_name, $options: "i" };
      }
      if (!(typeof query?.batch_no === "undefined")) {
        filterQuery.batch_no = query?.batch_no;
      }
      if (!(typeof query?.marker === "undefined")) {
        filterQuery.marker = query?.marker;
      }
      let sort = { "createdAt": -1 };
      let per_page = parseInt(query?.per_page) || -1;
      let page_no = 1;
      if (!(typeof query?.page_no === "undefined") && parseInt(query?.page_no) !== 0) {
        page_no = parseInt(query?.page_no);
      }
      if (and_conditions.length > 0) {
        filterQuery = {
          ...filterQuery,
          "$and": and_conditions
        };
      }
      let resp = await newService5.list(filterQuery, per_page, page_no, sort);
      return res.status(200).json(apiResponse.SUCCESS_RESP_WITH_PAGINATION(resp?.pagination, resp?.resp, "InducedInflammation retrieved Successfully"));
    } catch (err) {
      next(err);
    }
  }
};
var handler_default5 = Handler5;

// apps/backend_service/src/controllers/safety_assessment/induced_inflammation/validation.ts
import { z as z5 } from "zod";
var RelativePotencySchema = z5.object({
  value: z5.number().optional(),
  unit: z5.string().optional(),
  method: z5.string().optional()
}).passthrough();
var StandardCurveSchema = z5.object({
  parameters: z5.any().optional(),
  table: z5.array(z5.any()).optional()
}).passthrough();
var PotencyCurveSchema = z5.object({
  parameters: z5.any().optional(),
  table: z5.array(z5.any()).optional()
}).passthrough();
var InducedInflammationSchema = z5.object({
  project_id: z5.union([z5.number(), z5.string()]).optional(),
  category: z5.string().optional(),
  drug_name: z5.string().optional(),
  batch_no: z5.string().optional(),
  marker: z5.string().optional(),
  dilution_factor: z5.number().optional(),
  subtract_blank: z5.boolean().optional(),
  method: z5.string().optional(),
  test_drug_group: z5.string().optional(),
  reference_drug_group: z5.string().optional(),
  available_sample_groups: z5.array(z5.string()).optional(),
  warnings: z5.array(z5.any()).optional(),
  blank: z5.number().optional(),
  n_blank: z5.number().optional(),
  relative_potency: RelativePotencySchema.optional(),
  standard_curve: StandardCurveSchema.optional(),
  potency_curve: PotencyCurveSchema.optional(),
  samples: z5.array(z5.any()).optional(),
  graphs: z5.any().optional(),
  exports: z5.any().optional(),
  uploaded_file: z5.any().optional(),
  message: z5.string().optional(),
  success: z5.boolean().optional(),
  status: z5.string().optional(),
  is_active: z5.boolean().optional()
}).passthrough();
function validateInducedInflammation(req, res, next) {
  const result = InducedInflammationSchema.safeParse(req.body);
  if (!result.success) {
    const issues = result?.error?.issues || [];
    return res.status(500).json(apiResponse.FAILURE_RESP({}, issues, "Validation Failed"));
  }
  return next();
}

// apps/backend_service/src/controllers/safety_assessment/induced_inflammation/router.ts
var newHandler5 = new handler_default5();
var router6 = express6.Router();
router6.post("/create", authentication, validateInducedInflammation, newHandler5.create);
router6.post("/:id/update", authentication, validateInducedInflammation, newHandler5.update);
router6.post("/upsert", authentication, validateInducedInflammation, newHandler5.upsert);
router6.delete("/:id/delete", authentication, newHandler5.delete);
router6.get("/:id", authentication, newHandler5.get);
router6.get("", authentication, newHandler5.list);
var router_default6 = router6;

// apps/backend_service/src/controllers/safety_assessment/hypersensitivity/router.ts
import express7 from "express";

// apps/backend_service/src/controllers/safety_assessment/hypersensitivity/service.ts
var HypersensitivityService = class {
  async create(data) {
    try {
      return await createDocument(Hypersensitivity, data);
    } catch (err) {
      console.log("Error ====>>>", err);
      throw err;
    }
  }
  async upsert(query, data) {
    try {
      return await UpsertHypersensitivity(query, data);
    } catch (err) {
      console.log("Error ====>>>", err);
      throw err;
    }
  }
  async update(query, data) {
    try {
      return await updateDocument(Hypersensitivity, query, data);
    } catch (err) {
      console.log("Error ====>>>", err);
      throw err;
    }
  }
  async delete(query) {
    try {
      return await deleteDocument(Hypersensitivity, query);
    } catch (err) {
      console.log("Error ====>>>", err);
      throw err;
    }
  }
  async get(query) {
    try {
      return await GetHypersensitivity(query);
    } catch (err) {
      console.log("Error ====>>>", err);
      throw err;
    }
  }
  async list(query, per_page, page_no, sort) {
    try {
      return await ListHypersensitivity(query, per_page, page_no, sort);
    } catch (err) {
      console.log("Error ====>>>", err);
      throw err;
    }
  }
};
var service_default6 = HypersensitivityService;

// apps/backend_service/src/controllers/safety_assessment/hypersensitivity/handler.ts
var newService6 = new service_default6();
var jsonWebToken6 = new JsonWebToken();
function normalizePayload3(body, query) {
  if (!body || typeof body !== "object") {
    body = {};
  }
  if (body.data && typeof body.data === "object" && !Array.isArray(body.data)) {
    body = { ...body.data, ...body };
    delete body.data;
  }
  if (!body.project_id && query?.project_id) {
    body.project_id = query.project_id;
  }
  if (body.project_id !== void 0 && !isNaN(Number(body.project_id))) {
    body.project_id = Number(body.project_id);
  }
  if (!body.category) {
    body.category = "hypersensitivity";
  }
  if (body.status === void 0) {
    body.status = "completed";
  }
  if (body.is_active === void 0) {
    body.is_active = true;
  }
  return body;
}
var Handler6 = class {
  async create(req, res, next) {
    try {
      let { body, headers, query } = req;
      let decoded = {};
      if (headers?.authorization) {
        let token = headers.authorization.split(" ")[1];
        if (token) {
          try {
            decoded = await jsonWebToken6.verify(token);
          } catch {
          }
        }
      }
      body = normalizePayload3(body, query);
      body.is_active = true;
      if (decoded?.ID) {
        body.created_by_id = decoded?.ID;
      }
      body.createdAt = /* @__PURE__ */ new Date();
      let resp = await newService6.create(body);
      return res.status(200).json(apiResponse.SUCCESS_RESP(resp, "Hypersensitivity Created Successfully"));
    } catch (err) {
      next(err);
    }
  }
  async upsert(req, res, next) {
    try {
      let { body, headers, query: reqQuery } = req;
      let decoded = {};
      if (headers?.authorization) {
        let token = headers.authorization.split(" ")[1];
        if (token) {
          try {
            decoded = await jsonWebToken6.verify(token);
          } catch {
          }
        }
      }
      body = normalizePayload3(body, reqQuery);
      body.updatedAt = /* @__PURE__ */ new Date();
      if (decoded?.ID) {
        body.updated_by_id = decoded?.ID;
      }
      let query = {};
      if (body?.id !== void 0 && !isNaN(Number(body.id))) {
        query = { id: Number(body.id) };
      } else if (body?.project_id !== void 0 && body?.category) {
        query = {
          $and: [
            { project_id: Number(body.project_id) },
            { category: body.category }
          ]
        };
      } else if (body?.project_id !== void 0) {
        query = { project_id: Number(body.project_id) };
      } else {
        query = { category: body?.category || "hypersensitivity" };
      }
      let resp = await newService6.upsert(query, body);
      return res.status(200).json(apiResponse.SUCCESS_RESP(resp, "Hypersensitivity Upserted Successfully"));
    } catch (err) {
      next(err);
    }
  }
  async update(req, res, next) {
    try {
      let { body, params, query: reqQuery } = req;
      body = normalizePayload3(body, reqQuery);
      body.updatedAt = /* @__PURE__ */ new Date();
      let idParam = params?.id;
      let query = {};
      if (idParam !== void 0 && !isNaN(Number(idParam))) {
        query = {
          $or: [
            { id: Number(idParam) },
            { project_id: Number(idParam) }
          ]
        };
      } else {
        query = { id: idParam };
      }
      let resp = await newService6.update(query, body);
      return res.status(200).json(apiResponse.SUCCESS_RESP(resp, "Hypersensitivity Updated Successfully"));
    } catch (err) {
      next(err);
    }
  }
  async delete(req, res, next) {
    try {
      let { params } = req;
      let idParam = params?.id;
      let query = {};
      if (idParam !== void 0 && !isNaN(Number(idParam))) {
        query = {
          $or: [
            { id: Number(idParam) },
            { project_id: Number(idParam) }
          ]
        };
      } else {
        query = { id: idParam };
      }
      let resp = await newService6.delete(query);
      return res.status(200).json(apiResponse.SUCCESS_RESP(resp, "Hypersensitivity Deleted Successfully"));
    } catch (err) {
      next(err);
    }
  }
  async get(req, res, next) {
    try {
      let { params } = req;
      let idParam = params?.id;
      let query = {};
      if (idParam !== void 0 && !isNaN(Number(idParam))) {
        query = {
          $or: [
            { id: Number(idParam) },
            { project_id: Number(idParam) }
          ]
        };
      } else {
        query = { id: idParam };
      }
      let resp = await newService6.get(query);
      if (resp) {
        return res.status(200).json(apiResponse.SUCCESS_RESP(resp, "Hypersensitivity Retrieved Successfully"));
      } else {
        return res.status(404).json(apiResponse.FAILURE_RESP({}, {
          name: "Record Not Found Error",
          message: `Record Not Found`
        }, "Record Not Found"));
      }
    } catch (err) {
      next(err);
    }
  }
  async list(req, res, next) {
    try {
      let { query, headers } = req;
      let decoded = {};
      if (headers?.authorization) {
        let token = headers.authorization.split(" ")[1];
        if (token) {
          try {
            decoded = await jsonWebToken6.verify(token);
          } catch {
          }
        }
      }
      let filterQuery = {};
      let and_conditions = [];
      const roleCode = decoded?.role?.code;
      if (typeof roleCode === "string" && roleCode.toUpperCase() === "USER") {
        and_conditions.push({ status: { $ne: "new" } });
      }
      if (!(typeof query?.is_active === "undefined")) {
        filterQuery.is_active = query?.is_active === "true" || query?.is_active === true;
      }
      if (!(typeof query?.category === "undefined")) {
        filterQuery.category = query?.category;
      }
      if (!(typeof query?.project_id === "undefined")) {
        filterQuery.project_id = isNaN(Number(query?.project_id)) ? query?.project_id : Number(query?.project_id);
      }
      if (!(typeof query?.status === "undefined")) {
        filterQuery.status = query?.status;
      }
      if (!(typeof query?.drug_name === "undefined")) {
        filterQuery.drug_name = { $regex: query?.drug_name, $options: "i" };
      }
      if (!(typeof query?.batch_no === "undefined")) {
        filterQuery.batch_no = query?.batch_no;
      }
      let sort = { "createdAt": -1 };
      let per_page = parseInt(query?.per_page) || -1;
      let page_no = 1;
      if (!(typeof query?.page_no === "undefined") && parseInt(query?.page_no) !== 0) {
        page_no = parseInt(query?.page_no);
      }
      if (and_conditions.length > 0) {
        filterQuery = {
          ...filterQuery,
          "$and": and_conditions
        };
      }
      let resp = await newService6.list(filterQuery, per_page, page_no, sort);
      return res.status(200).json(apiResponse.SUCCESS_RESP_WITH_PAGINATION(resp?.pagination, resp?.resp, "Hypersensitivity retrieved Successfully"));
    } catch (err) {
      next(err);
    }
  }
};
var handler_default6 = Handler6;

// apps/backend_service/src/controllers/safety_assessment/hypersensitivity/validation.ts
import { z as z6 } from "zod";
var HypersensitivitySchema = z6.object({
  id: z6.union([z6.number(), z6.string()]).optional(),
  project_id: z6.union([z6.number(), z6.string()]).optional(),
  category: z6.string().optional(),
  drug_name: z6.string().optional(),
  batch_no: z6.string().optional(),
  analysis_types: z6.array(z6.string()).optional(),
  input_images_received: z6.number().optional(),
  results: z6.any().optional(),
  errors: z6.any().optional(),
  graphs: z6.any().optional(),
  cd25_file: z6.string().optional(),
  ifngamma_file: z6.string().optional(),
  status: z6.string().optional(),
  is_active: z6.boolean().optional(),
  created_by_id: z6.number().optional(),
  updated_by_id: z6.number().optional()
}).passthrough();
function validateHypersensitivity(req, res, next) {
  const payload = req.body?.data && typeof req.body.data === "object" && !Array.isArray(req.body.data) ? { ...req.body.data, ...req.body } : req.body;
  const result = HypersensitivitySchema.safeParse(payload);
  if (!result.success) {
    const issues = result?.error?.issues || [];
    return res.status(500).json(apiResponse.FAILURE_RESP({}, issues, "Validation Failed"));
  }
  return next();
}

// apps/backend_service/src/controllers/safety_assessment/hypersensitivity/router.ts
var newHandler6 = new handler_default6();
var router7 = express7.Router();
router7.post("/create", authentication, validateHypersensitivity, newHandler6.create);
router7.post("/:id/update", authentication, validateHypersensitivity, newHandler6.update);
router7.post("/upsert", authentication, validateHypersensitivity, newHandler6.upsert);
router7.delete("/:id/delete", authentication, newHandler6.delete);
router7.get("/:id", authentication, newHandler6.get);
router7.get("", authentication, newHandler6.list);
var router_default7 = router7;

// apps/backend_service/src/controllers/safety_assessment/mycoplasma_testing/router.ts
import express8 from "express";

// apps/backend_service/src/controllers/safety_assessment/mycoplasma_testing/service.ts
var MycoplasmaTestingService = class {
  async create(data) {
    try {
      return await createDocument(MycoplasmaTesting, data);
    } catch (err) {
      console.log("Error ====>>>", err);
      throw err;
    }
  }
  async upsert(query, data) {
    try {
      return await upsertDocument(MycoplasmaTesting, query, data);
    } catch (err) {
      console.log("Error ====>>>", err);
      throw err;
    }
  }
  async update(query, data) {
    try {
      return await updateDocument(MycoplasmaTesting, query, data);
    } catch (err) {
      console.log("Error ====>>>", err);
      throw err;
    }
  }
  async delete(query) {
    try {
      return await deleteDocument(MycoplasmaTesting, query);
    } catch (err) {
      console.log("Error ====>>>", err);
      throw err;
    }
  }
  async get(query) {
    try {
      return await GetMycoplasmaTesting(query);
    } catch (err) {
      console.log("Error ====>>>", err);
      throw err;
    }
  }
  async list(query, per_page, page_no, sort) {
    try {
      return await ListMycoplasmaTesting(query, per_page, page_no, sort);
    } catch (err) {
      console.log("Error ====>>>", err);
      throw err;
    }
  }
};
var service_default7 = MycoplasmaTestingService;

// apps/backend_service/src/controllers/safety_assessment/mycoplasma_testing/handler.ts
var newService7 = new service_default7();
var jsonWebToken7 = new JsonWebToken();
var normalizeMycoplasmaPayload = (data, query) => {
  if (!data || typeof data !== "object") {
    data = {};
  }
  if (data.data && typeof data.data === "object" && !Array.isArray(data.data)) {
    data = {
      ...data.data,
      ...data
    };
    delete data.data;
  }
  if ((data.project_id === void 0 || data.project_id === null || data.project_id === "") && query?.project_id) {
    data.project_id = isNaN(Number(query.project_id)) ? query.project_id : Number(query.project_id);
  }
  if (data.project_id !== void 0 && data.project_id !== null && !isNaN(Number(data.project_id))) {
    data.project_id = Number(data.project_id);
  }
  if (!data.category && query?.category) {
    data.category = query.category;
  }
  if (!data.category) {
    data.category = "safety_assessment";
  }
  if (data.replicates && Array.isArray(data.replicates)) {
    data.replicates = data.replicates.map((rep) => ({
      replicate: rep.replicate || rep.name,
      target_ct: rep.target_ct !== void 0 ? rep.target_ct : null,
      positive_control_ct: rep.positive_control_ct !== void 0 ? rep.positive_control_ct : null,
      negative_control_ct: rep.negative_control_ct !== void 0 ? rep.negative_control_ct : null,
      result: rep.result || "Not detected"
    }));
  } else {
    data.replicates = [];
  }
  if (data.internal_control_ct === void 0) {
    data.internal_control_ct = null;
  }
  if (!data.warnings || !Array.isArray(data.warnings)) {
    data.warnings = [];
  }
  if (!data.status) {
    data.status = "completed";
  }
  return data;
};
var Handler7 = class {
  async create(req, res, next) {
    try {
      let { body, headers, query } = req;
      body = normalizeMycoplasmaPayload(body, query);
      if (headers?.authorization) {
        let token = headers.authorization.split(" ")[1];
        if (token) {
          try {
            let decoded = await jsonWebToken7.verify(token);
            body.created_by_id = decoded?.ID;
          } catch {
          }
        }
      }
      if (!body?.project_id && query?.project_id) {
        body.project_id = query.project_id;
      }
      if (!body?.category) {
        body.category = "safety_assessment";
      }
      body.is_active = true;
      body.createdAt = /* @__PURE__ */ new Date();
      let resp = await newService7.create(body);
      return res.status(200).json(apiResponse.SUCCESS_RESP(resp, "MycoplasmaTesting Created Successfully"));
    } catch (err) {
      next(err);
    }
  }
  async upsert(req, res, next) {
    try {
      let { body, query } = req;
      body = normalizeMycoplasmaPayload(body, query);
      body.updatedAt = /* @__PURE__ */ new Date();
      let filterQuery = {};
      if (body?.id) {
        filterQuery.id = body.id;
      } else if (body?.category && body?.project_id) {
        filterQuery = {
          "$and": [
            { "category": body?.category },
            { "project_id": body?.project_id }
          ]
        };
      } else if (body?.project_id) {
        filterQuery = {
          "$and": [
            { "category": body?.category || "safety_assessment" },
            { "project_id": body?.project_id }
          ]
        };
      } else {
        filterQuery = { "category": body?.category || "safety_assessment" };
      }
      let resp = await newService7.upsert(filterQuery, body);
      return res.status(200).json(apiResponse.SUCCESS_RESP(resp, "MycoplasmaTesting Upserted Successfully"));
    } catch (err) {
      next(err);
    }
  }
  async update(req, res, next) {
    try {
      let { body, params, query } = req;
      body = normalizeMycoplasmaPayload(body, query);
      body.updatedAt = /* @__PURE__ */ new Date();
      const targetId = params?.id !== void 0 ? !isNaN(Number(params.id)) ? Number(params.id) : params.id : body?.id !== void 0 ? !isNaN(Number(body.id)) ? Number(body.id) : body.id : void 0;
      let filterQuery = {
        "id": targetId
      };
      let resp = await newService7.update(filterQuery, body);
      return res.status(200).json(apiResponse.SUCCESS_RESP(resp, "MycoplasmaTesting Updated Successfully"));
    } catch (err) {
      next(err);
    }
  }
  async delete(req, res, next) {
    try {
      let { params } = req;
      let query = {
        "id": !isNaN(Number(params?.id)) ? Number(params.id) : params?.id
      };
      let resp = await newService7.delete(query);
      return res.status(200).json(apiResponse.SUCCESS_RESP(resp, "MycoplasmaTesting Deleted Successfully"));
    } catch (err) {
      next(err);
    }
  }
  async get(req, res, next) {
    try {
      let { params } = req;
      let query = {
        "id": !isNaN(Number(params?.id)) ? Number(params.id) : params?.id
      };
      let resp = await newService7.get(query);
      if (resp) {
        return res.status(200).json(apiResponse.SUCCESS_RESP(resp, "MycoplasmaTesting Retrieved Successfully"));
      } else {
        return res.status(404).json(apiResponse.FAILURE_RESP({}, {
          name: "Record Not Found Error",
          message: `Record Not Found`
        }, "Record Not Found"));
      }
    } catch (err) {
      next(err);
    }
  }
  async list(req, res, next) {
    try {
      let { query, headers } = req;
      let decoded = {};
      if (headers?.authorization) {
        let token = headers.authorization.split(" ")[1];
        if (token) {
          try {
            decoded = await jsonWebToken7.verify(token);
          } catch {
          }
        }
      }
      let filterQuery = {};
      let and_conditions = [];
      const roleCode = decoded?.role?.code;
      if (typeof roleCode === "string" && roleCode.toUpperCase() === "USER") {
        and_conditions.push({ status: { $ne: "new" } });
      }
      if (!(typeof query?.is_active === "undefined")) {
        filterQuery.is_active = query?.is_active === "true" || query?.is_active === true;
      }
      if (!(typeof query?.category === "undefined")) {
        filterQuery.category = query?.category;
      }
      if (!(typeof query?.project_id === "undefined")) {
        filterQuery.project_id = isNaN(Number(query?.project_id)) ? query?.project_id : Number(query?.project_id);
      }
      if (!(typeof query?.status === "undefined")) {
        filterQuery.status = query?.status;
      }
      if (!(typeof query?.sample_id === "undefined")) {
        filterQuery.sample_id = query?.sample_id;
      }
      let sort = { "createdAt": -1 };
      let per_page = parseInt(query?.per_page) || -1;
      let page_no = 1;
      if (!(typeof query?.page_no === "undefined") && parseInt(query?.page_no) !== 0) {
        page_no = parseInt(query?.page_no);
      }
      if (and_conditions.length > 0) {
        filterQuery = {
          ...filterQuery,
          "$and": and_conditions
        };
      }
      let resp = await newService7.list(filterQuery, per_page, page_no, sort);
      return res.status(200).json(apiResponse.SUCCESS_RESP_WITH_PAGINATION(resp?.pagination, resp?.resp, "MycoplasmaTesting retrieved Successfully"));
    } catch (err) {
      next(err);
    }
  }
};
var handler_default7 = Handler7;

// apps/backend_service/src/controllers/safety_assessment/mycoplasma_testing/validation.ts
import { z as z7 } from "zod";
var ReplicateItemSchema = z7.object({
  replicate: z7.string().optional(),
  target_ct: z7.union([z7.number(), z7.string(), z7.null()]).optional(),
  positive_control_ct: z7.union([z7.number(), z7.string(), z7.null()]).optional(),
  negative_control_ct: z7.union([z7.number(), z7.string(), z7.null()]).optional(),
  result: z7.string().optional()
}).passthrough();
var MycoplasmaTestingSchema = z7.object({
  id: z7.union([z7.number(), z7.string()]).optional(),
  project_id: z7.union([z7.number(), z7.string()]).optional(),
  category: z7.string().optional(),
  sample_id: z7.string().optional(),
  result: z7.string().optional(),
  replicates: z7.array(ReplicateItemSchema).optional(),
  internal_control_ct: z7.union([z7.number(), z7.string(), z7.null()]).optional(),
  extraction_blank: z7.string().nullable().optional(),
  warnings: z7.array(z7.any()).optional(),
  status: z7.string().optional(),
  is_active: z7.boolean().optional()
}).passthrough();
function validateMycoplasmaTesting(req, res, next) {
  const result = MycoplasmaTestingSchema.safeParse(req.body);
  if (!result.success) {
    const issues = result?.error?.issues || [];
    return res.status(500).json(apiResponse.FAILURE_RESP({}, issues, "Validation Failed"));
  }
  return next();
}

// apps/backend_service/src/controllers/safety_assessment/mycoplasma_testing/router.ts
var newHandler7 = new handler_default7();
var router8 = express8.Router();
router8.post("/create", authentication, validateMycoplasmaTesting, newHandler7.create);
router8.post("/:id/update", authentication, validateMycoplasmaTesting, newHandler7.update);
router8.post("/upsert", authentication, validateMycoplasmaTesting, newHandler7.upsert);
router8.delete("/:id/delete", authentication, newHandler7.delete);
router8.get("/:id", authentication, newHandler7.get);
router8.get("", authentication, newHandler7.list);
var router_default8 = router8;

// apps/backend_service/src/controllers/safety_assessment/router.ts
var router9 = express9.Router();
router9.use("/adventitious-agents", router_default5);
router9.use("/adventitious_agents", router_default5);
router9.use("/induced-inflammation", router_default6);
router9.use("/induced_inflammation", router_default6);
router9.use("/hypersensitivity", router_default7);
router9.use("/mycoplasma-testing", router_default8);
router9.use("/mycoplasma_testing", router_default8);
router9.use("/", router_default5);
var router_default9 = router9;

// apps/backend_service/src/controllers/efficacy_assessment/wound_healing/router.ts
import express10 from "express";

// apps/backend_service/src/controllers/efficacy_assessment/wound_healing/service.ts
var WoundHealingService = class {
  async create(data) {
    try {
      return await createDocument(WoundHealing, data);
    } catch (err) {
      console.log("Error ====>>>", err);
      throw err;
    }
  }
  async upsert(query, data) {
    try {
      return await UpsertWoundHealing(query, data);
    } catch (err) {
      console.log("Error ====>>>", err);
      throw err;
    }
  }
  async update(query, data) {
    try {
      return await updateDocument(WoundHealing, query, data);
    } catch (err) {
      console.log("Error ====>>>", err);
      throw err;
    }
  }
  async delete(query) {
    try {
      return await deleteDocument(WoundHealing, query);
    } catch (err) {
      console.log("Error ====>>>", err);
      throw err;
    }
  }
  async get(query) {
    try {
      return await GetWoundHealing(query);
    } catch (err) {
      console.log("Error ====>>>", err);
      throw err;
    }
  }
  async list(query, per_page, page_no, sort) {
    try {
      return await ListWoundHealing(query, per_page, page_no, sort);
    } catch (err) {
      console.log("Error ====>>>", err);
      throw err;
    }
  }
};
var service_default8 = WoundHealingService;

// apps/backend_service/src/controllers/efficacy_assessment/wound_healing/handler.ts
var newService8 = new service_default8();
var jsonWebToken8 = new JsonWebToken();
function normalizePayload4(body, query) {
  if (!body || typeof body !== "object") {
    body = {};
  }
  if (body.data && typeof body.data === "object" && !Array.isArray(body.data)) {
    body = { ...body.data, ...body };
    delete body.data;
  }
  if ((body.project_id === void 0 || body.project_id === null || body.project_id === "") && query?.project_id) {
    body.project_id = query.project_id;
  }
  if (body.project_id !== void 0 && body.project_id !== null && !isNaN(Number(body.project_id))) {
    body.project_id = Number(body.project_id);
  }
  if (body.id !== void 0 && body.id !== null && !isNaN(Number(body.id))) {
    body.id = Number(body.id);
  }
  if (!body.category) {
    body.category = "efficacy_assessment";
  }
  if (body.status === void 0) {
    body.status = "completed";
  }
  if (body.is_active === void 0) {
    body.is_active = true;
  }
  return body;
}
var Handler8 = class {
  async create(req, res, next) {
    try {
      let { body, headers, query } = req;
      let decoded = {};
      if (headers?.authorization) {
        let token = headers.authorization.split(" ")[1];
        if (token) {
          try {
            decoded = await jsonWebToken8.verify(token);
          } catch {
          }
        }
      }
      body = normalizePayload4(body, query);
      body.is_active = true;
      if (decoded?.ID) {
        body.created_by_id = decoded?.ID;
      }
      body.createdAt = /* @__PURE__ */ new Date();
      let resp = await newService8.create(body);
      return res.status(200).json(apiResponse.SUCCESS_RESP(resp, "WoundHealing Created Successfully"));
    } catch (err) {
      next(err);
    }
  }
  async upsert(req, res, next) {
    try {
      let { body, headers, query: reqQuery } = req;
      let decoded = {};
      if (headers?.authorization) {
        let token = headers.authorization.split(" ")[1];
        if (token) {
          try {
            decoded = await jsonWebToken8.verify(token);
          } catch {
          }
        }
      }
      body = normalizePayload4(body, reqQuery);
      body.updatedAt = /* @__PURE__ */ new Date();
      if (decoded?.ID) {
        body.updated_by_id = decoded?.ID;
      }
      let query = {};
      if (body?.id !== void 0 && !isNaN(Number(body.id))) {
        query = { id: Number(body.id) };
      } else if (body?.project_id !== void 0 && body?.category) {
        query = {
          $and: [
            { project_id: Number(body.project_id) },
            { category: body.category }
          ]
        };
      } else if (body?.project_id !== void 0) {
        query = { project_id: Number(body.project_id) };
      } else {
        query = { category: body?.category || "efficacy_assessment" };
      }
      let resp = await newService8.upsert(query, body);
      return res.status(200).json(apiResponse.SUCCESS_RESP(resp, "WoundHealing Upserted Successfully"));
    } catch (err) {
      next(err);
    }
  }
  async update(req, res, next) {
    try {
      let { body, params, query: reqQuery } = req;
      body = normalizePayload4(body, reqQuery);
      body.updatedAt = /* @__PURE__ */ new Date();
      let idParam = params?.id;
      let query = {};
      if (idParam !== void 0 && !isNaN(Number(idParam))) {
        query = {
          $or: [
            { id: Number(idParam) },
            { project_id: Number(idParam) }
          ]
        };
      } else {
        query = { id: idParam };
      }
      let resp = await newService8.update(query, body);
      return res.status(200).json(apiResponse.SUCCESS_RESP(resp, "WoundHealing Updated Successfully"));
    } catch (err) {
      next(err);
    }
  }
  async delete(req, res, next) {
    try {
      let { params } = req;
      let idParam = params?.id;
      let query = {};
      if (idParam !== void 0 && !isNaN(Number(idParam))) {
        query = {
          $or: [
            { id: Number(idParam) },
            { project_id: Number(idParam) }
          ]
        };
      } else {
        query = { id: idParam };
      }
      let resp = await newService8.delete(query);
      return res.status(200).json(apiResponse.SUCCESS_RESP(resp, "WoundHealing Deleted Successfully"));
    } catch (err) {
      next(err);
    }
  }
  async get(req, res, next) {
    try {
      let { params } = req;
      let idParam = params?.id;
      let query = {};
      if (idParam !== void 0 && !isNaN(Number(idParam))) {
        query = {
          $or: [
            { id: Number(idParam) },
            { project_id: Number(idParam) }
          ]
        };
      } else {
        query = { id: idParam };
      }
      let resp = await newService8.get(query);
      if (resp) {
        return res.status(200).json(apiResponse.SUCCESS_RESP(resp, "WoundHealing Retrieved Successfully"));
      } else {
        return res.status(404).json(apiResponse.FAILURE_RESP({}, {
          name: "Record Not Found Error",
          message: `Record Not Found`
        }, "Record Not Found"));
      }
    } catch (err) {
      next(err);
    }
  }
  async list(req, res, next) {
    try {
      let { query, headers } = req;
      let decoded = {};
      if (headers?.authorization) {
        let token = headers.authorization.split(" ")[1];
        if (token) {
          try {
            decoded = await jsonWebToken8.verify(token);
          } catch {
          }
        }
      }
      let filterQuery = {};
      let and_conditions = [];
      const roleCode = decoded?.role?.code;
      if (typeof roleCode === "string" && roleCode.toUpperCase() === "USER") {
        and_conditions.push({ status: { $ne: "new" } });
      }
      if (!(typeof query?.is_active === "undefined")) {
        filterQuery.is_active = query?.is_active === "true" || query?.is_active === true;
      }
      if (!(typeof query?.category === "undefined")) {
        filterQuery.category = query?.category;
      }
      if (!(typeof query?.project_id === "undefined")) {
        filterQuery.project_id = isNaN(Number(query?.project_id)) ? query?.project_id : Number(query?.project_id);
      }
      if (!(typeof query?.status === "undefined")) {
        filterQuery.status = query?.status;
      }
      if (!(typeof query?.patient_id === "undefined")) {
        filterQuery.patient_id = query?.patient_id;
      }
      if (!(typeof query?.analysis_type === "undefined")) {
        filterQuery.analysis_type = { $regex: query?.analysis_type, $options: "i" };
      }
      let sort = { "createdAt": -1 };
      let per_page = parseInt(query?.per_page) || -1;
      let page_no = 1;
      if (!(typeof query?.page_no === "undefined") && parseInt(query?.page_no) !== 0) {
        page_no = parseInt(query?.page_no);
      }
      if (and_conditions.length > 0) {
        filterQuery = {
          ...filterQuery,
          "$and": and_conditions
        };
      }
      let resp = await newService8.list(filterQuery, per_page, page_no, sort);
      return res.status(200).json(apiResponse.SUCCESS_RESP_WITH_PAGINATION(resp?.pagination, resp?.resp, "WoundHealing retrieved Successfully"));
    } catch (err) {
      next(err);
    }
  }
};
var handler_default8 = Handler8;

// apps/backend_service/src/controllers/efficacy_assessment/wound_healing/validation.ts
import { z as z8 } from "zod";
var ImageItemSchema = z8.object({
  image_id: z8.string().optional(),
  filename: z8.string().optional(),
  sample_group: z8.string().optional(),
  time_hours: z8.union([z8.number(), z8.array(z8.number()), z8.string()]).optional(),
  image_urls: z8.array(z8.string()).optional(),
  width: z8.number().optional(),
  height: z8.number().optional(),
  detected_format: z8.string().optional()
}).passthrough();
var WoundHealingSchema = z8.object({
  id: z8.union([z8.number(), z8.string()]).optional(),
  project_id: z8.union([z8.number(), z8.string()]).optional(),
  category: z8.string().optional(),
  analysis_type: z8.string().optional(),
  patient_id: z8.string().optional(),
  calculation_method: z8.any().optional(),
  app_inputs: z8.any().optional(),
  image_count: z8.number().optional(),
  images: z8.array(ImageItemSchema).optional(),
  results: z8.any().optional(),
  graphs: z8.any().optional(),
  detected_wound_images: z8.any().optional(),
  output_images: z8.any().optional(),
  status: z8.string().optional(),
  is_active: z8.boolean().optional(),
  created_by_id: z8.number().optional(),
  updated_by_id: z8.number().optional()
}).passthrough();
function validateWoundHealing(req, res, next) {
  const payload = req.body?.data && typeof req.body.data === "object" && !Array.isArray(req.body.data) ? { ...req.body.data, ...req.body } : req.body;
  const result = WoundHealingSchema.safeParse(payload);
  if (!result.success) {
    const issues = result?.error?.issues || [];
    return res.status(500).json(apiResponse.FAILURE_RESP({}, issues, "Validation Failed"));
  }
  return next();
}

// apps/backend_service/src/controllers/efficacy_assessment/wound_healing/router.ts
var newHandler8 = new handler_default8();
var router10 = express10.Router();
router10.post("/create", authentication, validateWoundHealing, newHandler8.create);
router10.post("/:id/update", authentication, validateWoundHealing, newHandler8.update);
router10.post("/upsert", authentication, validateWoundHealing, newHandler8.upsert);
router10.delete("/:id/delete", authentication, newHandler8.delete);
router10.get("/:id", authentication, newHandler8.get);
router10.get("", authentication, newHandler8.list);
var router_default10 = router10;

// apps/backend_service/src/controllers/efficacy_assessment/barrier_integrity/router.ts
import express11 from "express";

// apps/backend_service/src/controllers/efficacy_assessment/barrier_integrity/service.ts
var BarrierIntegrityService = class {
  async create(data) {
    try {
      return await createDocument(BarrierIntegrity, data);
    } catch (err) {
      console.log("Error ====>>>", err);
      throw err;
    }
  }
  async upsert(query, data) {
    try {
      return await UpsertBarrierIntegrity(query, data);
    } catch (err) {
      console.log("Error ====>>>", err);
      throw err;
    }
  }
  async update(query, data) {
    try {
      return await updateDocument(BarrierIntegrity, query, data);
    } catch (err) {
      console.log("Error ====>>>", err);
      throw err;
    }
  }
  async delete(query) {
    try {
      return await deleteDocument(BarrierIntegrity, query);
    } catch (err) {
      console.log("Error ====>>>", err);
      throw err;
    }
  }
  async get(query) {
    try {
      return await GetBarrierIntegrity(query);
    } catch (err) {
      console.log("Error ====>>>", err);
      throw err;
    }
  }
  async list(query, per_page, page_no, sort) {
    try {
      return await ListBarrierIntegrity(query, per_page, page_no, sort);
    } catch (err) {
      console.log("Error ====>>>", err);
      throw err;
    }
  }
};
var service_default9 = BarrierIntegrityService;

// apps/backend_service/src/controllers/efficacy_assessment/barrier_integrity/handler.ts
var newService9 = new service_default9();
var jsonWebToken9 = new JsonWebToken();
function normalizePayload5(body, query) {
  if (!body || typeof body !== "object") {
    body = {};
  }
  if (body.data && typeof body.data === "object" && !Array.isArray(body.data)) {
    body = {
      ...body.data,
      ...body
    };
    delete body.data;
  }
  if ((body.project_id === void 0 || body.project_id === null || body.project_id === "") && query?.project_id) {
    body.project_id = query.project_id;
  }
  if (body.project_id !== void 0 && body.project_id !== null && !isNaN(Number(body.project_id))) {
    body.project_id = Number(body.project_id);
  }
  if (body.id !== void 0 && body.id !== null && !isNaN(Number(body.id))) {
    body.id = Number(body.id);
  }
  if (!body.category) {
    body.category = "efficacy_assessment";
  }
  if (body.status === void 0) {
    body.status = "completed";
  }
  if (body.is_active === void 0) {
    body.is_active = true;
  }
  return body;
}
var Handler9 = class {
  async create(req, res, next) {
    try {
      let { body, headers, query } = req;
      let decoded = {};
      if (headers?.authorization) {
        let token = headers.authorization.split(" ")[1];
        if (token) {
          try {
            decoded = await jsonWebToken9.verify(token);
          } catch {
          }
        }
      }
      body = normalizePayload5(body, query);
      body.is_active = true;
      if (decoded?.ID) {
        body.created_by_id = decoded?.ID;
      }
      body.createdAt = /* @__PURE__ */ new Date();
      let resp = await newService9.create(body);
      return res.status(200).json(apiResponse.SUCCESS_RESP(resp, "BarrierIntegrity Created Successfully"));
    } catch (err) {
      next(err);
    }
  }
  async upsert(req, res, next) {
    try {
      let { body, headers, query: reqQuery } = req;
      let decoded = {};
      if (headers?.authorization) {
        let token = headers.authorization.split(" ")[1];
        if (token) {
          try {
            decoded = await jsonWebToken9.verify(token);
          } catch {
          }
        }
      }
      body = normalizePayload5(body, reqQuery);
      body.updatedAt = /* @__PURE__ */ new Date();
      if (decoded?.ID) {
        body.updated_by_id = decoded?.ID;
      }
      let query = {};
      if (body?.id !== void 0 && !isNaN(Number(body.id))) {
        query = { id: Number(body.id) };
      } else if (body?.project_id !== void 0 && body?.category) {
        query = {
          $and: [
            { project_id: Number(body.project_id) },
            { category: body.category }
          ]
        };
      } else if (body?.project_id !== void 0) {
        query = { project_id: Number(body.project_id) };
      } else {
        query = { category: body?.category || "efficacy_assessment" };
      }
      let resp = await newService9.upsert(query, body);
      return res.status(200).json(apiResponse.SUCCESS_RESP(resp, "BarrierIntegrity Upserted Successfully"));
    } catch (err) {
      next(err);
    }
  }
  async update(req, res, next) {
    try {
      let { body, params, query: reqQuery } = req;
      body = normalizePayload5(body, reqQuery);
      body.updatedAt = /* @__PURE__ */ new Date();
      let idParam = params?.id;
      let query = {};
      if (idParam !== void 0 && !isNaN(Number(idParam))) {
        query = {
          $or: [
            { id: Number(idParam) },
            { project_id: Number(idParam) }
          ]
        };
      } else {
        query = { id: idParam };
      }
      let resp = await newService9.update(query, body);
      return res.status(200).json(apiResponse.SUCCESS_RESP(resp, "BarrierIntegrity Updated Successfully"));
    } catch (err) {
      next(err);
    }
  }
  async delete(req, res, next) {
    try {
      let { params } = req;
      let idParam = params?.id;
      let query = {};
      if (idParam !== void 0 && !isNaN(Number(idParam))) {
        query = {
          $or: [
            { id: Number(idParam) },
            { project_id: Number(idParam) }
          ]
        };
      } else {
        query = { id: idParam };
      }
      let resp = await newService9.delete(query);
      return res.status(200).json(apiResponse.SUCCESS_RESP(resp, "BarrierIntegrity Deleted Successfully"));
    } catch (err) {
      next(err);
    }
  }
  async get(req, res, next) {
    try {
      let { params } = req;
      let idParam = params?.id;
      let query = {};
      if (idParam !== void 0 && !isNaN(Number(idParam))) {
        query = {
          $or: [
            { id: Number(idParam) },
            { project_id: Number(idParam) }
          ]
        };
      } else {
        query = { id: idParam };
      }
      let resp = await newService9.get(query);
      if (resp) {
        return res.status(200).json(apiResponse.SUCCESS_RESP(resp, "BarrierIntegrity Retrieved Successfully"));
      } else {
        return res.status(404).json(apiResponse.FAILURE_RESP({}, {
          name: "Record Not Found Error",
          message: `Record Not Found`
        }, "Record Not Found"));
      }
    } catch (err) {
      next(err);
    }
  }
  async list(req, res, next) {
    try {
      let { query, headers } = req;
      let decoded = {};
      if (headers?.authorization) {
        let token = headers.authorization.split(" ")[1];
        if (token) {
          try {
            decoded = await jsonWebToken9.verify(token);
          } catch {
          }
        }
      }
      let filterQuery = {};
      let and_conditions = [];
      const roleCode = decoded?.role?.code;
      if (typeof roleCode === "string" && roleCode.toUpperCase() === "USER") {
        and_conditions.push({ status: { $ne: "new" } });
      }
      if (!(typeof query?.is_active === "undefined")) {
        filterQuery.is_active = query?.is_active === "true" || query?.is_active === true;
      }
      if (!(typeof query?.category === "undefined")) {
        filterQuery.category = query?.category;
      }
      if (!(typeof query?.project_id === "undefined")) {
        filterQuery.project_id = isNaN(Number(query?.project_id)) ? query?.project_id : Number(query?.project_id);
      }
      if (!(typeof query?.status === "undefined")) {
        filterQuery.status = query?.status;
      }
      let sort = { "createdAt": -1 };
      let per_page = parseInt(query?.per_page) || -1;
      let page_no = 1;
      if (!(typeof query?.page_no === "undefined") && parseInt(query?.page_no) !== 0) {
        page_no = parseInt(query?.page_no);
      }
      if (and_conditions.length > 0) {
        filterQuery = {
          ...filterQuery,
          "$and": and_conditions
        };
      }
      let resp = await newService9.list(filterQuery, per_page, page_no, sort);
      return res.status(200).json(apiResponse.SUCCESS_RESP_WITH_PAGINATION(resp?.pagination, resp?.resp, "BarrierIntegrity retrieved Successfully"));
    } catch (err) {
      next(err);
    }
  }
};
var handler_default9 = Handler9;

// apps/backend_service/src/controllers/efficacy_assessment/barrier_integrity/validation.ts
import { z as z9 } from "zod";
var BlankResistanceSchema = z9.object({
  values: z9.array(z9.number()).optional(),
  mean: z9.number().optional()
}).passthrough();
var BarrierResultItemSchema = z9.object({
  sample_name: z9.string().optional(),
  type: z9.string().optional(),
  avg: z9.number().optional(),
  std: z9.number().optional(),
  sem: z9.number().optional(),
  n: z9.number().optional()
}).passthrough();
var BarrierIntegritySchema = z9.object({
  id: z9.union([z9.number(), z9.string()]).optional(),
  project_id: z9.union([z9.number(), z9.string()]).optional(),
  category: z9.string().optional().default("efficacy_assessment"),
  input_payload: z9.any().optional(),
  calculation_method: z9.string().optional(),
  membrane_area: z9.number().optional(),
  blank_resistance: BlankResistanceSchema.optional(),
  groups: z9.array(z9.string()).optional(),
  group_types: z9.record(z9.string(), z9.any()).optional(),
  raw_resistance: z9.record(z9.string(), z9.any()).optional(),
  sample_minus_blank: z9.record(z9.string(), z9.any()).optional(),
  teer_values: z9.record(z9.string(), z9.any()).optional(),
  results: z9.array(BarrierResultItemSchema).optional(),
  graphs: z9.record(z9.string(), z9.any()).optional(),
  status: z9.string().optional(),
  is_active: z9.boolean().optional()
}).passthrough();
function validateBarrierIntegrity(req, res, next) {
  let payloadToValidate = req.body?.data && typeof req.body.data === "object" && !Array.isArray(req.body.data) && !req.body.calculation_method && !req.body.blank_resistance ? { ...req.body.data, ...req.body } : req.body;
  const result = BarrierIntegritySchema.safeParse(payloadToValidate);
  if (!result.success) {
    const issues = result?.error?.issues || [];
    return res.status(500).json(apiResponse.FAILURE_RESP({}, issues, "Validation Failed"));
  }
  return next();
}

// apps/backend_service/src/controllers/efficacy_assessment/barrier_integrity/router.ts
var newHandler9 = new handler_default9();
var router11 = express11.Router();
router11.post("/create", authentication, validateBarrierIntegrity, newHandler9.create);
router11.post("/:id/update", authentication, validateBarrierIntegrity, newHandler9.update);
router11.post("/upsert", authentication, validateBarrierIntegrity, newHandler9.upsert);
router11.delete("/:id/delete", authentication, newHandler9.delete);
router11.get("/:id", authentication, newHandler9.get);
router11.get("", authentication, newHandler9.list);
var router_default11 = router11;

// apps/backend_service/src/controllers/efficacy_assessment/router.ts
import express12 from "express";
var router12 = express12.Router();
router12.use("/wound-healing", router_default10);
router12.use("/wound_healing", router_default10);
router12.use("/barrier-integrity", router_default11);
router12.use("/barrier_integrity", router_default11);
router12.use("/", router_default10);
var router_default12 = router12;

// apps/backend_service/src/controllers/dashboard/router.ts
import express13 from "express";

// apps/backend_service/src/controllers/dashboard/service.ts
var DashboardService = class {
  filterStatusKeys(statusAgg) {
    const status = {};
    for (const item of statusAgg) {
      const rawKey = item._id ? String(item._id).trim() : "unspecified";
      const normalized = rawKey.toLowerCase().replace(/[\s-_]+/g, "_");
      if (normalized.includes("in_progress") || normalized === "active") {
        continue;
      }
      status[rawKey] = (status[rawKey] || 0) + item.count;
    }
    return status;
  }
  mergeStatuses(...statusObjects) {
    const merged = {};
    for (const obj of statusObjects) {
      if (obj) {
        for (const [k, v] of Object.entries(obj)) {
          merged[k] = (merged[k] || 0) + v;
        }
      }
    }
    return merged;
  }
  async getSubmoduleMetric(model, filter = {}) {
    const [total, statusAgg] = await Promise.all([
      model.countDocuments(filter),
      model.aggregate([
        { $match: filter },
        { $group: { _id: "$status", count: { $sum: 1 } } }
      ])
    ]);
    return {
      total,
      status: this.filterStatusKeys(statusAgg)
    };
  }
  async getDashboard(query = {}) {
    try {
      const rawProjectId = query?.project_id || query?.id;
      let assayFilter = {};
      let projectFilter = {};
      if (rawProjectId !== void 0 && rawProjectId !== null && rawProjectId !== "") {
        const numProjectId = !isNaN(Number(rawProjectId)) ? Number(rawProjectId) : rawProjectId;
        assayFilter.project_id = numProjectId;
        projectFilter = {
          "$or": [
            { "id": numProjectId },
            { "project_unique_id": String(rawProjectId) }
          ]
        };
      }
      const [totalProjects, projectStatusAgg] = await Promise.all([
        Project.countDocuments(projectFilter),
        Project.aggregate([
          { $match: projectFilter },
          { $group: { _id: "$status", count: { $sum: 1 } } }
        ])
      ]);
      const [
        nociStats,
        growthStats,
        adventitiousStats,
        inducedInflammationStats,
        hypersensitivityStats,
        mycoplasmaStats,
        woundHealingStats,
        barrierIntegrityStats,
        // Distinct project IDs per module
        mechNociProjects,
        mechGrowthProjects,
        safetyAdvProjects,
        safetyInflamProjects,
        safetyHyperProjects,
        safetyMycoProjects,
        effWoundProjects,
        effBarrierProjects
      ] = await Promise.all([
        this.getSubmoduleMetric(NociceptionAssay, assayFilter),
        this.getSubmoduleMetric(GrowthFactorQuantification, assayFilter),
        this.getSubmoduleMetric(AdventitiousAgents, assayFilter),
        this.getSubmoduleMetric(InducedInflammation, assayFilter),
        this.getSubmoduleMetric(Hypersensitivity, assayFilter),
        this.getSubmoduleMetric(MycoplasmaTesting, assayFilter),
        this.getSubmoduleMetric(WoundHealing, assayFilter),
        this.getSubmoduleMetric(BarrierIntegrity, assayFilter),
        // Distinct project queries
        NociceptionAssay.distinct("project_id", assayFilter),
        GrowthFactorQuantification.distinct("project_id", assayFilter),
        AdventitiousAgents.distinct("project_id", assayFilter),
        InducedInflammation.distinct("project_id", assayFilter),
        Hypersensitivity.distinct("project_id", assayFilter),
        MycoplasmaTesting.distinct("project_id", assayFilter),
        WoundHealing.distinct("project_id", assayFilter),
        BarrierIntegrity.distinct("project_id", assayFilter)
      ]);
      const mechProjectIds = new Set([...mechNociProjects, ...mechGrowthProjects].filter((id) => id != null));
      const safetyProjectIds = new Set([...safetyAdvProjects, ...safetyInflamProjects, ...safetyHyperProjects, ...safetyMycoProjects].filter((id) => id != null));
      const effProjectIds = new Set([...effWoundProjects, ...effBarrierProjects].filter((id) => id != null));
      const allAssayProjectIds = /* @__PURE__ */ new Set([
        ...mechProjectIds,
        ...safetyProjectIds,
        ...effProjectIds
      ]);
      const assignedConditions = [
        { "assigned_modules.0": { $exists: true } },
        { "modules.0": { $exists: true } },
        { module: { $exists: true, $ne: null, $nin: ["", []] } }
      ];
      if (allAssayProjectIds.size > 0) {
        assignedConditions.push({ id: { $in: Array.from(allAssayProjectIds) } });
      }
      const assignedQuery = Object.keys(projectFilter).length > 0 ? { $and: [projectFilter, { $or: assignedConditions }] } : { $or: assignedConditions };
      const assignedProjectsCount = await Project.countDocuments(assignedQuery);
      const unassignedProjectsCount = Math.max(0, totalProjects - assignedProjectsCount);
      const projectStats = {
        total: totalProjects,
        assigned: assignedProjectsCount,
        unassigned: unassignedProjectsCount,
        status: this.filterStatusKeys(projectStatusAgg)
      };
      const mechanisticAnalysisModule = {
        name: "Mechanistic Analysis",
        total_assays: nociStats.total + growthStats.total,
        status: this.mergeStatuses(nociStats.status, growthStats.status)
      };
      const safetyAssessmentModule = {
        name: "Safety Assessment",
        total_assays: adventitiousStats.total + inducedInflammationStats.total + hypersensitivityStats.total + mycoplasmaStats.total,
        status: this.mergeStatuses(adventitiousStats.status, inducedInflammationStats.status, hypersensitivityStats.status, mycoplasmaStats.status)
      };
      const efficacyAssessmentModule = {
        name: "Efficacy Assessment",
        total_assays: woundHealingStats.total + barrierIntegrityStats.total,
        status: this.mergeStatuses(woundHealingStats.status, barrierIntegrityStats.status)
      };
      const totalAssaysCount = mechanisticAnalysisModule.total_assays + safetyAssessmentModule.total_assays + efficacyAssessmentModule.total_assays;
      return {
        projects: projectStats,
        modules: {
          mechanistic_analysis: mechanisticAnalysisModule,
          safety_assessment: safetyAssessmentModule,
          efficacy_assessment: efficacyAssessmentModule
        },
        submodules: {
          mechanistic_analysis: {
            nociception_assay: {
              label: "Nociception Assay",
              total: nociStats.total,
              status: nociStats.status
            },
            growth_factor_quantification: {
              label: "Growth Factor Quantification",
              total: growthStats.total,
              status: growthStats.status
            }
          },
          safety_assessment: {
            adventitious_agents: {
              label: "Adventitious Agents (Viral Testing)",
              total: adventitiousStats.total,
              status: adventitiousStats.status
            },
            induced_inflammation: {
              label: "Induced Inflammation",
              total: inducedInflammationStats.total,
              status: inducedInflammationStats.status
            },
            hypersensitivity: {
              label: "Hypersensitivity",
              total: hypersensitivityStats.total,
              status: hypersensitivityStats.status
            },
            mycoplasma_testing: {
              label: "Mycoplasma Testing",
              total: mycoplasmaStats.total,
              status: mycoplasmaStats.status
            }
          },
          efficacy_assessment: {
            wound_healing: {
              label: "Wound Healing (Scratch Assay)",
              total: woundHealingStats.total,
              status: woundHealingStats.status
            },
            barrier_integrity: {
              label: "Barrier Integrity (TEER)",
              total: barrierIntegrityStats.total,
              status: barrierIntegrityStats.status
            }
          }
        },
        total_assays_count: totalAssaysCount
      };
    } catch (err) {
      console.log("Error in DashboardService.getDashboard ====>>>", err);
      throw err;
    }
  }
};
var service_default10 = DashboardService;

// apps/backend_service/src/controllers/dashboard/handler.ts
var newService10 = new service_default10();
var Handler10 = class {
  async getDashboard(req, res, next) {
    try {
      const { query } = req;
      const data = await newService10.getDashboard(query);
      return res.status(200).json(apiResponse.SUCCESS_RESP(data, "Dashboard statistics retrieved successfully"));
    } catch (err) {
      next(err);
    }
  }
};
var handler_default10 = Handler10;

// apps/backend_service/src/controllers/dashboard/router.ts
var newHandler10 = new handler_default10();
var router13 = express13.Router();
router13.get("/", authentication, newHandler10.getDashboard);
router13.get("/stats", authentication, newHandler10.getDashboard);
var router_default13 = router13;

// apps/backend_service/src/controllers/file_upload/router.ts
import express14 from "express";

// apps/backend_service/src/controllers/file_upload/service.ts
import fs2 from "node:fs";
import path3 from "node:path";
import crypto2 from "node:crypto";
import { Storage } from "@google-cloud/storage";
var SYSTEM_IGNORED_FILES = /* @__PURE__ */ new Set([
  ".ds_store",
  "thumbs.db",
  "desktop.ini"
]);
var MIME_TYPE_MAP = {
  // Images
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".gif": "image/gif",
  ".svg": "image/svg+xml",
  ".bmp": "image/bmp",
  ".tif": "image/tiff",
  ".tiff": "image/tiff",
  ".ico": "image/x-icon",
  // Spreadsheets & tabular data
  ".csv": "text/csv",
  ".tsv": "text/tab-separated-values",
  ".xlsx": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  ".xls": "application/vnd.ms-excel",
  ".xlsm": "application/vnd.ms-excel.sheet.macroEnabled.12",
  ".xlsb": "application/vnd.ms-excel.sheet.binary.macroEnabled.12",
  ".ods": "application/vnd.oasis.opendocument.spreadsheet",
  // Documents & text data
  ".pdf": "application/pdf",
  ".json": "application/json",
  ".txt": "text/plain",
  ".xml": "application/xml",
  ".doc": "application/msword",
  ".docx": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  ".ppt": "application/vnd.ms-powerpoint",
  ".pptx": "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  // Archives
  ".zip": "application/zip",
  ".gz": "application/gzip",
  ".tar": "application/x-tar",
  // Media
  ".mp4": "video/mp4",
  ".webm": "video/webm"
};
function isUploadableFilename(filename, allowedExtensions) {
  const base = path3.basename(filename).toLowerCase();
  if (base.startsWith(".") || SYSTEM_IGNORED_FILES.has(base)) {
    return false;
  }
  if (Array.isArray(allowedExtensions) && allowedExtensions.length > 0) {
    const ext = path3.extname(filename).toLowerCase();
    const normalized = allowedExtensions.map((e) => (e.startsWith(".") ? e : `.${e}`).toLowerCase());
    return normalized.includes(ext);
  }
  return true;
}
function getMimeTypeFromFilename(filename) {
  const ext = path3.extname(filename).toLowerCase();
  return MIME_TYPE_MAP[ext] || "application/octet-stream";
}
var FileUploadService = class {
  storage;
  constructor() {
    this.storage = new B2StorageService({
      endpoint: GlobalEnv.B2_ENDPOINT,
      keyId: GlobalEnv.B2_KEY_ID,
      applicationKey: GlobalEnv.B2_APPLICATION_KEY,
      region: GlobalEnv.B2_REGION,
      bucket: GlobalEnv.B2_BUCKET
    });
  }
  /**
   * Upload base64 encoded file to Backblaze B2
   */
  async uploadBase64(options) {
    try {
      return await this.storage.uploadBase64(options);
    } catch (err) {
      console.error("FileUploadService.uploadBase64 error ====>", err);
      throw err;
    }
  }
  /**
   * Upload binary buffer to Backblaze B2
   */
  async uploadBuffer(options) {
    try {
      return await this.storage.uploadBuffer(options);
    } catch (err) {
      console.error("FileUploadService.uploadBuffer error ====>", err);
      throw err;
    }
  }
  /**
   * Upload a folder of images or multiple files:
   * Iterates one by one, converts each image into base64, uploads to Backblaze B2, and returns presigned URLs
   */
  async uploadFolder(options) {
    try {
      const {
        files,
        folderPath,
        folder = "wound_healing",
        expiresIn = 5 * 24 * 3600,
        // 5 days default
        bucket,
        includeBase64 = false,
        outputJsonPath = path3.resolve(process.cwd(), "docs", "uploaded_files.json"),
        allowedExtensions
      } = options;
      const itemsToProcess = [];
      if (folderPath && typeof folderPath === "string") {
        const resolvedPath = path3.resolve(folderPath);
        console.log(`
\u{1F50D} [Folder Upload] Scanning directory: "${resolvedPath}"`);
        if (!fs2.existsSync(resolvedPath)) {
          throw new Error(`Directory not found on server: ${folderPath}`);
        }
        const stat = fs2.statSync(resolvedPath);
        if (!stat.isDirectory()) {
          throw new Error(`Path is not a directory: ${folderPath}`);
        }
        const dirEntries = fs2.readdirSync(resolvedPath);
        for (const entry of dirEntries) {
          const fullPath = path3.join(resolvedPath, entry);
          try {
            const fileStat = fs2.statSync(fullPath);
            if (fileStat.isFile() && isUploadableFilename(entry, allowedExtensions)) {
              const buffer = fs2.readFileSync(fullPath);
              itemsToProcess.push({
                filename: entry,
                buffer,
                mimeType: getMimeTypeFromFilename(entry),
                size: buffer.length
              });
            }
          } catch (readErr) {
            console.warn(`Could not read file ${fullPath}:`, readErr);
          }
        }
      }
      if (files && Array.isArray(files)) {
        for (const f of files) {
          const originalName = f.originalname || f.filename || "uploaded_file";
          if (!isUploadableFilename(originalName, allowedExtensions)) {
            continue;
          }
          const rawBase64 = f.file_base64 || f.fileBase64;
          const buffer = f.buffer;
          const rawMime = f.mimetype || f.mimeType;
          const mimeType = rawMime && rawMime !== "application/octet-stream" ? rawMime : getMimeTypeFromFilename(originalName);
          itemsToProcess.push({
            filename: originalName,
            buffer,
            fileBase64: rawBase64,
            mimeType,
            size: buffer ? buffer.length : f.size || 0
          });
        }
      }
      if (itemsToProcess.length === 0) {
        throw new Error("No valid files found to upload.");
      }
      const outputDir = path3.dirname(outputJsonPath);
      if (!fs2.existsSync(outputDir)) {
        fs2.mkdirSync(outputDir, { recursive: true });
      }
      fs2.writeFileSync(outputJsonPath, JSON.stringify([], null, 2), "utf-8");
      console.log(`
========================================================`);
      console.log(`\u{1F680} [Folder Upload] Found ${itemsToProcess.length} images to process`);
      console.log(`\u{1F4C1} Target B2 Folder : "${folder}"`);
      console.log(`\u23F1\uFE0F Expiry Duration  : ${expiresIn} seconds (~${Math.round(expiresIn / 86400)} days)`);
      console.log(`\u{1F4DD} Output JSON File : ${outputJsonPath}`);
      console.log(`========================================================`);
      const results = [];
      let uploadedCount = 0;
      let failedCount = 0;
      for (let i = 0; i < itemsToProcess.length; i++) {
        const item = itemsToProcess[i];
        const indexTag = `[${i + 1}/${itemsToProcess.length}]`;
        console.log(`
\u27A1\uFE0F  ${indexTag} Processing: "${item.filename}"`);
        try {
          let base64String = item.fileBase64;
          let itemBuffer = item.buffer;
          if (!base64String && itemBuffer) {
            base64String = itemBuffer.toString("base64");
            const kbSize = (itemBuffer.length / 1024).toFixed(2);
            console.log(`   \u2699\uFE0F  ${indexTag} Converted "${item.filename}" to Base64 (${kbSize} KB)`);
          } else if (base64String && !itemBuffer) {
            const clean = base64String.replace(/^data:[^;]+;base64,/, "");
            itemBuffer = Buffer.from(clean, "base64");
          }
          if (!base64String) {
            throw new Error(`Unable to obtain Base64 data for ${item.filename}`);
          }
          const mimeType = item.mimeType || getMimeTypeFromFilename(item.filename);
          console.log(`   \u2601\uFE0F  ${indexTag} Uploading "${item.filename}" to Backblaze B2...`);
          const uploadResult = await this.uploadBase64({
            fileBase64: base64String,
            filename: item.filename,
            mimeType,
            folder,
            expiresIn,
            bucket
          });
          if (!uploadResult.success) {
            failedCount++;
            console.error(`   \u274C ${indexTag} Upload failed for "${item.filename}":`, uploadResult.error);
            const failedItem = {
              filename: item.filename,
              mime_type: mimeType,
              size: itemBuffer ? itemBuffer.length : item.size || 0,
              success: false,
              error: uploadResult.error
            };
            results.push(failedItem);
            fs2.writeFileSync(outputJsonPath, JSON.stringify(results, null, 2), "utf-8");
            continue;
          }
          uploadedCount++;
          const itemResult = {
            filename: item.filename,
            object_key: uploadResult.object_key,
            file_url: uploadResult.file_url,
            mime_type: uploadResult.content_type || mimeType,
            size: uploadResult.size || (itemBuffer ? itemBuffer.length : 0),
            expires_in: uploadResult.expires_in,
            success: true
          };
          if (includeBase64) {
            itemResult.file_base64 = base64String;
          }
          results.push(itemResult);
          fs2.writeFileSync(outputJsonPath, JSON.stringify(results, null, 2), "utf-8");
          console.log(`   \u2705 ${indexTag} Uploaded successfully!`);
          console.log(`      \u{1F511} Object Key: ${uploadResult.object_key}`);
          console.log(`      \u{1F517} File URL  : ${uploadResult.file_url}`);
          console.log(`      \u{1F4BE} Pushed to JSON file (${results.length} total saved so far)`);
        } catch (itemErr) {
          failedCount++;
          console.error(`   \u274C ${indexTag} Error processing "${item.filename}":`, itemErr?.message || itemErr);
          const failedItem = {
            filename: item.filename,
            success: false,
            error: itemErr?.message || String(itemErr)
          };
          results.push(failedItem);
          fs2.writeFileSync(outputJsonPath, JSON.stringify(results, null, 2), "utf-8");
        }
      }
      console.log(`
========================================================`);
      console.log(`\u{1F3C1} [Folder Upload] Summary:`);
      console.log(`   \u2705 Uploaded : ${uploadedCount}/${itemsToProcess.length}`);
      console.log(`   \u274C Failed   : ${failedCount}/${itemsToProcess.length}`);
      console.log(`   \u{1F4C4} JSON File: ${outputJsonPath}`);
      console.log(`========================================================
`);
      return {
        folder,
        total_files: itemsToProcess.length,
        uploaded_count: uploadedCount,
        failed_count: failedCount,
        json_file: outputJsonPath,
        files: results
      };
    } catch (err) {
      console.error("FileUploadService.uploadFolder error ====>", err);
      throw err;
    }
  }
  /**
   * Upload a folder containing multiple images/files to Google Cloud Storage (GCP):
   * Supports local directory scanning, multipart files, or array of files/images.
   * Uploads each file to GCP and returns public URLs.
   */
  async gcpUploadFolder(options) {
    try {
      const {
        files,
        folderPath,
        folder = "wound_healing",
        bucket: customBucket,
        includeBase64 = false,
        outputJsonPath = path3.resolve(process.cwd(), "docs", "uploaded_files_gcp.json"),
        allowedExtensions
      } = options;
      const targetModule = options.module || folder;
      const cleanModule = targetModule ? String(targetModule).replace(/^\/+|\/+$/g, "") : "";
      const BUCKET_NAME = customBucket || `${GlobalEnv.BUCKET_NAME || process.env.BUCKET_NAME || ""}`;
      const BUCKET_ACCESS_URL = `${GlobalEnv.BUCKET_ACCESS_URL || process.env.BUCKET_ACCESS_URL || ""}`;
      const baseUrl = BUCKET_ACCESS_URL.endsWith("/") ? BUCKET_ACCESS_URL : `${BUCKET_ACCESS_URL}/`;
      const storage = new Storage({
        projectId: GlobalEnv?.BUCKET_CREDENTIALS?.project_id,
        credentials: GlobalEnv?.BUCKET_CREDENTIALS
      });
      const bucket = storage.bucket(BUCKET_NAME);
      const itemsToProcess = [];
      if (folderPath && typeof folderPath === "string") {
        const resolvedPath = path3.resolve(folderPath);
        console.log(`
\u{1F50D} [GCP Folder Upload] Scanning directory: "${resolvedPath}"`);
        if (!fs2.existsSync(resolvedPath)) {
          throw new Error(`Directory not found on server: ${folderPath}`);
        }
        const stat = fs2.statSync(resolvedPath);
        if (!stat.isDirectory()) {
          throw new Error(`Path is not a directory: ${folderPath}`);
        }
        const dirEntries = fs2.readdirSync(resolvedPath);
        for (const entry of dirEntries) {
          const fullPath = path3.join(resolvedPath, entry);
          try {
            const fileStat = fs2.statSync(fullPath);
            if (fileStat.isFile() && isUploadableFilename(entry, allowedExtensions)) {
              const buffer = fs2.readFileSync(fullPath);
              itemsToProcess.push({
                filename: entry,
                buffer,
                mimeType: getMimeTypeFromFilename(entry),
                size: buffer.length
              });
            }
          } catch (readErr) {
            console.warn(`Could not read file ${fullPath}:`, readErr);
          }
        }
      }
      if (files && Array.isArray(files)) {
        for (const f of files) {
          const originalName = f.originalname || f.filename || "uploaded_file";
          if (!isUploadableFilename(originalName, allowedExtensions)) {
            continue;
          }
          const rawBase64 = f.file_base64 || f.fileBase64;
          const buffer = f.buffer;
          const rawMime = f.mimetype || f.mimeType;
          const mimeType = rawMime && rawMime !== "application/octet-stream" ? rawMime : getMimeTypeFromFilename(originalName);
          itemsToProcess.push({
            filename: originalName,
            buffer,
            fileBase64: rawBase64,
            mimeType,
            size: buffer ? buffer.length : f.size || 0
          });
        }
      }
      if (itemsToProcess.length === 0) {
        throw new Error("No valid files found to upload.");
      }
      const outputDir = path3.dirname(outputJsonPath);
      if (!fs2.existsSync(outputDir)) {
        fs2.mkdirSync(outputDir, { recursive: true });
      }
      fs2.writeFileSync(outputJsonPath, JSON.stringify([], null, 2), "utf-8");
      console.log(`
========================================================`);
      console.log(`\u{1F680} [GCP Folder Upload] Found ${itemsToProcess.length} files to process`);
      console.log(`\u{1F4C1} Target GCP Module/Folder: "${cleanModule}"`);
      console.log(`\u{1FAA3} Target GCP Bucket       : "${BUCKET_NAME}"`);
      console.log(`\u{1F4DD} Output JSON File        : ${outputJsonPath}`);
      console.log(`========================================================`);
      const results = [];
      let uploadedCount = 0;
      let failedCount = 0;
      for (let i = 0; i < itemsToProcess.length; i++) {
        const item = itemsToProcess[i];
        const indexTag = `[${i + 1}/${itemsToProcess.length}]`;
        console.log(`
\u27A1\uFE0F  ${indexTag} Processing: "${item.filename}"`);
        try {
          let base64String = item.fileBase64;
          let itemBuffer = item.buffer;
          if (!itemBuffer && base64String) {
            const clean = base64String.replace(/^data:[^;]+;base64,/, "");
            itemBuffer = Buffer.from(clean, "base64");
          } else if (itemBuffer && includeBase64 && !base64String) {
            base64String = itemBuffer.toString("base64");
          }
          if (!itemBuffer) {
            throw new Error(`Unable to obtain buffer/data for ${item.filename}`);
          }
          const ext = path3.extname(item.filename).toLowerCase();
          const uniqueId = crypto2.randomUUID();
          const objectPath = cleanModule ? `${cleanModule}/file-${uniqueId}${ext}` : `file-${uniqueId}${ext}`;
          const file = bucket.file(objectPath);
          const mimeType = item.mimeType || getMimeTypeFromFilename(item.filename);
          console.log(`   \u2601\uFE0F  ${indexTag} Uploading "${item.filename}" to GCP Storage (${objectPath})...`);
          await file.save(itemBuffer, {
            resumable: false,
            contentType: mimeType
          });
          const fileUrl = `${baseUrl}${objectPath}`;
          uploadedCount++;
          const itemResult = {
            filename: item.filename,
            object_key: objectPath,
            file_url: fileUrl,
            mime_type: mimeType,
            size: itemBuffer.length,
            success: true
          };
          if (includeBase64 && base64String) {
            itemResult.file_base64 = base64String;
          }
          results.push(itemResult);
          fs2.writeFileSync(outputJsonPath, JSON.stringify(results, null, 2), "utf-8");
          console.log(`   \u2705 ${indexTag} Uploaded successfully to GCP!`);
          console.log(`      \u{1F511} Object Key: ${objectPath}`);
          console.log(`      \u{1F517} File URL  : ${fileUrl}`);
        } catch (itemErr) {
          failedCount++;
          console.error(`   \u274C ${indexTag} Upload failed for "${item.filename}":`, itemErr?.message || itemErr);
          const failedItem = {
            filename: item.filename,
            size: item.size || 0,
            success: false,
            error: itemErr?.message || String(itemErr)
          };
          results.push(failedItem);
          fs2.writeFileSync(outputJsonPath, JSON.stringify(results, null, 2), "utf-8");
        }
      }
      console.log(`
========================================================`);
      console.log(`\u{1F3C1} [GCP Folder Upload] Summary:`);
      console.log(`   \u2705 Uploaded : ${uploadedCount}/${itemsToProcess.length}`);
      console.log(`   \u274C Failed   : ${failedCount}/${itemsToProcess.length}`);
      console.log(`   \u{1F4C4} JSON File: ${outputJsonPath}`);
      console.log(`========================================================
`);
      return {
        folder: cleanModule,
        total_files: itemsToProcess.length,
        uploaded_count: uploadedCount,
        failed_count: failedCount,
        json_file: outputJsonPath,
        files: results
      };
    } catch (err) {
      console.error("FileUploadService.gcpUploadFolder error ====>", err);
      throw err;
    }
  }
  /**
   * Get a presigned download URL for an existing file
   */
  async getPresignedDownloadUrl(objectKey, expiresIn = 3600, bucket) {
    try {
      return await this.storage.getPresignedDownloadUrl(objectKey, expiresIn, bucket);
    } catch (err) {
      console.error("FileUploadService.getPresignedDownloadUrl error ====>", err);
      throw err;
    }
  }
  /**
   * Get a presigned upload URL for direct client uploads
   */
  async getPresignedUploadUrl(options) {
    try {
      return await this.storage.getPresignedUploadUrl(options);
    } catch (err) {
      console.error("FileUploadService.getPresignedUploadUrl error ====>", err);
      throw err;
    }
  }
  /**
   * Get a fresh signed download URL for an object key whenever required
   */
  async getFreshUrl(objectKey, expiresIn = 3600, bucket) {
    try {
      return await this.storage.getFreshUrl(objectKey, expiresIn, bucket);
    } catch (err) {
      console.error("FileUploadService.getFreshUrl error ====>", err);
      throw err;
    }
  }
  /**
   * Get fresh signed download URLs for multiple object keys in batch
   */
  async getFreshUrls(objectKeys, expiresIn = 3600, bucket) {
    try {
      return await this.storage.getFreshUrls(objectKeys, expiresIn, bucket);
    } catch (err) {
      console.error("FileUploadService.getFreshUrls error ====>", err);
      throw err;
    }
  }
  /**
   * Delete an object from Backblaze B2
   */
  async deleteFile(objectKey, bucket) {
    try {
      return await this.storage.deleteObject(objectKey, bucket);
    } catch (err) {
      console.error("FileUploadService.deleteFile error ====>", err);
      throw err;
    }
  }
  /**
   * Check if a file record's signed URL is expired or expiring within 1 hour.
   * If so, calls getFreshUrl to generate a fresh B2 URL and updates the record in MongoDB.
   */
  async refreshFileUrlIfExpiringSoon(doc) {
    if (!doc || !doc.object_key) {
      return doc;
    }
    const now = Date.now();
    const ONE_HOUR_MS = 60 * 60 * 1e3;
    let expiresAtTime;
    if (doc.expires_at) {
      expiresAtTime = new Date(doc.expires_at).getTime();
    } else if (doc.created_at && doc.expires_in) {
      expiresAtTime = new Date(doc.created_at).getTime() + Number(doc.expires_in) * 1e3;
    } else {
      expiresAtTime = now;
    }
    if (expiresAtTime - now < ONE_HOUR_MS) {
      console.log(`
\u{1F504} [Auto-Refresh] File "${doc.filename || doc.object_key}" URL is expiring within 1 hour or expired.`);
      console.log(`   Calling getFreshUrl for object_key: ${doc.object_key}...`);
      const expiresIn = doc.expires_in && Number(doc.expires_in) > 3600 ? Number(doc.expires_in) : 2592e3;
      const freshUrlResult = await this.getFreshUrl(doc.object_key, expiresIn);
      if (freshUrlResult && freshUrlResult.success && freshUrlResult.file_url) {
        const newExpiresAt = new Date(now + expiresIn * 1e3);
        await FileUpload.findOneAndUpdate(
          { id: doc.id },
          {
            $set: {
              file_url: freshUrlResult.file_url,
              expires_at: newExpiresAt,
              expires_in: expiresIn,
              updatedAt: /* @__PURE__ */ new Date()
            }
          }
        );
        console.log(`   \u2705 [Auto-Refresh] Updated MongoDB record ID ${doc.id} with fresh signed URL.`);
        console.log(`   \u{1F517} New URL: ${freshUrlResult.file_url}`);
        console.log(`   \u23F1\uFE0F New expires_at: ${newExpiresAt.toISOString()}
`);
        doc.file_url = freshUrlResult.file_url;
        doc.expires_at = newExpiresAt;
        doc.expires_in = expiresIn;
      } else {
        console.warn(`   \u26A0\uFE0F [Auto-Refresh] Failed to refresh URL for ${doc.object_key}:`, freshUrlResult?.error);
      }
    }
    return doc;
  }
  /**
   * Create single file record in file_upload collection
   */
  async createRecord(data) {
    try {
      return await CreateFileUpload(data);
    } catch (err) {
      console.error("FileUploadService.createRecord error ====>", err);
      throw err;
    }
  }
  /**
   * Bulk create file records in file_upload collection
   */
  async bulkCreateRecords(dataArray) {
    try {
      return await BulkCreateFileUpload(dataArray);
    } catch (err) {
      console.error("FileUploadService.bulkCreateRecords error ====>", err);
      throw err;
    }
  }
  /**
   * Get single file record by query, auto-refreshing URL if expiring within 1 hour
   */
  async getRecord(query) {
    try {
      let doc = await GetFileUpload(query);
      if (doc) {
        doc = await this.refreshFileUrlIfExpiringSoon(doc);
      }
      return doc;
    } catch (err) {
      console.error("FileUploadService.getRecord error ====>", err);
      throw err;
    }
  }
  /**
   * Standard list file records with pagination and filters (without URL refresh logic)
   */
  async list(query, per_page = 20, page_no = 1, sort = { createdAt: -1 }) {
    try {
      return await ListFileUpload(query, per_page, page_no, sort);
    } catch (err) {
      console.error("FileUploadService.list error ====>", err);
      throw err;
    }
  }
  /**
   * List file records with pagination and filters, auto-refreshing URLs if expiring within 1 hour
   */
  async listRecords(query, per_page, page_no, sort) {
    try {
      const result = await ListFileUpload(query, per_page, page_no, sort);
      if (result && Array.isArray(result.resp)) {
        result.resp = await Promise.all(
          result.resp.map((doc) => this.refreshFileUrlIfExpiringSoon(doc))
        );
      }
      return result;
    } catch (err) {
      console.error("FileUploadService.listRecords error ====>", err);
      throw err;
    }
  }
  /**
   * Update file record by query
   */
  async updateRecord(query, data) {
    try {
      return await UpdateFileUpload(query, data);
    } catch (err) {
      console.error("FileUploadService.updateRecord error ====>", err);
      throw err;
    }
  }
  /**
   * Delete file record by query
   */
  async deleteRecord(query) {
    try {
      return await DeleteFileUpload(query);
    } catch (err) {
      console.error("FileUploadService.deleteRecord error ====>", err);
      throw err;
    }
  }
  /**
   * Upsert file record matching query
   */
  async upsertRecord(query, data) {
    try {
      return await UpsertFileUpload(query, data);
    } catch (err) {
      console.error("FileUploadService.upsertRecord error ====>", err);
      throw err;
    }
  }
  /**
   * Upload base64 encoded file to Google Cloud Storage (GCP)
   * Compatible with specification in docs/klwer.txt
   */
  async file_upload(body) {
    try {
      const module = body?.module ? String(body.module).replace(/^\/+|\/+$/g, "") : "";
      const base64_data = body?.base64_data || body?.base64Data || body?.file_base64 || body?.fileBase64 || "";
      let extension = body?.extension || "";
      if (extension && !extension.startsWith(".")) {
        extension = `.${extension}`;
      }
      const BUCKET_NAME = `${GlobalEnv.BUCKET_NAME || process.env.BUCKET_NAME || ""}`;
      const BUCKET_ACCESS_URL = `${GlobalEnv.BUCKET_ACCESS_URL || process.env.BUCKET_ACCESS_URL || ""}`;
      const uniqueId = crypto2.randomUUID();
      const storage = new Storage({
        projectId: GlobalEnv?.BUCKET_CREDENTIALS?.project_id,
        credentials: GlobalEnv?.BUCKET_CREDENTIALS
      });
      const bucket = storage.bucket(BUCKET_NAME);
      const objectPath = module ? `${module}/file-${uniqueId}${extension}` : `file-${uniqueId}${extension}`;
      const file = bucket.file(objectPath);
      const cleanBase64 = base64_data.replace(/^data:[^;]+;base64,/, "");
      const buffer = Buffer.from(cleanBase64, "base64");
      await file.save(buffer, {
        resumable: false,
        contentType: body?.mime_type || body?.mimeType || (extension ? `image/${extension.replace(".", "")}` : void 0)
      });
      const baseUrl = BUCKET_ACCESS_URL.endsWith("/") ? BUCKET_ACCESS_URL : `${BUCKET_ACCESS_URL}/`;
      const link = `${baseUrl}${objectPath}`;
      const resp = {
        status_code: 200,
        details: { data: link },
        object_key: objectPath,
        bucket: BUCKET_NAME,
        file_url: link,
        size: buffer.length
      };
      return resp;
    } catch (err) {
      console.error("FileUploadService.file_upload GCP Error ======================", err);
      throw err;
    }
  }
  /**
   * Alias for file_upload
   */
  async gcpFileUpload(body) {
    return await this.file_upload(body);
  }
  /**
   * Delete file or entire folder from Google Cloud Storage (GCP)
   * Supports:
   * - folder / folder_name / module (e.g. 'wound_healing' or 'oct/wound_healing') -> deletes whole folder
   * - object_key ending with '/' or matching folder prefix -> deletes whole folder
   * - object_key of a single file -> deletes single file
   * - file_url -> extracts key/prefix and deletes
   */
  async deleteGcpFile(params) {
    try {
      const BUCKET_NAME = params.bucket || `${GlobalEnv.BUCKET_NAME || process.env.BUCKET_NAME || ""}`;
      const BUCKET_ACCESS_URL = `${GlobalEnv.BUCKET_ACCESS_URL || process.env.BUCKET_ACCESS_URL || ""}`;
      const storage = new Storage({
        projectId: GlobalEnv?.BUCKET_CREDENTIALS?.project_id,
        credentials: GlobalEnv?.BUCKET_CREDENTIALS
      });
      const bucket = storage.bucket(BUCKET_NAME);
      const folderParam = params.folder || params.folder_name || params.module;
      let objectKey = params.object_key;
      if (!objectKey && !folderParam && params.file_url) {
        const url = params.file_url.trim();
        if (BUCKET_ACCESS_URL && url.startsWith(BUCKET_ACCESS_URL)) {
          objectKey = url.substring(BUCKET_ACCESS_URL.length).replace(/^\/+/, "");
        } else if (url.includes(BUCKET_NAME)) {
          const parts = url.split(BUCKET_NAME);
          if (parts.length > 1) {
            objectKey = parts[1].replace(/^\/+/, "");
          }
        } else {
          try {
            const parsedUrl = new URL(url);
            const pathParts = parsedUrl.pathname.replace(/^\/+/, "").split("/");
            if (pathParts[0] === BUCKET_NAME) {
              pathParts.shift();
            }
            objectKey = pathParts.join("/");
          } catch {
            objectKey = url;
          }
        }
      }
      if (objectKey) {
        objectKey = objectKey.split("?")[0].split("#")[0].replace(/^\/+/, "");
        try {
          objectKey = decodeURIComponent(objectKey);
        } catch {
        }
      }
      const isExplicitFolder = !!folderParam || objectKey && objectKey.endsWith("/");
      if (isExplicitFolder) {
        let folderPrefix2 = (folderParam || objectKey || "").replace(/^\/+|\/+$/g, "");
        folderPrefix2 = `${folderPrefix2}/`;
        const [files] = await bucket.getFiles({ prefix: folderPrefix2 });
        if (!files || files.length === 0) {
          return {
            success: false,
            status_code: 404,
            message: `No files found in folder '${folderPrefix2}' in GCP bucket '${BUCKET_NAME}'`,
            folder: folderPrefix2,
            deleted_count: 0,
            bucket: BUCKET_NAME
          };
        }
        const deletedKeys = files.map((f) => f.name);
        await bucket.deleteFiles({ prefix: folderPrefix2, force: true });
        return {
          success: true,
          status_code: 200,
          message: `Folder '${folderPrefix2}' and all its ${deletedKeys.length} file(s) deleted successfully from GCP`,
          folder: folderPrefix2,
          deleted_count: deletedKeys.length,
          deleted_files: deletedKeys,
          bucket: BUCKET_NAME
        };
      }
      if (!objectKey) {
        throw new Error("folder, object_key, or file_url is required to delete from GCP");
      }
      const file = bucket.file(objectKey);
      const [exists] = await file.exists();
      if (exists) {
        await file.delete();
        return {
          success: true,
          status_code: 200,
          message: "File deleted successfully from GCP",
          object_key: objectKey,
          bucket: BUCKET_NAME
        };
      }
      const folderPrefix = `${objectKey}/`;
      const [folderFiles] = await bucket.getFiles({ prefix: folderPrefix });
      if (folderFiles && folderFiles.length > 0) {
        const deletedKeys = folderFiles.map((f) => f.name);
        await bucket.deleteFiles({ prefix: folderPrefix, force: true });
        return {
          success: true,
          status_code: 200,
          message: `Folder '${folderPrefix}' and all its ${deletedKeys.length} file(s) deleted successfully from GCP`,
          folder: folderPrefix,
          deleted_count: deletedKeys.length,
          deleted_files: deletedKeys,
          bucket: BUCKET_NAME
        };
      }
      return {
        success: false,
        status_code: 404,
        message: `File or folder '${objectKey}' not found in GCP bucket '${BUCKET_NAME}'`,
        object_key: objectKey,
        bucket: BUCKET_NAME
      };
    } catch (err) {
      console.error("FileUploadService.deleteGcpFile GCP Error ======================", err);
      throw err;
    }
  }
  /**
   * Alias for deleteGcpFile
   */
  async delete_file(params) {
    return await this.deleteGcpFile(params);
  }
};
var service_default11 = FileUploadService;

// apps/backend_service/src/controllers/file_upload/handler.ts
var newService11 = new service_default11();
var Handler11 = class {
  /**
   * Upload base64 encoded file to Backblaze B2
   */
  async uploadBase64(req, res, next) {
    try {
      const { body } = req;
      const fileBase64 = body.file_base64 || body.fileBase64;
      const filename = body.filename;
      const mimeType = body.mime_type || body.mimeType;
      const folder = body.folder || "uploads";
      const expiresIn = body.expires_in !== void 0 ? Number(body.expires_in) : body.expiresIn !== void 0 ? Number(body.expiresIn) : 3600;
      const bucket = body.bucket;
      const metadata = body.metadata;
      const resp = await newService11.uploadBase64({
        fileBase64,
        filename,
        mimeType,
        folder,
        expiresIn,
        bucket,
        metadata
      });
      if (!resp.success) {
        return res.status(500).json(
          apiResponse.FAILURE_RESP(
            {},
            { name: "B2UploadError", message: resp.error },
            resp.error || "Failed to upload file to Backblaze B2"
          )
        );
      }
      return res.status(200).json(
        apiResponse.SUCCESS_RESP(resp, "File uploaded to Backblaze B2 successfully")
      );
    } catch (err) {
      next(err);
    }
  }
  /**
   * Upload a folder containing multiple images (e.g. 20-30 images):
   * Converts each image one by one into base64, uploads to Backblaze B2, and returns the signed URL response.
   */
  async uploadFolder(req, res, next) {
    try {
      const files = req.files;
      const body = req.body || {};
      const query = req.query || {};
      const folder = body.folder || query.folder || "wound_healing";
      const folderPath = body.folder_path || body.folderPath || query.folder_path || query.folderPath;
      const expiresIn = body.expires_in !== void 0 ? Number(body.expires_in) : query.expires_in !== void 0 ? Number(query.expires_in) : 5 * 24 * 3600;
      const bucket = body.bucket || query.bucket;
      const includeBase64 = body.include_base64 === true || body.include_base64 === "true" || query.include_base64 === "true";
      const outputJsonPath = body.output_json_path || body.outputJsonPath || query.output_json_path || query.outputJsonPath;
      const rawExtensions = body.allowed_extensions || body.allowedExtensions || query.allowed_extensions || query.allowedExtensions;
      const allowedExtensions = Array.isArray(rawExtensions) ? rawExtensions : typeof rawExtensions === "string" && rawExtensions.trim().length > 0 ? rawExtensions.split(",").map((s) => s.trim()).filter(Boolean) : void 0;
      const bodyFiles = body.files || body.images || body.documents;
      const resp = await newService11.uploadFolder({
        files: files && files.length > 0 ? files : bodyFiles,
        folderPath,
        folder,
        expiresIn,
        bucket,
        includeBase64,
        outputJsonPath,
        allowedExtensions
      });
      return res.status(200).json(
        apiResponse.SUCCESS_RESP(
          resp,
          `Folder upload completed: ${resp.uploaded_count} of ${resp.total_files} files uploaded to Backblaze B2 successfully`
        )
      );
    } catch (err) {
      next(err);
    }
  }
  /**
   * Upload a folder containing multiple images / files to Google Cloud Storage (GCP):
   * Uploads each image one by one to GCP and returns the public file URLs.
   */
  async gcpUploadFolder(req, res, next) {
    try {
      const files = req.files;
      const body = req.body || {};
      const query = req.query || {};
      const folder = body.folder || query.folder || body.module || query.module || "wound_healing";
      const folderPath = body.folder_path || body.folderPath || query.folder_path || query.folderPath;
      const bucket = body.bucket || query.bucket;
      const includeBase64 = body.include_base64 === true || body.include_base64 === "true" || query.include_base64 === "true";
      const outputJsonPath = body.output_json_path || body.outputJsonPath || query.output_json_path || query.outputJsonPath;
      const rawExtensions = body.allowed_extensions || body.allowedExtensions || query.allowed_extensions || query.allowedExtensions;
      const allowedExtensions = Array.isArray(rawExtensions) ? rawExtensions : typeof rawExtensions === "string" && rawExtensions.trim().length > 0 ? rawExtensions.split(",").map((s) => s.trim()).filter(Boolean) : void 0;
      const bodyFiles = body.files || body.images || body.documents;
      const resp = await newService11.gcpUploadFolder({
        files: files && files.length > 0 ? files : bodyFiles,
        folderPath,
        folder,
        module: folder,
        bucket,
        includeBase64,
        outputJsonPath,
        allowedExtensions
      });
      return res.status(200).json(
        apiResponse.SUCCESS_RESP(
          resp,
          `GCP Folder upload completed: ${resp.uploaded_count} of ${resp.total_files} files uploaded to Google Cloud Storage successfully`
        )
      );
    } catch (err) {
      next(err);
    }
  }
  /**
   * Generate presigned download URL for an existing file in B2
   */
  async getPresignedDownloadUrl(req, res, next) {
    try {
      const objectKey = req.body.object_key || req.body.objectKey || req.query.object_key || req.query.objectKey;
      const expiresIn = req.body.expires_in !== void 0 ? Number(req.body.expires_in) : req.query.expires_in !== void 0 ? Number(req.query.expires_in) : 3600;
      const bucket = req.body.bucket || req.query.bucket;
      if (!objectKey) {
        return res.status(400).json(
          apiResponse.FAILURE_RESP({}, { name: "ValidationError", message: "object_key is required" }, "object_key is required")
        );
      }
      const fileUrl = await newService11.getPresignedDownloadUrl(objectKey, expiresIn, bucket);
      return res.status(200).json(
        apiResponse.SUCCESS_RESP({
          object_key: objectKey,
          file_url: fileUrl,
          expires_in: expiresIn
        }, "Presigned download URL generated successfully")
      );
    } catch (err) {
      next(err);
    }
  }
  /**
   * Generate fresh signed URL for an existing file in B2 whenever required
   */
  async getFreshUrl(req, res, next) {
    try {
      const rawKey = req.body?.object_key || req.body?.objectKey || req.query?.object_key || req.query?.objectKey || req.params?.key;
      const objectKey = rawKey ? decodeURIComponent(rawKey) : void 0;
      const expiresIn = req.body?.expires_in !== void 0 ? Number(req.body.expires_in) : req.query?.expires_in !== void 0 ? Number(req.query.expires_in) : 3600;
      const bucket = req.body?.bucket || req.query?.bucket;
      if (!objectKey) {
        return res.status(400).json(
          apiResponse.FAILURE_RESP({}, { name: "ValidationError", message: "object_key is required" }, "object_key is required")
        );
      }
      const resp = await newService11.getFreshUrl(objectKey, expiresIn, bucket);
      if (!resp.success) {
        return res.status(500).json(
          apiResponse.FAILURE_RESP({}, { name: "B2UrlError", message: resp.error }, resp.error || "Failed to generate fresh URL")
        );
      }
      return res.status(200).json(
        apiResponse.SUCCESS_RESP(resp, "Fresh URL generated successfully")
      );
    } catch (err) {
      next(err);
    }
  }
  /**
   * Generate fresh signed URLs for multiple object keys in batch
   */
  async getFreshUrlsBatch(req, res, next) {
    try {
      const { body } = req;
      const objectKeys = body.object_keys || body.objectKeys;
      const expiresIn = body.expires_in !== void 0 ? Number(body.expires_in) : body.expiresIn !== void 0 ? Number(body.expiresIn) : 3600;
      const bucket = body.bucket;
      const results = await newService11.getFreshUrls(objectKeys, expiresIn, bucket);
      return res.status(200).json(
        apiResponse.SUCCESS_RESP(results, "Batch fresh URLs generated successfully")
      );
    } catch (err) {
      next(err);
    }
  }
  /**
   * View or redirect to file using an on-the-fly fresh signed URL
   * This allows permanent link usage (e.g. in img tags or direct downloads)
   */
  async viewOrRedirectFile(req, res, next) {
    try {
      const rawKey = req.query?.object_key || req.query?.objectKey || req.params?.key;
      const objectKey = rawKey ? decodeURIComponent(rawKey) : void 0;
      const expiresIn = req.query?.expires_in !== void 0 ? Number(req.query.expires_in) : 3600;
      const bucket = req.query?.bucket;
      if (!objectKey) {
        return res.status(400).json(
          apiResponse.FAILURE_RESP({}, { name: "ValidationError", message: "object_key is required" }, "object_key is required")
        );
      }
      const resp = await newService11.getFreshUrl(objectKey, expiresIn, bucket);
      if (!resp.success || !resp.file_url) {
        return res.status(404).json(
          apiResponse.FAILURE_RESP({}, { name: "FileNotFound", message: resp.error || "File not found" }, "File not found")
        );
      }
      return res.redirect(302, resp.file_url);
    } catch (err) {
      next(err);
    }
  }
  /**
   * Generate presigned PUT URL for direct client-to-B2 uploads
   */
  async getPresignedUploadUrl(req, res, next) {
    try {
      const { body } = req;
      const filename = body.filename;
      const mimeType = body.mime_type || body.mimeType;
      const folder = body.folder || "uploads";
      const expiresIn = body.expires_in !== void 0 ? Number(body.expires_in) : body.expiresIn !== void 0 ? Number(body.expiresIn) : 3600;
      const bucket = body.bucket;
      const resp = await newService11.getPresignedUploadUrl({
        filename,
        mimeType,
        folder,
        expiresIn,
        bucket
      });
      return res.status(200).json(
        apiResponse.SUCCESS_RESP(resp, "Presigned upload URL generated successfully")
      );
    } catch (err) {
      next(err);
    }
  }
  /**
   * Delete an object from Backblaze B2
   */
  async deleteFile(req, res, next) {
    try {
      const rawKey = req.body?.object_key || req.body?.objectKey || req.query?.object_key || req.query?.objectKey || req.params?.key;
      const objectKey = rawKey ? decodeURIComponent(rawKey) : void 0;
      const bucket = req.body?.bucket || req.query?.bucket;
      if (!objectKey) {
        return res.status(400).json(
          apiResponse.FAILURE_RESP({}, { name: "ValidationError", message: "object_key is required" }, "object_key is required")
        );
      }
      const resp = await newService11.deleteFile(objectKey, bucket);
      if (!resp.success) {
        return res.status(500).json(
          apiResponse.FAILURE_RESP({}, { name: "B2DeleteError", message: resp.error }, resp.error || "Failed to delete file from B2")
        );
      }
      return res.status(200).json(
        apiResponse.SUCCESS_RESP({ object_key: objectKey }, "File deleted successfully")
      );
    } catch (err) {
      next(err);
    }
  }
  /**
   * Store single file / image URL metadata in MongoDB file_upload collection
   */
  async create(req, res, next) {
    try {
      const body = req.body;
      if (Array.isArray(body)) {
        const normalizedList = body.map((item) => normalizeFileRecord(item));
        const created2 = await newService11.bulkCreateRecords(normalizedList);
        return res.status(201).json(
          apiResponse.SUCCESS_RESP(created2, `Successfully created ${normalizedList.length} file record(s)`)
        );
      }
      const normalized = normalizeFileRecord(body);
      const created = await newService11.createRecord(normalized);
      return res.status(201).json(
        apiResponse.SUCCESS_RESP(created, "File record stored successfully")
      );
    } catch (err) {
      next(err);
    }
  }
  /**
   * Store multiple file / image URL metadata in bulk in MongoDB file_upload collection
   */
  async bulkCreate(req, res, next) {
    try {
      const body = req.body;
      let items = [];
      let fallbackCategory = "general";
      let fallbackSubCategory;
      let fallbackProjectId;
      if (Array.isArray(body)) {
        items = body;
      } else if (body && typeof body === "object") {
        fallbackCategory = body.category || "general";
        fallbackSubCategory = body.sub_category || body.subCategory;
        fallbackProjectId = body.project_id !== void 0 ? Number(body.project_id) : body.projectId !== void 0 ? Number(body.projectId) : void 0;
        items = body.files || body.images || body.records || [];
      }
      if (!items || items.length === 0) {
        return res.status(400).json(
          apiResponse.FAILURE_RESP({}, { name: "ValidationError", message: "No records provided for bulk create" }, "No records provided")
        );
      }
      const normalizedList = items.map((item) => normalizeFileRecord(item, fallbackCategory, fallbackProjectId, fallbackSubCategory));
      const created = await newService11.bulkCreateRecords(normalizedList);
      return res.status(201).json(
        apiResponse.SUCCESS_RESP(created, `Bulk created ${normalizedList.length} file record(s) successfully`)
      );
    } catch (err) {
      next(err);
    }
  }
  /**
   * Get a single file record by ID or object_key.
   * Automatically calls getFreshUrl and updates the record in MongoDB if expires_at is less than 1 hour away!
   */
  async get(req, res, next) {
    try {
      const paramId = req.params?.id;
      const queryKey = req.query?.object_key || req.query?.objectKey;
      let query = {};
      if (paramId) {
        const numericId = Number(paramId);
        if (!isNaN(numericId)) {
          query = { id: numericId };
        } else {
          query = { _id: paramId };
        }
      } else if (queryKey) {
        query = { object_key: queryKey };
      } else {
        return res.status(400).json(
          apiResponse.FAILURE_RESP({}, { name: "ValidationError", message: "File id or object_key is required" }, "Missing identifier")
        );
      }
      const record = await newService11.getRecord(query);
      if (!record) {
        return res.status(404).json(
          apiResponse.FAILURE_RESP({}, { name: "NotFound", message: "File record not found" }, "File record not found")
        );
      }
      return res.status(200).json(
        apiResponse.SUCCESS_RESP(record, "File record retrieved successfully")
      );
    } catch (err) {
      next(err);
    }
  }
  /**
   * List file records with filtering and pagination.
   * Automatically refreshes any file URLs whose expires_at is less than 1 hour away!
   */
  async list(req, res, next) {
    try {
      const queryParams = req.query || {};
      const pageNo = queryParams.page_no ? Number(queryParams.page_no) : queryParams.page ? Number(queryParams.page) : 1;
      const perPage = queryParams.per_page ? Number(queryParams.per_page) : queryParams.limit ? Number(queryParams.limit) : 20;
      const mongoQuery = {};
      if (queryParams.category) {
        mongoQuery.category = queryParams.category;
      }
      if (queryParams.sub_category || queryParams.subCategory) {
        mongoQuery.sub_category = queryParams.sub_category || queryParams.subCategory;
      }
      if (queryParams.project_id || queryParams.projectId) {
        mongoQuery.project_id = Number(queryParams.project_id || queryParams.projectId);
      }
      if (queryParams.file_type || queryParams.fileType) {
        mongoQuery.file_type = queryParams.file_type || queryParams.fileType;
      }
      if (queryParams.status) {
        mongoQuery.status = queryParams.status;
      }
      if (queryParams.is_active !== void 0) {
        mongoQuery.is_active = queryParams.is_active === "true" || queryParams.is_active === true;
      }
      if (queryParams.search || queryParams.filename) {
        const term = queryParams.search || queryParams.filename;
        mongoQuery.filename = { $regex: term, $options: "i" };
      }
      const sort = { createdAt: -1 };
      if (queryParams.sort_by) {
        const order = queryParams.sort_order === "asc" || queryParams.order === "asc" ? 1 : -1;
        sort[queryParams.sort_by] = order;
      }
      const result = await newService11.list(mongoQuery, perPage, pageNo, sort);
      return res.status(200).json(
        apiResponse.SUCCESS_RESP(result, "File records fetched successfully")
      );
    } catch (err) {
      next(err);
    }
  }
  /**
   * Update an existing file record
   */
  async update(req, res, next) {
    try {
      const paramId = req.params?.id;
      const numericId = Number(paramId);
      const query = !isNaN(numericId) ? { id: numericId } : { _id: paramId };
      const updateData = { ...req.body };
      delete updateData.id;
      delete updateData._id;
      if (updateData.created_at || updateData.createdAt) {
        updateData.created_at = parseTimestampToDate(updateData.created_at ?? updateData.createdAt);
      }
      if (updateData.expires_at || updateData.expiresAt) {
        updateData.expires_at = parseTimestampToDate(updateData.expires_at ?? updateData.expiresAt);
      }
      if (updateData.expires_in) {
        updateData.expires_in = Number(updateData.expires_in);
      }
      if (updateData.project_id) {
        updateData.project_id = Number(updateData.project_id);
      }
      const updated = await newService11.updateRecord(query, updateData);
      if (!updated) {
        return res.status(404).json(
          apiResponse.FAILURE_RESP({}, { name: "NotFound", message: "File record not found to update" }, "File record not found")
        );
      }
      return res.status(200).json(
        apiResponse.SUCCESS_RESP(updated, "File record updated successfully")
      );
    } catch (err) {
      next(err);
    }
  }
  /**
   * Delete a file record
   */
  async delete(req, res, next) {
    try {
      const paramId = req.params?.id;
      const numericId = Number(paramId);
      const query = !isNaN(numericId) ? { id: numericId } : { _id: paramId };
      const deleted = await newService11.deleteRecord(query);
      if (!deleted) {
        return res.status(404).json(
          apiResponse.FAILURE_RESP({}, { name: "NotFound", message: "File record not found to delete" }, "File record not found")
        );
      }
      return res.status(200).json(
        apiResponse.SUCCESS_RESP(deleted, "File record deleted successfully")
      );
    } catch (err) {
      next(err);
    }
  }
  /**
   * Upsert a file record matching query
   */
  async upsert(req, res, next) {
    try {
      const { body } = req;
      const query = {};
      if (body.id) {
        query.id = Number(body.id);
      } else if (body.object_key || body.objectKey) {
        query.object_key = body.object_key || body.objectKey;
      } else {
        return res.status(400).json(
          apiResponse.FAILURE_RESP({}, { name: "ValidationError", message: "id or object_key is required for upsert" }, "Missing identifier")
        );
      }
      const normalized = normalizeFileRecord(body);
      const result = await newService11.upsertRecord(query, normalized);
      return res.status(200).json(
        apiResponse.SUCCESS_RESP(result, "File record upserted successfully")
      );
    } catch (err) {
      next(err);
    }
  }
  /**
   * Upload single Base64 file to Google Cloud Storage (GCP)
   * Matches the specification in docs/klwer.txt
   */
  async file_upload(req, res, next) {
    try {
      const { filetype = "", module = "", base64_data = "", extension = "" } = req.body;
      try {
        const fileupload_data = {
          filetype,
          module,
          base64_data,
          extension,
          ...req.body
        };
        const rp = await newService11.file_upload(fileupload_data);
        return res.status(200).json({
          "meta": {
            "status": true,
            "message": "link created successfully"
          },
          "data": {
            "link": rp.details.data
          }
        });
      } catch (err) {
        return res.status(400).json(apiResponse.FAILURE_RESP({}, {
          name: "Error occurred during file upload",
          message: err?.message || err
        }, "Error occurred during file upload"));
      }
    } catch (err) {
      next(err);
    }
  }
  /**
   * Alias for file_upload
   */
  async gcpFileUpload(req, res, next) {
    return await this.file_upload(req, res, next);
  }
  /**
   * Delete file or entire folder from Google Cloud Storage (GCP)
   * Supports passing folder, folder_name, module, object_key, or file_url in body or query
   */
  async deleteGcpFile(req, res, next) {
    try {
      const object_key = req.body?.object_key || req.body?.objectKey || req.query?.object_key || req.query?.objectKey || req.params?.key;
      const file_url = req.body?.file_url || req.body?.fileUrl || req.body?.url || req.query?.file_url || req.query?.fileUrl || req.query?.url;
      const folder = req.body?.folder || req.body?.folder_name || req.body?.folderName || req.body?.module || req.query?.folder || req.query?.folder_name || req.query?.module;
      const bucket = req.body?.bucket || req.query?.bucket;
      const resp = await newService11.deleteGcpFile({
        object_key,
        file_url,
        folder,
        bucket
      });
      if (!resp.success && resp.status_code === 404) {
        return res.status(404).json(
          apiResponse.FAILURE_RESP({}, {
            name: "NotFound",
            message: resp.message
          }, resp.message)
        );
      }
      return res.status(200).json(
        apiResponse.SUCCESS_RESP(resp, resp.message || "Deleted successfully from GCP")
      );
    } catch (err) {
      console.error("Handler Error in deleteGcpFile ======>>>>", err);
      return res.status(500).json(
        apiResponse.FAILURE_RESP({}, {
          name: "GcpDeleteError",
          message: err?.message || String(err)
        }, err?.message || "Error deleting from GCP")
      );
    }
  }
  /**
   * Alias for deleteGcpFile
   */
  async file_delete(req, res, next) {
    return await this.deleteGcpFile(req, res, next);
  }
};
function parseTimestampToDate(val) {
  if (val === void 0 || val === null || val === "") return void 0;
  if (val instanceof Date) return val;
  if (typeof val === "number") {
    return new Date(val > 1e10 ? val : val * 1e3);
  }
  const num = Number(val);
  if (!isNaN(num) && /^\d+$/.test(String(val).trim())) {
    return new Date(num > 1e10 ? num : num * 1e3);
  }
  const d = new Date(val);
  return isNaN(d.getTime()) ? void 0 : d;
}
function normalizeFileRecord(item, fallbackCategory = "general", fallbackProjectId, fallbackSubCategory) {
  const filename = item.filename;
  const object_key = item.object_key || item.objectKey;
  const file_url = item.file_url || item.fileUrl;
  const category = item.category || fallbackCategory;
  const sub_category = item.sub_category || item.subCategory || fallbackSubCategory;
  const mime_type = item.mime_type || item.mimeType;
  const file_type = item.file_type || item.fileType;
  const size = item.size !== void 0 ? Number(item.size) : void 0;
  const expires_in = item.expires_in !== void 0 ? Number(item.expires_in) : item.expiresIn !== void 0 ? Number(item.expiresIn) : 2592e3;
  const project_id = item.project_id !== void 0 ? Number(item.project_id) : item.projectId !== void 0 ? Number(item.projectId) : fallbackProjectId;
  const createdAt = parseTimestampToDate(item.created_at ?? item.createdAt) || /* @__PURE__ */ new Date();
  let expiresAt = parseTimestampToDate(item.expires_at ?? item.expiresAt);
  if (!expiresAt && expires_in) {
    expiresAt = new Date(createdAt.getTime() + expires_in * 1e3);
  }
  return {
    filename,
    object_key,
    file_url,
    category,
    sub_category,
    file_type,
    mime_type,
    size,
    expires_in,
    project_id,
    created_at: createdAt,
    expires_at: expiresAt,
    status: item.status || "active",
    is_active: item.is_active !== void 0 ? Boolean(item.is_active) : true,
    metadata: item.metadata || {}
  };
}
var handler_default11 = Handler11;

// apps/backend_service/src/controllers/file_upload/validation.ts
import { z as z10 } from "zod";
import multer from "multer";
var memoryStorage = multer.memoryStorage();
var multerUploader = multer({
  storage: memoryStorage,
  limits: {
    fileSize: 50 * 1024 * 1024,
    // 50MB per file limit
    files: 100
    // up to 100 images
  }
});
var uploadFolderFiles = (req, res, next) => {
  const contentType = req.headers["content-type"] || "";
  if (contentType.includes("multipart/form-data")) {
    multerUploader.any()(req, res, (err) => {
      if (err) {
        res.status(400).json(
          apiResponse.FAILURE_RESP(
            {},
            { name: "MulterUploadError", message: err.message },
            err.message || "Error processing multipart files"
          )
        );
        return;
      }
      next();
    });
    return;
  }
  next();
};
function validateUploadFolder(req, res, next) {
  const hasMultipartFiles = Array.isArray(req.files) && req.files.length > 0;
  const hasFolderPath = typeof req.body?.folder_path === "string" && req.body.folder_path.trim().length > 0 || typeof req.body?.folderPath === "string" && req.body.folderPath.trim().length > 0 || typeof req.query?.folder_path === "string" && req.query.folder_path.trim().length > 0 || typeof req.query?.folderPath === "string" && req.query.folderPath.trim().length > 0;
  const hasBodyFiles = Array.isArray(req.body?.files) && req.body.files.length > 0 || Array.isArray(req.body?.images) && req.body.images.length > 0 || Array.isArray(req.body?.documents) && req.body.documents.length > 0;
  if (!hasMultipartFiles && !hasFolderPath && !hasBodyFiles) {
    return res.status(400).json(
      apiResponse.FAILURE_RESP(
        {},
        {
          name: "ValidationError",
          message: "Please provide files via multipart/form-data (key: files, images, or documents), a local folder_path, or an array of files in JSON"
        },
        "No files or folder provided"
      )
    );
  }
  return next();
}
var UploadBase64Schema = z10.object({
  file_base64: z10.string().min(1, "file_base64 is required").optional(),
  fileBase64: z10.string().min(1, "fileBase64 is required").optional(),
  filename: z10.string().min(1, "filename is required"),
  mime_type: z10.string().optional(),
  mimeType: z10.string().optional(),
  folder: z10.string().optional().default("uploads"),
  expires_in: z10.union([z10.number(), z10.string().regex(/^\d+$/).transform(Number)]).optional(),
  expiresIn: z10.union([z10.number(), z10.string().regex(/^\d+$/).transform(Number)]).optional(),
  bucket: z10.string().optional(),
  metadata: z10.record(z10.string(), z10.string()).optional()
}).refine((data) => !!(data.file_base64 || data.fileBase64), {
  message: "Either file_base64 or fileBase64 is required",
  path: ["file_base64"]
});
var PresignedDownloadSchema = z10.object({
  object_key: z10.string().min(1, "object_key is required").optional(),
  objectKey: z10.string().min(1, "objectKey is required").optional(),
  expires_in: z10.union([z10.number(), z10.string().regex(/^\d+$/).transform(Number)]).optional(),
  expiresIn: z10.union([z10.number(), z10.string().regex(/^\d+$/).transform(Number)]).optional(),
  bucket: z10.string().optional()
}).refine((data) => !!(data.object_key || data.objectKey), {
  message: "Either object_key or objectKey is required",
  path: ["object_key"]
});
var PresignedUploadSchema = z10.object({
  filename: z10.string().min(1, "filename is required"),
  mime_type: z10.string().optional(),
  mimeType: z10.string().optional(),
  folder: z10.string().optional().default("uploads"),
  expires_in: z10.union([z10.number(), z10.string().regex(/^\d+$/).transform(Number)]).optional(),
  expiresIn: z10.union([z10.number(), z10.string().regex(/^\d+$/).transform(Number)]).optional(),
  bucket: z10.string().optional()
});
var DeleteFileSchema = z10.object({
  object_key: z10.string().min(1, "object_key is required").optional(),
  objectKey: z10.string().min(1, "objectKey is required").optional(),
  bucket: z10.string().optional()
});
var GetFreshUrlsBatchSchema = z10.object({
  object_keys: z10.array(z10.string().min(1)).min(1, "object_keys array must not be empty").optional(),
  objectKeys: z10.array(z10.string().min(1)).min(1, "objectKeys array must not be empty").optional(),
  expires_in: z10.union([z10.number(), z10.string().regex(/^\d+$/).transform(Number)]).optional(),
  expiresIn: z10.union([z10.number(), z10.string().regex(/^\d+$/).transform(Number)]).optional(),
  bucket: z10.string().optional()
}).refine((data) => !!(data.object_keys && data.object_keys.length > 0 || data.objectKeys && data.objectKeys.length > 0), {
  message: "Either object_keys or objectKeys array is required",
  path: ["object_keys"]
});
function validateUploadBase64(req, res, next) {
  const result = UploadBase64Schema.safeParse(req.body);
  if (!result.success) {
    const issues = result.error.issues || [];
    return res.status(400).json(apiResponse.FAILURE_RESP({}, issues, "Validation Failed"));
  }
  return next();
}
function validateGetFreshUrl(req, res, next) {
  const result = PresignedDownloadSchema.safeParse({ ...req.body, ...req.query });
  if (!result.success) {
    const issues = result.error.issues || [];
    return res.status(400).json(apiResponse.FAILURE_RESP({}, issues, "Validation Failed"));
  }
  return next();
}
var SingleFileRecordSchema = z10.object({
  filename: z10.string().min(1, "filename is required"),
  object_key: z10.string().min(1, "object_key is required").optional(),
  objectKey: z10.string().min(1, "objectKey is required").optional(),
  file_url: z10.string().min(1, "file_url is required").optional(),
  fileUrl: z10.string().min(1, "fileUrl is required").optional(),
  category: z10.string().optional().default("general"),
  sub_category: z10.string().optional(),
  subCategory: z10.string().optional(),
  file_type: z10.string().optional(),
  fileType: z10.string().optional(),
  mime_type: z10.string().optional(),
  mimeType: z10.string().optional(),
  project_id: z10.union([z10.number(), z10.string().regex(/^\d+$/).transform(Number)]).optional(),
  projectId: z10.union([z10.number(), z10.string().regex(/^\d+$/).transform(Number)]).optional(),
  expires_in: z10.union([z10.number(), z10.string().regex(/^\d+$/).transform(Number)]).optional(),
  expiresIn: z10.union([z10.number(), z10.string().regex(/^\d+$/).transform(Number)]).optional(),
  size: z10.union([z10.number(), z10.string().regex(/^\d+$/).transform(Number)]).optional(),
  created_at: z10.union([z10.number(), z10.string(), z10.date()]).optional(),
  createdAt: z10.union([z10.number(), z10.string(), z10.date()]).optional(),
  expires_at: z10.union([z10.number(), z10.string(), z10.date()]).optional(),
  expiresAt: z10.union([z10.number(), z10.string(), z10.date()]).optional(),
  status: z10.string().optional(),
  is_active: z10.boolean().optional(),
  metadata: z10.record(z10.string(), z10.any()).optional()
}).refine((data) => !!(data.object_key || data.objectKey), {
  message: "Either object_key or objectKey is required",
  path: ["object_key"]
}).refine((data) => !!(data.file_url || data.fileUrl), {
  message: "Either file_url or fileUrl is required",
  path: ["file_url"]
});
function validateCreateRecord(req, res, next) {
  const isArray = Array.isArray(req.body);
  if (isArray) {
    if (req.body.length === 0) {
      return res.status(400).json(apiResponse.FAILURE_RESP({}, { name: "ValidationError", message: "Request array cannot be empty" }, "Empty array provided"));
    }
    for (let i = 0; i < req.body.length; i++) {
      const itemResult = SingleFileRecordSchema.safeParse(req.body[i]);
      if (!itemResult.success) {
        return res.status(400).json(apiResponse.FAILURE_RESP({}, itemResult.error.issues, `Validation failed at index ${i}`));
      }
    }
    return next();
  }
  const result = SingleFileRecordSchema.safeParse(req.body);
  if (!result.success) {
    const issues = result.error.issues || [];
    return res.status(400).json(apiResponse.FAILURE_RESP({}, issues, "Validation Failed"));
  }
  return next();
}
function validateBulkCreateRecords(req, res, next) {
  let items = [];
  if (Array.isArray(req.body)) {
    items = req.body;
  } else if (Array.isArray(req.body?.files)) {
    items = req.body.files;
  } else if (Array.isArray(req.body?.images)) {
    items = req.body.images;
  } else if (Array.isArray(req.body?.records)) {
    items = req.body.records;
  } else {
    return res.status(400).json(
      apiResponse.FAILURE_RESP(
        {},
        { name: "ValidationError", message: "Body must be an array or contain a files/images/records array" },
        "Invalid bulk create payload"
      )
    );
  }
  if (items.length === 0) {
    return res.status(400).json(
      apiResponse.FAILURE_RESP(
        {},
        { name: "ValidationError", message: "Array of records cannot be empty" },
        "Empty bulk create payload"
      )
    );
  }
  const parentCategory = req.body?.category;
  const parentSubCategory = req.body?.sub_category || req.body?.subCategory;
  const parentProjectId = req.body?.project_id || req.body?.projectId;
  for (let i = 0; i < items.length; i++) {
    const item = items[i];
    if (parentCategory && !item.category) item.category = parentCategory;
    if (parentSubCategory && !item.sub_category && !item.subCategory) item.sub_category = parentSubCategory;
    if (parentProjectId && !item.project_id && !item.projectId) item.project_id = parentProjectId;
    const result = SingleFileRecordSchema.safeParse(item);
    if (!result.success) {
      return res.status(400).json(
        apiResponse.FAILURE_RESP({}, result.error.issues, `Validation failed for record at index ${i}`)
      );
    }
  }
  return next();
}
var UpdateFileRecordSchema = z10.object({
  filename: z10.string().optional(),
  object_key: z10.string().optional(),
  file_url: z10.string().optional(),
  category: z10.string().optional(),
  sub_category: z10.string().optional(),
  subCategory: z10.string().optional(),
  file_type: z10.string().optional(),
  mime_type: z10.string().optional(),
  project_id: z10.union([z10.number(), z10.string().regex(/^\d+$/).transform(Number)]).optional(),
  expires_in: z10.union([z10.number(), z10.string().regex(/^\d+$/).transform(Number)]).optional(),
  size: z10.union([z10.number(), z10.string().regex(/^\d+$/).transform(Number)]).optional(),
  created_at: z10.union([z10.number(), z10.string(), z10.date()]).optional(),
  expires_at: z10.union([z10.number(), z10.string(), z10.date()]).optional(),
  status: z10.string().optional(),
  is_active: z10.boolean().optional(),
  metadata: z10.record(z10.string(), z10.any()).optional()
});
function validateUpdateRecord(req, res, next) {
  const result = UpdateFileRecordSchema.safeParse(req.body);
  if (!result.success) {
    const issues = result.error.issues || [];
    return res.status(400).json(apiResponse.FAILURE_RESP({}, issues, "Validation Failed"));
  }
  return next();
}
var GcpFileUploadSchema = z10.object({
  filetype: z10.string().optional().default(""),
  module: z10.string().optional().default(""),
  base64_data: z10.string().min(1, "base64_data is required"),
  extension: z10.string().optional().default("")
});
function validateGcpFileUpload(req, res, next) {
  const rawData = {
    filetype: req.body?.filetype ?? req.body?.file_type ?? "",
    module: req.body?.module ?? "",
    base64_data: req.body?.base64_data ?? req.body?.base64Data ?? req.body?.file_base64 ?? req.body?.fileBase64 ?? "",
    extension: req.body?.extension ?? req.body?.ext ?? ""
  };
  if (!rawData.base64_data || typeof rawData.base64_data !== "string" || rawData.base64_data.trim().length === 0) {
    return res.status(400).json(
      apiResponse.FAILURE_RESP({}, {
        name: "ValidationError",
        message: "base64_data is required"
      }, "base64_data is required")
    );
  }
  req.body.filetype = rawData.filetype;
  req.body.module = rawData.module;
  req.body.base64_data = rawData.base64_data;
  req.body.extension = rawData.extension;
  return next();
}
function validateGcpFileDelete(req, res, next) {
  const object_key = req.body?.object_key || req.body?.objectKey || req.query?.object_key || req.query?.objectKey || req.params?.key;
  const file_url = req.body?.file_url || req.body?.fileUrl || req.body?.url || req.query?.file_url || req.query?.fileUrl || req.query?.url;
  const folder = req.body?.folder || req.body?.folder_name || req.body?.folderName || req.body?.module || req.query?.folder || req.query?.folder_name || req.query?.module;
  if (!object_key && !file_url && !folder) {
    return res.status(400).json(
      apiResponse.FAILURE_RESP({}, {
        name: "ValidationError",
        message: "folder, object_key, or file_url is required"
      }, "folder, object_key, or file_url is required")
    );
  }
  return next();
}

// apps/backend_service/src/controllers/file_upload/router.ts
var newHandler11 = new handler_default11();
var router14 = express14.Router();
router14.post("/upload", validateUploadBase64, newHandler11.uploadBase64);
router14.post("/upload-folder", uploadFolderFiles, validateUploadFolder, newHandler11.uploadFolder);
router14.post("/get-url", validateGetFreshUrl, newHandler11.getFreshUrl);
router14.post("/create", validateCreateRecord, newHandler11.create);
router14.post("/bulk-create", validateBulkCreateRecords, newHandler11.bulkCreate);
router14.get("", newHandler11.list);
router14.get("/:id", newHandler11.get);
router14.post("/:id/update", validateUpdateRecord, newHandler11.update);
router14.delete("/:id/delete", newHandler11.delete);
router14.post("/gcp-upload", validateGcpFileUpload, newHandler11.file_upload);
router14.post("/gcp-upload-folder", uploadFolderFiles, validateUploadFolder, newHandler11.gcpUploadFolder);
router14.post("/gcp-delete", validateGcpFileDelete, newHandler11.deleteGcpFile);
var router_default14 = router14;

// apps/backend_service/src/controllers/user/router.ts
import express15 from "express";

// apps/backend_service/src/controllers/user/service.ts
var UserService = class {
  async create(data) {
    try {
      return await CreateUser(data);
    } catch (err) {
      console.log("Error in UserService.create ====>>>", err);
      throw err;
    }
  }
  async upsert(query, data) {
    try {
      return await UpsertUser(query, data);
    } catch (err) {
      console.log("Error in UserService.upsert ====>>>", err);
      throw err;
    }
  }
  async update(query, data) {
    try {
      return await UpdateUser(query, data);
    } catch (err) {
      console.log("Error in UserService.update ====>>>", err);
      throw err;
    }
  }
  async delete(query) {
    try {
      return await DeleteUser(query);
    } catch (err) {
      console.log("Error in UserService.delete ====>>>", err);
      throw err;
    }
  }
  async get(query, projection) {
    try {
      return await GetUser(query, projection);
    } catch (err) {
      console.log("Error in UserService.get ====>>>", err);
      throw err;
    }
  }
  async getScellcareLead(query, projection) {
    try {
      return await GetUser(query, projection);
    } catch (err) {
      console.log("Error in UserService.getScellcareLead ====>>>", err);
      throw err;
    }
  }
  async list(query, perPage = 20, pageNo = 1, sort = { createdAt: -1 }, projection) {
    try {
      return await ListUsers(query, perPage, pageNo, sort, projection);
    } catch (err) {
      console.log("Error in UserService.list ====>>>", err);
      throw err;
    }
  }
  async getPagination(query, perPage = 20, pageNo = 1) {
    try {
      return await GetPaginationForUser(query, perPage, pageNo);
    } catch (err) {
      console.log("Error in UserService.getPagination ====>>>", err);
      throw err;
    }
  }
};
var service_default12 = UserService;

// apps/backend_service/src/controllers/user/handler.ts
var newService12 = new service_default12();
var jsonWebToken10 = new JsonWebToken();
var Handler12 = class {
  async login(req, res, next) {
    try {
      const { body } = req;
      console.log("Body in login handler ======>>>> ", body);
      const identifier = body?.user_name || body?.username || body?.email;
      const userQuery = {
        $or: [
          { user_name: identifier },
          { email: identifier }
        ]
      };
      let resp;
      if (body?.role && body?.role !== "" && body?.role !== "SCELLCARE_LEAD") {
        resp = await newService12.get(userQuery);
      } else if (body?.role && body?.role === "SCELLCARE_LEAD") {
        resp = await newService12.getScellcareLead(userQuery);
      } else {
        resp = await newService12.get(userQuery);
      }
      if (!resp) {
        return res.status(404).json(apiResponse.FAILURE_RESP({}, {
          name: "User Not Found",
          message: "User not found"
        }, "User not found"));
      }
      if (resp?.is_active === false) {
        return res.status(404).json(apiResponse.FAILURE_RESP({}, {
          name: "User is Inactive",
          message: "User is Inactive"
        }, "User is Inactive"));
      }
      if (resp?.password !== body?.password) {
        return res.status(500).json(apiResponse.FAILURE_RESP({}, {
          name: "Invalid Credential",
          message: "Invalid Username or Password"
        }, "Invalid Username or Password"));
      }
      const data = {};
      let final_name = "";
      if (body?.role !== "SCELLCARE_LEAD") {
        final_name = `${resp?.first_name || ""} ${resp?.last_name || ""}`.trim();
      } else {
        final_name = resp?.mother_name || `${resp?.first_name || ""} ${resp?.last_name || ""}`.trim();
      }
      data.payload = {
        ID: resp?.id,
        role: resp?.role,
        name: final_name,
        email: resp?.email,
        mobile_number: resp?.mobile_number
      };
      if (body?.keep_logged_in) {
        data.exp = "30d";
      } else {
        const expirationTime = env_default.EXPIRY_TIME || "1d";
        data.exp = expirationTime;
      }
      const token = await jsonWebToken10.sign(data);
      const response = {
        id: resp?.id,
        role: resp?.role,
        name: final_name,
        email: resp?.email,
        mobile_number: resp?.mobile_number,
        username: resp?.user_name || "",
        profile_image: resp?.profile_image || "",
        token
      };
      return res.status(200).json(apiResponse.SUCCESS_RESP(response, "Login Successfully"));
    } catch (err) {
      console.log("Handler Error in login===========>>>> ", err);
      return res.status(500).json(apiResponse.FAILURE_RESP({}, {
        name: "Handler Error",
        message: `${err}`
      }, "Handler error"));
    }
  }
  async create(req, res, next) {
    try {
      const { body, headers } = req;
      if (headers?.authorization) {
        const token = headers.authorization.split(" ")[1];
        if (token) {
          try {
            const decoded = await jsonWebToken10.verify(token);
            if (decoded?.ID && !body.created_by_id) {
              body.created_by_id = decoded.ID;
            }
          } catch {
          }
        }
      }
      if (!body.user_name && body.username) {
        body.user_name = body.username;
      }
      const existingChecks = [];
      if (body.user_name) {
        existingChecks.push({ user_name: body.user_name });
      }
      if (body.email) {
        existingChecks.push({ email: body.email });
      }
      if (existingChecks.length > 0) {
        const existingUser = await newService12.get({ $or: existingChecks });
        if (existingUser) {
          const conflictField = existingUser.user_name === body.user_name ? "Username" : "Email";
          return res.status(409).json(apiResponse.FAILURE_RESP({}, {
            name: "Conflict Error",
            message: `${conflictField} already exists`
          }, `${conflictField} already exists`));
        }
      }
      body.is_active = body.is_active !== void 0 ? body.is_active : true;
      body.createdAt = /* @__PURE__ */ new Date();
      const resp = await newService12.create(body);
      return res.status(200).json(apiResponse.SUCCESS_RESP(resp, "User Created Successfully"));
    } catch (err) {
      if (err?.code === 11e3) {
        return res.status(409).json(apiResponse.FAILURE_RESP({}, {
          name: "Duplicate Key Error",
          message: "User with this username or email already exists"
        }, "User already exists"));
      }
      next(err);
    }
  }
  async get(req, res, next) {
    try {
      const { params } = req;
      const query = isNaN(Number(params?.id)) ? { _id: params?.id } : { id: Number(params?.id) };
      const resp = await newService12.get(query);
      if (resp) {
        return res.status(200).json(apiResponse.SUCCESS_RESP(resp, "User Retrieved Successfully"));
      } else {
        return res.status(404).json(apiResponse.FAILURE_RESP({}, {
          name: "Record Not Found Error",
          message: "User Not Found"
        }, "User Not Found"));
      }
    } catch (err) {
      next(err);
    }
  }
  async list(req, res, next) {
    try {
      const { query } = req;
      let filterQuery = {};
      const and_conditions = [];
      if (query?.is_active !== void 0) {
        filterQuery.is_active = query.is_active === "true" || query.is_active === true;
      }
      if (query?.role !== void 0) {
        filterQuery.role = query.role;
      }
      if (query?.search) {
        const searchRegex = { $regex: query.search, $options: "i" };
        and_conditions.push({
          $or: [
            { first_name: searchRegex },
            { last_name: searchRegex },
            { user_name: searchRegex },
            { email: searchRegex },
            { mobile_number: searchRegex }
          ]
        });
      }
      if (and_conditions.length > 0) {
        filterQuery = { ...filterQuery, $and: and_conditions };
      }
      const sort = { createdAt: -1 };
      const per_page = parseInt(query?.per_page) || 20;
      let page_no = 1;
      if (query?.page_no !== void 0 && parseInt(query.page_no) !== 0) {
        page_no = parseInt(query.page_no);
      }
      const resp = await newService12.list(filterQuery, per_page, page_no, sort);
      return res.status(200).json(apiResponse.SUCCESS_RESP_WITH_PAGINATION(resp?.pagination, resp?.resp, "Users Retrieved Successfully"));
    } catch (err) {
      next(err);
    }
  }
  async update(req, res, next) {
    try {
      const { body, params } = req;
      body.updatedAt = /* @__PURE__ */ new Date();
      const query = isNaN(Number(params?.id)) ? { _id: params?.id } : { id: Number(params?.id) };
      if (!body.user_name && body.username) {
        body.user_name = body.username;
      }
      const resp = await newService12.update(query, body);
      return res.status(200).json(apiResponse.SUCCESS_RESP(resp, "User Updated Successfully"));
    } catch (err) {
      next(err);
    }
  }
  async delete(req, res, next) {
    try {
      const { params } = req;
      const query = isNaN(Number(params?.id)) ? { _id: params?.id } : { id: Number(params?.id) };
      const resp = await newService12.delete(query);
      return res.status(200).json(apiResponse.SUCCESS_RESP(resp, "User Deleted Successfully"));
    } catch (err) {
      next(err);
    }
  }
  async upsert(req, res, next) {
    try {
      const { body } = req;
      body.updatedAt = /* @__PURE__ */ new Date();
      let query = {};
      if (body?.id) {
        query = { id: body.id };
      } else if (body?.user_name || body?.username) {
        query = { user_name: body.user_name || body.username };
      } else if (body?.email) {
        query = { email: body.email };
      } else {
        return res.status(400).json(apiResponse.FAILURE_RESP({}, {
          name: "Bad Request",
          message: "id, user_name or email required for upsert"
        }, "Missing identifier for upsert"));
      }
      const resp = await newService12.upsert(query, body);
      return res.status(200).json(apiResponse.SUCCESS_RESP(resp, "User Upserted Successfully"));
    } catch (err) {
      next(err);
    }
  }
};
var handler_default12 = Handler12;

// apps/backend_service/src/controllers/user/validation.ts
import { z as z11 } from "zod";
var LoginSchema = z11.object({
  user_name: z11.string().optional(),
  username: z11.string().optional(),
  email: z11.string().optional(),
  password: z11.string().min(1, "Password is required"),
  role: z11.string().optional(),
  keep_logged_in: z11.boolean().optional()
}).refine((data) => !!(data.user_name || data.username || data.email), {
  message: "user_name or email is required",
  path: ["user_name"]
});
function validateLogin(req, res, next) {
  const result = LoginSchema.safeParse(req.body);
  if (!result.success) {
    const issues = result.error.issues || [];
    return res.status(400).json(
      apiResponse.FAILURE_RESP({}, issues, issues[0]?.message || "Validation failed")
    );
  }
  if (!req.body.user_name) {
    req.body.user_name = req.body.username || req.body.email;
  }
  return next();
}
var CreateUserSchema = z11.object({
  first_name: z11.string().optional().default(""),
  last_name: z11.string().optional().default(""),
  user_name: z11.string().optional(),
  username: z11.string().optional(),
  password: z11.string().min(1, "Password is required"),
  email: z11.string().email("Invalid email address").optional().or(z11.literal("")),
  mobile_number: z11.string().optional().default(""),
  role: z11.any().optional().default({}),
  profile_image: z11.string().optional().default(""),
  created_by_id: z11.union([z11.number(), z11.string().regex(/^\d+$/).transform(Number)]).optional(),
  is_active: z11.boolean().optional().default(true)
});
function validateCreateUser(req, res, next) {
  const result = CreateUserSchema.safeParse(req.body);
  if (!result.success) {
    const issues = result.error.issues || [];
    return res.status(400).json(
      apiResponse.FAILURE_RESP({}, issues, issues[0]?.message || "Validation failed")
    );
  }
  if (!req.body.user_name && req.body.username) {
    req.body.user_name = req.body.username;
  }
  return next();
}
var UpdateUserSchema = z11.object({
  first_name: z11.string().optional(),
  last_name: z11.string().optional(),
  user_name: z11.string().optional(),
  username: z11.string().optional(),
  password: z11.string().optional(),
  email: z11.string().optional(),
  mobile_number: z11.string().optional(),
  role: z11.any().optional(),
  profile_image: z11.string().optional(),
  is_active: z11.boolean().optional()
});
function validateUpdateUser(req, res, next) {
  const result = UpdateUserSchema.safeParse(req.body);
  if (!result.success) {
    const issues = result.error.issues || [];
    return res.status(400).json(
      apiResponse.FAILURE_RESP({}, issues, issues[0]?.message || "Validation failed")
    );
  }
  return next();
}

// apps/backend_service/src/controllers/user/router.ts
var router15 = express15.Router();
var newHandler12 = new handler_default12();
router15.post("/login", validateLogin, newHandler12.login);
router15.post("/create", validateCreateUser, newHandler12.create);
router15.post("/:id/update", authentication, validateUpdateUser, newHandler12.update);
router15.post("/upsert", authentication, validateCreateUser, newHandler12.upsert);
router15.delete("/:id/delete", authentication, newHandler12.delete);
router15.get("/:id", authentication, newHandler12.get);
router15.get("", authentication, newHandler12.list);
var router_default15 = router15;

// apps/backend_service/src/router.ts
var router16 = express16.Router();
router16.use("/user", router_default15);
router16.use("/project", router_default);
router16.use("/dashboard", router_default13);
router16.use("/file-upload", router_default14);
router16.use("/file_upload", router_default14);
router16.use("/growth-factor-quantification", router_default2);
router16.use("/mechanistic-analysis", router_default4);
router16.use("/nociception-assay", router_default3);
router16.use("/adventitious-agents", router_default5);
router16.use("/adventitious_agents", router_default5);
router16.use("/safety-assessment", router_default9);
router16.use("/safety_assessment", router_default9);
router16.use("/induced-inflammation", router_default6);
router16.use("/induced_inflammation", router_default6);
router16.use("/hypersensitivity", router_default7);
router16.use("/mycoplasma-testing", router_default8);
router16.use("/mycoplasma_testing", router_default8);
router16.use("/wound-healing", router_default10);
router16.use("/wound_healing", router_default10);
router16.use("/barrier-integrity", router_default11);
router16.use("/barrier_integrity", router_default11);
router16.use("/efficacy-assessment", router_default12);
router16.use("/efficacy_assessment", router_default12);
var router_default16 = router16;

// apps/backend_service/src/main.ts
async function fetchEnvByApi(apiUrl) {
  const url = apiUrl || GlobalEnv.ENV_API_URL || process.env.ENV_API_URL;
  if (!url) {
    console.log(`\u2139\uFE0F [Config] No ENV_API_URL provided; using local .env data.`);
    return;
  }
  try {
    console.log(`\u{1F4E1} [Config] Fetching environment configuration from API: ${url}...`);
    const response = await axios2.get(url, { timeout: 8e3 });
    const payload = response.data?.data || response.data;
    if (payload && typeof payload === "object") {
      setEnv(payload);
      console.log(`\u2705 [Config] Successfully fetched env by API and updated env.ts`);
      console.log(`   Service: '${GlobalEnv.SERVICE_NAME}', Port: ${GlobalEnv.PORT}`);
    }
  } catch (err) {
    console.warn(`\u26A0\uFE0F [Config] Failed to fetch env from API (${err.message}). Using local fallback.`);
  }
}
async function init(app2) {
  function customLogger(tokens, req, res) {
    const date = (/* @__PURE__ */ new Date()).toISOString();
    const method = tokens.method(req, res);
    const url = tokens.url(req, res);
    const httpVersion = "HTTP/" + req.httpVersion;
    const statusCode = res.statusCode;
    return `date: ${date}, ${method} ${url} ${httpVersion} ${statusCode}`;
  }
  try {
    await fetchEnvByApi();
    console.log("Backend_Application: ", GlobalEnv);
    const nums = await generateRandomAlphanumeric(8);
    console.log(`Generated Random String: ${nums}`);
    if (GlobalEnv?.DB_CONNECTION_STRING) {
      console.log("Connecting to Database...");
      await connectWithRetry(GlobalEnv?.DB_CONNECTION_STRING);
      console.log("Database Connection Established");
    }
    const corsOptions = {
      origin: true,
      credentials: true,
      methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
      allowedHeaders: [
        "Content-Type",
        "Authorization",
        "ngrok-skip-browser-warning",
        "X-Requested-With"
      ]
    };
    app2.use(cors(corsOptions));
    app2.options(/.*/, cors(corsOptions));
    app2.use(cookieParser());
    app2.use(express17.json({ limit: "50mb" }));
    app2.use(express17.urlencoded({ limit: "50mb", extended: true }));
    app2.use((err, req, res, next) => {
      if (err instanceof SyntaxError && "body" in err) {
        return res.status(400).json({
          meta: {
            status: false,
            message: "Invalid JSON format: In Windows file paths, use forward slashes '/' (e.g. 'C:/Users/...') instead of unescaped backslashes '\\'."
          },
          error: {
            name: "JSONParseError",
            message: err.message
          }
        });
      }
      next(err);
    });
    app2.use(logger(customLogger));
    app2.get("/", (req, res) => {
      res.send({ message: "Backend Application Working fine" });
    });
    app2.get("/api", (req, res) => {
      res.send({ message: "Backend Application Working fine" });
    });
    app2.get("/api/v1/oct/backend/env", async (req, res) => {
      const externalApiUrl = req.query.api_url;
      if (externalApiUrl) {
        await fetchEnvByApi(externalApiUrl);
      }
      return res.status(200).json(
        apiResponse.SUCCESS_RESP(GlobalEnv, "Environment configuration details fetched successfully")
      );
    });
    app2.use("/api/v1/oct/backend", router_default16);
    app2.use("/api/v1/transcell/backend", router_default16);
    app2.use((req, res) => {
      res.status(404).json({
        "meta": {
          "status": false,
          "message": "page not found"
        },
        "error": {
          "name": "page not found",
          "message": "Page not found"
        }
      });
    });
    app2.use((err, req, res, _next) => {
      const origin = req.headers.origin;
      if (origin) {
        res.setHeader("Access-Control-Allow-Origin", origin);
        res.setHeader("Access-Control-Allow-Credentials", "true");
      } else {
        res.setHeader("Access-Control-Allow-Origin", "*");
      }
      const status = err?.status || err?.statusCode || 500;
      res.status(status).json({
        meta: {
          status: false,
          message: err?.message || "Internal Server Error"
        },
        error: {
          name: err?.name || "InternalServerError",
          message: err?.message || "Internal Server Error"
        }
      });
    });
    if (!process.env.VERCEL) {
      const server = app2.listen(GlobalEnv?.PORT || 3001, () => {
        console.log(`Backend_Application server listening on port : ${GlobalEnv?.PORT || 3001}`);
      });
      server.on("error", (err) => {
        if (err.code === "EADDRINUSE") {
          console.error(`
\u274C Port ${GlobalEnv?.PORT || 3001} is already in use by another process.`);
          console.error(`Please kill the process holding port ${GlobalEnv?.PORT || 3001} or change the PORT in config/env.ts.
`);
        } else {
          console.error("Server error =====>>>>", err);
        }
        process.exit(1);
      });
    }
  } catch (err) {
    console.log("App Error =====>>>>", err);
    if (!process.env.VERCEL) {
      process.exit(1);
    }
  }
}
var app = express17();
var initPromise = init(app);
var main_default = app;

// scripts/vercel-entry.ts
async function handler(req, res) {
  if (initPromise) {
    await initPromise;
  }
  return main_default(req, res);
}
export {
  handler as default
};
