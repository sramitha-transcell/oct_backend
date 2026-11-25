import { z } from 'zod';
import { apiResponse } from "@oct-backend/shared-utils";

const ReplicatesSchema = z.object({
    target_images: z.number().optional(),
    loading_control_images: z.number().optional(),
    error_bars: z.any().nullable().optional(),
}).passthrough();

const GrowthFactorQuantificationSchema = z.object({
    id: z.union([z.number(), z.string()]).optional(),
    project_id: z.union([z.number(), z.string()]).optional(),
    category: z.string().optional(),
    target_name: z.string().optional(),
    calculation_method: z.string().optional(),
    number_of_lanes: z.union([z.number(), z.string()]).optional(),
    lane_names: z.array(z.string()).optional(),
    selected_lanes: z.array(z.union([z.number(), z.string()])).optional(),
    replicates: ReplicatesSchema.optional(),
    intensity_unit: z.string().optional(),
    results: z.any().optional(),
    images: z.any().optional(),
    input_images: z.any().optional(),
    lane_detection_note: z.string().optional(),
    warnings: z.array(z.any()).optional(),
    status: z.string().optional(),
    is_active: z.boolean().optional(),
}).passthrough();

export default function validateGrowthFactorQuantification(req: any, res: any, next: any) {
    let payloadToValidate = (req.body?.data && typeof req.body.data === 'object' && !Array.isArray(req.body.data) && !req.body.target_name && !req.body.category)
        ? { ...req.body.data, ...req.body }
        : req.body;

    if (!payloadToValidate || typeof payloadToValidate !== 'object') {
        payloadToValidate = {};
    }

    if (!payloadToValidate.category && payloadToValidate.target_name) {
        payloadToValidate.category = payloadToValidate.target_name;
    }

    const result: any = GrowthFactorQuantificationSchema.safeParse(payloadToValidate);
    if (!result.success) {
        const issues = result?.error?.issues || [];
        return res.status(500).json(apiResponse.FAILURE_RESP({}, issues, "Validation Failed"));
    }
    return next();
}
