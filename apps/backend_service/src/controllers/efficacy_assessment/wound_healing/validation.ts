import { z } from 'zod';
import { apiResponse } from "@oct-backend/shared-utils";

const ImageItemSchema = z.object({
    image_id: z.string().optional(),
    filename: z.string().optional(),
    sample_group: z.string().optional(),
    time_hours: z.union([z.number(), z.array(z.number()), z.string()]).optional(),
    image_urls: z.array(z.string()).optional(),
    width: z.number().optional(),
    height: z.number().optional(),
    detected_format: z.string().optional(),
}).passthrough();

const WoundHealingSchema = z.object({
    id: z.union([z.number(), z.string()]).optional(),
    project_id: z.union([z.number(), z.string()]).optional(),
    category: z.string().optional(),
    analysis_type: z.string().optional(),
    patient_id: z.string().optional(),
    calculation_method: z.any().optional(),
    app_inputs: z.any().optional(),
    image_count: z.number().optional(),
    images: z.array(ImageItemSchema).optional(),
    results: z.any().optional(),
    graphs: z.any().optional(),
    detected_wound_images: z.any().optional(),
    output_images: z.any().optional(),
    status: z.string().optional(),
    is_active: z.boolean().optional(),
    created_by_id: z.number().optional(),
    updated_by_id: z.number().optional(),
}).passthrough();

export default function validateWoundHealing(req: any, res: any, next: any) {
    const payload = (req.body?.data && typeof req.body.data === 'object' && !Array.isArray(req.body.data))
        ? { ...req.body.data, ...req.body }
        : req.body;
    const result: any = WoundHealingSchema.safeParse(payload);
    if (!result.success) {
        const issues = result?.error?.issues || [];
        return res.status(500).json(apiResponse.FAILURE_RESP({}, issues, "Validation Failed"));
    }
    return next();
}
