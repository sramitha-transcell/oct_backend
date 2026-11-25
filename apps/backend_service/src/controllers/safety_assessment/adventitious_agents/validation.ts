import { z } from 'zod';
import { apiResponse } from "@oct-backend/shared-utils";

const TargetItemSchema = z.object({
    target: z.string().optional(),
    sample_ct: z.array(z.union([z.number(), z.string(), z.null()])).optional(),
    positive_control_ct: z.array(z.union([z.number(), z.string(), z.null()])).optional(),
    negative_control_ct: z.array(z.union([z.number(), z.string(), z.null()])).optional(),
    internal_control_ct: z.union([
        z.array(z.union([z.number(), z.string(), z.null()])),
        z.null(),
        z.string(),
        z.number()
    ]).optional(),
    replicate_results: z.array(z.string()).optional(),
    target_result: z.string().optional(),
}).passthrough();

const AdventitiousAgentsSchema = z.object({
    id: z.union([z.number(), z.string()]).optional(),
    project_id: z.union([z.number(), z.string()]).optional(),
    category: z.string().optional(),
    sample_id: z.string().optional(),
    sample_type: z.string().optional(),
    extraction_method: z.string().optional(),
    assay: z.string().optional(),
    cutoff: z.union([z.number(), z.string(), z.null()]).optional(),
    result: z.string().optional(),
    detected_targets: z.array(z.any()).optional(),
    invalid_targets: z.array(z.any()).optional(),
    targets: z.array(TargetItemSchema).optional(),
    status: z.string().optional(),
    is_active: z.boolean().optional(),
}).passthrough();

export default function validateAdventitiousAgents(req: any, res: any, next: any) {
    const result: any = AdventitiousAgentsSchema.safeParse(req.body);
    if (!result.success) {
        const issues = result?.error?.issues || [];
        return res.status(500).json(apiResponse.FAILURE_RESP({}, issues, "Validation Failed"));
    }
    return next();
}

export { AdventitiousAgentsSchema };

