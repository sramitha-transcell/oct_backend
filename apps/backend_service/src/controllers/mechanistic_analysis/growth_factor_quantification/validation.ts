import { z } from 'zod';
import { apiResponse } from "@oct-backend/shared-utils";

const LaneResultSchema = z.object({
    lane_no: z.number(),
    lane_name: z.string(),
    target_intensity: z.number(),
    loading_control_intensity: z.number(),
    fold_change: z.number(),
    fold_change_sd: z.number().nullable(),
    rank: z.number(),
    target_detected: z.boolean(),
    loading_control_detected: z.boolean(),
}).strict();

const ImageSchema = z.object({
    mime_type: z.string(),
    source: z.string(),
    link: z.string().nullable(),
    image_base64: z.string().nullable(),
}).strict();

const GrowthFactorSchema = z.object({
    calculation_method: z.string(),
    target_name: z.string(),
    number_of_lanes: z.number(),
    lane_names: z.array(z.string()),
    selected_lanes: z.array(z.number()),
    replicates: z.object({
        target_images: z.number(),
        loading_control_images: z.number(),
        error_bars: z.union([z.number(), z.string()]).nullable(),
    }).strict(),
    intensity_unit: z.string(),
    results: z.record(z.string(), z.array(LaneResultSchema)),
    images: z.object({
        fold_change: ImageSchema,
        target_lane_detection: ImageSchema,
        loading_control_lane_detection: ImageSchema,
    }).strict(),
    input_images: z.object({
        target_images: z.array(z.string()),
        loading_control_images: z.array(z.string()),
    }).strict(),
    lane_detection_note: z.string(),
    warnings: z.array(z.string()),
}).strict();

const GrowthFactorQuantificationSchema = z.object({
    id: z.union([z.number(), z.string()]).optional(),
    project_id: z.union([z.number(), z.string()]).optional(),
    VEGF: GrowthFactorSchema.optional(),
    "TGF-β1": GrowthFactorSchema.optional(),
    EGF: GrowthFactorSchema.optional(),
    KGF: GrowthFactorSchema.optional(),
    status: z.string().optional(),
    is_active: z.boolean().optional(),
    created_by_id: z.union([z.number(), z.string()]).optional(),
    updated_by_id: z.union([z.number(), z.string()]).optional(),
    createdAt: z.union([z.string(), z.date()]).optional(),
    updatedAt: z.union([z.string(), z.date()]).optional(),
}).strict();

export default function validateGrowthFactorQuantification(req: any, res: any, next: any) {
    let payloadToValidate = req.body;
    if (payloadToValidate?.data && typeof payloadToValidate.data === 'object' && !Array.isArray(payloadToValidate.data)) {
        const { data, ...commonFields } = payloadToValidate;
        payloadToValidate = { ...data, ...commonFields };
    }

    if (!payloadToValidate || typeof payloadToValidate !== 'object' || Array.isArray(payloadToValidate)) {
        payloadToValidate = {};
    }

    const result = GrowthFactorQuantificationSchema.safeParse(payloadToValidate);
    if (!result.success) {
        const issues = result.error.issues || [];
        return res.status(500).json(apiResponse.FAILURE_RESP({}, issues, "Validation Failed"));
    }
    return next();
}
