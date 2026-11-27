import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { Storage } from '@google-cloud/storage';
import {
    B2StorageService,
    UploadBase64Options,
    UploadBufferOptions,
    PresignedUploadOptions,
    B2UploadResult,
    FileUpload,
    CreateFileUpload,
    BulkCreateFileUpload,
    UpdateFileUpload,
    DeleteFileUpload,
    GetFileUpload,
    ListFileUpload,
    UpsertFileUpload
} from '@oct-backend/shared-utils';
import { GlobalEnv } from '../../config/env';

export interface FolderFileItem {
    filename?: string;
    buffer?: Buffer;
    fileBase64?: string;
    file_base64?: string;
    mimeType?: string;
    mimetype?: string;
    size?: number;
    originalname?: string;
}

export interface UploadFolderOptions {
    files?: FolderFileItem[];
    folderPath?: string;
    folder?: string;
    expiresIn?: number;
    bucket?: string;
    includeBase64?: boolean;
    outputJsonPath?: string;
    allowedExtensions?: string[];
}

export interface UploadFolderItemResult {
    filename: string;
    object_key?: string;
    file_url?: string;
    mime_type?: string;
    size?: number;
    expires_in?: number;
    file_base64?: string;
    success: boolean;
    error?: string;
}

export interface UploadFolderResponse {
    folder: string;
    total_files: number;
    uploaded_count: number;
    failed_count: number;
    json_file?: string;
    files: UploadFolderItemResult[];
}

const IMAGE_EXTENSIONS = new Set([
    '.png', '.jpg', '.jpeg', '.webp', '.gif', '.svg', '.bmp', '.tif', '.tiff', '.ico'
]);

const SYSTEM_IGNORED_FILES = new Set([
    '.ds_store', 'thumbs.db', 'desktop.ini'
]);

const MIME_TYPE_MAP: Record<string, string> = {
    // Images
    '.png': 'image/png',
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.webp': 'image/webp',
    '.gif': 'image/gif',
    '.svg': 'image/svg+xml',
    '.bmp': 'image/bmp',
    '.tif': 'image/tiff',
    '.tiff': 'image/tiff',
    '.ico': 'image/x-icon',
    // Spreadsheets & tabular data
    '.csv': 'text/csv',
    '.tsv': 'text/tab-separated-values',
    '.xlsx': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    '.xls': 'application/vnd.ms-excel',
    '.xlsm': 'application/vnd.ms-excel.sheet.macroEnabled.12',
    '.xlsb': 'application/vnd.ms-excel.sheet.binary.macroEnabled.12',
    '.ods': 'application/vnd.oasis.opendocument.spreadsheet',
    // Documents & text data
    '.pdf': 'application/pdf',
    '.json': 'application/json',
    '.txt': 'text/plain',
    '.xml': 'application/xml',
    '.doc': 'application/msword',
    '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    '.ppt': 'application/vnd.ms-powerpoint',
    '.pptx': 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
    // Archives
    '.zip': 'application/zip',
    '.gz': 'application/gzip',
    '.tar': 'application/x-tar',
    // Media
    '.mp4': 'video/mp4',
    '.webm': 'video/webm',
};

export function isImageFilename(filename: string): boolean {
    const ext = path.extname(filename).toLowerCase();
    return IMAGE_EXTENSIONS.has(ext);
}

function isUploadableFilename(filename: string, allowedExtensions?: string[]): boolean {
    const base = path.basename(filename).toLowerCase();
    if (base.startsWith('.') || SYSTEM_IGNORED_FILES.has(base)) {
        return false;
    }
    if (Array.isArray(allowedExtensions) && allowedExtensions.length > 0) {
        const ext = path.extname(filename).toLowerCase();
        const normalized = allowedExtensions.map(e => (e.startsWith('.') ? e : `.${e}`).toLowerCase());
        return normalized.includes(ext);
    }
    return true;
}

function getMimeTypeFromFilename(filename: string): string {
    const ext = path.extname(filename).toLowerCase();
    return MIME_TYPE_MAP[ext] || 'application/octet-stream';
}

class FileUploadService {
    private storage: B2StorageService;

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
    async uploadBase64(options: UploadBase64Options): Promise<B2UploadResult> {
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
    async uploadBuffer(options: UploadBufferOptions): Promise<B2UploadResult> {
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
    async uploadFolder(options: UploadFolderOptions): Promise<UploadFolderResponse> {
        try {
            const {
                files,
                folderPath,
                folder = 'wound_healing',
                expiresIn = 5 * 24 * 3600, // 5 days default
                bucket,
                includeBase64 = false,
                outputJsonPath = path.resolve(process.cwd(), 'docs', 'uploaded_files.json'),
                allowedExtensions
            } = options;

            const itemsToProcess: Array<{
                filename: string;
                buffer?: Buffer;
                fileBase64?: string;
                mimeType?: string;
                size?: number;
            }> = [];

            // 1. Scan local directory if folderPath is provided
            if (folderPath && typeof folderPath === 'string') {
                const resolvedPath = path.resolve(folderPath);
                console.log(`\n🔍 [Folder Upload] Scanning directory: "${resolvedPath}"`);
                if (!fs.existsSync(resolvedPath)) {
                    throw new Error(`Directory not found on server: ${folderPath}`);
                }
                const stat = fs.statSync(resolvedPath);
                if (!stat.isDirectory()) {
                    throw new Error(`Path is not a directory: ${folderPath}`);
                }

                const dirEntries = fs.readdirSync(resolvedPath);
                for (const entry of dirEntries) {
                    const fullPath = path.join(resolvedPath, entry);
                    try {
                        const fileStat = fs.statSync(fullPath);
                        if (fileStat.isFile() && isUploadableFilename(entry, allowedExtensions)) {
                            const buffer = fs.readFileSync(fullPath);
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

            // 2. Add files provided in request (multipart form-data or JSON array)
            if (files && Array.isArray(files)) {
                for (const f of files) {
                    const originalName = f.originalname || f.filename || 'uploaded_file';
                    if (!isUploadableFilename(originalName, allowedExtensions)) {
                        continue;
                    }
                    const rawBase64 = f.file_base64 || f.fileBase64;
                    const buffer = f.buffer;
                    const rawMime = f.mimetype || f.mimeType;
                    const mimeType = (rawMime && rawMime !== 'application/octet-stream')
                        ? rawMime
                        : getMimeTypeFromFilename(originalName);

                    itemsToProcess.push({
                        filename: originalName,
                        buffer,
                        fileBase64: rawBase64,
                        mimeType,
                        size: buffer ? buffer.length : (f.size || 0)
                    });
                }
            }

            if (itemsToProcess.length === 0) {
                throw new Error('No valid files found to upload.');
            }

            // Ensure output directory exists and initialize JSON file
            const outputDir = path.dirname(outputJsonPath);
            if (!fs.existsSync(outputDir)) {
                fs.mkdirSync(outputDir, { recursive: true });
            }
            fs.writeFileSync(outputJsonPath, JSON.stringify([], null, 2), 'utf-8');

            console.log(`\n========================================================`);
            console.log(`🚀 [Folder Upload] Found ${itemsToProcess.length} images to process`);
            console.log(`📁 Target B2 Folder : "${folder}"`);
            console.log(`⏱️ Expiry Duration  : ${expiresIn} seconds (~${Math.round(expiresIn / 86400)} days)`);
            console.log(`📝 Output JSON File : ${outputJsonPath}`);
            console.log(`========================================================`);

            const results: UploadFolderItemResult[] = [];
            let uploadedCount = 0;
            let failedCount = 0;

            // 3. Process each image ONE BY ONE: convert to Base64, upload to B2, push to JSON file
            for (let i = 0; i < itemsToProcess.length; i++) {
                const item = itemsToProcess[i];
                const indexTag = `[${i + 1}/${itemsToProcess.length}]`;
                console.log(`\n➡️  ${indexTag} Processing: "${item.filename}"`);

                try {
                    let base64String = item.fileBase64;
                    let itemBuffer = item.buffer;

                    // Convert to Base64 if buffer exists
                    if (!base64String && itemBuffer) {
                        base64String = itemBuffer.toString('base64');
                        const kbSize = (itemBuffer.length / 1024).toFixed(2);
                        console.log(`   ⚙️  ${indexTag} Converted "${item.filename}" to Base64 (${kbSize} KB)`);
                    } else if (base64String && !itemBuffer) {
                        const clean = base64String.replace(/^data:[^;]+;base64,/, '');
                        itemBuffer = Buffer.from(clean, 'base64');
                    }

                    if (!base64String) {
                        throw new Error(`Unable to obtain Base64 data for ${item.filename}`);
                    }

                    const mimeType = item.mimeType || getMimeTypeFromFilename(item.filename);

                    console.log(`   ☁️  ${indexTag} Uploading "${item.filename}" to Backblaze B2...`);
                    // Upload Base64 to Backblaze B2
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
                        console.error(`   ❌ ${indexTag} Upload failed for "${item.filename}":`, uploadResult.error);
                        const failedItem: UploadFolderItemResult = {
                            filename: item.filename,
                            mime_type: mimeType,
                            size: itemBuffer ? itemBuffer.length : (item.size || 0),
                            success: false,
                            error: uploadResult.error
                        };
                        results.push(failedItem);

                        // Push immediately to JSON file on disk
                        fs.writeFileSync(outputJsonPath, JSON.stringify(results, null, 2), 'utf-8');
                        continue;
                    }

                    uploadedCount++;
                    const itemResult: UploadFolderItemResult = {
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

                    // Push immediately one by one to JSON file on disk
                    fs.writeFileSync(outputJsonPath, JSON.stringify(results, null, 2), 'utf-8');

                    console.log(`   ✅ ${indexTag} Uploaded successfully!`);
                    console.log(`      🔑 Object Key: ${uploadResult.object_key}`);
                    console.log(`      🔗 File URL  : ${uploadResult.file_url}`);
                    console.log(`      💾 Pushed to JSON file (${results.length} total saved so far)`);
                } catch (itemErr: any) {
                    failedCount++;
                    console.error(`   ❌ ${indexTag} Error processing "${item.filename}":`, itemErr?.message || itemErr);
                    const failedItem: UploadFolderItemResult = {
                        filename: item.filename,
                        success: false,
                        error: itemErr?.message || String(itemErr)
                    };
                    results.push(failedItem);

                    // Push immediately to JSON file on disk
                    fs.writeFileSync(outputJsonPath, JSON.stringify(results, null, 2), 'utf-8');
                }
            }

            console.log(`\n========================================================`);
            console.log(`🏁 [Folder Upload] Summary:`);
            console.log(`   ✅ Uploaded : ${uploadedCount}/${itemsToProcess.length}`);
            console.log(`   ❌ Failed   : ${failedCount}/${itemsToProcess.length}`);
            console.log(`   📄 JSON File: ${outputJsonPath}`);
            console.log(`========================================================\n`);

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
    async gcpUploadFolder(options: UploadFolderOptions & { module?: string }): Promise<UploadFolderResponse> {
        try {
            const {
                files,
                folderPath,
                folder = 'wound_healing',
                bucket: customBucket,
                includeBase64 = false,
                outputJsonPath = path.resolve(process.cwd(), 'docs', 'uploaded_files_gcp.json'),
                allowedExtensions
            } = options;

            const targetModule = options.module || folder;
            const cleanModule = targetModule ? String(targetModule).replace(/^\/+|\/+$/g, '') : '';

            const BUCKET_NAME = customBucket || `${GlobalEnv.BUCKET_NAME || process.env.BUCKET_NAME || ''}`;
            const BUCKET_ACCESS_URL = `${GlobalEnv.BUCKET_ACCESS_URL || process.env.BUCKET_ACCESS_URL || ''}`;
            const baseUrl = BUCKET_ACCESS_URL.endsWith('/') ? BUCKET_ACCESS_URL : `${BUCKET_ACCESS_URL}/`;

            const storage = new Storage({
                projectId: GlobalEnv?.BUCKET_CREDENTIALS?.project_id,
                credentials: GlobalEnv?.BUCKET_CREDENTIALS,
            });
            const bucket = storage.bucket(BUCKET_NAME);

            const itemsToProcess: Array<{
                filename: string;
                buffer?: Buffer;
                fileBase64?: string;
                mimeType?: string;
                size?: number;
            }> = [];

            // 1. Scan local directory if folderPath is provided
            if (folderPath && typeof folderPath === 'string') {
                const resolvedPath = path.resolve(folderPath);
                console.log(`\n🔍 [GCP Folder Upload] Scanning directory: "${resolvedPath}"`);
                if (!fs.existsSync(resolvedPath)) {
                    throw new Error(`Directory not found on server: ${folderPath}`);
                }
                const stat = fs.statSync(resolvedPath);
                if (!stat.isDirectory()) {
                    throw new Error(`Path is not a directory: ${folderPath}`);
                }

                const dirEntries = fs.readdirSync(resolvedPath);
                for (const entry of dirEntries) {
                    const fullPath = path.join(resolvedPath, entry);
                    try {
                        const fileStat = fs.statSync(fullPath);
                        if (fileStat.isFile() && isUploadableFilename(entry, allowedExtensions)) {
                            const buffer = fs.readFileSync(fullPath);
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

            // 2. Add files provided in request (multipart form-data or JSON array)
            if (files && Array.isArray(files)) {
                for (const f of files) {
                    const originalName = f.originalname || f.filename || 'uploaded_file';
                    if (!isUploadableFilename(originalName, allowedExtensions)) {
                        continue;
                    }
                    const rawBase64 = f.file_base64 || f.fileBase64;
                    const buffer = f.buffer;
                    const rawMime = f.mimetype || f.mimeType;
                    const mimeType = (rawMime && rawMime !== 'application/octet-stream')
                        ? rawMime
                        : getMimeTypeFromFilename(originalName);

                    itemsToProcess.push({
                        filename: originalName,
                        buffer,
                        fileBase64: rawBase64,
                        mimeType,
                        size: buffer ? buffer.length : (f.size || 0)
                    });
                }
            }

            if (itemsToProcess.length === 0) {
                throw new Error('No valid files found to upload.');
            }

            // Ensure output directory exists and initialize JSON file
            const outputDir = path.dirname(outputJsonPath);
            if (!fs.existsSync(outputDir)) {
                fs.mkdirSync(outputDir, { recursive: true });
            }
            fs.writeFileSync(outputJsonPath, JSON.stringify([], null, 2), 'utf-8');

            console.log(`\n========================================================`);
            console.log(`🚀 [GCP Folder Upload] Found ${itemsToProcess.length} files to process`);
            console.log(`📁 Target GCP Module/Folder: "${cleanModule}"`);
            console.log(`🪣 Target GCP Bucket       : "${BUCKET_NAME}"`);
            console.log(`📝 Output JSON File        : ${outputJsonPath}`);
            console.log(`========================================================`);

            const results: UploadFolderItemResult[] = [];
            let uploadedCount = 0;
            let failedCount = 0;

            for (let i = 0; i < itemsToProcess.length; i++) {
                const item = itemsToProcess[i];
                const indexTag = `[${i + 1}/${itemsToProcess.length}]`;
                console.log(`\n➡️  ${indexTag} Processing: "${item.filename}"`);

                try {
                    let base64String = item.fileBase64;
                    let itemBuffer = item.buffer;

                    if (!itemBuffer && base64String) {
                        const clean = base64String.replace(/^data:[^;]+;base64,/, '');
                        itemBuffer = Buffer.from(clean, 'base64');
                    } else if (itemBuffer && includeBase64 && !base64String) {
                        base64String = itemBuffer.toString('base64');
                    }

                    if (!itemBuffer) {
                        throw new Error(`Unable to obtain buffer/data for ${item.filename}`);
                    }

                    const ext = path.extname(item.filename).toLowerCase();
                    const uniqueId = crypto.randomUUID();
                    const objectPath = cleanModule ? `${cleanModule}/file-${uniqueId}${ext}` : `file-${uniqueId}${ext}`;
                    const file = bucket.file(objectPath);
                    const mimeType = item.mimeType || getMimeTypeFromFilename(item.filename);

                    console.log(`   ☁️  ${indexTag} Uploading "${item.filename}" to GCP Storage (${objectPath})...`);

                    await file.save(itemBuffer, {
                        resumable: false,
                        contentType: mimeType,
                    });

                    const fileUrl = `${baseUrl}${objectPath}`;
                    uploadedCount++;

                    const itemResult: UploadFolderItemResult = {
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

                    // Push immediately to JSON file on disk
                    fs.writeFileSync(outputJsonPath, JSON.stringify(results, null, 2), 'utf-8');

                    console.log(`   ✅ ${indexTag} Uploaded successfully to GCP!`);
                    console.log(`      🔑 Object Key: ${objectPath}`);
                    console.log(`      🔗 File URL  : ${fileUrl}`);
                } catch (itemErr: any) {
                    failedCount++;
                    console.error(`   ❌ ${indexTag} Upload failed for "${item.filename}":`, itemErr?.message || itemErr);
                    const failedItem: UploadFolderItemResult = {
                        filename: item.filename,
                        size: item.size || 0,
                        success: false,
                        error: itemErr?.message || String(itemErr)
                    };
                    results.push(failedItem);
                    fs.writeFileSync(outputJsonPath, JSON.stringify(results, null, 2), 'utf-8');
                }
            }

            console.log(`\n========================================================`);
            console.log(`🏁 [GCP Folder Upload] Summary:`);
            console.log(`   ✅ Uploaded : ${uploadedCount}/${itemsToProcess.length}`);
            console.log(`   ❌ Failed   : ${failedCount}/${itemsToProcess.length}`);
            console.log(`   📄 JSON File: ${outputJsonPath}`);
            console.log(`========================================================\n`);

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
    async getPresignedDownloadUrl(objectKey: string, expiresIn = 3600, bucket?: string): Promise<string> {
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
    async getPresignedUploadUrl(options: PresignedUploadOptions) {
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
    async getFreshUrl(objectKey: string, expiresIn = 3600, bucket?: string) {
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
    async getFreshUrls(objectKeys: string[], expiresIn = 3600, bucket?: string) {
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
    async deleteFile(objectKey: string, bucket?: string) {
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
    async refreshFileUrlIfExpiringSoon(doc: any): Promise<any> {
        if (!doc || !doc.object_key) {
            return doc;
        }

        const now = Date.now();
        const ONE_HOUR_MS = 60 * 60 * 1000; // 1 hour in ms

        let expiresAtTime: number;
        if (doc.expires_at) {
            expiresAtTime = new Date(doc.expires_at).getTime();
        } else if (doc.created_at && doc.expires_in) {
            expiresAtTime = new Date(doc.created_at).getTime() + (Number(doc.expires_in) * 1000);
        } else {
            expiresAtTime = now;
        }

        // If expires_at is less than 1 hour away from current time (or already expired)
        if (expiresAtTime - now < ONE_HOUR_MS) {
            console.log(`\n🔄 [Auto-Refresh] File "${doc.filename || doc.object_key}" URL is expiring within 1 hour or expired.`);
            console.log(`   Calling getFreshUrl for object_key: ${doc.object_key}...`);

            const expiresIn = doc.expires_in && Number(doc.expires_in) > 3600
                ? Number(doc.expires_in)
                : 2592000; // 30 days default

            const freshUrlResult = await this.getFreshUrl(doc.object_key, expiresIn);

            if (freshUrlResult && freshUrlResult.success && freshUrlResult.file_url) {
                const newExpiresAt = new Date(now + expiresIn * 1000);

                // Update MongoDB record in file_upload collection
                await FileUpload.findOneAndUpdate(
                    { id: doc.id },
                    {
                        $set: {
                            file_url: freshUrlResult.file_url,
                            expires_at: newExpiresAt,
                            expires_in: expiresIn,
                            updatedAt: new Date()
                        }
                    }
                );

                console.log(`   ✅ [Auto-Refresh] Updated MongoDB record ID ${doc.id} with fresh signed URL.`);
                console.log(`   🔗 New URL: ${freshUrlResult.file_url}`);
                console.log(`   ⏱️ New expires_at: ${newExpiresAt.toISOString()}\n`);

                doc.file_url = freshUrlResult.file_url;
                doc.expires_at = newExpiresAt;
                doc.expires_in = expiresIn;
            } else {
                console.warn(`   ⚠️ [Auto-Refresh] Failed to refresh URL for ${doc.object_key}:`, freshUrlResult?.error);
            }
        }

        return doc;
    }

    /**
     * Create single file record in file_upload collection
     */
    async createRecord(data: any) {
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
    async bulkCreateRecords(dataArray: any[]) {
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
    async getRecord(query: any) {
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
    async list(query: any, per_page: number = 20, page_no: number = 1, sort: any = { createdAt: -1 }) {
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
    async listRecords(query: any, per_page: number, page_no: number, sort: any) {
        try {
            const result = await ListFileUpload(query, per_page, page_no, sort);
            if (result && Array.isArray(result.resp)) {
                result.resp = await Promise.all(
                    result.resp.map((doc: any) => this.refreshFileUrlIfExpiringSoon(doc))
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
    async updateRecord(query: any, data: any) {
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
    async deleteRecord(query: any) {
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
    async upsertRecord(query: any, data: any) {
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
    async file_upload(body: any) {
        try {
            const module = body?.module ? String(body.module).replace(/^\/+|\/+$/g, '') : '';
            const base64_data = body?.base64_data || body?.base64Data || body?.file_base64 || body?.fileBase64 || '';
            let extension = body?.extension || '';
            if (extension && !extension.startsWith('.')) {
                extension = `.${extension}`;
            }

            const BUCKET_NAME = `${GlobalEnv.BUCKET_NAME || process.env.BUCKET_NAME || ''}`;
            const BUCKET_ACCESS_URL = `${GlobalEnv.BUCKET_ACCESS_URL || process.env.BUCKET_ACCESS_URL || ''}`;

            const uniqueId = crypto.randomUUID();

            const storage = new Storage({
                projectId: GlobalEnv?.BUCKET_CREDENTIALS?.project_id,
                credentials: GlobalEnv?.BUCKET_CREDENTIALS,
            });
            const bucket = storage.bucket(BUCKET_NAME);
            const objectPath = module ? `${module}/file-${uniqueId}${extension}` : `file-${uniqueId}${extension}`;
            const file = bucket.file(objectPath);

            // Convert base64 data to a buffer
            const cleanBase64 = base64_data.replace(/^data:[^;]+;base64,/, '');
            const buffer = Buffer.from(cleanBase64, 'base64');

            // Upload the buffer to GCP
            await file.save(buffer, {
                resumable: false,
                contentType: body?.mime_type || body?.mimeType || (extension ? `image/${extension.replace('.', '')}` : undefined),
            });

            const baseUrl = BUCKET_ACCESS_URL.endsWith('/') ? BUCKET_ACCESS_URL : `${BUCKET_ACCESS_URL}/`;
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
    async gcpFileUpload(body: any) {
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
    async deleteGcpFile(params: {
        object_key?: string;
        file_url?: string;
        folder?: string;
        folder_name?: string;
        module?: string;
        bucket?: string;
    }) {
        try {
            const BUCKET_NAME = params.bucket || `${GlobalEnv.BUCKET_NAME || process.env.BUCKET_NAME || ''}`;
            const BUCKET_ACCESS_URL = `${GlobalEnv.BUCKET_ACCESS_URL || process.env.BUCKET_ACCESS_URL || ''}`;

            const storage = new Storage({
                projectId: GlobalEnv?.BUCKET_CREDENTIALS?.project_id,
                credentials: GlobalEnv?.BUCKET_CREDENTIALS,
            });
            const bucket = storage.bucket(BUCKET_NAME);

            const folderParam = params.folder || params.folder_name || params.module;
            let objectKey = params.object_key;

            // If file_url is provided instead of object_key/folder, extract objectKey
            if (!objectKey && !folderParam && params.file_url) {
                const url = params.file_url.trim();
                if (BUCKET_ACCESS_URL && url.startsWith(BUCKET_ACCESS_URL)) {
                    objectKey = url.substring(BUCKET_ACCESS_URL.length).replace(/^\/+/, '');
                } else if (url.includes(BUCKET_NAME)) {
                    const parts = url.split(BUCKET_NAME);
                    if (parts.length > 1) {
                        objectKey = parts[1].replace(/^\/+/, '');
                    }
                } else {
                    try {
                        const parsedUrl = new URL(url);
                        const pathParts = parsedUrl.pathname.replace(/^\/+/, '').split('/');
                        if (pathParts[0] === BUCKET_NAME) {
                            pathParts.shift();
                        }
                        objectKey = pathParts.join('/');
                    } catch {
                        objectKey = url;
                    }
                }
            }

            if (objectKey) {
                objectKey = objectKey.split('?')[0].split('#')[0].replace(/^\/+/, '');
                try {
                    objectKey = decodeURIComponent(objectKey);
                } catch {
                    // if decoding fails, use as is
                }
            }

            // Case A: Explicit folder name provided or objectKey ends with '/'
            const isExplicitFolder = !!folderParam || (objectKey && objectKey.endsWith('/'));

            if (isExplicitFolder) {
                let folderPrefix = (folderParam || objectKey || '').replace(/^\/+|\/+$/g, '');
                folderPrefix = `${folderPrefix}/`;

                const [files] = await bucket.getFiles({ prefix: folderPrefix });
                if (!files || files.length === 0) {
                    return {
                        success: false,
                        status_code: 404,
                        message: `No files found in folder '${folderPrefix}' in GCP bucket '${BUCKET_NAME}'`,
                        folder: folderPrefix,
                        deleted_count: 0,
                        bucket: BUCKET_NAME
                    };
                }

                const deletedKeys = files.map(f => f.name);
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

            if (!objectKey) {
                throw new Error("folder, object_key, or file_url is required to delete from GCP");
            }

            // Case B: objectKey might be a single file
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

            // If single file doesn't exist, check if objectKey is a folder prefix without trailing slash
            const folderPrefix = `${objectKey}/`;
            const [folderFiles] = await bucket.getFiles({ prefix: folderPrefix });
            if (folderFiles && folderFiles.length > 0) {
                const deletedKeys = folderFiles.map(f => f.name);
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
    async delete_file(params: any) {
        return await this.deleteGcpFile(params);
    }
}

export default FileUploadService;
